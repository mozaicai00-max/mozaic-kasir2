/* ===== PENGATURAN ===== */
function applyBrand(){const n=(S.set.brand||'').trim(),k=document.querySelector('.kbrand');if(k){k.classList.toggle('own',!!n);let t=k.querySelector('.kname');if(!t){t=document.createElement('div');t.className='kname';k.insertBefore(t,k.firstChild)}t.textContent=n;const sm=k.querySelector('small');if(sm)sm.textContent=n?(S.set.nama||'Point of Sale'):'Point of Sale \u00b7 Mozaic-AI-MM'}}
function saveSet(){const fm=document.getElementById('sf');if(!fm)return;const f=Object.fromEntries(new FormData(fm));S.set=Object.assign({},S.set,{nama:f.nama,alamat:f.alamat,telp:f.telp,prefix:f.prefix||'TRX',brand:(f.brand||'').trim().slice(0,40),tax:f.tax=='1',taxPct:+f.taxPct||0,w:+f.w,logoW:+f.logoW||45,foot:f.foot});save();applyBrand()}
function readL(inp){const f=inp.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const k=Math.min(1,320/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);saveSet();S.set.logo=c.toDataURL('image/png');URL.revokeObjectURL(u);save();set();toast('Logo disimpan')};im.onerror=()=>{toast('File bukan gambar yang valid','bad');inp.value=''};im.src=u}
/* --- tab menu horizontal (mirip Multi-Kasir) --- */
let STAB = 'profil';
const STABS = [['profil', 'Profil & Branding Toko'], ['ruang', 'Ruang Sinkron & Akun'], ['multi', 'Multi-Kasir'], ['bersih', 'Pembersihan Data']];
function stab(t) {
  STAB = t;
  document.querySelectorAll('.stab').forEach(b => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('.spanel').forEach(p => p.classList.toggle('on', p.dataset.t === t));
  const a = document.querySelector('.stab.on'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* --- ikon mata + pesan galat untuk form ruang --- */
const EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEOFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
function pwTog(b) { const i = b.parentNode.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', show); b.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password'); b.innerHTML = show ? EYEOFF : EYE; }
const pwField = (name, label, ph) => `<label>${label}<span class="pwf"><input type="password" name="${name}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${ph || ''}" required><button type="button" class="pwt" onclick="pwTog(this)" aria-label="Tampilkan password" aria-pressed="false">${EYE}</button></span></label>`;
const RERR = { wrong_password: 'Password salah.', weak_password: 'Password minimal 6 karakter.', locked: 'Terlalu banyak percobaan gagal. Coba lagi dalam 10 menit.', invalid_room: 'ID Ruang harus 3 sampai 40 karakter: huruf, angka, spasi, tanda - atau _.', room_exists: 'ID ruang itu sudah dipakai ruang lain.', same_room: 'ID baru sama dengan ID sekarang.', guest_not_allowed: 'Hanya untuk akun yang login dengan Google atau email.', not_member: 'Perangkat ini bukan anggota ruang.', not_authenticated: 'Sesi login berakhir. Silakan masuk lagi.' };
const toRid = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '-');

async function roomPw(ev) {
  ev.preventDefault(); const fm = ev.target, f = Object.fromEntries(new FormData(fm));
  if ((f.nw || '').length < 6) return toast(RERR.weak_password, 'bad');
  if (f.nw !== f.nw2) return toast('Konfirmasi password baru tidak sama', 'bad');
  const b = fm.querySelector('button.p'); b.disabled = true;
  try {
    const r = await __sb.rpc('change_room_password', { p_room: Sync.room(), p_old: f.old, p_new: f.nw, p_kick_others: !!f.kick });
    if (r.error || !r.data) throw new Error('net');
    if (!r.data.ok) toast(RERR[r.data.error] || 'Gagal mengubah password', 'bad');
    else { fm.reset(); toast(r.data.kicked ? 'Password diubah. Perangkat lain dikeluarkan.' : 'Password ruang diubah'); }
  } catch (e) { toast('Tidak bisa terhubung ke server', 'bad'); }
  b.disabled = false;
}
async function roomRename(ev) {
  ev.preventDefault(); const fm = ev.target, f = Object.fromEntries(new FormData(fm)), nid = toRid(f.nid), old = Sync.room();
  if (!/^[a-z0-9][a-z0-9_-]{2,39}$/.test(nid)) return toast(RERR.invalid_room, 'bad');
  if (nid === old) return toast(RERR.same_room, 'bad');
  const b = fm.querySelector('button.p'); b.disabled = true;
  try {
    await Sync.flush();                                           // kirim dulu perubahan yang belum terkirim
    if (Sync.info().status !== 'ok') { toast('Tunggu sampai status "Tersinkron", lalu coba lagi', 'bad'); b.disabled = false; return; }
    const r = await __sb.rpc('rename_room', { p_room: old, p_new_room: nid, p_password: f.pw });
    if (r.error || !r.data) throw new Error('net');
    if (!r.data.ok) { toast(RERR[r.data.error] || 'Gagal mengubah ID ruang', 'bad'); b.disabled = false; return; }
    Sync.stop();                                                  // pindahkan cache lokal ke nama baru, lalu muat ulang
    ['mozaic_kasir_room_', 'mozaic_kasir_meta_'].forEach(p => { const v = localStorage.getItem(p + old); if (v != null) { localStorage.setItem(p + nid, v); localStorage.removeItem(p + old); } });
    localStorage.setItem('mz_room', nid); toast('ID ruang diubah menjadi ' + nid);
    setTimeout(() => location.reload(), 900);
  } catch (e) { toast('Tidak bisa terhubung ke server', 'bad'); b.disabled = false; }
}
async function leaveRoom() {
  if (!confirm('Keluar dari ruang "' + Sync.room() + '"? Perangkat ini tidak lagi tersinkron dan tidak bisa mengakses data ruang sampai Anda masuk lagi dengan password.')) return;
  Sync.stop(); try { await __sb.rpc('leave_room', { p_room: Sync.room() }); } catch (e) {}
  localStorage.removeItem('mz_room'); location.href = '/ruang?ganti=1';
}

/* --- isi tiap tab --- */
function panProfil(s, foot) {
  return `<div class="sgrid"><div class="scol"><form id="sf" onsubmit="event.preventDefault();saveSet();toast('Pengaturan disimpan')">
<div class="card scard"><h3>Profil toko</h3><div class="fgrid">
<label class="full">Nama kasir (tampil di pojok kiri atas, kosongkan untuk logo Kasir Mozaic)<input name="brand" maxlength="40" placeholder="Kasir Mozaic" value="${esc(s.brand || '')}"></label>
<label>Nama toko<input name="nama" value="${esc(s.nama)}"></label><label>Telepon<input name="telp" value="${esc(s.telp)}"></label>
<label class="full">Alamat<input name="alamat" value="${esc(s.alamat)}"></label></div></div>
<div class="card scard"><h3>Struk dan pajak</h3><div class="fgrid">
<label>Awalan nomor transaksi<input name="prefix" value="${esc(s.prefix)}"></label>
<label>Lebar struk<select name="w"><option value="58" ${s.w == 58 ? 'selected' : ''}>58 mm</option><option value="80" ${s.w == 80 ? 'selected' : ''}>80 mm</option></select></label>
<label>Pajak<select name="tax"><option value="0">Nonaktif</option><option value="1" ${s.tax ? 'selected' : ''}>Aktif</option></select></label>
<label>Persentase pajak<input name="taxPct" type="number" min="0" step="any" value="${s.taxPct}"></label>
<label class="full">Ukuran logo di struk<select name="logoW">${[[30, 'Kecil'], [45, 'Sedang'], [60, 'Besar'], [80, 'Sangat besar']].map(o => `<option value="${o[0]}" ${(s.logoW || 45) == o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
<label class="full">Tulisan penutup struk (boleh beberapa baris, kosongkan jika tidak ingin ditampilkan)<textarea name="foot" rows="3">${esc(foot)}</textarea></label></div></div>
<div class="savebar"><button class="b p">Simpan pengaturan</button></div></form></div>
<div class="scol"><div class="card scard"><h3>Logo toko</h3><p class="mt">Tampil di bagian atas struk.</p>${s.logo ? `<img src="${s.logo}" alt="Logo" class="simg" style="max-width:140px">` : '<p class="mt">Belum ada logo. Unggah gambar logo toko Anda di bawah.</p>'}<label>Unggah / ganti logo<input type="file" accept="image/*" onchange="readL(this)"></label>${s.logo ? `<button class="b" onclick="saveSet();delete S.set.logo;save();set()">Hapus logo</button>` : ''}</div>
<div class="card scard"><h3>Gambar QRIS toko</h3>${qs() ? `<img src="${qs()}" alt="QRIS" class="simg" style="max-width:180px">` : '<p class="mt">Belum ada gambar QRIS. Unggah gambar QRIS toko Anda di bawah.</p>'}<label>Unggah / ganti gambar QRIS<input type="file" accept="image/*" onchange="readQ(this)"></label>${S.set.qris ? `<button class="b" onclick="saveSet();delete S.set.qris;save();set()">Hapus gambar QRIS</button>` : ''}</div></div></div>`;
}
function panRuang() {
  const a = Auth.account(), room = Sync.room(), info = Sync.info(), user = a && a.email, guest = !!(a && !a.email);
  const akun = `<div class="card scard"><h3>Akun</h3>${a ? `<p class="mt">${user ? `Masuk sebagai <b>${esc(a.email)}</b> (Google/email)` : 'Masuk sebagai <b>tamu</b> (tanpa login)'}</p><div class="row" style="justify-content:flex-start"><button class="b" type="button" id="signout" onclick="Auth.signOut()">Keluar akun</button></div>` : '<p class="mt">Belum ada akun yang login (mode lokal).</p>'}</div>`;
  const ruang = `<div class="card scard"><h3>Ruang sinkron</h3>${room ? `<p class="mt">ID ruang: <b>${esc(room)}</b></p><p class="mt">Status: ${esc(info.text)}</p><div class="row" style="justify-content:flex-start"><button class="b" type="button" onclick="Sync.now();toast('Menyinkronkan…')">Sinkronkan sekarang</button><button class="b p" type="button" onclick="location.href='/ruang?ganti=1'">Buat ruang baru / ganti ruang</button><button class="b" type="button" onclick="leaveRoom()">Keluar dari ruang</button></div>` : `<p class="mt">Data hanya tersimpan di perangkat ini. Gabung atau buat ruang agar data tersinkron antar perangkat.</p><div class="row" style="justify-content:flex-start"><button class="b p" type="button" onclick="location.href='/ruang?ganti=1'">Buat / gabung ruang</button></div>`}</div>`;
  let kelola = '';
  if (room && user) kelola = `<div class="sgrid2"><div class="card scard"><h3>Ubah password ruang</h3><p class="mt">Perangkat yang sudah terhubung tetap tersambung, kecuali Anda memilih mengeluarkannya.</p><form onsubmit="roomPw(event)">${pwField('old', 'Password lama')}${pwField('nw', 'Password baru', 'minimal 6 karakter')}${pwField('nw2', 'Ulangi password baru')}<p class="hint2">Gunakan password kuat</p><label class="chk"><input type="checkbox" name="kick"> Keluarkan semua perangkat lain (harus masuk lagi dengan password baru)</label><div class="row" style="justify-content:flex-start"><button class="b p">Simpan password baru</button></div></form></div>
<div class="card scard"><h3>Ubah ID ruang</h3><p class="mt">ID sekarang: <b>${esc(room)}</b>. Data tetap sama. Perangkat lain harus memasukkan ID baru dan password untuk tersambung lagi.</p><form onsubmit="roomRename(event)"><label>ID ruang baru<input name="nid" placeholder="contoh: Toko Mozaic" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>${pwField('pw', 'Password ruang (konfirmasi)')}<div class="row" style="justify-content:flex-start"><button class="b p">Ubah ID ruang</button></div></form></div></div>`;
  else if (room && guest) kelola = '<div class="card scard"><h3>Ubah ID dan password ruang</h3><p class="mt">Fitur ini hanya untuk akun yang login dengan Google atau email. Anda sedang masuk sebagai tamu. Keluar akun lalu masuk dengan Google atau email untuk mengubahnya.</p></div>';
  return `<div class="sgrid2">${akun}${ruang}</div>${kelola}`;
}
const panMulti = () => `<div class="card scard" style="max-width:620px"><h3>Multi-Kasir</h3><p class="mt">Tambah akun kasir, atur hak akses per menu, buat link undangan, dan lihat riwayat aktivitas. Kuota gratis 3 kasir.</p><div class="row" style="justify-content:flex-start"><button class="b p" type="button" onclick="go('multi')">Kelola Multi-Kasir</button></div></div>`;
const panBersih = () => `<div class="card scard" style="max-width:720px"><h3>Pembersihan data</h3><p class="mt">Hapus catatan lama yang sudah tidak diperlukan. Stok produk dan transaksi aktif tidak berubah.</p><div class="row" style="justify-content:flex-start"><button class="b" onclick="cleanVoid(set)">Bersihkan transaksi batal</button><button class="b" onclick="cleanMvVoid(set)">Bersihkan catatan stok transaksi batal</button><button class="b d" onclick="cleanMv(set)">Hapus semua riwayat stok</button></div></div>
<div class="card scard" style="max-width:720px;margin-top:16px"><h3>Cadangan data</h3><p class="mt">Simpan salinan seluruh data kasir ke berkas di perangkat ini.</p><div class="row" style="justify-content:flex-start"><button class="b" onclick="const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='kasir-backup.json';a.click()">Unduh cadangan data</button></div></div>`;

function set() {
  const s = S.set, foot = s.foot == null ? FOOT : s.foot, cash = !!mkSess();
  const tabs = STABS.filter(t => !(cash && (t[0] === 'ruang' || t[0] === 'multi')));
  if (!tabs.some(t => t[0] === STAB)) STAB = 'profil';
  const pan = { profil: () => panProfil(s, foot), ruang: panRuang, multi: panMulti, bersih: panBersih };
  $('#v').innerHTML = `<h2>Pengaturan Kasir</h2><div class="stabs" role="tablist" aria-label="Menu pengaturan">${tabs.map(t => `<button type="button" role="tab" class="stab ${t[0] === STAB ? 'on' : ''}" data-t="${t[0]}" aria-selected="${t[0] === STAB}" onclick="stab('${t[0]}')">${t[1]}</button>`).join('')}</div>${tabs.map(t => `<section class="spanel ${t[0] === STAB ? 'on' : ''}" data-t="${t[0]}" role="tabpanel">${pan[t[0]]()}</section>`).join('')}`;
}
