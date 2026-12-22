import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/auth-config';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  if (authConfigured) { const supabase = await createClient(); await supabase.auth.signOut(); }
  return NextResponse.json({ ok: true });
}
