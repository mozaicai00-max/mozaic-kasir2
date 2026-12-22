import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/auth-config';
import { createClient } from '@/lib/supabase/server';

/* Info akun yang sedang login (untuk ditampilkan di Pengaturan Kasir). */
export async function GET() {
  let email = null;
  if (authConfigured) {
    try { const supabase = await createClient(); const { data } = await supabase.auth.getUser(); email = data?.user?.email || null; } catch (e) { email = null; }
  }
  return NextResponse.json({ email }, { headers: { 'Cache-Control': 'no-store' } });
}
