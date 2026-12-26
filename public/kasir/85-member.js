/* ===== MEMBER / KEANGGOTAAN ===== */
/* Member disimpan sebagai pelanggan bertipe "Anggota" yang punya ID (field mid), sehingga riwayat belanja,
   harga anggota, dan sinkron antar perangkat memakai mekanisme yang sudah ada. */
const MDEF = { mode: 'off', type: 'pct', val: 0 };
const mcfg = () => Object.assign({}, MDEF, S.set.mdisc || {});
const mnorm = x => String(x == null ? '' : x).trim().toUpperCase().replace(/\s+/g, '');
const mkey = n => 'm-' + n.replace(/[^A-Z0-9]/g, c => '~' + c.charCodeAt(0).toString(16));
const MID_OK = /^[A-Za-z0-9][A-Za-z0-9._\/-]{0,39}$/;
function memFind(code) { const n = mnorm(code); if (!n) return null; return S.cust.find(c => c.mid && mnorm(c.mid) === n) || null; }

/* --- di halaman kasir --- */
function memDisc(b0) {
  const cu = S.cust.find(x => x.id == cf.cust); if (!cu || !cu.mid) return 0;
  const d = mcfg(), v = +d.val || 0;
  if (d.mode === 'auto') return Math.max(0, Math.min(b0, d.type === 'pct' ? Math.round(b0 * Math.min(100, v) / 100) : Math.round(v)));
  if (d.mode === 'manual') return Math.max(0, Math.min(b0, Math.round(+cf.md || 0)));
  return 0;
}
function memApply(code) {
  code = String(code || '').trim(); if (!code) return toast('Masukkan ID member', 'bad');
  const m = memFind(code); if (!m) { beep(false); return toast('ID member ' + code + ' tidak ditemukan', 'bad'); }
  cf.cust = m.id; cf.tipe = m.tipe || 'Anggota'; cf.md = 0; beep(true); toast('Member: ' + m.nama);
  if ($('#cart')) { cartUI(); grid(); }
}
function memClear() { cf.cust = ''; cf.tipe = 'Umum'; cf.md = 0; cartUI(); grid(); }
function memBox() {
  const cu = S.cust.find(x => x.id == cf.cust), mm = cu && cu.mid ? cu : null, d = mcfg();
  const chip = mm ? `<div class="mchip"><div><b>${esc(mm.nama)}</b><div class="mt">Member · ${esc(mm.mid)}</div></div><button class="b" type="button" onclick="memClear()">Lepas</button></div>` : '';
  const info = mm && d.mode === 'auto' ? `<div class="mt" style="margin:2px 0 8px">Potongan member otomatis: ${d.type === 'pct' ? (+d.val || 0) + '%' : rp(+d.val || 0)}</div>` : '';
  const man = mm && d.mode === 'manual' ? `<label>Potongan member (Rp)<input type="number" min="0" value="${cf.md || ''}" onchange="cf.md=+this.value||0;cartUI()"></label>` : '';
  return `<label>ID Member<div class="mrow"><input id="midf" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Scan atau ketik ID, mis. BSN-001" onkeydown="if(event.key=='Enter'){event.preventDefault();memApply(this.value)}"><button class="b" type="button" onclick="memApply($('#midf').value)">Cek</button><button class="b p" type="button" onclick="scanner(memApply)">Scan</button></div></label>${chip}${info}${man}`;
}

