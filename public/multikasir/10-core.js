const PERMS=[["menu","Mengakses menu transaksi",1],["trx","Melakukan transaksi",1],["hist","Melihat riwayat transaksi",1],["bal","Melihat saldo",1],["balEdit","Mengubah saldo",0],["rep","Mengakses laporan penjualan",0],["profit","Melihat keuntungan",0],["prod","Mengelola produk",0],["price","Mengubah harga",0],["exp","Mengakses pengeluaran",0],["set","Mengakses pengaturan kasir",0],["void","Membatalkan transaksi",0]];
let S=MKStore.load();
if(!S)S={cashiers:[],invites:[],extra:0,purchases:[],logs:[],seq:0,session:null};
const save=()=>MKStore.save(S);
/* Muat ulang data terbaru dari storage (mis. setelah tab lain mengubahnya). */
const reloadS=()=>{const n=MKStore.load();if(!n)return;S=n;["cashiers","invites","purchases","logs","subs"].forEach(k=>{if(!S[k])S[k]=[]})};
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=t=>new Date(t).toLocaleString("id-ID");
const rp=n=>"Rp"+n.toLocaleString("id-ID");
const EYE='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',EYEOFF='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
const pwf=a=>`<span class="pw"><input type="password" ${a}><button type="button" class="eye" onclick="eyeT(this)" aria-label="Lihat password" title="Lihat / sembunyikan password">${EYE}</button></span>`;
function eyeT(b){const i=b.parentNode.querySelector("input"),h=i.type==="password";i.type=h?"text":"password";b.innerHTML=h?EYEOFF:EYE;b.setAttribute("aria-label",h?"Sembunyikan password":"Lihat password")}
function eyeSet(i,show){i.type=show?"text":"password";const b=i.parentNode.querySelector(".eye");if(b)b.innerHTML=show?EYEOFF:EYE}
const WORDS=["kopi","teh","roti","bakso","sate","nasi","mie","jeruk","apel","mangga","pisang","melon","tahu","tempe","soto","kelapa"];
const pick=a=>a[crypto.getRandomValues(new Uint32Array(1))[0]%a.length];
const num=n=>String(crypto.getRandomValues(new Uint32Array(1))[0]%(10**n)).padStart(n,"0");
function genPw(){const a=pick(WORDS),b=pick(WORDS);return a[0].toUpperCase()+a.slice(1)+"-"+b+"-"+num(3)}
function genEm(nm){const sl=(nm||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"").slice(0,8)||"kasir";for(let k=0;k<50;k++){const e=sl+num(2)+"@mozaic.local";if(!S.cashiers.some(c=>c.email.toLowerCase()===e))return e}return sl+num(4)+"@mozaic.local"}
function genAcc(){const f=document.getElementById("f");if(!f)return;f.elements.email.value=genEm(f.elements.name.value);const p=f.elements.password;p.value=genPw();eyeSet(p,true)}
function copyTxt(t,ok){const done=()=>toast(ok||"Disalin");if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,()=>toast("Gagal menyalin. Salin manual.",1));else toast("Gagal menyalin. Salin manual.",1)}
function copyAcc(){const f=document.getElementById("f");if(!f)return;const e=f.elements.email.value,p=f.elements.password.value;if(!e||!p)return toast("Isi email dan password dulu",1);copyTxt("Kasir Mozaic\nEmail: "+e+"\nPassword: "+p,"Email & password disalin")}
function copyCred(){const c=window._cred;if(c)copyTxt("Kasir Mozaic\nEmail: "+c.email+"\nPassword: "+c.password,"Email & password disalin")}
async function showCred(f){window._cred={email:f.email,password:f.password};await modal(`<h3>Akun kasir dibuat</h3><p class="mt">Berikan data ini ke kasir. Password tidak bisa dilihat lagi setelah jendela ini ditutup (hanya bisa direset).</p><div class="note cred">Nama: ${esc(f.name)}<br>Email: ${esc(f.email)}<br>Password: ${esc(f.password)}</div><div class="row"><button class="b" onclick="copyCred()">Salin email &amp; password</button><button class="b p" onclick="_m.close(null)">Selesai</button></div>`);window._cred=null}
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join("");
const live=()=>S.cashiers.filter(c=>c.status!=="removed");
const nextU=()=>{const u=new Set(live().map(c=>c.username.toLowerCase()));let n=1;while(u.has("kasir_"+String(n).padStart(2,"0")))n++;return "Kasir_"+String(n).padStart(2,"0")};
const MAXX=3;
if(!S.subs)S.subs=[];
if(!S.purchases)S.purchases=[];
const subsOn=()=>S.subs.filter(x=>x.until>Date.now());
const total=()=>Math.min(3+MAXX,3+(S.extra||0)+subsOn().length), used=()=>live().length, slots=()=>total()-used();
function enforce(){let ch=false;const L=live().filter(c=>c.status==="on").sort((a,b)=>a.id-b.id);while(L.length>total()){const c=L.pop();c.status="off";c.expired=true;ch=true;if(S.session&&S.session.id===c.id)S.session=null;log("Kasir dinonaktifkan",c.username+" (langganan berakhir)")}if(ch)save()}
const nOn=()=>live().filter(c=>c.status==="on").length;
const log=(a,x)=>{S.logs.unshift({t:Date.now(),a,x});S.logs=S.logs.slice(0,300);save()};
function toast(m,bad){const d=document.createElement("div");d.textContent=m;d.style.borderColor=bad?"var(--bad)":"var(--ok)";$("#toast").appendChild(d);setTimeout(()=>d.remove(),2600)}
function modal(html){return new Promise(r=>{const o=document.createElement("div");o.className="ov";o.innerHTML=`<div class="md" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(o);
o.onclick=e=>{if(e.target===o){o.remove();r(null)}};o.close=v=>{o.remove();r(v)};window._m=o;const f=o.querySelector("input");f&&f.focus()})}
const ask=async m=>{const p=modal(`<p>${esc(m)}</p><div class="row"><button class="b" onclick="_m.close(false)">Batal</button><button class="b p" onclick="_m.close(true)">Lanjutkan</button></div>`);return !!(await p)};
async function hash(p,salt){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const base=()=>location.origin;
const urlOf=i=>`${base()}/#kasir=${i.token}`;
