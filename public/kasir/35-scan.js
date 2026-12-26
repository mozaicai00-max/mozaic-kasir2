/* ===== SCAN BARCODE ===== */
function chips(){const cs=[...new Set(S.prod.map(p=>p.kat).filter(Boolean))];$('#chips').innerHTML=['',...cs].map(c=>`<button class="chip ${c==cf.cat?'on':''}" data-c="${esc(c)}" onclick="cf.cat=this.dataset.c;chips();grid()">${c?esc(c):'Semua'}</button>`).join('')}
let _ac=null;function _ctx(){try{_ac=_ac||new(window.AudioContext||window.webkitAudioContext)();if(_ac.state==='suspended')_ac.resume();return _ac}catch(e){return null}}
['click','keydown','touchstart','pointerdown'].forEach(ev=>addEventListener(ev,_ctx,{passive:true}));
function beep(ok){const a=_ctx();if(!a)return;const t=a.currentTime,seq=ok?[[1568,0],[2093,.14]]:[[220,0],[180,.22]];seq.forEach(x=>{const o=a.createOscillator(),g=a.createGain(),d=x[1],L=ok?.12:.2;o.type=ok?'square':'sawtooth';o.frequency.value=x[0];g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.6,t+d+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d+L);o.connect(g);g.connect(a.destination);o.start(t+d);o.stop(t+d+L+.02)});try{navigator.vibrate&&navigator.vibrate(ok?60:[80,40,80])}catch(e){}}
function scanner(cb){const m=document.createElement('div');m.className='ov scn';
m.innerHTML=`<div class="sc"><div class="sh"><button class="b" id="sx" aria-label="Kembali">←</button><b>Scan Barcode / QRcode</b><button class="b" id="st" hidden>Senter</button></div><div class="tip">${cb?'Arahkan kamera ke barcode pada kemasan produk. Kodenya langsung diisikan ke formulir.':'Arahkan kamera ke barcode barang. Barang yang dikenali langsung masuk keranjang; scan lagi untuk menambah jumlah.'}</div><div class="vw"><video id="sv" playsinline muted></video><div class="fr"></div><div class="ln2"></div></div><div id="ss" class="mt" style="padding:8px;text-align:center">Menyalakan kamera…</div><div class="row" style="padding:0 10px 10px;justify-content:stretch"><input id="sm" placeholder="Atau ketik barcode / SKU" style="flex:1"><button class="b" id="sa">Tambah</button><button class="b p" id="sd">Selesai</button></div></div>`;document.body.append(m);
const q=s=>m.querySelector(s),v=q('#sv'),st=q('#ss');let stream,run=true,last='',lt=0,rd;
const stop=()=>{run=false;try{rd&&rd.reset()}catch(e){}if(stream)stream.getTracks().forEach(t=>t.stop());m.remove()};
q('#sx').onclick=q('#sd').onclick=stop;
const msg=(t,k)=>{st.textContent=t;st.className=k||'mt'};
const hit=(code,force)=>{code=String(code||'').trim();if(!code)return;const now=Date.now();if(!force&&code==last&&now-lt<2500)return;last=code;lt=now;if(cb){beep(true);stop();cb(code);return}
const p=S.prod.find(p=>p.aktif&&(p.bar==code||p.sku==code));if(!p){const mm=memFind(code);if(mm){memApply(code);return msg('Member: '+mm.nama,'ok')}beep(false);return msg(`Barcode ${code} tidak ditemukan di produk atau member`,'bad')}
if(((cart.find(l=>l.id==p.id)||{}).qty||0)+1>p.stok){beep(false);return msg(`Stok ${p.nama} hanya ${p.stok}`,'bad')}
add(p.id);beep(true);msg(`${p.nama} masuk keranjang`,'ok')};
q('#sa').onclick=()=>{hit(q('#sm').value,true);q('#sm').value=''};q('#sm').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();q('#sa').onclick()}};
(async()=>{try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Browser ini tidak mendukung kamera');
stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});if(!run){stream.getTracks().forEach(t=>t.stop());return}
v.srcObject=stream;await v.play();const tr=stream.getVideoTracks()[0],cp=(tr.getCapabilities&&tr.getCapabilities())||{};
if(cp.torch){const b=q('#st');b.hidden=false;let on=false;b.onclick=()=>{on=!on;tr.applyConstraints({advanced:[{torch:on}]})}}
if('BarcodeDetector'in window){const det=new BarcodeDetector();msg('Kamera aktif. Arahkan ke barcode.');
const tick=async()=>{if(!run)return;try{if(v.readyState>=2){const r=await det.detect(v);if(r.length)hit(r[0].rawValue)}}catch(e){}setTimeout(tick,150)};tick()}
else{msg('Memuat pemindai cadangan…');await new Promise((ok,no)=>{if(window.ZXing)return ok();const s=document.createElement('script');s.src='/vendor/zxing.min.js';s.onload=ok;s.onerror=()=>no(new Error('Pemindai cadangan butuh internet'));document.head.append(s)});
rd=new ZXing.BrowserMultiFormatReader();rd.decodeFromStream(stream,v,res=>{if(res)hit(res.getText())});msg('Kamera aktif. Arahkan ke barcode.')}
}catch(e){msg((e&&e.message||'Kamera gagal dibuka')+'. Izinkan akses kamera, atau ketik barcode di bawah.','bad')}})()}

function scanFill(inp){scanner(code=>{inp.value=code;const f=inp.form,o=S.prod.find(p=>p.bar==code&&p.id!=window._pid);toast(o?`Barcode ini sudah dipakai: ${o.nama}`:'Barcode terisi: '+code,o?'bad':'ok');const nm=f.querySelector('[name=nama]');(nm.value?f.querySelector('[name=modal]'):nm).focus()})}
