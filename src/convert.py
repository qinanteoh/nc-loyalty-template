import re
s=open('/home/claude/nc-loyalty.html').read()
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(a[:80],c); s=s.replace(a,b)
def cut(start,end,repl=''):
    global s
    i=s.index(start); j=s.index(end,i)
    s=s[:i]+repl+s[j:]

# ---- page shell ----
R('<meta name="claude:viewport-fit-sides" content="cover">\n','')
head='''<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#7A1E3A">
<meta name="description" content="Vita Wellness 143 · NC Loyalty Program 会员积分与打卡">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%237A1E3A'/%3E%3Cpath d='M16 46L32 18l16 28M23 34h18' stroke='%23FFF7F2' stroke-width='5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
'''
s=head+s
R('<div class="app" id="app">','</head>\n<body>\n<div class="app" id="app">')
s=s.rstrip()+'\n</body>\n</html>\n'

# ---- remove demo data ----
cut('/* ---------- demo data','/* ---------- store ---------- */')

# ---- store layer ----
cut('/* ---------- store ---------- */','/* ---------- local prefs ---------- */','''/* ---------- store (Cloudflare API) ---------- */
const S={rewards:[],tasks:[],members:[],requests:[],ledger:[],cards:[],checkins:[],settings:{}};
let live=true, isAdmin=false, loaded=false;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
let token=ls.get('vw_token'), adminToken=ls.get('vw_admin');
async function api(path,body){
  const h={'content-type':'application/json'}; if(token) h['x-token']=token; if(adminToken) h['x-admin']=adminToken;
  let r; try{ r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined}); }catch(e){ throw new Error('网络不稳定，请再试一次'); }
  const j=await r.json().catch(()=>({error:'系统暂时没有回应，请稍后再试'}));
  if(!r.ok||j.error){ const e=new Error(j.error||'请稍后再试'); e.code=j.code; throw e; }
  return j;
}
async function refresh(){
  const j=await api('data');
  Object.assign(S,{members:[],requests:[],ledger:[],cards:[],checkins:[]},j.data);
  isAdmin=!!j.admin; if(!isAdmin&&adminToken){ adminToken=null; ls.set('vw_admin',null); }
  if(token&&!j.me){ token=null; ls.set('vw_token',null); }
  myPhone=j.me||null; loaded=true; render();
}
async function put(col,id,data){ id=id||uid(); await api('admin/put',{col,id,data}); return id; }
async function patch(col,id,data){ await api('admin/patch',{col,id,data}); }
async function del(col,id){ await api('admin/del',{col,id}); }
async function putSettings(data){ await api('admin/settings',{data}); }

const imgSrc=o=>o&&o.photo?('/img/'+o.photo):null;
async function shrink(file,max=900){
  const url=URL.createObjectURL(file);
  try{ const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('读不到这张照片'));i.src=url;});
    const k=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
    const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.82);
  } finally { URL.revokeObjectURL(url); }
}
async function uploadPhoto(file){ const data=await shrink(file); const r=await api('admin/photo',{data}); return {photo:r.id,photoUrl:null}; }

''')
R("/* ---------- local prefs ---------- */\nconst ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};\n","/* ---------- local prefs ---------- */\n")
R("let myPhone=ls.get('nc_phone');","let myPhone=null, loginPhone='', loginStep='phone', loginName='';")

# ---- QR link uses own address ----
R("const ART_URL='https://claude.ai/artifact/MKpt5iBhtSNgP4kPfWrENc';","const ART_URL=location.origin+'/';")
R("let scanCode=null, scanResult=null;","let scanCode=null, scanResult=null, scanBad=false;")
R("function scanOk(){ return !!scanCode&&scanCode===qrCodeFor(today()); }","function scanOk(){ return !!scanCode&&!scanBad; }")

