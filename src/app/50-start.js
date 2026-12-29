/* ---------- boot ---------- */
document.documentElement.lang=LANG; trWatch();
// Old "#admin" links and bookmarks open the staff app.
if(!STAFF_APP&&location.hash==='#admin') location.replace('/admin');
readHash(); window.addEventListener('hashchange',()=>{ if(!STAFF_APP&&location.hash==='#admin'){ location.replace('/admin'); return; } readHash(); render(); });
async function boot(){
  try{ await refresh();
    if(location.hash==='#notices'){ try{history.replaceState(null,'',location.pathname+location.search)}catch(_){} openNotices(); } }
  catch(e){ document.getElementById('app').innerHTML=`<div class="load"><div style="font-family:var(--f-display);font-size:26px;color:var(--wine)">${nt(brand().name)}</div><div>${esc(e.message)}</div><button class="btn" onclick="boot()">再试一次</button></div>`; }
}
if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message',e=>{ if(e.data&&e.data.type==='open-notices') refresh().then(openNotices).catch(()=>{}); if(e.data&&e.data.type==='open-admin'){ if(!STAFF_APP){ location.href='/admin'; return; } refresh().then(()=>{ if(isAdmin){ view='admin'; adminTab='requests'; memberOpen=null; render(); } }).catch(()=>{}); } });
boot();
setInterval(()=>{ if(document.visibilityState==='visible'&&!document.getElementById('layer').innerHTML&&!document.activeElement?.matches('input,textarea,select')) refresh().catch(()=>{}); },30000);
