-- ============================================================================
-- Mozaic Kasir: sinkron data antar perangkat lewat "ruang" (Room ID + password)
-- Jalankan SEKALI di Supabase: SQL Editor -> New query -> tempel semua -> Run.
-- Aman dijalankan ulang (idempotent).
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabel ----------
create table if not exists public.rooms (
  id            text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{2,39}$'),
  password_hash text not null,                       -- bcrypt, tidak pernah dikirim ke klien
  created_by    uuid,
  created_at    timestamptz not null default now()
);

create table if not exists public.room_members (
  room_id   text not null references public.rooms(id) on delete cascade,
  user_id   uuid not null,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.room_state (       -- isi data kasir (JSON) per ruang
  room_id    text primary key references public.rooms(id) on delete cascade,
  state      jsonb,
  rev        bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists public.room_rev (         -- ringan: hanya nomor revisi (untuk Realtime)
  room_id    text primary key references public.rooms(id) on delete cascade,
  rev        bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists public.room_attempts (    -- percobaan password yang gagal (anti tebak-tebakan)
  id      bigserial primary key,
  room_id text not null,
  user_id uuid,
  at      timestamptz not null default now()
);
create index if not exists room_attempts_room_at on public.room_attempts (room_id, at);
create index if not exists room_attempts_user_at on public.room_attempts (user_id, at);

-- ---------- Keamanan: klien TIDAK boleh membaca/menulis tabel langsung ----------
alter table public.rooms         enable row level security;
alter table public.room_members  enable row level security;
alter table public.room_state    enable row level security;
alter table public.room_rev      enable row level security;
alter table public.room_attempts enable row level security;

revoke all on public.rooms, public.room_members, public.room_state, public.room_rev, public.room_attempts from anon, authenticated;
revoke all on sequence public.room_attempts_id_seq from anon, authenticated;

-- Pemeriksa keanggotaan (dijalankan sebagai pemilik, jadi aturan akses tidak perlu membuka tabel room_members).
create or replace function public.is_room_member(p_room text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.room_members where room_id = p_room and user_id = auth.uid());
$$;
revoke execute on function public.is_room_member(text) from public, anon;
grant  execute on function public.is_room_member(text) to authenticated;

-- Satu-satunya akses langsung: anggota ruang boleh MELIHAT nomor revisi (untuk notifikasi real-time).
grant select on public.room_rev to authenticated;
drop policy if exists room_rev_member_select on public.room_rev;
create policy room_rev_member_select on public.room_rev for select to authenticated
  using ((select public.is_room_member(room_id)));

-- ---------- Fungsi (semua logika ada di sini, dijalankan sebagai pemilik tabel) ----------
create or replace function public.join_room(p_room text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid  uuid := auth.uid();
  v_room text := lower(btrim(coalesce(p_room, '')));
  v_hash text;
  v_rev  bigint;
  v_new  boolean := false;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_authenticated'); end if;
  if v_room !~ '^[a-z0-9][a-z0-9_-]{2,39}$' then return jsonb_build_object('ok', false, 'error', 'invalid_room'); end if;
  if p_password is null or length(p_password) < 6 or length(p_password) > 72 then
    return jsonb_build_object('ok', false, 'error', 'weak_password');
  end if;

  delete from public.room_attempts where at < now() - interval '1 day';
  -- batas percobaan gagal: 5 per pengguna dan 12 per ruang dalam 10 menit
  if (select count(*) from public.room_attempts where user_id = v_uid and at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.room_attempts where room_id = v_room and at > now() - interval '10 minutes') >= 12 then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;

  select password_hash into v_hash from public.rooms where id = v_room;
  if v_hash is null then
    insert into public.rooms (id, password_hash, created_by)
      values (v_room, crypt(p_password, gen_salt('bf', 10)), v_uid)
      on conflict (id) do nothing;
    get diagnostics v_rev = row_count;
    if v_rev = 1 then
      v_new := true;
      insert into public.room_state (room_id) values (v_room);
      insert into public.room_rev (room_id) values (v_room);
    else
      select password_hash into v_hash from public.rooms where id = v_room;  -- keduluan pembuat lain
    end if;
  end if;

  if not v_new then
    if v_hash is null or crypt(p_password, v_hash) <> v_hash then
      insert into public.room_attempts (room_id, user_id) values (v_room, v_uid);
      return jsonb_build_object('ok', false, 'error', 'wrong_password');
    end if;
  end if;

  insert into public.room_members (room_id, user_id) values (v_room, v_uid) on conflict do nothing;
  select rev into v_rev from public.room_state where room_id = v_room;
  return jsonb_build_object('ok', true, 'status', case when v_new then 'created' else 'joined' end, 'room', v_room, 'rev', coalesce(v_rev, 0));
end $$;

create or replace function public.room_status(p_room text)
returns jsonb language sql security definer set search_path = public, extensions as $$
  select jsonb_build_object('ok', true,
    'member', exists (select 1 from public.room_members where room_id = lower(btrim(p_room)) and user_id = auth.uid()));
$$;

create or replace function public.get_rev(p_room text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_room text := lower(btrim(coalesce(p_room, ''))); v_rev bigint;
begin
  if not exists (select 1 from public.room_members where room_id = v_room and user_id = auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'not_member');
  end if;
  select rev into v_rev from public.room_state where room_id = v_room;
  return jsonb_build_object('ok', true, 'rev', v_rev);
end $$;

create or replace function public.get_state(p_room text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_room text := lower(btrim(coalesce(p_room, ''))); r public.room_state;
begin
  if not exists (select 1 from public.room_members where room_id = v_room and user_id = auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'not_member');
  end if;
  select * into r from public.room_state where room_id = v_room;
  return jsonb_build_object('ok', true, 'rev', r.rev, 'state', r.state);
end $$;

-- Simpan dengan "compare-and-swap": hanya berhasil bila p_expected_rev sama dengan revisi saat ini.
-- Jika tidak (perangkat lain sudah menyimpan lebih dulu), dikembalikan 'conflict' beserta data terbaru.
create or replace function public.save_state(p_room text, p_state jsonb, p_expected_rev bigint)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid := auth.uid(); v_room text := lower(btrim(coalesce(p_room, ''))); v_new bigint; r public.room_state;
begin
  if not exists (select 1 from public.room_members where room_id = v_room and user_id = v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_member');
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid_state');
  end if;
  if pg_column_size(p_state) > 12000000 then
    return jsonb_build_object('ok', false, 'error', 'too_large');
  end if;
  update public.room_state set state = p_state, rev = rev + 1, updated_at = now(), updated_by = v_uid
   where room_id = v_room and rev = p_expected_rev returning rev into v_new;
  if v_new is null then
    select * into r from public.room_state where room_id = v_room;
    return jsonb_build_object('ok', false, 'error', 'conflict', 'rev', r.rev, 'state', r.state);
  end if;
  update public.room_rev set rev = v_new, updated_at = now(), updated_by = v_uid where room_id = v_room;
  return jsonb_build_object('ok', true, 'rev', v_new);
end $$;

create or replace function public.leave_room(p_room text)
returns jsonb language sql security definer set search_path = public, extensions as $$
  with d as (delete from public.room_members where room_id = lower(btrim(p_room)) and user_id = auth.uid() returning 1)
  select jsonb_build_object('ok', true);
$$;

-- Hanya pengguna yang sudah login (termasuk tamu/anonim) yang boleh memanggil fungsi ini.
revoke execute on function public.join_room(text, text), public.room_status(text), public.get_rev(text),
  public.get_state(text), public.save_state(text, jsonb, bigint), public.leave_room(text) from public, anon;
grant  execute on function public.join_room(text, text), public.room_status(text), public.get_rev(text),
  public.get_state(text), public.save_state(text, jsonb, bigint), public.leave_room(text) to authenticated;

-- ---------- Ubah password dan ID ruang (hanya akun yang login, bukan tamu) ----------
-- Agar ID ruang bisa diganti, kunci asing ikut berubah otomatis (aman dijalankan ulang).
do $$ begin
  alter table public.room_members drop constraint if exists room_members_room_id_fkey;
  alter table public.room_members add constraint room_members_room_id_fkey
    foreign key (room_id) references public.rooms(id) on delete cascade on update cascade;
  alter table public.room_state drop constraint if exists room_state_room_id_fkey;
  alter table public.room_state add constraint room_state_room_id_fkey
    foreign key (room_id) references public.rooms(id) on delete cascade on update cascade;
  alter table public.room_rev drop constraint if exists room_rev_room_id_fkey;
  alter table public.room_rev add constraint room_rev_room_id_fkey
    foreign key (room_id) references public.rooms(id) on delete cascade on update cascade;
end $$;

create or replace function public.is_guest()
returns boolean language sql stable set search_path = public as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

create or replace function public.change_room_password(p_room text, p_old text, p_new text, p_kick_others boolean default false)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := auth.uid(); v_room text := lower(btrim(coalesce(p_room, ''))); v_hash text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_authenticated'); end if;
  if public.is_guest() then return jsonb_build_object('ok', false, 'error', 'guest_not_allowed'); end if;
  if not exists (select 1 from public.room_members where room_id = v_room and user_id = v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_member');
  end if;
  if p_new is null or length(p_new) < 6 or length(p_new) > 72 then return jsonb_build_object('ok', false, 'error', 'weak_password'); end if;
  if (select count(*) from public.room_attempts where user_id = v_uid and at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.room_attempts where room_id = v_room and at > now() - interval '10 minutes') >= 12 then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;
  select password_hash into v_hash from public.rooms where id = v_room;
  if v_hash is null or crypt(coalesce(p_old, ''), v_hash) <> v_hash then
    insert into public.room_attempts (room_id, user_id) values (v_room, v_uid);
    return jsonb_build_object('ok', false, 'error', 'wrong_password');
  end if;
  update public.rooms set password_hash = crypt(p_new, gen_salt('bf', 10)) where id = v_room;
  if coalesce(p_kick_others, false) then
    delete from public.room_members where room_id = v_room and user_id <> v_uid;
  end if;
  return jsonb_build_object('ok', true, 'kicked', coalesce(p_kick_others, false));
end $$;

create or replace function public.rename_room(p_room text, p_new_room text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := auth.uid(); v_room text := lower(btrim(coalesce(p_room, ''))); v_new text := lower(btrim(coalesce(p_new_room, ''))); v_hash text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_authenticated'); end if;
  if public.is_guest() then return jsonb_build_object('ok', false, 'error', 'guest_not_allowed'); end if;
  if not exists (select 1 from public.room_members where room_id = v_room and user_id = v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_member');
  end if;
  if v_new !~ '^[a-z0-9][a-z0-9_-]{2,39}$' then return jsonb_build_object('ok', false, 'error', 'invalid_room'); end if;
  if v_new = v_room then return jsonb_build_object('ok', false, 'error', 'same_room'); end if;
  if (select count(*) from public.room_attempts where user_id = v_uid and at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.room_attempts where room_id = v_room and at > now() - interval '10 minutes') >= 12 then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;
  select password_hash into v_hash from public.rooms where id = v_room;
  if v_hash is null or crypt(coalesce(p_password, ''), v_hash) <> v_hash then
    insert into public.room_attempts (room_id, user_id) values (v_room, v_uid);
    return jsonb_build_object('ok', false, 'error', 'wrong_password');
  end if;
  if exists (select 1 from public.rooms where id = v_new) then return jsonb_build_object('ok', false, 'error', 'room_exists'); end if;
  begin
    update public.rooms set id = v_new where id = v_room;   -- anggota, data, dan revisi ikut pindah (on update cascade)
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'room_exists');
  end;
  return jsonb_build_object('ok', true, 'room', v_new);
end $$;

revoke execute on function public.is_guest(), public.change_room_password(text, text, text, boolean),
  public.rename_room(text, text, text) from public, anon;
grant  execute on function public.is_guest(), public.change_room_password(text, text, text, boolean),
  public.rename_room(text, text, text) to authenticated;

-- ---------- Real-time: kirim notifikasi saat nomor revisi berubah ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_rev') then
    alter publication supabase_realtime add table public.room_rev;
  end if;
end $$;