# ---- login screen (phone + 4-digit PIN) ----
a=s.index("  if(!m) return `<div class=\"sec-h\"><h2 style=\"font-family:var(--f-display);font-size:30px\">我的会员卡</h2></div>")
b=s.index("  const reqs=S.requests.filter",a)
s=s[:a]+"  if(!m) return loginView();\n"+s[b:]
R("function vMe(){","""function loginView(){
  const pinField=(id,label)=>`<div class="field"><label for="${id}">${label}</label><input class="inp num pin" id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••"></div>`;
  let body;
  if(loginStep==='pin') body=`<form id="pinForm"><p style="margin:0 0 12px">${esc(loginName)}，欢迎回来</p>${pinField('pin1','输入你的 4 位数密码')}
      <button class="btn block" type="submit">登入</button></form>
      <p class="sub" style="margin-top:12px">忘记密码？请联系教练帮你重设。</p>
      <button class="link" data-act="loginBack" style="margin-top:6px">换一个号码</button>`;
  else if(loginStep==='setpin') body=`<form id="setPinForm"><p style="margin:0 0 12px">${esc(loginName)}，第一次登入请设定你自己的 4 位数密码。</p>
      ${pinField('pin1','设定 4 位数密码')}${pinField('pin2','再输入一次')}
      <button class="btn block" type="submit">设定密码并登入</button></form>
      <button class="link" data-act="loginBack" style="margin-top:12px">换一个号码</button>`;
  else body=`<form id="loginForm"><div class="field"><label for="ph">手机号码 Phone number</label><input class="inp" id="ph" inputmode="tel" autocomplete="tel" placeholder="例如 0123456789" value="${esc(loginPhone)}"></div>
      <button class="btn block" type="submit">下一步</button></form>`;
  return `<div class="sec-h"><h2 style="font-family:var(--f-display);font-size:30px">会员登入</h2></div><div class="card">${body}</div>`;
}
function vMe(){""")
R("""  <div class="sec"><button class="btn ghost block" data-act="logout">切换会员</button></div>`;""","""  <div class="sec"><button class="btn ghost block" data-act="logout">登出</button></div>`;""")
R('.pts small{','.pin{font-size:28px;letter-spacing:.5em;text-align:center}\n.pts small{')

# ---- scan view / auto check-in via API ----
R("""  if(!scanOk()) return `<div class="scan-ok scan-bad">""","""  if(!scanOk()) return `<div class="scan-ok scan-bad">""")
R("""  if(!m) return `<div class="scan-ok"><h2 style="font-family:var(--f-display);font-size:30px">到店打卡</h2><p class="sub">先输入你的手机号码</p></div>`+vMe();""",
"""  if(!m) return `<div class="scan-ok"><h2 style="font-family:var(--f-display);font-size:30px">到店打卡</h2><p class="sub">先登入你的会员账号</p></div>`+loginView();""")
a=s.index("async function autoScanCheckin(){"); b=s.index("function readHash()",a)
s=s[:a]+"""let scanBusy=false;
async function doCheckin(c,force){
  const r=await api('checkin',{cardId:c.id,code:scanCode,force:!!force});
  if(r.recent) return {recent:true,msg:`刚刚已经打卡成功了，不用重复扫码。${c.name} 还剩 ${r.left} 次。`};
  return {ok:true,msg:`打卡成功！每日消费 +${r.points} 分。${c.name} 还剩 ${r.left} 次。`};
}
async function autoScanCheckin(){
  const m=me(); if(view!=='scan'||!scanOk()||!m||scanResult||scanBusy) return;
  const cs=cardsOf(m.phone).filter(c=>{const k=cardInfo(c);return k.status==='active'&&!k.notStarted;});
  if(cs.length!==1) return;
  scanBusy=true; scanResult='正在打卡…'; render();
  try{ const r=await doCheckin(cs[0],false); scanResult=r.msg; await refresh(); }
  catch(e){ scanResult=null; if(e.code==='bad_qr') scanBad=true; else toast(e.message); render(); }
  finally{ scanBusy=false; }
}
"""+s[b:]
R("""<h2 style="font-family:var(--f-display);font-size:30px">${scanResult.startsWith('刚刚')?'已经打过卡':'打卡成功'}</h2>""","""<h2 style="font-family:var(--f-display);font-size:30px">${scanResult.startsWith('刚刚')?'已经打过卡':scanResult.startsWith('正在')?'正在打卡…':'打卡成功'}</h2>""")
R("function readHash(){ const mt=(location.hash||'').match(/^#checkin-([a-z0-9]+)$/); if(mt){ scanCode=mt[1]; scanResult=null; view='scan'; } }",
  "function readHash(){ const mt=(location.hash||'').match(/^#checkin-([a-z0-9]+)$/); if(mt){ scanCode=mt[1]; scanResult=null; scanBad=false; view='scan'; } }")

