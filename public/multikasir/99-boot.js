/* Penjaga: kasir yang sedang login tidak boleh mengelola Multi-Kasir (sama seperti aplikasi asli). */
(function(){const c=S.session&&S.cashiers.find(x=>x.id===S.session.id&&x.status==="on");if(c){location.replace(MK_CONFIG.kasirUrl);window.__mkStop=true}})();
if(!window.__mkStop){
(function(){try{let m=(location.hash||"").match(/kasir=([0-9a-f]{32})/);if(!m){try{const pv=JSON.parse(localStorage.getItem("mz_ks_inv")||"null");if(pv&&pv.t&&Date.now()-pv.at<864e5)m=[0,pv.t]}catch(e){}}if(!m)return;tab="test";const i=S.invites.find(x=>x.token===m[1]);
if(!i)view={ok:false,msg:"Link undangan ini tidak dikenal di browser ini. Buka link di perangkat dan browser tempat Kasir Mozaic diatur, atau minta admin membuat link baru."};
else{const st=invSt(i);view=st[0]==="Aktif"?{ok:true,msg:"Undangan valid. Silakan login dengan akun yang dibuat admin.",inv:i.id}:{ok:false,msg:"Link tidak dapat dipakai: "+st[0]}}
try{localStorage.removeItem("mz_ks_inv")}catch(e){}try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}}catch(e){}})();
render();
/* Sinkron antar tab: kalau tab lain mengubah data, ambil versi terbaru supaya tidak memakai data usang. */
window.addEventListener("storage",e=>{
  if(e.key!==MK_CONFIG.storageKey)return;
  reloadS();
  const a=document.activeElement;
  if(document.querySelector(".ov")||(a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)))return; // jangan ganggu yang sedang mengetik
  render();
});
}
