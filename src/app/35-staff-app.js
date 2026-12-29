/* ---------- staff app (/admin) ----------
   Store managers and operators open /admin (its own home-screen icon). It shows only the sign-in page,
   then a menu of big buttons instead of a row of tabs. Members open / and never see any of this. */
const MENU_ITEMS={
  requests:['check','审核','核准新会员、兑换、赚分、续卡'],
  members:['people','会员','名字列表、开卡、帮他打卡'],
  report:['cal','打卡报告','今天谁来打卡，导出 PDF'],
  health:['pulse','健康','会员的健康检测表'],
  course:['book','课程','21 天课程读到第几天'],
  notify:['bell','通知','发公告给你的会员'],
  rewards:['gift','礼物','可以兑换的礼物'],
  tasks:['bolt','任务','赚分任务'],
  cards:['qr','卡种和打卡二维码','打卡方式、下载二维码海报'],
  home:['home','店的资料和注册链接','店名、Logo、地址、注册海报'],
  branch:['pin','分店和管理员','开分店、加店长和操作员'],
  chart:['user','店长图','所有分店和店长'],
  stats:['history','每日统计','每天打卡人数和趋势'],
};
const MENU_GROUPS=[['每天要做',['requests','members','report']],['会员服务',['health','course','notify']],['店的设定',['rewards','tasks','cards','home']],['分店',['branch','chart','stats']]];
const OPERATOR_HIDE=['notify','rewards','tasks','home'];
function adminMenu(pend){
  const ok=k=>!(isOperator()&&OPERATOR_HIDE.includes(k));
  return MENU_GROUPS.map(([g,keys])=>{ const ks=keys.filter(ok); if(!ks.length) return '';
    return `<div class="mgroup"><div class="mg-h">${g}</div><div class="mgrid">${ks.map(k=>{ const [i,l,d]=MENU_ITEMS[k];
      return `<button class="mtile" data-act="atab" data-v="${k}"><span class="ic">${ic(i,24)}</span><b>${l}</b><span class="sub">${d}</span>${k==='requests'&&pend?`<span class="dot">${pend>99?'99+':pend}</span>`:''}</button>`; }).join('')}</div></div>`; }).join('')
    +`<div class="sec" style="text-align:center"><span class="sub">把这一页「加入主画面」，以后从「NC Loyalty Admin」图标直接打开。</span></div>`;
}
function staffNav(){
  const pend=S.requests.filter(r=>r.status==='pending').length+pendMembers().length;
  const b=(k,i,l,n)=>`<button class="tab ${view==='admin'&&adminTab===k?'on':''}" data-act="atab" data-v="${k}">${ic(i,22)}${l}${n?`<span class="tdot">${n>99?'99+':n}</span>`:''}</button>`;
  return `<div class="tabs-in">${b('menu','home','目录')}${b('requests','check','审核',pend)}${b('members','people','会员')}${b('report','cal','打卡报告')}</div>`;
}
function staffBack(){
  if(view==='course') return `<button class="backbar" data-act="back">${ic('back',20)} 返回</button>`;
  if(adminTab==='menu') return '';
  if(adminTab==='members'&&memberOpen) return `<button class="backbar" data-act="memClose">${ic('back',20)} 会员列表</button>`;
  return `<button class="backbar" data-act="atab" data-v="menu">${ic('back',20)} 目录</button>`;
}
function staffLoginView(){
  return `<div class="scan-ok" style="margin-top:8px"><img class="logo" src="${logoUrl()}" alt="" width="72" height="72" style="width:72px;height:72px;border-radius:18px;margin:6px auto 10px;display:block">
    <h2 style="font-family:var(--f-display);font-size:28px">店长登入</h2>
    <p class="sub" style="margin:4px 0 0">用总店或上线给你的手机号码和密码登入。</p></div>
    <form id="adminForm" class="card"><div class="field"><label for="aph">手机号码</label><input class="inp" id="aph" inputmode="tel" autocomplete="username" placeholder="例如 0123456789"></div>
    <div class="field"><label for="apw">密码</label><input class="inp" id="apw" type="password" autocomplete="current-password"></div>
    <button class="btn block" type="submit">登入</button></form>
    <p class="sub" style="text-align:center;margin:14px 8px">这是店长专用的链接。顾客请用店里的会员链接或二维码。</p>`;
}

