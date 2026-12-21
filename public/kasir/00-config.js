/* Konfigurasi runtime. Ubah di sini (atau lewat window.KASIR_CONFIG sebelum modul dimuat). */
window.KASIR_CONFIG = Object.assign({
  storageKey: 'mozaic_kasir_v1', // kunci localStorage; sama dengan versi lama agar data lama tetap terbaca
  apiBase: '',                   // '' = origin yang sama (route Vercel /api/...)
  syncEnabled: false,            // true = aktifkan sinkronisasi ke /api/kasir/sync
  syncDebounceMs: 700,
  apiTimeoutMs: 8000
}, window.KASIR_CONFIG || {});
