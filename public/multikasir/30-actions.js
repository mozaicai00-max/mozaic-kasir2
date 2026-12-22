const deadInv=()=>S.invites.filter(i=>["Dicabut","Kedaluwarsa","Habis"].includes(invSt(i)[0]));
function invSt(i){return i.status==="revoked"?["Dicabut","bad"]:Date.now()>i.exp?["Kedaluwarsa","bad"]:i.uses>=i.max?["Habis","bad"]:i.status==="off"?["Nonaktif","wn"]:["Aktif","ok"]}
const byId=id=>S.cashiers.find(c=>c.id==id);
const done=(m,bad)=>{save();toast(m,bad);render()};
const H={
goadd(){tab="add";render()},golink(){tab="link";render()},goplan(){tab="plan";render()},
perm_go(b){sel=+b.dataset.i;tab="perm";render()},
perm(t){const c=byId(sel);c.perms[t.dataset.p]=t.checked;log("Ubah hak akses",`${c.username}: ${t.dataset.p}=${t.checked}`);done("Hak akses disimpan")},
async edit(b){const c=byId(b.dataset.i);const r=await modal(`<h3>Edit ${esc(c.username)}</h3><label>Nama<input id="en" value="${esc(c.name)}"></label><label>Username<input id="eu" value="${esc(c.username)}"></label><label>Email<input id="ee" type="email" value="${esc(c.email)}"></label><div class="row"><button class="b" onclick="_m.close(null)">Batal</button><button class="b p" onclick="_m.close([en.value,eu.value,ee.value])">Simpan</button></div>`);
if(!r)return;const[n,u,e]=r;if(!n.trim()||!/^[A-Za-z0-9_]{3,20}$/.test(u)||!/^\S+@\S+\.\S+$/.test(e))return toast("Data tidak valid",1);
if(live().some(x=>x.id!==c.id&&(x.username.toLowerCase()===u.toLowerCase()||x.email.toLowerCase()===e.toLowerCase())))return toast("Username atau email sudah dipakai",1);
c.name=n.trim();c.username=u;c.email=e;log("Edit kasir",u);done("Akun diperbarui")},
async reset(b){const c=byId(b.dataset.i);const r=await modal(`<h3>Reset password ${esc(c.username)}</h3><label>Password baru (min. 8 karakter)${pwf('id="np" autocomplete="new-password"')}</label><div class="row" style="justify-content:flex-start;margin:0 0 6px"><button type="button" class="b" onclick="const i=document.getElementById('np');i.value=genPw();eyeSet(i,true)">Buat password acak</button></div><div class="row"><button class="b" onclick="_m.close(null)">Batal</button><button class="b p" onclick="_m.close(np.value)">Reset</button></div>`);
if(r===null)return;if(r.length<8)return toast("Password minimal 8 karakter",1);c.hash=await hash(r,c.salt);c.fails=0;c.lock=0;log("Reset password",c.username);done("Password diatur ulang")},
tog(b){const c=byId(b.dataset.i);if(c.status!=="on"&&nOn()>=total())return toast("Kuota kasir penuh.",1);delete c.expired;c.status=c.status==="on"?"off":"on";if(c.status==="off"&&S.session&&S.session.id===c.id)S.session=null;log("Ubah status",`${c.username} → ${c.status}`);done("Status diperbarui")},
async del(b){const c=byId(b.dataset.i);if(!await ask(`Hapus akses ${c.username}? Slot akan kembali tersedia.`))return;c.status="removed";if(S.session&&S.session.id===c.id)S.session=null;log("Hapus kasir",c.username);done("Akses kasir dihapus")},
mk(){if(slots()<=0)return toast("Kuota kasir penuh.",1);const t=rnd(16);S.invites.unshift({id:t.slice(0,8),token:t,exp:Date.now()+(+$("#days").value)*864e5,max:+$("#max").value,uses:0,status:"on"});log("Buat link undangan",t.slice(0,8));done("Link dibuat")},
cp(b){const i=S.invites.find(x=>x.id===b.dataset.i);navigator.clipboard.writeText(urlOf(i)).then(()=>toast("Link disalin"),()=>toast("Gagal menyalin. Salin manual dari tabel.",1))},
wa(b){const i=S.invites.find(x=>x.id===b.dataset.i);window.open("https://wa.me/?text="+encodeURIComponent("Undangan kasir Mozaic: "+urlOf(i)),"_blank","noopener")},
async cleanLog(b){const d=+b.dataset.d,cut=Date.now()-d*864e5,old=d?S.logs.filter(l=>l.t<cut):S.logs.slice();if(!old.length)return toast("Tidak ada riwayat yang perlu dibersihkan");if(!await ask(d?`Hapus ${old.length} catatan yang lebih dari ${d} hari?`:`Hapus SEMUA ${old.length} catatan riwayat aktivitas? Akun kasir dan data lain tidak ikut terhapus.`))return;S.logs=d?S.logs.filter(l=>l.t>=cut):[];save();toast(old.length+" catatan dibersihkan");render()},
async cleanInv(){const d=deadInv();if(!d.length)return toast("Tidak ada link yang perlu dibersihkan");if(!await ask(`Hapus ${d.length} link yang sudah dicabut, kedaluwarsa, atau habis? Link yang masih aktif tidak ikut terhapus.`))return;const ids=new Set(d.map(x=>x.id));S.invites=S.invites.filter(i=>!ids.has(i.id));log("Bersihkan link",d.length+" link");done(d.length+" link dibersihkan")},
itog(b){const i=S.invites.find(x=>x.id===b.dataset.i);i.status=i.status==="on"?"off":"on";log("Ubah link",`${i.id} → ${i.status}`);done("Link diperbarui")},
async rv(b){if(!await ask("Cabut link ini? Link tidak bisa diaktifkan lagi."))return;S.invites.find(x=>x.id===b.dataset.i).status="revoked";log("Cabut link",b.dataset.i);done("Link dicabut")},
open(){reloadS();const raw=$("#lk").value.trim();const m=raw.match(/(?:\/kasir\/invite\/|#kasir=)([0-9a-f]{32})\/?$/);const i=m&&S.invites.find(x=>x.token===m[1]);
if(!i)view={ok:false,msg:"Link tidak dikenal."};else{const st=invSt(i);view=st[0]==="Aktif"?{ok:true,msg:"Undangan valid. Silakan login dengan akun yang dibuat admin.",inv:i.id}:{ok:false,msg:"Link tidak dapat dipakai: "+st[0]}}render()},
out(){const c=byId(S.session.id);log("Logout",c.username);S.session=null;view=null;done("Anda telah logout")}};