/* ---- member list: A–Z by name (Chinese names by pinyin), search, quick filters ---- */
const PY_COLL=(()=>{ try{ return new Intl.Collator('zh-Hans-u-co-pinyin'); }catch(e){ return new Intl.Collator('zh'); } })();
// First character of each pinyin letter, in pinyin order (no I, U, V in pinyin).
const PY_B='阿八嚓哒妸发旮哈讥咔垃妈拿噢妑七呥撒他哇夕丫帀', PY_L='ABCDEFGHJKLMNOPQRSTWXYZ';
function nameLetter(n){
  const c=String(n||'').trim().charAt(0); if(!c) return '#';
  if(/[a-z]/i.test(c)) return c.toUpperCase();
  if(!/[\u3400-\u9fff]/.test(c)) return '#';
  let L='#'; for(let i=0;i<PY_B.length;i++){ if(PY_COLL.compare(c,PY_B[i])>=0) L=PY_L[i]; else break; } return L;
}
const lastVisit=p=>{ const x=S.checkins.filter(c=>c.phone===p).sort((a,b)=>b.ts-a.ts)[0]; return x?x.ts:0; };
const activeCards=p=>cardsOf(p).filter(c=>cardInfo(c).status==='active');
const cardLow=c=>{ const k=cardInfo(c); return k.status==='active'&&((!k.unl&&k.left<=2)||(k.daysLeft!=null&&k.daysLeft<=3)); };
const MEMBER_FILTERS=[
  ['all','全部',()=>true],
  ['pending','待核准',m=>m.pending],
  ['low','卡快用完',m=>cardsOf(m.phone).some(cardLow)],
  ['away','7 天没来',m=>activeCards(m.phone).length&&Date.now()-lastVisit(m.phone)>7*864e5],
  ['nocard','还没开卡',m=>!cardsOf(m.phone).length&&!m.pending],
];
function cardShort(c,noName){ const k=cardInfo(c);
  return `${noName?'':(kindOf(c)==='daily'?'Daily Pass':cardLabel(c))+' '}<span>${k.unl?(k.daysLeft!=null?'剩 '+k.daysLeft+' 天':'不限次'):'剩 '+k.left+' 次'}</span>`; }
function memberList(){
  const f=MEMBER_FILTERS.find(x=>x[0]===memberFilter)||MEMBER_FILTERS[0];
  const all=S.members, list=all.filter(m=>qMatch(m.name,m.phone)&&f[2](m))
    .map(m=>({m,L:nameLetter(m.name)})).sort((a,b)=>(a.L==='#')-(b.L==='#')||a.L.localeCompare(b.L)||PY_COLL.compare(a.m.name||'',b.m.name||''));
  const letters=[...new Set(list.map(x=>x.L))];
  let rows='', cur=null;
  for(const {m,L} of list){
    if(L!==cur){ rows+=`<div class="lhead" id="L-${L==='#'?'other':L}">${L}</div>`; cur=L; }
    const ac=activeCards(m.phone), low=cardsOf(m.phone).some(cardLow);
    rows+=`<button class="arow mline" data-act="memOpen" data-id="${esc(m.id)}"><span class="ava-l">${esc((String(m.name||'?').trim().charAt(0)||'?').toUpperCase())}</span>
      <div class="tx"><b><span translate="no">${esc(m.name)}</span> <span class="tier ${esc(m.tier)}">${esc(m.tier)}</span>${m.pending?' <span class="badge pending">待核准</span>':''}${low?' <span class="badge rejected">卡快用完</span>':''}</b>
      <span>${esc(m.phone)} · <span class="num">${fmt(totalPts(m))}</span> pts${ac.length?' · '+ac.slice(0,2).map(c=>cardShort(c)).join('、'):cardsOf(m.phone).length?' · <span>卡已用完</span>':' · <span>还没开卡</span>'}</span></div><span class="chev">›</span></button>`;
  }
  const az=!qOf()&&list.length>8&&letters.length>1?`<nav class="azbar" aria-label="按字母跳">${letters.map(L=>`<button data-act="azJump" data-v="${L==='#'?'other':L}">${L}</button>`).join('')}</nav>`:'';
  return `<div style="display:flex;gap:8px;margin-bottom:10px"><div class="qbox" style="flex:1;margin:0">${ic('search',18)}<input class="inp" id="mq" type="search" enterkeyhint="search" autocomplete="off" placeholder="搜索名字或电话" value="${esc(memberQ)}"></div><button class="btn" data-act="editMember" aria-label="新增会员">${ic('plus',18)}</button></div>
    <div class="chips wrap" style="margin-bottom:10px">${MEMBER_FILTERS.map(([k,l,fn])=>`<button class="chip ${memberFilter===k?'on':''}" data-act="memFilter" data-v="${k}">${l} <span class="num">${all.filter(fn).length}</span></button>`).join('')}</div>
    <p class="sub" style="margin:0 2px 8px">${list.length} 位会员 · 按名字排（中文按拼音）</p>
    ${list.length?`<div class="mlist">${rows}</div>${az}`:(qOf()?noMatch():'<div class="empty">这里没有会员。</div>')}
    <div class="btnrow" style="justify-content:flex-start;margin-top:16px"><button class="btn sm ghost" data-act="exportPdf">导出 PDF 报表</button><button class="btn sm ghost" data-act="exportCsv">导出 Excel</button></div>`;
}

