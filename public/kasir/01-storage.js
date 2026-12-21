/* Lapisan penyimpanan. Seluruh aplikasi hanya memakai Store.load() dan Store.save(S).
   Untuk database sungguhan: ganti isi dua fungsi ini (mis. fetch ke /api/kasir/state),
   atau tambahkan adapter baru dan pilih di sini. Bentuk data S tidak berubah. */
window.Store = (function () {
  var KEY = window.KASIR_CONFIG.storageKey;
  return {
    load: function () {
      try { var r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; }
    },
    save: function (state) {
      try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; }
    }
  };
})();
