/* ===== START ===== */
applyBrand();
try{if(Sync.enabled())Sync.start()}catch(e){}
(function () {
  var h = location.hash || '', pv = null;
  try { pv = JSON.parse(localStorage.getItem('mz_ks_inv') || 'null'); } catch (e) {}
  // Link undangan kasir (#kasir=<token>) dan belum login kasir: buka halaman Multi-Kasir untuk login.
  if ((/kasir=[0-9a-f]{32}/.test(h) || (pv && pv.t && Date.now() - pv.at < 864e5)) && !mkSess()) {
    location.replace('/multi-kasir' + (/kasir=/.test(h) ? h : ''));
    return;
  }
  var back = h === '#pengaturan'; // kembali dari halaman Multi-Kasir
  if (back) history.replaceState(null, '', location.pathname + location.search);
  go(back ? 'set' : 'dash');
})();
