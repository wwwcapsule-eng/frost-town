// 第 7 關程式模擬通關測試：先 layoutCheck.preset(15) 載入第 7 關開場，再 `await stage7Test()`。
// 站到格子上付款→蓋→雇→升級→熔鐵→打訂單→坐礦車→打狼→敲鑼趕走三群長毛象→礦坑塌了挖開，完整跑一遍，確認每個目標都能達成、數字沒壞。
window.stage7Test = async function () {
  const S = __game.stage7, st = S.state, log = [], bad = [], P = __game.player, hero = __game.hero, sv = __game.save;
  const ok = (c, m) => { (c ? log : bad).push((c ? '✔ ' : '✘ ') + m); };
  const tick = (sec, dt = 0.1) => { for (let t = 0; t < sec; t += dt) { st.fuel = Math.max(st.fuel, 60); S.step(dt); } }, pad = id => S.pads.find(p => p.id === id), clear = () => S.bag.splice(0).forEach(b => b.m.parent && b.m.parent.remove(b.m));
  const feed = c => { for (const k in c) { if (k === 'cash') sv.cash += c[k]; else S.store[k] += c[k]; } };
  const buy = (id, why) => {
    const p = pad(id); if (!p) return ok(false, id + ' 找不到格子'); S.hudText(); if (!p.vis) tick(0.3); if (!p.vis) return ok(false, id + ' 格子沒出現（' + why + '）');
    const c = p.cost(), snap = () => JSON.stringify([st.b, st.up, st.hire, st.tw, st.buried_quarry, st.scare]), before = snap(); feed(c); P.position.set(p.x, 0, p.z); tick(Object.values(c).reduce((a, b) => a + b, 0) * 0.2 + 3); ok(snap() !== before, id + ' 付款後有變化');
  };
  S.hudText(); tick(2); ok(S.on && st.goal === 0, '第 7 關開場、目標第 1 步');
  S.store.plank = 0; sv.cash = 100; const qp = pad('quarry'); P.position.set(qp.x, 0, qp.z); tick(14); ok(st.b.quarry === 1 && sv.cash < 100, '沒木板、只有錢也能開礦坑（剩 ' + sv.cash + ' 元）');
  // 1. 親手採集
  P.position.set(...[S.STAND.quarry[0], 0, S.STAND.quarry[1]]); tick(8); ok(S.bag.some(b => b.type === 'stone'), '站在坑口自己敲到鐵礦（' + S.bag.length + ' 個）'); clear();
  P.position.set(S.geo.wood[0], 0, S.geo.wood[1]); const tr = S.forest[0]; P.position.set(tr.x + 1, 0, tr.z); tick(10); ok(S.bag.some(b => b.type === 'plank'), '斜坡下砍樹得木板'); clear();
  // 2. 蓋、雇、升級
  buy('house0', '礦坑後'); buy('grill', '有房子後'); buy('mine', '礦坑後'); P.position.set(S.STAND.mine[0], 0, S.STAND.mine[1]); tick(8); ok(S.bag.some(b => b.type === 'coal'), '站在窯前扒到焦炭'); clear(); buy('wh', '有房子後'); buy('smoke', '倉庫後');
  P.position.set(-3, 0, 9); S.store.stone = 40; S.store.coal = 20; S.store.smoked = 0; tick(30); ok(S.store.smoked >= 5, '熔爐用鐵礦和焦炭熔出鐵塊（' + S.store.smoked + '）'); const sm = S.store.smoked; sv.cash = 999; S.store.smoked = 0; S.store.stone = 0; S.hudText(); P.position.set(0, 0, 9); tick(1);
  buy('hire_hunter', '烤肉攤後'); buy('hire_sled', '倉庫後'); buy('sled', '熔爐後'); st.orders = 3; buy('scare0', '熔爐後'); buy('hire_quarry', '礦坑後'); buy('hire_mine', '焦炭窯後'); buy('scare1', '第一節礦車後'); ok(st.scare === 2, '兩節礦車'); ok(S.workers.length === 4, '工人 4 人都出現（' + S.workers.length + '）');
  // 鐵塊不能用錢補
  S.store.smoked = 0; S.store.stone = 0; const h2 = () => { for (let n = 1; n < 7; n++) buy('house' + n, '前一間蓋好後'); }; h2(); buy('tower2', '倉庫後'); buy('tower3', '第 3 座後');
  { const p = S.pads.find(q => q.up && q.cost() && q.cost().smoked); if (p) { S.store.smoked = 0; S.store.stone = 0; S.store.coal = 0; clear(); sv.cash = 999; const b = JSON.stringify(st.up); P.position.set(p.x, 0, p.z); tick(8); ok(JSON.stringify(st.up) === b, '沒有鐵塊時，有錢也買不了要鐵塊的升級'); } }
  for (const k of ['stove', 'quarry', 'mine', 'wh', 'grill', 'smoke', 'sled', 't0', 't1', 't2', 't3']) { buy('up_' + k, '蓋好後'); if (pad('up_' + k).show()) buy('up_' + k, '第二次'); } ok(S.upN() >= 15, '升級 ≥15 次（' + S.upN() + '）');
  // 3. 訂單：鐵匠自己打會留鐵塊；站在鐵砧前打得快、交貨拿錢；做不完只是走掉
  st.order = null; st.orders = 3; st.orderT = 0; S.store.smoked = S.keepIron(); P.position.set(0, 0, 9); tick(12); ok(st.order && S.store.smoked >= S.keepIron(), '沒站在鐵砧前時，鐵匠留 ' + S.keepIron() + ' 個鐵塊給你用');
  { S.store.smoked = 60; const c0 = sv.cash, n0 = st.orders; P.position.set(S.geo.anvil[0], 0, S.geo.anvil[1]); let g = 0; while (st.orders === n0 && g++ < 160) tick(0.5); ok(st.orders > n0 && sv.cash > c0, '站在鐵砧前完成訂單拿到錢（' + c0 + '→' + sv.cash + '）'); }
  { st.order = { k: 0, n: 5, made: 0, prog: 0, left: 1, pay: 100 }; S.store.smoked = 0; const c0 = sv.cash; P.position.set(0, 0, 14); const p0 = st.pop; tick(2); ok(!st.order && st.pop >= p0, '訂單逾時只是走掉，沒有懲罰'); }
  // 礦車：礦工裝車、站上去滑到熔爐
  { st.load = 9; S.car.state = 'top'; S.applyLooks(); const a = S.store.stone; P.position.set(0, 0, -6.4); let g = 0, z0 = P.position.z, mx = z0; while (g++ < 60) { tick(0.2); mx = Math.max(mx, P.position.z); } ok(mx > -3 || S.store.stone > a, '站上礦車滑到熔爐，鐵礦進倉庫（' + a + '→' + S.store.stone + '，滑到 z ' + mx.toFixed(1) + '）'); }
  // 4. 流民、狼
  st.raw = 9; const pop0 = st.pop; let made = 0; S.addCustomer(); S.addCustomer(); P.position.set(5, 0, 9); for (let i = 0; i < 80; i++) { tick(0.5); made = Math.max(made, st.cooked); } ok(st.pop > pop0 && made > 0, '流民吃烤肉後留下（居民 ' + pop0 + '→' + st.pop + '）');
  st.waveT = 9999; let g0 = 0; while (S.wolves.length && g0++ < 160) tick(0.5); S.ents.forEach(e => { e.hp = e.max; e.broken = false; e.g.position.y = 0; }); S.spawnWave(4, false); tick(50); ok(S.wolves.length === 0, '4 隻狼 50 秒內被打倒（剩 ' + S.wolves.length + '）');
  ok(S.ents.every(e => isFinite(e.hp)) && isFinite(st.fuel) && isFinite(P.position.x), '數值沒有 NaN');
  // 5. 囤貨、居民湊滿 → 長毛象大遷徙 → 礦坑塌 → 挖開
  const full = () => { S.store.stone = 160; S.store.coal = 90; S.store.smoked = 50; S.store.plank = 200; st.fuel = 90; }; st.pop = 52; full(); st.retryT = 0; tick(1); S.hudText(); tick(1); S.hudText();
  ok(st.goal >= S.GOALS.length - 1, '目標列走到最後一步（第 ' + (st.goal + 1) + '/' + S.GOALS.length + ' 步）'); ok(S.selfSufficient(), '自給自足條件達成（還缺：' + S.lacks().join('、') + '）');
  let g = 0; while (st.dis !== 2 && g++ < 200) { full(); tick(0.5); } ok(st.dis === 2, '號角預告後長毛象出現（dis=' + st.dis + '）');
  const rung = {}; g = 0; let seen = 0; while (st.dis === 2 && g++ < 1200) { st.fuel = 90; hero.hp = 100; const n = S.gongNow(); if (n >= 0 && S.mig.i !== 1) { const q = S.geo.gong(); P.position.set(q[0], 0, q[1]); } else P.position.set(0, 0, -5); if (S.mig.gong) rung[S.mig.i] = 1; seen = Math.max(seen, S.herd.length); tick(0.25); }
  ok(rung[0] && rung[2] && !rung[1], '第 1、3 群敲鑼有效，第 2 群故意不敲也過得去（' + JSON.stringify(rung) + '，最多同時 ' + seen + ' 隻）'); g = 0; while (!st.done && g++ < 100) { st.fuel = 90; tick(0.5); }
  ok(st.done && st.buried_quarry, '象群走後礦坑塌了、關卡完成（done=' + st.done + '）'); ok(document.getElementById('lvup').style.display === 'flex', '劇情卡跳出來'); document.getElementById('lvOk').click(); tick(1); S.hudText(); buy('dig_quarry', '塌了後'); ok(!st.buried_quarry, '礦坑挖得開');
  const txt = ['cash', 'pop', 'capP', 'beds', 'fuel', 'hp', 'goal', 'alert'].map(id => document.getElementById(id).textContent).join('|'); ok(!/NaN|undefined|null/.test(txt), '介面文字沒有 NaN／undefined：' + txt.slice(0, 80));
  console.log(log.concat(bad).join('\n')); return { pass: log.length, fail: bad.length, bad };
};