/* --- halaman Member --- */
let MQ = '', MLIM = 100, _mimp = null;
function mstat() {
  const st = {}; S.tx.forEach(t => { if (!t.cid || t.st !== 'Lunas') return; const o = st[t.cid] || (st[t.cid] = { n: 0, tot: 0, hemat: 0, last: 0 }); o.n++; o.tot += t.total; o.hemat += t.mdisc || 0; if (t.at > o.last) o.last = t.at; });
  return st;
}
function memDiscForm(d) {
  return `<form id="mdf" onsubmit="memSaveDisc(event)">
<label class="chk"><input type="radio" name="mode" value="off" ${d.mode === 'off' ? 'checked' : ''} onchange="memDiscUI()"> Nonaktif (tanpa diskon member)</label>
<label class="chk"><input type="radio" name="mode" value="auto" ${d.mode === 'auto' ? 'checked' : ''} onchange="memDiscUI()"> Otomatis untuk semua member</label>
<div class="fgrid mauto" id="mauto"><label>Jenis potongan<select name="type"><option value="pct" ${d.type === 'pct' ? 'selected' : ''}>Persentase (%)</option><option value="rp" ${d.type === 'rp' ? 'selected' : ''}>Nominal (Rp)</option></select></label><label>Nilai potongan<input name="val" type="number" min="0" step="any" value="${d.val || ''}" placeholder="0"></label></div>
<label class="chk"><input type="radio" name="mode" value="manual" ${d.mode === 'manual' ? 'checked' : ''} onchange="memDiscUI()"> Manual: kasir mengisi potongan saat transaksi</label>
<p class="mt" id="mnote" style="margin:6px 0 10px"></p>
<div class="row" style="justify-content:flex-start"><button class="b p">Simpan pengaturan diskon</button></div></form>`;
}
function memDiscUI() {
  const f = $('#mdf'); if (!f) return; const mode = f.mode.value;
  $('#mauto').style.display = mode === 'auto' ? 'grid' : 'none';
  $('#mnote').textContent = mode === 'off' ? 'Member tetap dikenali di transaksi, tetapi tidak ada potongan khusus.' : mode === 'auto' ? 'Potongan dihitung otomatis dari total belanja (setelah diskon transaksi) setiap kali member dipilih.' : 'Saat member dipilih, muncul kolom "Potongan member (Rp)" yang diisi kasir untuk transaksi itu.';
}
function memSaveDisc(ev) {
  ev.preventDefault(); const f = ev.target, mode = f.mode.value, type = f.type.value, val = +f.val.value || 0;
  if (mode === 'auto') { if (val <= 0) return toast('Isi nilai potongan lebih dari 0', 'bad'); if (type === 'pct' && val > 100) return toast('Persentase maksimal 100', 'bad'); }
  S.set.mdisc = { mode, type, val: mode === 'auto' ? val : (S.set.mdisc ? S.set.mdisc.val : 0) }; if (mode !== 'auto' && S.set.mdisc.type == null) S.set.mdisc.type = type;
  save(); toast('Pengaturan diskon member disimpan');
}
function mem() {
  const d = mcfg();
  $('#v').innerHTML = `<h2>Member</h2><div class="sgrid2">
<div class="card scard"><h3>Impor data member</h3><p class="mt">Unggah file Excel (.xlsx) atau .csv berisi dua kolom: <b>ID Member</b> (mis. BSN-001) dan <b>Nama Anggota</b> (mis. Riza Akhyari). Baris pertama boleh berupa judul kolom. Data langsung tersimpan dan siap dipakai saat transaksi.</p><label>Pilih file<input type="file" id="mfile" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange="memPick(this)"></label><div class="row" style="justify-content:flex-start"><button class="b" type="button" onclick="memTemplate()">Unduh template (CSV)</button></div></div>
<div class="card scard"><h3>Pengaturan diskon member</h3>${memDiscForm(d)}</div></div>
<div class="card tw"><div class="bar"><input id="mq" placeholder="Cari ID atau nama member" value="${esc(MQ)}" oninput="MQ=this.value;MLIM=100;memList()"><span class="mt" id="mcount"></span><button class="b p" style="margin-left:auto" onclick="editM()">+ Member baru</button></div><div id="mlist"></div></div>`;
  memDiscUI(); memList();
}
function memList() {
  const ms = S.cust.filter(c => c.mid), q = MQ.trim().toLowerCase(), st = mstat();
  const f = ms.filter(c => !q || (c.mid + ' ' + c.nama).toLowerCase().includes(q)).sort((a, b) => a.mid.localeCompare(b.mid, 'id', { numeric: true }));
  const sh = f.slice(0, MLIM);
  $('#mcount').textContent = ms.length ? `${f.length} dari ${ms.length} member` : '';
  $('#mlist').innerHTML = !ms.length ? '<div class="empty">Belum ada member. Impor dari Excel atau tambah satu per satu.</div>' : !f.length ? '<div class="empty">Member tidak ditemukan.</div>' :
    `<table><tr><th>ID Member</th><th>Nama</th><th>Transaksi</th><th>Total belanja</th><th>Hemat</th><th>Terakhir</th><th></th></tr>${sh.map(c => { const s = st[c.id] || { n: 0, tot: 0, hemat: 0, last: 0 }; return `<tr><td><b>${esc(c.mid)}</b></td><td>${esc(c.nama)}</td><td>${s.n}</td><td>${rp(s.tot)}</td><td>${s.hemat ? rp(s.hemat) : '-'}</td><td>${s.last ? dt(s.last) : '-'}</td><td><button class="b" onclick="memHist('${c.id}')">Riwayat</button> <button class="b" onclick="editM('${c.id}')">Edit</button> <button class="b d" onclick="delM('${c.id}')">Hapus</button></td></tr>`; }).join('')}</table>${f.length > sh.length ? `<div class="row" style="justify-content:center;margin-top:10px"><button class="b" onclick="MLIM+=100;memList()">Tampilkan 100 berikutnya (${f.length - sh.length} lagi)</button></div>` : ''}`;
}
function editM(id) {
  const c = id ? S.cust.find(x => x.id == id) : {};
  form(id ? 'Edit member' : 'Member baru', [{ k: 'mid', l: 'ID Member', v: c.mid, r: 1 }, { k: 'nama', l: 'Nama Anggota', v: c.nama, r: 1 }, { k: 'telp', l: 'Telepon', v: c.telp }], o => {
    const mid = o.mid.trim(), nama = o.nama.trim().replace(/\s+/g, ' ');
    if (!MID_OK.test(mid)) return 'ID Member hanya boleh huruf, angka, tanda - _ . / (maksimal 40 karakter)';
    if (!nama) return 'Nama anggota wajib diisi';
    const dup = memFind(mid); if (dup && dup.id != id) return 'ID Member ' + mid + ' sudah dipakai oleh ' + dup.nama;
    if (id) Object.assign(c, { mid, nama, telp: o.telp.trim() });
    else S.cust.push({ id: mkey(mnorm(mid)), nama, tipe: 'Anggota', telp: o.telp.trim(), email: '', alamat: '', mid, member: 1 });
    save(); mem();
  });
}
function delM(id) { const c = S.cust.find(x => x.id == id); if (!c || !confirm(`Hapus member ${c.mid} (${c.nama})? Riwayat transaksinya tetap tersimpan.`)) return; S.cust = S.cust.filter(x => x.id != id); save(); mem(); }
function memHist(id) {
  const c = S.cust.find(x => x.id == id), a = S.tx.filter(t => t.cid == id), ok = a.filter(t => t.st === 'Lunas'), tot = ok.reduce((s, t) => s + t.total, 0), hemat = ok.reduce((s, t) => s + (t.mdisc || 0), 0);
  modal(`<h3>Riwayat belanja</h3><p class="mt"><b>${esc(c.nama)}</b> · ${esc(c.mid)}<br>${ok.length} transaksi lunas · total belanja ${rp(tot)}${hemat ? ' · potongan member ' + rp(hemat) : ''}</p>${a.length ? `<div class="tw" style="max-height:50vh;overflow:auto"><table><tr><th>No.</th><th>Waktu</th><th>Total</th><th>Status</th><th></th></tr>${a.slice(0, 60).map(t => `<tr><td>${t.no}</td><td>${dt(t.at)}</td><td>${rp(t.total)}</td><td class="${t.st == 'Lunas' ? 'ok' : t.st == 'Batal' ? 'bad' : 'wn'}">${t.st}</td><td><button class="b" onclick="this.closest('.ov').remove();receipt('${t.id}')">Struk</button></td></tr>`).join('')}</table></div>${a.length > 60 ? '<p class="mt">Menampilkan 60 transaksi terbaru.</p>' : ''}` : '<div class="empty">Belum ada transaksi.</div>'}<div class="row"><button class="b" onclick="this.closest('.ov').remove()">Tutup</button></div>`);
}