/* ---- one member's page ---- */
function memberPage(m){
  const t=tierInfo(m), cs=cardsOf(m.phone), ins=S.checkins.filter(x=>x.phone===m.phone).sort((a,b)=>b.ts-a.ts);
  const act=(a,i,l,extra='')=>`<button class="mtile sm" data-act="${a}" data-id="${esc(m.id)}" ${extra}><span class="ic">${ic(i,22)}</span><b>${l}</b></button>`;
  return `<div class="card mhead"><div style="display:flex;gap:12px;align-items:center"><span class="ava-l big">${esc((String(m.name||'?').trim().charAt(0)||'?').toUpperCase())}</span>
      <div style="flex:1;min-width:0"><b style="font-size:22px" translate="no">${esc(m.name)}</b>${m.pending?' <span class="badge pending">待核准</span>':''}<div class="sub">${esc(m.phone)} · 加入 ${esc(m.joined||'')}</div></div>
      <div style="text-align:right"><div class="num" style="font-size:28px;font-weight:800;color:var(--wine)">${fmt(totalPts(m))}</div><div class="sub">积分</div></div></div>
    ${m.pending?`<div class="btnrow" style="margin-top:12px"><button class="btn sm danger" data-act="rejectMember" data-id="${esc(m.id)}">拒绝</button><button class="btn sm ok" data-act="approveMember" data-id="${esc(m.id)}">核准</button></div>`:''}</div>
  <div class="card"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:18px">会员等级</b><span class="tier ${esc(t.tier)}">${esc(t.tier)} · ${TIERS[t.tier]?.zh||''}</span></div>
    ${isOperator()||!VIEW.own?'':`<div class="field" style="margin:10px 0 6px"><label for="md_tier">改等级</label><select class="inp" id="md_tier" data-id="${esc(m.id)}"><option value="">自动（现在是 ${esc(t.auto)}）</option>${Object.keys(TIERS).map(k=>`<option value="${k}" ${m.tierOverride===k?'selected':''}>固定为 ${k} · ${TIERS[k].zh}</option>`).join('')}</select></div>`}
    <p class="sub" style="margin:0">以前买过的卡：10+1 卡 <b class="num">${+m.prior10||0}</b> 张、30 天卡 <b class="num">${+m.prior30||0}</b> 张 · 等级分 <b class="num">${t.score}</b>　<button class="link" data-act="editMember" data-id="${esc(m.id)}">修改</button></p></div>
  <div class="mgrid four">${act('ncp','ticket','开卡 / 帮他打卡')}${act('hsheet','pulse','健康表')}${act('addPts','coin','加 / 减分')}${act('editMember','user','编辑资料')}${act('memberMove','pin','换店')}<button class="mtile sm" data-act="wpOpen" data-id="${esc(m.phone)}"><span class="ic">${ic('leaf',22)}</span><b>减重计划</b></button></div>
  <div class="sec-h" style="margin-top:16px"><h2>他的卡</h2>${cs.length?`<button class="link" data-act="ncp" data-id="${esc(m.id)}">管理 →</button>`:''}</div>
  ${cs.length?`<div class="list">${cs.map(c=>{ const k=cardInfo(c); return `<button class="arow" data-act="ncp" data-id="${esc(m.id)}"><span class="ic">${ic('ticket',20)}</span><div class="tx"><b>${kindOf(c)==='daily'?'Daily Pass':cardLabel(c)}${c.migrated?' <span class="badge pending">旧卡转入</span>':''}</b><span>${cardShort(c,true)} · ${esc(c.start||'')} 开始</span></div>${k.status==='done'?'<span class="badge rejected">已用完</span>':k.status==='expired'?'<span class="badge rejected">已过期</span>':cardLow(c)?'<span class="badge rejected">快用完</span>':'<span class="badge approved">进行中</span>'}</button>`; }).join('')}</div>`:`<div class="empty">还没有卡。按上面「开卡 / 帮他打卡」开第一张卡。</div>`}
  <div class="sec-h" style="margin-top:16px"><h2>最近打卡</h2></div>
  ${ins.length?`<div class="card" style="padding:4px 14px">${ins.slice(0,5).map(x=>`<div class="hrow"><span>${esc(x.date)}</span><span class="sub">${x.by==='staff'?'店里帮打':'自己扫码'}${+x.points?' · +'+fmt(x.points):''}</span></div>`).join('')}</div>`:'<div class="empty">还没有打卡记录。</div>'}`;
}
// Hooks for the member page (called from render).
function staffHooks(){
  const mt=document.getElementById('md_tier');
  if(mt) mt.onchange=e=>{ const id=e.target.dataset.id, v=e.target.value||null; run(()=>patch('members',id,{tierOverride:v}),v?'等级已改为 '+v:'等级改回自动'); };
}

