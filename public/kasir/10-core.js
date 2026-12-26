let S={prod:[],cust:[],tx:[],mv:[],held:[],seq:0,exp:[],set:{nama:'Toko Saya',alamat:'',telp:'',prefix:'TRX',tax:false,taxPct:11,w:80}};
S=Object.assign(S,Store.load()||{});
const save=()=>{if(!Store.save(S))toast('Gagal menyimpan ke browser','bad');try{Sync.mark()}catch(e){}};
const $=s=>document.querySelector(s),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const rp=n=>'Rp'+Math.round(n||0).toLocaleString('id-ID'),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dt=t=>new Date(t).toLocaleString('id-ID'),dk=t=>new Date(t).toLocaleDateString('en-CA'),P=id=>S.prod.find(p=>p.id===id);
function toast(m,k='ok'){const d=document.createElement('div');d.className=k;d.style.borderColor='currentColor';d.textContent=m;$('#toast').append(d);setTimeout(()=>d.remove(),3200)}
const NAV=[['dash','Dashboard Kasir'],['pos','Transaksi Baru'],['prod','Produk & Kategori'],['stok','Manajemen Stok'],['riw','Riwayat Transaksi'],['lap','Laporan Penjualan'],['pgl','Pengeluaran'],['cus','Pelanggan'],['mem','Member'],['set','Pengaturan Kasir']];
let V='dash',cart=[],cf={q:'',cat:'',cd:0,tipe:'Umum',cust:'',note:'',pm:'Tunai',paid:'',conf:false},busy=false,rf={q:'',d:'',st:'',pm:''};
function mkSess(){return Auth.cashier()}
const NPERM={dash:'menu',pos:'trx',prod:'prod',stok:'prod',riw:'hist',lap:'rep',pgl:'exp',cus:'menu',mem:'set',set:'set',multi:'set'};
function mkOut(){Auth.logout();toast('Keluar dari akun kasir');go('dash')}
function multi(){
  const open=()=>{location.href='/multi-kasir'};
  let seen=false;try{seen=sessionStorage.getItem('mz_mk_info')==='1'}catch(e){}
  if(seen)return open();
  const m=modal(`<h3>Fitur Multi-Kasir</h3><p>Di situs demo ini, Multi-Kasir hanya untuk melihat tampilan dan menu. Untuk tambah kasir, kirim undangan, dan login kasir dari perangkat lain secara penuh dan lancar, gunakan situs resmi mozaic-ai-mm.com.</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b p" type="button" id="mkok">Mengerti, lanjutkan</button></div>`);
  m.querySelector('#mkok').onclick=()=>{try{sessionStorage.setItem('mz_mk_info','1')}catch(e){}m.remove();open()};
}
function go(v){const c=mkSess(),ok=k=>!c||(k!='multi'&&c.perms&&c.perms[NPERM[k]]),vis=NAV.filter(n=>ok(n[0]));
const bn=c?`<div class="mkb"><small>Login kasir</small><b>${esc(c.username)}</b><button type="button" onclick="mkOut()">Keluar</button></div>`:'';
if(!vis.length){V=v;$('#nav').innerHTML=bn;$('#v').innerHTML='<div class="card empty">Akun ini belum punya hak akses ke menu mana pun. Minta admin mengatur hak akses, atau keluar dulu.</div>';return}
if(!ok(v)){toast('Anda tidak punya hak akses ke menu ini','bad');v=vis[0][0]}
V=v;$('#nav').innerHTML=NAV.filter(n=>ok(n[0])).map(n=>`<button class="nv ${n[0]==(v=='multi'?'set':v)?'on':''}" onclick="go('${n[0]}')">${n[1]}</button>`).join('')+bn;({dash,pos,prod,stok,riw,lap,pgl,cus,mem,set,multi})[v]()}
function form(title,fs,onSave,extra=''){const m=document.createElement('div');m.className='ov';
m.innerHTML=`<form class="md"><h3>${title}</h3>${extra}${fs.map(f=>`<label>${f.l}${f.t=='select'?`<select name="${f.k}">${f.o.map(o=>`<option ${o==f.v?'selected':''}>${esc(o)}</option>`).join('')}</select>`:f.t=='area'?`<textarea name="${f.k}">${esc(f.v)}</textarea>`:`<input name="${f.k}" type="${f.t||'text'}" value="${esc(f.v)}" ${f.r?'required':''} ${f.t=='number'?'step="any" min="0"':''} ${f.l=='Kategori'?'list="cats"':''}>`}</label>`).join('')}<datalist id="cats">${[...new Set(S.prod.map(p=>p.kat).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist><div class="row"><button type="button" class="b" onclick="this.closest('.ov').remove()">Batal</button><button class="b p">Simpan</button></div></form>`;
m.querySelector('form').onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));const er=onSave(o);if(er)toast(er,'bad');else m.remove()};document.body.append(m);const bi=m.querySelector('[name=bar]');if(bi){const w=document.createElement('span');w.className='bc';bi.replaceWith(w);w.append(bi);const b=document.createElement('button');b.type='button';b.className='b p';b.textContent='Scan';b.onclick=()=>scanFill(bi);w.append(b)}}
function modal(html){const m=document.createElement('div');m.className='ov';m.innerHTML=`<div class="md">${html}</div>`;m.onclick=e=>{if(e.target==m)m.remove()};document.body.append(m);return m}
