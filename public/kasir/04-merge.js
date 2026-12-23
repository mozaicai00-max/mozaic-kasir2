/* Penggabungan 3 arah (base, lokal, remote) untuk data kasir.
   Aturan: perubahan yang hanya terjadi di satu sisi diambil; bila kedua sisi mengubah hal yang sama,
   perubahan lokal menang, KECUALI stok produk yang digabung sebagai selisih (dua kasir menjual
   barang yang sama tidak saling menimpa). Koleksi digabung per id, jadi tambah/hapus di dua perangkat bertemu. */
(function (root) {
  var BIG = 2000;
  function hash(s) {
    var h1 = 0x811c9dc5, h2 = 0x1b873593;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2 + c, 2246822519) ^ (h2 >>> 13)) | 0; }
    return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  }
  /* salinan ringan: string besar (mis. gambar logo/QRIS) diganti penanda, dipakai untuk base dan perbandingan */
  function slim(v) {
    if (typeof v === 'string') return v.length > BIG ? '#h:' + hash(v) + ':' + v.length : v;
    if (Array.isArray(v)) return v.map(slim);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = slim(v[k]); }); return o; }
    return v;
  }
  function canon(v) {
    if (v === undefined) return 'u';
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function fp(v) { return canon(slim(v)); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function union(a, b) { var s = {}, o = []; a.concat(b).forEach(function (k) { if (!s[k]) { s[k] = 1; o.push(k); } }); return o; }

  function keyOf(name, x) {
    if (name === 'mv') return [x.at, x.pid, x.tipe, x.qty, x.ket].join('|');
    return x && x.id != null ? String(x.id) : 'fp:' + fp(x);
  }
  function mapBy(name, arr) {
    var m = {}, order = [];
    (Array.isArray(arr) ? arr : []).forEach(function (x) { var k = keyOf(name, x); if (!(k in m)) { m[k] = x; order.push(k); } });
    return { m: m, order: order };
  }

  /* gabung objek (atau satu item koleksi) per kolom: kolom yang diubah lokal dipasang di atas versi remote */
  function mergeItem(name, b, l, r, opts) {
    if (opts.preferRemote) return r;
    var out = Object.assign({}, r), bb = b || {};
    union(Object.keys(l), Object.keys(bb)).forEach(function (f) {
      var lf = l[f], bf = bb[f];
      if (fp(lf) === fp(bf)) return;                       // tidak diubah lokal
      if (name === 'prod' && f === 'stok' && b && typeof lf === 'number' && typeof bf === 'number' && typeof r.stok === 'number') {
        out.stok = r.stok + (lf - bf); return;             // stok = selisih, bukan timpa
      }
      if (f in l) out[f] = lf; else delete out[f];
    });
    return out;
  }

  function mergeColl(name, b, l, r, ctx, opts) {
    var B = mapBy(name, b), L = mapBy(name, l), R = mapBy(name, r), out = [], added = {};
    var keys = R.order.concat(L.order.filter(function (k) { return !(k in R.m); }));
    keys.forEach(function (k) {
      var bi = B.m[k], li = L.m[k], ri = R.m[k], res = null;
      if (li && ri) {
        var fl = fp(li), fr = fp(ri);
        if (fl === fr) res = ri;
        else if (bi && fp(bi) === fl) res = ri;                 // hanya remote yang berubah
        else if (bi && fp(bi) === fr) res = li;                 // hanya lokal yang berubah
        else res = mergeItem(name, bi, li, ri, opts);           // dua-duanya berubah
      } else if (li) {
        if (bi && fp(bi) === fp(li)) res = null;                // dihapus di remote, tidak diubah lokal
        else { res = li; if (!bi) added[k] = 1; }               // baru lokal, atau diubah lokal (dipertahankan)
      } else {
        res = (bi && fp(bi) === fp(ri)) ? null : ri;            // dihapus lokal (kecuali remote mengubahnya)
      }
      if (res) out.push(res);
    });
    ctx.added[name] = added;
    return out;
  }

  var NEWEST_FIRST = { tx: 1, mv: 1 };
  function merge(base, local, remote, options) {
    var opts = options || {}, b = base || {}, ctx = { added: {} }, out = {};
    union(Object.keys(remote), Object.keys(local)).forEach(function (k) {
      var bv = b[k], lv = local[k], rv = remote[k];
      if (lv === undefined) { out[k] = clone(rv); return; }
      if (rv === undefined) { out[k] = clone(lv); return; }
      if (Array.isArray(lv) && Array.isArray(rv)) out[k] = clone(mergeColl(k, bv, lv, rv, ctx, opts));
      else if (k === 'seq') out[k] = Math.max(+lv || 0, +rv || 0);
      else if (isObj(lv) && isObj(rv)) out[k] = clone(mergeItem('obj:' + k, bv, lv, rv, opts));
      else if (fp(lv) === fp(rv)) out[k] = clone(rv);
      else if (opts.preferRemote) out[k] = clone(rv);
      else if (bv !== undefined && fp(bv) === fp(lv)) out[k] = clone(rv);
      else out[k] = clone(lv);
    });
    ['tx', 'mv'].forEach(function (k) {
      if (Array.isArray(out[k])) out[k] = out[k].map(function (x, i) { return [x, i]; })
        .sort(function (p, q) { return ((q[0].at || 0) - (p[0].at || 0)) || (p[1] - q[1]); }).map(function (p) { return p[0]; });
    });
    fixNumbers(out, ctx);
    return out;
  }

  /* dua perangkat bisa memberi nomor transaksi yang sama: nomor milik transaksi baru-lokal diganti nomor berikutnya */
  function fixNumbers(out, ctx) {
    if (!Array.isArray(out.tx)) return;
    var addedTx = ctx.added.tx || {}, addedMv = ctx.added.mv || {}, used = {};
    out.tx.forEach(function (t) { if (!(String(t.id) in addedTx)) used[t.no] = 1; });
    out.tx.forEach(function (t) {
      if (!(String(t.id) in addedTx)) return;
      if (!used[t.no]) { used[t.no] = 1; return; }
      var m = /^(.*-)(\d+)$/.exec(String(t.no)), old = t.no, no;
      do { out.seq = (out.seq || 0) + 1; no = (m ? m[1] : 'TRX-') + String(out.seq).padStart(4, '0'); } while (used[no]);
      used[no] = 1; t.no = no;
      if (Array.isArray(out.mv)) out.mv = out.mv.map(function (x) {
        return (x.ket === old && x.tipe === 'Penjualan' && x.at === t.at && Object.keys(addedMv).some(function (k) { return k === keyOf('mv', x); })) ? Object.assign({}, x, { ket: no }) : x;
      });
    });
  }

  /* ganti isi objek target di tempat (referensi ke S tetap valid) */
  function replace(target, src) {
    Object.keys(target).forEach(function (k) { delete target[k]; });
    var c = clone(src); Object.keys(c).forEach(function (k) { target[k] = c[k]; });
  }
  function pristine(s) {
    return ['prod', 'cust', 'tx', 'mv', 'held', 'exp'].every(function (k) { return !s[k] || !s[k].length; }) && !s.seq;
  }
  var api = { merge: merge, slim: slim, fp: fp, clone: clone, replace: replace, pristine: pristine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.StateMerge = api;
})(typeof window !== 'undefined' ? window : globalThis);
