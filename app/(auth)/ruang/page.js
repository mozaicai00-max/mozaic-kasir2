'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { authConfigured } from '@/lib/auth-config';

const ERR = {
  invalid_room: 'ID Ruang harus 3 sampai 40 karakter: huruf, angka, spasi, tanda - atau _.',
  weak_password: 'Password ruang minimal 6 karakter.',
  wrong_password: 'Password ruang salah.',
  locked: 'Terlalu banyak percobaan yang gagal. Coba lagi dalam 10 menit.',
  not_authenticated: 'Sesi login berakhir. Silakan masuk lagi.'
};
const ROOM_RE = /^[a-z0-9][a-z0-9_-]{2,39}$/;
/* "Toko Mozaic" -> "toko-mozaic": huruf kecil, spasi diubah menjadi tanda hubung */
const toRoomId = (s) => s.trim().toLowerCase().replace(/\s+/g, '-');

export default function RuangPage() {
  const [who, setWho] = useState('');
  const [room, setRoom] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(true);
  const [msg, setMsg] = useState(null);
  const [current, setCurrent] = useState('');
  const [lihat, setLihat] = useState(false); // tampilkan password

  useEffect(() => {
    if (!authConfigured) return;
    (async () => {
      const sb = createClient();
      const { data } = await sb.auth.getUser();
      const u = data && data.user;
      if (!u) { window.location.replace('/login'); return; }
      setWho(u.is_anonymous ? 'Masuk sebagai tamu (tanpa login)' : `Masuk sebagai ${u.email}`);
      const saved = localStorage.getItem('mz_room') || '';
      const ganti = new URLSearchParams(window.location.search).get('ganti') === '1';
      setCurrent(saved); setRoom(saved);
      if (saved && !ganti) {                       // sudah punya ruang yang masih berlaku: langsung masuk
        const r = await sb.rpc('room_status', { p_room: saved });
        if (!r.error && r.data && r.data.ok && r.data.member) { window.location.replace('/'); return; }
      }
      setBusy(false);
    })();
  }, []);

  if (!authConfigured) {
    return <div className="lg"><h1>Login belum dikonfigurasi</h1><p className="sub">Isi variabel Supabase di Vercel lalu deploy ulang.</p></div>;
  }

  const masuk = async (ev) => {
    ev.preventDefault();
    const id = toRoomId(room);
    if (!ROOM_RE.test(id)) { setMsg({ t: 'bad', s: ERR.invalid_room }); return; }
    if (pw.length < 6) { setMsg({ t: 'bad', s: ERR.weak_password }); return; }
    setBusy(true); setMsg(null);
    const { data, error } = await createClient().rpc('join_room', { p_room: id, p_password: pw });
    if (error || !data) { setBusy(false); setMsg({ t: 'bad', s: 'Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.' }); return; }
    if (!data.ok) { setBusy(false); setMsg({ t: 'bad', s: ERR[data.error] || 'Gagal masuk ruang.' }); return; }
    try {
      // ruang baru: salin data kasir perangkat ini sebagai isi awal ruang
      const key = 'mozaic_kasir_room_' + data.room;
      if (data.status === 'created' && !localStorage.getItem(key)) {
        const solo = localStorage.getItem('mozaic_kasir_v1');
        if (solo) localStorage.setItem(key, solo);
      }
      localStorage.setItem('mz_room', data.room);
      localStorage.removeItem('mz_solo');
    } catch (e) { /* penyimpanan penuh: tetap lanjut */ }
    setMsg({ t: 'ok', s: data.status === 'created' ? `Ruang "${data.room}" dibuat. Membuka kasir…` : `Terhubung ke ruang "${data.room}". Membuka kasir…` });
    setTimeout(() => { window.location.href = '/'; }, 500);
  };

  const tanpaRuang = () => {
    localStorage.removeItem('mz_room'); localStorage.setItem('mz_solo', '1');
    window.location.href = '/';
  };
  const tinggalkan = async () => {
    setBusy(true);
    try { await createClient().rpc('leave_room', { p_room: current }); } catch (e) {}
    localStorage.removeItem('mz_room'); setCurrent(''); setRoom(''); setBusy(false);
    setMsg({ t: 'info', s: 'Anda sudah keluar dari ruang. Data ruang tidak lagi bisa diakses dari perangkat ini.' });
  };
  const keluar = async () => {
    await createClient().auth.signOut(); window.location.href = '/login';
  };

  return (
    <div className="lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Kasir Mozaic" />
      <p className="step">Langkah 2 dari 2</p>
      <h1>Masuk ke ruang</h1>
      <p className="who">{who}</p>
      <p className="sub">Perangkat dengan ID Ruang dan password yang sama berbagi data kasir yang sama secara real-time. Ruang baru dibuat otomatis bila belum ada.</p>

      <form onSubmit={masuk} noValidate>
        <label htmlFor="rid">ID Ruang</label>
        <input id="rid" type="text" autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="contoh: Toko Mozaic" value={room} onChange={(e) => setRoom(e.target.value)} />
        {room.trim() && toRoomId(room) !== room.trim() && <p className="hint">Disimpan sebagai: {toRoomId(room)}</p>}
        <label htmlFor="rpw">Password Ruang</label>
        <div className="pw">
          <input id="rpw" type={lihat ? 'text' : 'password'} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck="false" placeholder="minimal 6 karakter" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button type="button" className="pwtog" onClick={() => setLihat((v) => !v)} aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={lihat} title={lihat ? 'Sembunyikan password' : 'Tampilkan password'}>
            {lihat ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
            )}
          </button>
        </div>
        <p className="hint">Gunakan password kuat</p>
        <button type="submit" className="btn p" disabled={busy}>Masuk / Buat Ruang</button>
      </form>

      {msg && <div className={`msg ${msg.t}`} role="status">{msg.s}</div>}

      <button type="button" className="lnk" onClick={tanpaRuang}>Pakai tanpa ruang (data hanya di perangkat ini)</button>
      {current && <button type="button" className="lnk" onClick={tinggalkan}>Keluar dari ruang &ldquo;{current}&rdquo;</button>}
      <button type="button" className="lnk" onClick={keluar}>Keluar akun</button>
    </div>
  );
}