# ---- admin header text ----
R("""<span class="sub">只有你和编辑者看得到</span></div>""","""<button class="link" data-act="adminLogout">退出管理</button></div>""")

# ---- top bar ----
R("""${live?'':'<span class="demo">示范模式</span>'}</header>`;""","""${isAdmin?'<span class="demo">管理员</span>':''}</header>`;""")
R("  if(view==='admin'&&!isAdmin) view='home';","  if(!loaded) return;\n  if(view==='admin'&&!isAdmin) view='home';")

# ---- home: shop login link at bottom ----
R("""    <div class="list">${activeTasks().slice(0,3).map(taskRow).join('')||'<div class="empty">还没有赚分任务。</div>'}</div></div>`;""",
"""    <div class="list">${activeTasks().slice(0,3).map(taskRow).join('')||'<div class="empty">还没有赚分任务。</div>'}</div></div>
  ${isAdmin?'':'<div class="sec" style="text-align:center"><button class="link sub" data-act="adminLogin">店家登入</button></div>'}`;""")

# ---- member form: reset PIN ----
R("""   <div class="field"><label for="m_t">会员等级</label>""","""   ${m.id?`<div class="field"><label>登入密码</label><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="sub">${m.hasPin?'会员已经设定密码':'会员还没设定密码（第一次登入时自己设定）'}</span>${m.hasPin?`<button type="button" class="btn sm ghost" data-act="resetPin" data-id="${esc(m.id)}">重设密码</button>`:''}</div></div>`:''}
   <div class="field"><label for="m_t">会员等级</label>""")

# ---- actions ----
R("async function run(fn,ok){ try{ await fn(); if(ok) toast(ok); }catch(e){ toast(e&&e.code==='not_granted'?'你没有权限执行这个操作':'没有成功：'+(e.message||'请稍后再试')); } }",
  "async function run(fn,ok){ try{ await fn(); if(ok) toast(ok); try{ await refresh(); }catch(_){} }catch(e){ if(e.code==='no_admin'){ adminToken=null; ls.set('vw_admin',null); isAdmin=false; } toast('没有成功：'+(e.message||'请稍后再试')); try{ await refresh(); }catch(_){} } }")
R("""async function adjust(phone,delta,reason){
  const m=S.members.find(x=>x.phone===phone); if(!m) throw new Error('找不到会员');
  await patch('members',m.id,{points:(+m.points||0)+delta});
  await put('ledger',null,{phone,delta,reason,ts:Date.now()});
}""","""async function adjust(phone,delta,reason){ await api('admin/adjust',{phone,delta,reason}); }""")
R("  if(a==='logout'){ myPhone=null; ls.set('nc_phone',null); render(); return; }",
"""  if(a==='logout'){ try{ await api('logout',{}); }catch(_){} token=null; ls.set('vw_token',null); myPhone=null; loginStep='phone'; await refresh().catch(()=>render()); return; }
  if(a==='loginBack'){ loginStep='phone'; render(); return; }
  if(a==='adminLogin'){ openSheet(`<h3>店家登入</h3><form id="adminForm"><div class="field"><label for="apw">管理员密码</label><input class="inp" id="apw" type="password" autocomplete="current-password"></div><button class="btn block" type="submit">登入管理后台</button></form>`); setTimeout(()=>document.getElementById('apw')?.focus(),50); return; }
  if(a==='adminLogout'){ try{ await api('admin/logout',{}); }catch(_){} adminToken=null; ls.set('vw_admin',null); isAdmin=false; view='home'; await refresh().catch(()=>render()); return; }""")
R("""    b.disabled=true; await run(()=>put('requests',null,{type:'redeem',phone:m.phone,name:m.name,rewardId:r.id,title:r.name,points:r.points,status:'pending',ts:Date.now()}),'兑换申请已提交，等待教练确认'); closeSheet(); return; }""",
  """    b.disabled=true; closeSheet(); await run(()=>api('request',{type:'redeem',rewardId:r.id}),'兑换申请已提交，等待教练确认'); return; }""")
