/* Klien API yang aman: tidak pernah melempar error dan tidak pernah membuat UI macet.
   Jika endpoint tidak ada (404/405), jaringan gagal, atau timeout, hasilnya {ok:false,_nf:true}
   dan endpoint itu dinonaktifkan untuk sisa sesi supaya tidak dicoba terus-menerus. */
window.Api = (function () {
  var C = window.KASIR_CONFIG, dead = {};
  function post(path, body) {
    if (dead[path]) return Promise.resolve({ ok: false, _nf: true });
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, C.apiTimeoutMs) : 0;
    return fetch((C.apiBase || '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}), signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (r.status === 404 || r.status === 405) { dead[path] = true; return { ok: false, _nf: true }; }
      return r.json().catch(function () { return { ok: false, _bad: true }; });
    }).catch(function () { return { ok: false, _net: true }; })
      .then(function (j) { clearTimeout(tm); return j; });
  }
  return {
    post: post,
    login: function (b) { return post('/api/kc/login', b); },       // opsional: login kasir tambahan
    payStatus: function (b) { return post('/api/pay/status', b); }  // opsional: status pembayaran
  };
})();
