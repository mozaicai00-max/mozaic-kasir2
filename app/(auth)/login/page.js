'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { authConfigured } from '@/lib/auth-config';

const ERRORS = {
  tamu: 'Login tamu belum diaktifkan oleh admin. Pakai Google atau email dulu.',
  gagal: 'Login tidak berhasil. Coba lagi, dan untuk tautan email buka di browser yang sama dengan tempat Anda memintanya.',
  denied: 'Akun ini tidak diizinkan masuk. Gunakan akun lain atau hubungi admin.'
};

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 6.7-9.8 7-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // {t:'ok'|'bad'|'info', s:string}

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('error');
    if (e) setMsg({ t: 'bad', s: ERRORS[e] || ERRORS.gagal });
  }, []);

  if (!authConfigured) {
    return (
      <div className="lg">
        <h1>Login belum dikonfigurasi</h1>
        <p className="sub">Admin perlu mengisi variabel NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di pengaturan Vercel, lalu deploy ulang.</p>
      </div>
    );
  }

  const google = async () => {
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
    if (error) { setBusy(false); setMsg({ t: 'bad', s: 'Tidak bisa memulai login Google. Coba lagi.' }); }
  };

  const tamu = async () => {
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.signInAnonymously();
    if (error) { setBusy(false); setMsg({ t: 'bad', s: ERRORS.tamu }); return; }
    window.location.href = '/ruang';
  };

  const kirim = async (ev) => {
    ev.preventDefault();
    const v = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) { setMsg({ t: 'bad', s: 'Masukkan alamat email yang valid.' }); return; }
    setBusy(true); setMsg(null);
    const { error } = await createClient().auth.signInWithOtp({
      email: v,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
    });
    setBusy(false);
    setMsg(error
      ? { t: 'bad', s: 'Gagal mengirim tautan. Tunggu sebentar lalu coba lagi.' }
      : { t: 'ok', s: `Tautan masuk sudah dikirim ke ${v}. Buka email Anda dan klik tautannya di browser ini.` });
  };

  return (
    <div className="lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Kasir Mozaic" />
      <p className="step">Langkah 1 dari 2</p>
      <h1>Masuk ke Mozaic Kasir</h1>
      <p className="sub">Masuk dengan akun Google atau email, atau lanjut tanpa login.</p>

      <button type="button" className="btn" onClick={google} disabled={busy}>
        <GoogleIcon /> Masuk dengan Google
      </button>

      <div className="or">atau</div>

      <form onSubmit={kirim} noValidate>
        <label htmlFor="em">Email</label>
        <input id="em" type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className="btn p" disabled={busy}>Kirim tautan masuk</button>
      </form>

      <div className="or">atau</div>
      <button type="button" className="btn" onClick={tamu} disabled={busy}>Lanjut Tanpa Login</button>

      {msg && <div className={`msg ${msg.t}`} role="status">{msg.s}</div>}
      <p className="fine">Tanpa password. Tautan sekali pakai dikirim ke email Anda. Tanpa login, Anda tetap bisa bergabung ke ruang dengan Room ID dan password.</p>
    </div>
  );
}
