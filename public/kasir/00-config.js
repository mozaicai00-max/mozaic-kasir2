/* Konfigurasi runtime. Ubah di sini (atau lewat window.KASIR_CONFIG sebelum modul dimuat). */
window.KASIR_CONFIG = Object.assign({
  storageKey: 'mozaic_kasir_v1', // kunci localStorage; sama dengan versi lama agar data lama tetap terbaca
  apiBase: '',                   // '' = origin yang sama (route Vercel /api/...)
  room: '',                      // ID ruang aktif (diisi KasirLoader dari pilihan di /ruang)
  sync: { pollMs: 8000, debounceMs: 600 }, // cadangan polling bila real-time terputus
  apiTimeoutMs: 8000
}, window.KASIR_CONFIG || {});
