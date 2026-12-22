/* Konfigurasi login. NEXT_PUBLIC_* dibaca saat build, ALLOWED_EMAILS dibaca saat berjalan. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const authConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

/* Daftar email yang diizinkan masuk. Kosong = tidak dibatasi. */
export function allowedEmails() {
  return (process.env.ALLOWED_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}
export function isAllowed(email) {
  const list = allowedEmails();
  return list.length === 0 || list.includes(String(email || '').toLowerCase());
}
