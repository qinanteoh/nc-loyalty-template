async function handleApi(req, env, path, ctx) {
  const s = new Store(env.DB); s.env = env; s.ctx = ctx; s.origin = new URL(req.url).origin;
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const who = await session(env, req);

  if (path === 'data') {
    const pub = { rewards: await s.all('rewards'), tasks: await s.all('tasks'), courseFree: COURSE_FREE };
    if (who.admin) {
      const me_ = await staffOf(s, who);
      if (!me_) return fail('这个管理员账号已经被删除了，请重新登入', 'no_admin', 401);
      const bc = await branchCtx(s), list = bc.list, stOf = bc.stOf, mine = subtree(list, me_.branch);
      const want = req.headers.get('x-branch'), vb = mine.includes(want) ? want : me_.branch;
      const settings = stOf(vb);
      const allMembers = await s.all('members');
      const data = { ...pub, settings };
      data.rewards = pub.rewards.filter(r => bOf(r) === bc.src(vb, 'rewards'));
      data.tasks = pub.tasks.filter(t => bOf(t) === bc.src(vb, 'tasks'));
      data.rules = rulesFor(bc, vb);
      data.members = allMembers.filter(m => bOf(m) === vb);
      const ph = new Set(data.members.map(m => m.id));
      for (const c of ['cards', 'checkins', 'requests', 'ledger']) data[c] = (await s.all(c)).filter(x => ph.has(x.phone));
      data.health = (await s.all('health')).filter(h => ph.has(h.id));
      const pins = new Set((await s.all('pins')).map(p => p.id));
      data.members = data.members.map(m => ({ ...m, hasPin: pins.has(m.id) }));
      data.notices = (await s.where('notices', 'phone', '*')).filter(n => bOf(n) === vb).sort((a, b) => b.ts - a.ts).slice(0, 60);
      const subs = await s.all('pushsubs');
      const msubs = subs.filter(x => ph.has(x.phone));
      data.push = { devices: msubs.length, members: new Set(msubs.map(x => x.phone)).size };
      data.adminPush = subs.filter(x => x.phone === adminSubKey(vb)).length;
      // Branch tree this person may look at, with member counts; staff of the branch being viewed.
      const counts = {}; for (const m of allMembers) counts[bOf(m)] = (counts[bOf(m)] || 0) + 1;
      const tree = list.filter(b => mine.includes(b.id)).map(b => ({ id: b.id, parent: b.id === me_.branch ? null : b.parent, name: branchName(b.id, stOf(b.id)), logo: stOf(b.id).logo || null, members: counts[b.id] || 0, created: b.created || null }));
      const staff = (await s.all('staff')).filter(x => x.branch === vb).map(({ hash, ...x }) => x);
      // Every branch's name, so a manager can move a member to any branch.
      if (me_.role === 'manager') data.allBranches = list.map(b => ({ id: b.id, name: branchName(b.id, stOf(b.id)) }));
      data.chart = await branchChart(s, bc);
      // The shop of a join / check-in link opened on this phone (shown on the member-facing pages).
      const vh = req.headers.get('x-visit');
      if (okBranchId(vh) && list.some(b => b.id === vh)) { const { qrKey: _q, ...ps } = stOf(vh); data.visit = { branch: vh, settings: ps }; }
      let me = null;
      if (who.phone) { me = who.phone; const mm = await s.get('members', who.phone); data.myNotices = await noticesFor(s, who.phone, bOf(mm)); }
      return json({ data, admin: true, me, ver: APP_VER, staff: me_, view: { branch: vb, own: vb === me_.branch }, tree, staffList: staff });
    }
    // Visitors and members still waiting for approval only get the shop name and look, nothing inside.
    // A visitor's shop comes from the link or QR they opened (x-branch); a member's from their record.
    let branch = HQ;
    const bc = await branchCtx(s);
    const hint = req.headers.get('x-branch');
    if (okBranchId(hint) && hint !== HQ && await s.get('branches', hint)) branch = hint;
    let m = null;
    if (who.phone) { m = await s.get('members', who.phone); if (m) branch = bOf(m); }
    const { qrKey, ...publicSettings } = await settingsOf(s, branch);
    const data = { rewards: [], tasks: [], courseFree: COURSE_FREE, settings: publicSettings, branch, members: [], cards: [], checkins: [], requests: [], ledger: [], health: [] };
    let me = null, approved = false;
    if (m) {
      me = who.phone; data.members = [m]; approved = !m.pending;
      if (approved) { data.rewards = pub.rewards.filter(r => bOf(r) === bc.src(branch, 'rewards')); data.tasks = pub.tasks.filter(t => bOf(t) === bc.src(branch, 'tasks')); data.rules = rulesFor(bc, branch); }
      for (const c of ['cards', 'checkins', 'requests', 'ledger']) data[c] = await s.where(c, 'phone', who.phone);
      { const h = await s.get('health', who.phone); data.health = h ? [h] : []; }
    }
    data.notices = approved ? await noticesFor(s, me, branch) : [];
    return json({ data, admin: false, me, ver: APP_VER });
  }

  // Health journey: the member's own course progress and body-composition records. Admins can read them; only the member writes.
  if (path === 'health') {
    if (!who.phone) return fail('请先登入', 'no_login', 401);
    const m = await s.get('members', who.phone); if (!m) return fail('找不到会员资料');
    const cur = (await s.get('health', m.id)) || { scans: [], done: {}, profile: {} };
    const { id: _drop, ...h } = cur;
    h.scans = Array.isArray(h.scans) ? h.scans : []; h.done = h.done || {}; h.profile = h.profile || {};
    const op = body.op;
    if (op === 'done') {
      const max = courseOpen(h) ? 21 : COURSE_FREE;
      for (const [n, d] of Object.entries(body.done || {})) {
        const k = parseInt(n, 10);
        if (k >= 1 && k <= max && /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && (!h.done[k] || d < h.done[k])) h.done[k] = d;
      }
    } else { if (op === 'plan') return fail('只有教练可以开计划'); const err = healthEdit(h, body); if (err) return fail(err); }
    h.name = m.name; h.updated = Date.now();
    await s.put('health', m.id, h);
    return json({ ok: true, health: { id: m.id, ...h } });
  }

  if (path === 'push/key') {
    const v = await s.get('meta', 'vapid');
    return json({ key: v ? v.pub : null });
  }
  if (path === 'push/subscribe') {
    const asAdmin = !!body.admin;
    if (asAdmin ? !who.admin : !who.phone) return fail('请先登入', 'no_login', 401);
    const ep = String(body.endpoint || ''), k = body.keys || {};
    if (!/^https:\/\//.test(ep) || ep.length > 1000 || !k.p256dh || !k.auth) return fail('通知设定不正确', 'bad_sub');
    const key = asAdmin ? adminSubKey(bOf(await staffOf(s, who))) : who.phone;
    const id = (await sha(ep + (asAdmin ? key : ''))).slice(0, 32);
    await s.put('pushsubs', id, { phone: key, endpoint: ep, p256dh: String(k.p256dh).slice(0, 200), auth: String(k.auth).slice(0, 100), lang: ['zh', 'en', 'ms'].includes(body.lang) ? body.lang : 'zh', ts: Date.now() });
    return json({ ok: true });
  }
  if (path === 'push/unsubscribe') {
    const ep = String(body.endpoint || '');
    if (ep) await s.del('pushsubs', (await sha(ep + (body.admin ? adminSubKey(bOf(await staffOf(s, who))) : ''))).slice(0, 32));
    return json({ ok: true });
  }

  if (path === 'login/check') {
    const phone = cleanPhone(body.phone); if (!phone) return fail('请输入手机号码');
    const m = await s.get('members', phone);
    if (!m) { const st = await s.get('staff', phone); return json({ exists: false, staff: !!st, shop: st ? branchName(st.branch, await settingsOf(s, st.branch)) : null }); }
    const pin = await s.get('pins', phone);
    return json({ exists: true, hasPin: !!pin, name: m.name });
  }

  if (path === 'register') {
    const phone = cleanPhone(body.phone), pin = String(body.pin || ''), name = String(body.name || '').trim().slice(0, 40);
    if (phone.length < 9 || phone.length > 13) return fail('请输入正确的手机号码');
    if (!name) return fail('请输入你的名字');
    if (!/^\d{4}$/.test(pin)) return fail('密码要是 4 个数字');
    if (await s.get('members', phone)) return fail('这个号码已经注册过了，请直接登入', 'exists');
    // The member joins the shop whose link or QR they opened.
    const branch = okBranchId(body.branch) && body.branch !== HQ && await s.get('branches', body.branch) ? body.branch : HQ;
    await env.DB.batch([
      s.putStmt('members', phone, { name, phone, tier: 'Silver', points: 0, joined: today(), self: true, pending: true, regTs: Date.now(), ...(branch !== HQ ? { branch } : {}) }),
      s.putStmt('pins', phone, { hash: await sha(`vw143|${phone}|${pin}`), at: Date.now() })
    ]);
    await later(s, notifyAdmin(s, 'signup', { name, phone }, branch));
    return json({ token: await newSession(env, phone, false), name, pending: true });
  }

  if (path === 'login') {
    const phone = cleanPhone(body.phone), pin = String(body.pin || '');
    if (!/^\d{4}$/.test(pin)) return fail('密码要是 4 个数字');
    const m = await s.get('members', phone); if (!m) return fail('找不到这个号码的会员，请联系教练开通', 'no_member');
    const lock = (await s.get('pinfail', phone)) || { n: 0, until: 0 };
    if (lock.until > Date.now()) return fail(`密码错误太多次，请 ${Math.ceil((lock.until - Date.now()) / 60e3)} 分钟后再试，或联系教练重设`, 'locked', 429);
    const stored = await s.get('pins', phone);
    const hash = await sha(`vw143|${phone}|${pin}`);
    if (!stored) {
      if (!body.setPin) return fail('请先设定密码', 'need_pin');
      await s.put('pins', phone, { hash, at: Date.now() });
    } else if (stored.hash !== hash) {
      const n = (lock.n || 0) + 1;
      await s.put('pinfail', phone, n >= 5 ? { n: 0, until: Date.now() + 15 * 60e3 } : { n, until: 0 });
      return fail(n >= 5 ? '密码错误太多次，请 15 分钟后再试，或联系教练重设' : `密码不对，还可以再试 ${5 - n} 次`, 'bad_pin', 401);
    }
    await s.del('pinfail', phone);
    return json({ token: await newSession(env, phone, false), name: m.name });
  }

  if (path === 'logout') {
    const t = req.headers.get('x-token'); if (t) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(t).run();
    return json({ ok: true });
  }

  if (path === 'checkin') {
    if (!who.phone) return fail('请先登入', 'no_login', 401);
    const mem = (await s.get('members', who.phone)) || {};
    if (mem.pending) return fail(PENDING_MSG, 'pending');
    const card = await s.get('cards', body.cardId);
    if (!card || card.phone !== who.phone) return fail('找不到这张卡');
    const b = bOf(mem), settings = await settingsOf(s, b);
    if (body.code && codeBranch(body.code) !== b) return fail('这是别家店的二维码，只能在你自己的店打卡', 'other_shop');
    if ((settings.qrMode || 'fixed') !== 'off') {
      const expected = qrFor(settings, b, today());
      if (!expected || body.code !== expected) return fail('这个二维码已失效，请扫描店内的打卡二维码', 'bad_qr');
    }
    return doCheckin(s, card, body.force, 'qr');
  }

  if (path === 'request') {
    if (!who.phone) return fail('请先登入', 'no_login', 401);
    const m = await s.get('members', who.phone); if (!m) return fail('找不到会员资料');
    if (m.pending) return fail(PENDING_MSG, 'pending');
    const base = { phone: m.id, name: m.name, status: 'pending', ts: Date.now() };
    if (body.type === 'redeem') {
      const r = await s.get('rewards', body.rewardId), bc = await branchCtx(s);
      if (!r || r.active === false || bOf(r) !== bc.src(bOf(m), 'rewards')) return fail('这个礼物已下架');
      if (r.stock != null && r.stock <= 0) return fail('这个礼物已兑完');
      const avail = (await memberTotal(s, m.id)) - (await pendingRedeem(s, m.id));
      if (avail < r.points) return fail('积分不足');
      await s.put('requests', uid(), { ...base, type: 'redeem', rewardId: r.id, title: r.name, points: +r.points });
      await later(s, notifyAdmin(s, 'redeem', { name: m.name, title: r.name }, bOf(m)));
      return json({ ok: true });
    }
    if (body.type === 'earn') {
      const t = await s.get('tasks', body.taskId), bc = await branchCtx(s);
      if (!t || t.active === false || t.auto || bOf(t) !== bc.src(bOf(m), 'tasks')) return fail('这个任务不能申请');
      // Optional per-task rules: a daily cap, and a list of choices (e.g. breakfast / lunch) each allowed once a day.
      const opts = taskOpts(t), opt = String(body.opt || '').trim(), cap = Math.max(0, parseInt(t.daily, 10) || 0);
      if (opts.length && !opts.includes(opt)) return fail('请先选择一项', 'need_opt');
      if (cap || opts.length) {
        const d = today();
        const mine = (await s.where('requests', 'phone', m.id)).filter(r => r.type === 'earn' && r.taskId === t.id && r.status !== 'rejected' && dayOf(r.ts) === d);
        if (cap && mine.length >= cap) return fail(`这个任务每天最多申请 ${cap} 次，今天已经满了`, 'daily_full');
        if (opt && mine.some(r => r.opt === opt)) return fail(`今天的「${opt}」已经申请了`, 'opt_done');
      }
      await s.put('requests', uid(), { ...base, type: 'earn', taskId: t.id, opt: opt || null, title: t.name + (opt ? ' · ' + opt : '') + (t.en ? ' ' + t.en : ''), points: +t.points, note: String(body.note || '').slice(0, 300) });
      await later(s, notifyAdmin(s, 'earn', { name: m.name, title: t.name }, bOf(m)));
      return json({ ok: true });
    }
    if (body.type === 'renew') {
      const rq = await s.where('requests', 'phone', m.id);
      if (rq.some(r => r.type === 'renew' && r.status === 'pending')) return fail('你已经有一个续卡申请在审核中');
      // The member picks one of their shop's card types.
      const types = (await branchCtx(s)).cardTypes(bOf(m));
      const ty = types.find(t => t.id === body.typeId) || types.find(t => t.n === body.cardName && t.mode !== 'daily');
      if (!ty || ty.mode === 'daily') return fail('请选择一种卡');
      const name = ty.n;
      await s.put('requests', uid(), { ...base, type: 'renew', title: name, cardName: name, kind: ty.kind, total: ty.total || 1, days: ty.days || null, tw: ty.tw, points: 0 });
      await later(s, notifyAdmin(s, 'renew', { name: m.name, title: name }, bOf(m)));
      return json({ ok: true });
    }
    if (body.type === 'course') {
      if (courseOpen(await s.get('health', m.id))) return fail('课程已经开通了');
      const rq = await s.where('requests', 'phone', m.id);
      if (rq.some(r => r.type === 'course' && r.status === 'pending')) return fail('你已经申请了，请等教练开通');
      const title = `21 天课程 · 第 ${COURSE_FREE + 1}–21 天`;
      await s.put('requests', uid(), { ...base, type: 'course', title, points: 0 });
      await later(s, notifyAdmin(s, 'course', { name: m.name, title }, bOf(m)));
      return json({ ok: true });
    }
    return fail('未知的申请');
  }

  if (path === 'admin/login') {
    // Shop managers and operators sign in with their phone number and their own password.
    const sp = cleanPhone(body.phone);
    if (sp) {
      const lk = (await s.get('pinfail', 'staff:' + sp)) || { n: 0, until: 0 };
      if (lk.until > Date.now()) return fail('密码错误太多次，请 15 分钟后再试', 'locked', 429);
      const st = await s.get('staff', sp);
      if (!st || st.hash !== await staffHash(sp, String(body.password || ''))) {
        const n = (lk.n || 0) + 1;
        await s.put('pinfail', 'staff:' + sp, n >= 8 ? { n: 0, until: Date.now() + 15 * 60e3 } : { n, until: 0 });
        return fail('电话号码或密码不对', 'bad_password', 401);
      }
      await s.del('pinfail', 'staff:' + sp);
      return json({ token: await newSession(env, sp, true), name: st.name });
    }
    if (!env.ADMIN_PASSWORD) return fail('还没有设定管理员密码（ADMIN_PASSWORD）', 'no_password', 500);
    const lock = (await s.get('pinfail', '__admin')) || { n: 0, until: 0 };
    if (lock.until > Date.now()) return fail('密码错误太多次，请 15 分钟后再试', 'locked', 429);
    if (String(body.password || '') !== String(env.ADMIN_PASSWORD)) {
      const n = (lock.n || 0) + 1;
      await s.put('pinfail', '__admin', n >= 8 ? { n: 0, until: Date.now() + 15 * 60e3 } : { n, until: 0 });
      return fail('管理员密码不对', 'bad_password', 401);
    }
    await s.del('pinfail', '__admin');
    return json({ token: await newSession(env, null, true) });
  }

