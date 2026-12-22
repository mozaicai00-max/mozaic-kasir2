import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/auth-config';
import { createClient } from '@/lib/supabase/server';

/* Akun berhasil login tetapi tidak ada di daftar ALLOWED_EMAILS: keluarkan lalu kembali ke /login. */
export async function GET(request) {
  if (authConfigured) { const supabase = await createClient(); await supabase.auth.signOut(); }
  return NextResponse.redirect(new URL('/login?error=denied', new URL(request.url).origin));
}
