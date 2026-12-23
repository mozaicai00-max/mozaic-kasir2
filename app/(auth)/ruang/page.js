'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { authConfigured } from '@/lib/auth-config';

const ERR = {
  invalid_room: 'ID Ruang harus 3 sampai 40 karakter: huruf kecil, angka, tanda - atau _ (tanpa spasi).',
  weak_password: 'Password ruang minimal 6 karakter.',
  wrong_password: 'Password ruang salah.',
  locked: 'Terlalu banyak percobaan yang gagal. Coba lagi dalam 10 menit.',
  not_authenticated: 'Sesi login berakhir. Silakan masuk lagi.'
};
const ROOM_RE = /^[a-z0-9][a-z0-9_-]{2,39}$/;

export default function RuangPage() {
  const [who, setWho] = useState('');
  const [room, setRoom] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(true);
  const [msg, setMsg] = useState(null);
  const [current, setCurrent] = useState('');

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
    const id = room.trim().toLowerCase();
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
        <input id="rid" type="text" autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="contoh: toko-mawar" value={room} onChange={(e) => setRoom(e.target.value)} />
        <label htmlFor="rpw">Password Ruang</label>
        <input id="rpw" type="password" autoComplete="off" placeholder="minimal 6 karakter" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="submit" className="btn p" disabled={busy}>Masuk / Buat Ruang</button>
      </form>

      {msg && <div className={`msg ${msg.t}`} role="status">{msg.s}</div>}

      <button type="button" className="lnk" onClick={tanpaRuang}>Pakai tanpa ruang (data hanya di perangkat ini)</button>
      {current && <button type="button" className="lnk" onClick={tinggalkan}>Keluar dari ruang &ldquo;{current}&rdquo;</button>}
      <button type="button" className="lnk" onClick={keluar}>Keluar akun</button>
    </div>
  );
}