/* The staff app's home-screen icon = the shop's own logo + a dark "ADMIN" band.
   Made here in the browser (the server cannot draw pictures) the first time a manager opens the staff app
   after a logo is uploaded or changed, then kept with the shop's settings. */
let adminIconBusy=false;
async function ensureAdminIcon(){
  const st=S.settings||{};
  if(adminIconBusy||!STAFF_APP||!isAdmin||isOperator()||!VIEW.own||!st.logo||st.adminLogoOf===st.logo) return;
  adminIconBusy=true;
  try{ const data=await adminIconFrom('/img/'+encodeURIComponent(st.logo)); const r=await api('admin/photo',{data});
    await api('admin/settings',{data:{...S.settings,adminLogo:r.id,adminLogoOf:st.logo}}); S.settings={...S.settings,adminLogo:r.id,adminLogoOf:st.logo}; shopIcons(); }
  catch(e){ console.warn('admin icon',e); } finally{ adminIconBusy=false; }
}
async function adminIconFrom(src){
  const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>rej(new Error('logo')); i.src=src; });
  const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d');
  // The logo 384 px wide at the top (square crop); its left and right edge columns are stretched to the sides so they blend in.
  const s=Math.min(img.width,img.height), sx=(img.width-s)/2, sy=(img.height-s)/2, e=s/384;
  x.drawImage(img,sx,sy,e,s,0,0,64,384); x.drawImage(img,sx+s-e,sy,e,s,448,0,64,384); x.drawImage(img,sx,sy,s,s,64,0,384,384);
  x.fillStyle='#24141C'; x.fillRect(0,384,512,128);
  x.fillStyle='#F0C86E'; x.font='900 84px "Noto Sans SC", "Sora", Arial, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('ADMIN',256,450);
  return c.toDataURL('image/png');
}
