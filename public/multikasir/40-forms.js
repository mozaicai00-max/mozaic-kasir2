const F={
async add(e){e.preventDefault();if(slots()<=0)return toast("Kuota penuh",1);const f=Object.fromEntries(new FormData(e.target));
if(f.password.length<8)return toast("Password minimal 8 karakter",1);
if(live().some(c=>c.username.toLowerCase()===f.username.toLowerCase()||c.email.toLowerCase()===f.email.toLowerCase()))return toast("Username atau email sudah dipakai",1);
const salt=rnd(16),perms={};PERMS.forEach(p=>perms[p[0]]=!!p[2]);
S.cashiers.push({id:++S.seq,name:f.name.trim(),username:f.username,email:f.email,salt,hash:await hash(f.password,salt),status:"on",last:null,perms,fails:0,lock:0});
log("Tambah kasir",f.username);tab="list";done("Kasir ditambahkan");showCred({name:f.name.trim(),email:f.email,password:f.password})},
async login(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),q=f.id.trim().toLowerCase();
const c=live().find(x=>x.username.toLowerCase()===q||x.email.toLowerCase()===q);
if(c&&c.lock>Date.now())return toast("Terlalu banyak percobaan. Coba lagi dalam beberapa menit.",1);
if(!c||c.hash!==await hash(f.pw,c.salt)){if(c){c.fails=(c.fails||0)+1;if(c.fails>=5){c.lock=Date.now()+3e5;c.fails=0}log("Login gagal",c.username)}save();return toast("Email/username atau password salah",1)}
if(c.status!=="on")return toast("Akun dinonaktifkan. Hubungi admin.",1);
c.fails=0;c.last=Date.now();const i=S.invites.find(x=>x.id===view.inv);if(i&&!S.session)i.uses++;S.session={id:c.id};log("Login kasir",c.username);view=null;done("Login berhasil");setTimeout(()=>{location.href=MK_CONFIG.kasirUrl},500)}};
F.list=F.link=F.perm=F.plan=F.log=F.test=null;
