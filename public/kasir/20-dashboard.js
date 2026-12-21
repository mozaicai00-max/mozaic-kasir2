/* ===== DASHBOARD ===== */
function dash(){const ok=S.tx.filter(t=>t.st=='Lunas'),td=dk(Date.now()),tt=ok.filter(t=>dk(t.at)==td);
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),gross=t=>sum(t.items,i=>i.jual*i.qty-i.d),cost=t=>sum(t.items,i=>i.modal*i.qty);
const om=sum(tt,t=>t.sub-t.disc),mod=sum(tt,cost),pe=sum(S.exp.filter(e=>e.d==td),e=>+e.nom),sold={};ok.forEach(t=>t.items.forEach(i=>sold[i.nama]=(sold[i.nama]||0)+i.qty));
const top=Object.entries(sold).sort((a,b)=>b[1]-a[1]).slice(0,5),low=S.prod.filter(p=>p.aktif&&p.stok>0&&p.stok<=p.min),out=S.prod.filter(p=>p.aktif&&p.stok<=0);
const days=[...Array(7)].map((_,i)=>{const d=dk(Date.now()-(6-i)*864e5);return[d.slice(5),sum(ok.filter(t=>dk(t.at)==d),t=>t.total)]}),mx=Math.max(1,...days.map(d=>d[1]));
const pm={};tt.forEach(t=>pm[t.pm]=(pm[t.pm]||0)+t.total);
$('#v').innerHTML=`<h2>Dashboard Kasir</h2><div class="grid g4">
<div class="card"><span class="mt">Omzet hari ini</span><div class="big">${rp(om)}</div></div>
<div class="card"><span class="mt">Transaksi hari ini</span><div class="big">${tt.length}</div></div>
<div class="card"><span class="mt">Produk terjual hari ini</span><div class="big">${sum(tt,t=>sum(t.items,i=>i.qty))}</div></div>
<div class="card"><span class="mt">Modal (HPP) hari ini</span><div class="big">${rp(mod)}</div></div>
<div class="card"><span class="mt">Laba kotor hari ini</span><div class="big">${rp(om-mod)}</div></div>
<div class="card"><span class="mt">Pengeluaran hari ini</span><div class="big">${rp(pe)}</div></div>
<div class="card"><span class="mt">Laba bersih hari ini</span><div class="big ${om-mod-pe<0?'bad':''}">${rp(om-mod-pe)}</div></div></div>
<div class="grid g2" style="margin-top:12px"><div class="card"><h3>Omzet 7 hari terakhir</h3><div class="hist">${days.map(d=>`<div><i style="height:${d[1]/mx*100}px"></i>${d[0]}</div>`).join('')}</div></div>
<div class="card"><h3>Metode pembayaran hari ini</h3>${Object.keys(pm).length?Object.entries(pm).map(([k,v])=>`<div class="tot"><span>${k}</span><b>${rp(v)}</b></div>`).join(''):'<div class="empty">Belum ada pembayaran hari ini.</div>'}</div>
<div class="card"><h3>Produk terlaris</h3>${top.length?top.map(t=>`<div class="tot"><span>${esc(t[0])}</span><b>${t[1]} terjual</b></div>`).join(''):'<div class="empty">Belum ada penjualan.</div>'}</div>
<div class="card"><h3>Peringatan stok</h3>${low.concat(out).length?out.map(p=>`<div class="tot bad"><span>${esc(p.nama)}</span><b>Habis</b></div>`).join('')+low.map(p=>`<div class="tot wn"><span>${esc(p.nama)}</span><b>Sisa ${p.stok}</b></div>`).join(''):'<div class="empty">Semua stok aman.</div>'}</div></div>`}
