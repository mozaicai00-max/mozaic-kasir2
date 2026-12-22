/* Lapisan penyimpanan Multi-Kasir. Hanya Store.load() dan Store.save(S) yang menyentuh storage.
   Untuk database sungguhan, ganti dua fungsi ini; bentuk data S tidak berubah. */
window.MKStore = (function () {
  var KEY = window.MK_CONFIG.storageKey;
  return {
    load: function () { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } },
    save: function (state) { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
  };
})();