// 真實走路測試：不傳送，用搖桿一樣的方式走，確認每個格子、坑口、兩邊低地主角都走得到。用法：preset(15) 後 `await stage7Walk()`
window.stage7Walk = async function () {
  const S = __game.stage7, st = S.state, P = __game.player, log = [], bad = [], ok = (c, m) => (c ? log : bad).push((c ? '✔ ' : '✘ ') + m);
  const steer = (tx, tz) => { const dx = tx - P.position.x, dz = tz - P.position.z, d = Math.hypot(dx, dz); if (d < 0.7) { joy.x = joy.y = 0; return true; } const ux = dx / d, uz = dz / d, det = -right.x * fwd.y + fwd.x * right.y; joy.x = (-ux * fwd.y + fwd.x * uz) / det; joy.y = (right.x * uz - right.y * ux) / det; const l = Math.hypot(joy.x, joy.y); if (l > 1) { joy.x /= l; joy.y /= l; } return false; };
  const walk = (x, z, max = 900) => { let n = 0; while (n++ < max) { const v = S.via(P.position.x, P.position.z, x, z), last = Math.hypot(v[0] - x, v[1] - z) < 0.1; if (steer(v[0], v[1]) && last) break; S.step(0.1); } joy.x = joy.y = 0; return n < max || Math.hypot(P.position.x - x, P.position.z - z) < 1; };
  for (const p of S.pads) { P.position.set(0, 0, 9); const r = walk(p.x, p.z); ok(r && Math.hypot(P.position.x - p.x, P.position.z - p.z) < 1.0, '走得到格子 ' + p.id + (r ? '' : ' 卡在 ' + P.position.x.toFixed(1) + ',' + P.position.z.toFixed(1))); }
  st.b.quarry = st.b.mine = 1; S.applyLooks(); for (const [k, type] of [['quarry', 'stone'], ['mine', 'coal']]) { S.bag.splice(0).forEach(b => b.m.parent && b.m.parent.remove(b.m)); P.position.set(0, 0, 9); const q = S.STAND[k], r = walk(q[0], q[1]); for (let i = 0; i < 160; i++) S.step(0.1); ok(r && S.bag.some(b => b.type === type), '走到' + (k === 'quarry' ? '坑口' : '焦炭窯') + '前自己採到（' + S.bag.length + ' 個）'); }
  for (const [n, q] of [['西邊樹林', S.geo.wood], ['西邊雪兔', S.geo.hare], ['東邊低地', [28, 9]]]) { P.position.set(0, 0, 9); const r = walk(q[0], q[1]); ok(r, '走得到' + n + (r ? '' : ' 卡在 ' + P.position.x.toFixed(1) + ',' + P.position.z.toFixed(1))); const b = walk(0, 9); ok(b, n + '走得回來'); }
  console.log(log.concat(bad).join('\n')); return { pass: log.length, fail: bad.length, bad };
};
