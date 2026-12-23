import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/auth-config';
import { createClient } from '@/lib/supabase/server';

/* Tujuan setelah login Google atau klik tautan email. Menukar kode dengan sesi. */
export async function GET(request) {
  const url = new URL(request.url);
  const fail = () => NextResponse.redirect(new URL('/login?error=gagal', url.origin));
  if (!authConfigured) return fail();
  const code = url.searchParams.get('code');
  if (!code || url.searchParams.get('error')) return fail();
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? fail() : NextResponse.redirect(new URL('/ruang', url.origin));
}
