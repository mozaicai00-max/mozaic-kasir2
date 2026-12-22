/* Konfigurasi Multi-Kasir. Semua data tetap di localStorage browser. */
window.MK_CONFIG = Object.assign({
  storageKey: 'mozaic_multikasir_v1', // sama dengan kasir utama, supaya sesi login kasir terbaca di sana
  kasirUrl: '/'                       // halaman kasir utama
}, window.MK_CONFIG || {});
