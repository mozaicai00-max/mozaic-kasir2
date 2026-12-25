/* Sinkronisasi real-time antar perangkat lewat "ruang" (Supabase).
   - Data tetap disimpan di localStorage (cache offline); perubahan didorong ke database setelah jeda singkat.
   - Perubahan dari perangkat lain datang lewat Realtime (instan) dengan polling sebagai cadangan.
   - Dua perangkat yang mengubah data bersamaan digabung otomatis (lihat 04-merge.js). */
window.Sync = (function () {
  var C = window.KASIR_CONFIG, SC = C.sync || {};
  var sb = null, room = '', myId = '', meta = { rev: 0, base: null };
  var st = 'off', err = '', dirty = false, running = false, again = false;
  var tDeb = 0, tPoll = 0, tRetry = 0, tPend = 0, chan = null, rt = '', pending = false, started = false;

  function enabled() { return !!(C.room && window.__sb); }
  function metaKey() { return 'mozaic_kasir_meta_' + room; }
  function loadMeta() { try { var m = JSON.parse(localStorage.getItem(metaKey()) || 'null'); if (m && typeof m.rev === 'number') meta = m; } catch (e) {} }
  function saveMeta() { try { localStorage.setItem(metaKey(), JSON.stringify(meta)); } catch (e) {} }
  function setSt(s, e) { st = s; err = e || ''; badge(); }

  function text() {
    if (!room) return 'Data hanya di perangkat ini';
    if (st === 'ok') return 'Tersinkron';
    if (st === 'sync') return 'Menyinkronkan…';
    if (st === 'offline') return 'Offline. Perubahan tersimpan di perangkat dan dikirim saat tersambung.';
    if (st === 'denied') return 'Akses ruang dicabut. Gabung ulang dengan password.';
    return 'Menghubungkan…';
  }
  function badge() {
    var a = document.querySelector('aside'); if (!a || !room) return;
    var b = document.getElementById('syncb');
    if (!b) { b = document.createElement('div'); b.id = 'syncb'; b.className = 'syncb'; a.appendChild(b); }
    var dot = st === 'ok' ? '●' : st === 'sync' ? '↻' : '○';
    b.className = 'syncb ' + st;
    b.textContent = dot + ' ' + (st === 'ok' ? 'Tersinkron' : st === 'sync' ? 'Menyinkronkan…' : st === 'offline' ? 'Offline' : st === 'denied' ? 'Akses dicabut' : 'Menghubungkan…') + ' · ' + room;
    b.title = text();
  }

  async function rpc(fn, args) {
    var r = await sb.rpc(fn, args);
    if (r.error) throw new Error(r.error.message || String(r.error));
    return r.data;
  }

  function refreshUI() {
    clearTimeout(tPend);
    if (typeof go !== 'function' || typeof V === 'undefined' || V === 'multi') return;
    var ae = document.activeElement, v = document.getElementById('v');
    var busy = document.querySelector('.ov') || (ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) && v && v.contains(ae));
    if (busy) { pending = true; tPend = setTimeout(refreshUI, 1500); return; }
    pending = false;
    try { go(V); } catch (e) {}
  }

  /* satu putaran: ambil data terbaru, gabungkan, simpan bila ada perubahan lokal */
  async function once() {
    for (var n = 0; n < 6; n++) {
      var g = await rpc('get_state', { p_room: room });
      if (!g || !g.ok) { var ex = new Error((g && g.error) || 'get_state'); ex.code = g && g.error; throw ex; }
      dirty = false;
      var L = StateMerge.clone(S), R = g.state, merged, changed = false;
      if (R == null) merged = L;                                              // ruang baru: kirim data perangkat ini
      else if (meta.base == null) merged = StateMerge.pristine(L) ? StateMerge.clone(R) : StateMerge.merge({}, L, R, { preferRemote: true });
      else merged = StateMerge.merge(meta.base, L, R);
      if (StateMerge.fp(merged) !== StateMerge.fp(L)) { StateMerge.replace(S, merged); Store.save(S); changed = true; }
      if (R != null) { meta.rev = g.rev; meta.base = StateMerge.slim(R); saveMeta(); }   // base = versi remote yang barusan digabung
      if (R != null && StateMerge.fp(merged) === StateMerge.fp(R)) { if (changed) refreshUI(); return; }
      var s = await rpc('save_state', { p_room: room, p_state: merged, p_expected_rev: g.rev });
      if (s && s.ok) { meta.rev = s.rev; meta.base = StateMerge.slim(merged); saveMeta(); if (changed) refreshUI(); return; }
      if (s && s.error === 'conflict') { if (changed) refreshUI(); continue; }   // perangkat lain menyimpan lebih dulu: ulangi
      var e2 = new Error((s && s.error) || 'save_state'); e2.code = s && s.error; throw e2;
    }
    throw new Error('conflict_loop');
  }

  async function cycle() {
    if (!enabled() || st === 'denied') return;
    if (running) { again = true; return; }
    running = true; clearTimeout(tRetry);
    if (st !== 'ok') setSt('sync'); else badge();
    try {
      do { again = false; await once(); } while (again || dirty);
      setSt('ok');
    } catch (e) {
      if (e && (e.code === 'not_member')) { setSt('denied'); stop(); try { toast('Akses ruang dicabut. Gabung ulang dengan password.', 'bad'); } catch (x) {} setTimeout(function () { location.href = '/ruang?ganti=1'; }, 1800); }
      else { setSt('offline', e && e.message); tRetry = setTimeout(cycle, 5000); }
    } finally { running = false; }
  }

  function mark() {
    if (!started) return;
    dirty = true; clearTimeout(tDeb); tDeb = setTimeout(cycle, SC.debounceMs || 600);
  }

  async function poll() {
    if (!started || running || st === 'denied') return;
    try {
      var r = await rpc('get_rev', { p_room: room });
      if (r && r.ok && (r.rev > meta.rev || dirty)) cycle();
      else if (r && !r.ok && r.error === 'not_member') cycle();
      else if (st === 'offline') cycle();
    } catch (e) { if (st !== 'offline') setSt('offline', e.message); }
  }

  function subscribe() {
    try {
      chan = sb.channel('room-rev-' + room).on('postgres_changes',
        { event: '*', schema: 'public', table: 'room_rev', filter: 'room_id=eq.' + room },
        function (p) { var n = p && p.new; if (n && n.rev > meta.rev && n.updated_by !== myId) cycle(); })
        .subscribe(function (s) { rt = s; window.__rtStatus = s; });
    } catch (e) { rt = 'error'; }
  }

  async function start() {
    if (started || !enabled()) return;
    sb = window.__sb; room = C.room; started = true;
    try { var ss = await sb.auth.getSession(); myId = (ss.data && ss.data.session && ss.data.session.user && ss.data.session.user.id) || ''; } catch (e) {}
    loadMeta(); setSt('sync'); subscribe();
    tPoll = setInterval(poll, SC.pollMs || 8000);
    window.addEventListener('online', cycle);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) cycle(); });
    cycle();
  }
  /* tunggu sampai tidak ada perubahan yang tertunda (dipakai sebelum mengganti ID ruang) */
  async function flush() {
    if (!started) return;
    for (var i = 0; i < 40; i++) {
      if (!running && !dirty && st === 'ok') return;
      if (!running) await cycle(); else await new Promise(function (r) { setTimeout(r, 250); });
    }
  }
  function stop() { started = false; clearInterval(tPoll); clearTimeout(tDeb); clearTimeout(tRetry); try { if (chan) sb.removeChannel(chan); } catch (e) {} }

  return {
    enabled: enabled, start: start, stop: stop, mark: mark, now: cycle, flush: flush,
    room: function () { return room || C.room || ''; },
    info: function () { return { room: room || C.room || '', status: st, text: text(), error: err, realtime: rt, rev: meta.rev }; }
  };
})();
