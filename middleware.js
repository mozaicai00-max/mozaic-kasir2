import { NextResponse } from 'next/server';
import { authConfigured, isAllowed } from './lib/auth-config';
import { updateSession } from './lib/supabase/middleware';

/* Gerbang login: semua halaman wajib login, kecuali /login dan /auth/*. */
export async function middleware(request) {
  const path = request.nextUrl.pathname;

  if (!authConfigured) {
    // Lokal tanpa konfigurasi: biarkan lewat supaya pengembangan tetap mudah.
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();
    // Produksi tanpa konfigurasi: tutup akses dan tampilkan petunjuk di /login.
    return path === '/login' ? NextResponse.next() : NextResponse.redirect(new URL('/login', request.url));
  }

  const { response, user } = await updateSession(request);
  const to = (p) => {
    const r = NextResponse.redirect(new URL(p, request.url));
    response().cookies.getAll().forEach((c) => r.cookies.set(c)); // bawa cookie sesi yang disegarkan
    return r;
  };

  if (!user) return path === '/login' ? response() : to('/login');
  // ALLOWED_EMAILS hanya membatasi akun email/Google. Tamu (anonim) masuk lewat Room ID + password.
  if (!user.is_anonymous && !isAllowed(user.email)) return to('/auth/denied');
  if (path === '/login') return to('/ruang');
  return response();
}

export const config = {
  matcher: ['/((?!_next/|kasir/|multikasir/|vendor/|auth/|logo\\.png|favicon\\.ico).*)']
};