R("""    await run(()=>put('requests',null,{type:'earn',phone:m.phone,name:m.name,taskId:t.id,title:t.name+(t.en?' '+t.en:''),points:t.points,note:document.getElementById('cn').value.trim(),status:'pending',ts:Date.now()}),'申请已提交，等待教练审核'); closeSheet(); return; }""",
  """    const note=document.getElementById('cn').value.trim(); closeSheet(); await run(()=>api('request',{type:'earn',taskId:t.id,note}),'申请已提交，等待教练审核'); return; }""")
a=s.index("  if(a==='checkin'){"); b=s.index("  if(a==='renew'){",a)
s=s[:a]+"""  if(a==='checkin'){ const c=S.cards.find(x=>x.id===id), m=me(); if(!c||!m||c.phone!==m.phone) return; const k=cardInfo(c); if(k.status!=='active'||k.notStarted) return;
    if(qrMode()!=='off'&&!(view==='scan'&&scanOk())) return toast('请扫描店内的二维码打卡');
    if(k.recent&&!confirmTwice('ck'+id,b)){ b.textContent='刚刚已打卡成功，再按一次才会再扣 1 次'; return; }
    b.disabled=true;
    try{ const r=await doCheckin(c,k.recent); toast(r.msg); if(view==='scan') scanResult=r.msg; }
    catch(e){ if(e.code==='bad_qr'){ scanBad=true; } toast(e.message); }
    await refresh().catch(()=>render()); return; }
"""+s[b:]
R("""    b.disabled=true; await run(()=>put('requests',null,{type:'renew',phone:m.phone,name:m.name,title:t.n,cardName:t.n,total:t.total,points:0,status:'pending',ts:Date.now()}),'续卡申请已提交，等待教练确认'); closeSheet(); return; }""",
  """    b.disabled=true; closeSheet(); await run(()=>api('request',{type:'renew',cardName:t.n,total:t.total}),'续卡申请已提交，等待教练确认'); return; }""")
R("""  if(a==='staffCheckin'){ const c=S.cards.find(x=>x.id===id); if(!c) return; b.disabled=true; await run(()=>put('checkins',ckId(c),{cardId:c.id,phone:c.phone,date:today(),ts:Date.now(),by:'staff',points:ckPts(c.phone)}),`已帮会员打卡，+${ckPts(c.phone)} 分`); return; }""",
  """  if(a==='staffCheckin'){ const c=S.cards.find(x=>x.id===id); if(!c) return; b.disabled=true; await run(()=>api('admin/checkin',{cardId:c.id}),`已帮会员打卡，+${ckPts(c.phone)} 分`); return; }
  if(a==='resetPin'){ const m=S.members.find(x=>x.id===id); if(!m) return; if(!confirmTwice(a+id,b)){ b.textContent='再按一次确认重设'; return; } closeSheet(); await run(()=>api('admin/resetpin',{phone:m.phone}),'密码已重设，会员下次登入时可以设定新密码'); return; }""")
a=s.index("  if(a==='approve'){"); b=s.index("  if(a==='reject'){",a)
s=s[:a]+"""  if(a==='approve'){ const r=S.requests.find(x=>x.id===id); if(!r) return; b.disabled=true;
    await run(()=>api('admin/approve',{id:r.id}),r.type==='renew'?'已通过，新卡已开通':'已通过'); return; }
"""+s[b:]

# ---- submit handlers ----
R("""  if(f.id==='loginForm'){ myPhone=g('ph').replace(/\\D/g,''); ls.set('nc_phone',myPhone); render(); if(me()) toast('欢迎回来，'+me().name); return; }""",
"""  if(f.id==='loginForm'){ loginPhone=g('ph').replace(/\\D/g,''); if(!loginPhone) return toast('请输入手机号码');
    try{ const r=await api('login/check',{phone:loginPhone}); if(!r.exists) return toast('找不到这个号码的会员，请联系教练帮你开通'); loginName=r.name; loginStep=r.hasPin?'pin':'setpin'; render(); setTimeout(()=>document.getElementById('pin1')?.focus(),50); }
    catch(err){ toast(err.message); } return; }
  if(f.id==='pinForm'||f.id==='setPinForm'){ const p1=g('pin1'); if(!/^\\d{4}$/.test(p1)) return toast('密码要是 4 个数字');
    if(f.id==='setPinForm'&&p1!==g('pin2')) return toast('两次输入的密码不一样');
    try{ const r=await api('login',{phone:loginPhone,pin:p1,setPin:f.id==='setPinForm'}); token=r.token; ls.set('vw_token',token); loginStep='phone'; await refresh(); toast('欢迎，'+r.name); }
    catch(err){ toast(err.message); if(err.code==='need_pin'){ loginStep='setpin'; render(); } } return; }
  if(f.id==='adminForm'){ try{ const r=await api('admin/login',{password:document.getElementById('apw').value}); adminToken=r.token; ls.set('vw_admin',adminToken); closeSheet(); view='admin'; await refresh(); toast('已登入管理后台'); }catch(err){ toast(err.message); } return; }""")