/* --- impor Excel / CSV --- */
const loadScr = src => new Promise((ok, no) => { if (document.querySelector('script[data-src="' + src + '"]')) return ok(); const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = ok; s.onerror = () => no(new Error('Gagal memuat pustaka pembaca Excel')); document.head.append(s); });
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split(/\r?\n/, 1)[0] || '';
  const cnt = d => first.split(d).length - 1, delim = [',', ';', '\t'].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
async function readXlsx(buf) {
  await loadScr('/vendor/jszip.min.js'); const z = await JSZip.loadAsync(buf), dom = new DOMParser(), names = Object.keys(z.files);
  if (!z.file('[Content_Types].xml') || !names.some(n => n.startsWith('xl/'))) throw new Error('File ini bukan Excel .xlsx yang valid');
  let sp = null;
  try {
    const wb = dom.parseFromString(await z.file('xl/workbook.xml').async('string'), 'application/xml'), rel = dom.parseFromString(await z.file('xl/_rels/workbook.xml.rels').async('string'), 'application/xml'), sh = wb.getElementsByTagName('sheet')[0];
    const rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    for (const r of rel.getElementsByTagName('Relationship')) if (r.getAttribute('Id') === rid) { const t = r.getAttribute('Target'); sp = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); }
  } catch (e) { sp = null; }
  if (!sp || !z.file(sp)) sp = names.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))[0];
  if (!sp) throw new Error('Lembar kerja tidak ditemukan di file Excel');
  const ss = [];
  if (z.file('xl/sharedStrings.xml')) { const d = dom.parseFromString(await z.file('xl/sharedStrings.xml').async('string'), 'application/xml'); for (const si of d.getElementsByTagName('si')) ss.push([...si.getElementsByTagName('t')].filter(t => t.parentNode.nodeName !== 'rPh').map(t => t.textContent).join('')); }
  const sd = dom.parseFromString(await z.file(sp).async('string'), 'application/xml'), rows = [];
  const colIdx = ref => { let n = 0; for (const ch of ref.replace(/[^A-Za-z]/g, '').toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  for (const r of sd.getElementsByTagName('row')) {
    const arr = []; let k = 0;
    for (const c of r.getElementsByTagName('c')) {
      const ref = c.getAttribute('r'), i = ref ? colIdx(ref) : k++, t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let val = '';
      if (t === 's') val = v ? (ss[+v.textContent] || '') : '';
      else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (t === 'e') val = '';
      else if (v) { val = v.textContent; if (t !== 'str' && t !== 'b' && val !== '' && Number.isFinite(+val) && Number.isInteger(+val)) val = String(+val); }
      while (arr.length < i) arr.push(''); arr[i] = val;
    }
    const ri = +r.getAttribute('r'); if (ri) while (rows.length < ri - 1) rows.push([]); rows.push(arr);
  }
  return rows;
}
function memParse(rows) {
  const H = /(^|\s)(id|kode|nomor|no|nama|member|anggota|barcode|kartu)(\s|\.|$)/i, r0 = rows.find(r => r.some(x => String(x).trim() !== '')) || [];
  const hasHead = r0.length && H.test(String(r0[0] || '')) && !/\d/.test(String(r0[0] || '')) || (r0.length > 1 && /nama/i.test(String(r0[1] || '')) && !/\d/.test(String(r0[0] || '')));
  let ci = 0, cn = 1, start = 0;
  if (hasHead) {
    start = rows.indexOf(r0) + 1; const hi = r0.findIndex(x => /member|kode|nomor|barcode|kartu|^\s*id\b|^\s*no\b/i.test(String(x))), hn = r0.findIndex(x => /nama/i.test(String(x)));
    if (hi >= 0) ci = hi; if (hn >= 0) cn = hn; else cn = ci === 0 ? 1 : 0; if (cn === ci) cn = ci === 0 ? 1 : 0;
  }
  const map = new Map(), bad = []; let dup = 0, total = 0;
  for (let i = start; i < rows.length; i++) {
    const r = rows[i] || [], mid = String(r[ci] == null ? '' : r[ci]).trim(), nama = String(r[cn] == null ? '' : r[cn]).trim().replace(/\s+/g, ' ');
    if (!mid && !nama) continue; total++;
    const why = !mid ? 'ID Member kosong' : !nama ? 'Nama kosong' : !MID_OK.test(mid) ? 'ID tidak valid (hanya huruf, angka, - _ . /, maks. 40 karakter)' : nama.length > 80 ? 'Nama lebih dari 80 karakter' : '';
    if (why) { bad.push({ row: i + 1, mid, nama, why }); continue; }
    const k = mnorm(mid), prev = map.get(k); if (prev) dup++; map.set(k, { mid: prev ? prev.mid : mid, nama });   // ejaan ID pertama dipertahankan, nama terakhir dipakai
  }
  return { items: [...map.values()], bad, dup, total, header: hasHead };
}
async function memPick(inp) {
  const f = inp.files[0]; if (!f) return; const nm = f.name.toLowerCase(); inp.value = '';
  try {
    if (f.size > 8 * 1024 * 1024) throw new Error('File terlalu besar (maksimal 8 MB)');
    let rows;
    if (nm.endsWith('.xlsx')) rows = await readXlsx(await f.arrayBuffer());
    else if (nm.endsWith('.csv') || nm.endsWith('.txt')) { const b = await f.arrayBuffer(); let t = new TextDecoder('utf-8').decode(b); if (t.includes('\uFFFD')) t = new TextDecoder('windows-1252').decode(b); rows = parseCSV(t); }
    else if (nm.endsWith('.xls')) throw new Error('Format .xls (Excel lama) belum didukung. Simpan ulang sebagai .xlsx atau .csv');
    else throw new Error('Pilih file .xlsx atau .csv');
    memPreview(memParse(rows), f.name);
  } catch (e) { toast(e.message || 'Gagal membaca file', 'bad'); }
}
function memPreview(p, fname) {
  const ex = new Map(); S.cust.forEach(c => { if (c.mid) ex.set(mnorm(c.mid), c); });
  let nb = 0, nu = 0, same = 0; p.items.forEach(it => { const c = ex.get(mnorm(it.mid)); if (!c) nb++; else if (c.nama !== it.nama) nu++; else same++; });
  _mimp = p;
  const bad = p.bad.slice(0, 8).map(b => `<li>Baris ${b.row}: ${esc(b.why)}${b.mid || b.nama ? ' (' + esc(b.mid) + ' · ' + esc(b.nama) + ')' : ''}</li>`).join('');
  const smp = p.items.slice(0, 4).map(it => `<tr><td>${esc(it.mid)}</td><td>${esc(it.nama)}</td></tr>`).join('');
  modal(`<h3>Pratinjau impor</h3><p class="mt">${esc(fname)} · ${p.total} baris data${p.header ? ' (judul kolom dikenali)' : ''}</p>
<div class="fgrid" style="margin:8px 0"><div class="card" style="margin:0"><b class="ok" style="font-size:20px">${nb}</b><div class="mt">member baru</div></div><div class="card" style="margin:0"><b style="font-size:20px">${nu}</b><div class="mt">nama diperbarui</div></div><div class="card" style="margin:0"><b style="font-size:20px">${same}</b><div class="mt">sudah sama</div></div><div class="card" style="margin:0"><b class="${p.bad.length ? 'bad' : ''}" style="font-size:20px">${p.bad.length}</b><div class="mt">baris dilewati</div></div></div>
${p.dup ? `<p class="mt">${p.dup} ID ganda di dalam file digabung (yang terakhir dipakai).</p>` : ''}${smp ? `<div class="tw"><table><tr><th>ID Member</th><th>Nama Anggota</th></tr>${smp}</table></div>${p.items.length > 4 ? `<p class="mt">… dan ${p.items.length - 4} baris lainnya.</p>` : ''}` : ''}
${bad ? `<ul class="mt" style="padding-left:18px;margin:8px 0">${bad}${p.bad.length > 8 ? `<li>… dan ${p.bad.length - 8} baris lain</li>` : ''}</ul>` : ''}
<div class="row"><button class="b" onclick="this.closest('.ov').remove()">Batal</button><button class="b p" ${nb + nu ? '' : 'disabled'} onclick="memCommit(this)">${nb + nu ? `Impor ${nb + nu} data` : 'Tidak ada perubahan'}</button></div>`);
}
function memCommit(btn) {
  if (!_mimp) return; const ex = new Map(); S.cust.forEach(c => { if (c.mid) ex.set(mnorm(c.mid), c); }); let nb = 0, nu = 0;
  _mimp.items.forEach(it => {
    const k = mnorm(it.mid), c = ex.get(k);
    if (c) { if (c.nama !== it.nama) { c.nama = it.nama; nu++; } }
    else { const n = { id: mkey(k), nama: it.nama, tipe: 'Anggota', telp: '', email: '', alamat: '', mid: it.mid, member: 1 }; S.cust.push(n); ex.set(k, n); nb++; }
  });
  _mimp = null; save(); btn.closest('.ov').remove(); mem(); toast(`Impor selesai: ${nb} member baru, ${nu} diperbarui`);
}
function memTemplate() {
  const b = new Blob(['\uFEFFID Member,Nama Anggota\r\nBSN-001,Riza Akhyari\r\nBSN-002,Nama Anggota Kedua\r\n'], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'template-member.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