R("""    await run(()=>put('members',old?old.id:phone,{name:g('m_n'),phone,tier:g('m_t'),points:old?+old.points||0:0,joined:old?.joined||dt(Date.now())}),'会员已保存'); closeSheet(); return; }""",
  """    closeSheet(); await run(()=>old?patch('members',old.id,{name:g('m_n'),tier:g('m_t')}):put('members',phone,{name:g('m_n'),phone,tier:g('m_t'),points:0,joined:dt(Date.now())}),'会员已保存'); return; }""")
R("""    await run(()=>put('rewards',id,data),'礼物已保存'); closeSheet(); return; }""","""    closeSheet(); await run(()=>put('rewards',id,data),'礼物已保存'); return; }""")
R("""    await run(()=>put('tasks',id,{name:g('t_n'),en:g('t_en'),points:+g('t_p')||0,icon:g('t_i'),note:g('t_no'),promo:g('t_pr')==='1',active:g('t_a')==='1',order:old.order??Date.now()}),'任务已保存'); closeSheet(); return; }""",
  """    closeSheet(); await run(()=>put('tasks',id,{...old,name:g('t_n'),en:g('t_en'),points:+g('t_p')||0,icon:g('t_i'),note:g('t_no'),promo:g('t_pr')==='1',active:g('t_a')==='1',order:old.order??Date.now()}),'任务已保存'); return; }""")
R("""    await run(()=>adjust(m.phone,v,g('p_r')||(v>0?'教练加分':'教练扣分')),v>0?`已加 ${v} 分`:`已扣 ${-v} 分`); closeSheet(); return; }""",
  """    const reason=g('p_r')||(v>0?'教练加分':'教练扣分'); closeSheet(); await run(()=>adjust(m.phone,v,reason),v>0?`已加 ${v} 分`:`已扣 ${-v} 分`); return; }""")

# ---- QR poster: normal download ----
a=s.index("  const blob=await new Promise(r=>c.toBlob(r,'image/png'));"); b=s.index("}\n",s.index("catch(e){ if(e&&e.code!=='declined')",a))
b=b+2
s=s[:a]+"""  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  const u=URL.createObjectURL(blob); const lnk=document.createElement('a'); lnk.href=u; lnk.download='Vita143-NCP打卡二维码'+(qrMode()==='daily'?'-'+today():'')+'.png';
  document.body.appendChild(lnk); lnk.click(); lnk.remove(); setTimeout(()=>URL.revokeObjectURL(u),5000); toast('二维码海报已下载');
"""+s[b:]
R("let downloads=null;\n","")

# ---- boot ----
a=s.index("/* ---------- boot ---------- */"); b=s.index("</script>",a)
s=s[:a]+"""/* ---------- boot ---------- */
readHash(); window.addEventListener('hashchange',()=>{readHash(); render();});
async function boot(){
  try{ await refresh(); }
  catch(e){ document.getElementById('app').innerHTML=`<div class="load"><div style="font-family:var(--f-display);font-size:26px;color:var(--wine)">Vita Wellness 143</div><div>${esc(e.message)}</div><button class="btn" onclick="boot()">再试一次</button></div>`; }
}
boot();
setInterval(()=>{ if(document.visibilityState==='visible'&&!document.getElementById('layer').innerHTML&&!document.activeElement?.matches('input,textarea,select')) refresh().catch(()=>{}); },30000);
"""+s[b:]
open('/home/claude/cf/src/app.html','w').write(s)
print('ok', len(s))
