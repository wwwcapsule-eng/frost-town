// 自動玩家（v1.58）：第 3～6 關不傳送、不送資源，照目標列一步步走著玩，量每一步花多久、死幾次、火熄幾次。
// 用法：先 layoutCheck.preset 載入該關「開場」（7＝第3關、9＝第4關、11＝第5關、13＝第6關、15＝第7關），再 `await autoPlay()`；第 1、2 關用 autoPlay12()（在 autoplay12.js）。
// 假設：走路不停、每做完一件事停 0.6 秒想一下、不會同時做兩件事——大概是「已經知道怎麼玩」的人，新手通常要再多三到五成。
window.autoPlay = function (opt = {}) {
  const n = __game.save.stage, S = __game['stage' + n], st = S.state, P = __game.player, hero = __game.hero, save = __game.save, DT = opt.dt || 0.05, MAX = (opt.max || 50) * 60;
  const R = { stage: n, goals: [], buys: [], down: 0, fireOut: 0, waves: 0, minFuel: 100, use: { walk: 0, act: 0, pay: 0, wait: 0, fight: 0, think: 0 }, waitWhy: {}, end: '' };
  let T = 0, mode = 'think', lastGoal = st.goal, goalT = 0, lastFuel = st.fuel, lastWave = st.wave, lastHp = hero.hp, waitKey = '';
  const D = (x, z) => Math.hypot(P.position.x - x, P.position.z - z);
  const snapB = () => JSON.stringify([st.b, st.up, st.hire, st.tw, st.scare]);
  let snap = snapB();
  const tick = () => {
    const x0 = P.position.x, z0 = P.position.z;
    S.step(DT); T += DT; R.use[mode] += DT; if (mode === 'wait') R.waitWhy[waitKey] = (R.waitWhy[waitKey] || 0) + DT;
    if (st.goal !== lastGoal) { R.goals.push([lastGoal + 1, +((T - goalT) / 60).toFixed(1), Math.round(T)]); goalT = T; lastGoal = st.goal; }
    if (lastFuel > 0 && st.fuel <= 0) R.fireOut++; lastFuel = st.fuel; R.minFuel = Math.min(R.minFuel, Math.round(st.fuel));
    if (st.wave !== lastWave) { R.waves++; lastWave = st.wave; }
    if (Math.hypot(P.position.x - x0, P.position.z - z0) > 1.5 && hero.hp > 95 && lastHp < 40) R.down++; lastHp = hero.hp;
    return !(st.done || T > MAX);
  };
  const stop = () => { joy.x = joy.y = 0; };
  const steer = (tx, tz, tol) => {
    const dx = tx - P.position.x, dz = tz - P.position.z, d = Math.hypot(dx, dz); if (d < tol) { stop(); return true; }
    const ux = dx / d, uz = dz / d, det = -right.x * fwd.y + fwd.x * right.y;
    joy.x = (-ux * fwd.y + fwd.x * uz) / det; joy.y = (right.x * uz - right.y * ux) / det; const l = Math.hypot(joy.x, joy.y); if (l > 1) { joy.x /= l; joy.y /= l; } return false;
  };
  // 找路：0.7 格的格子圖（圍欄只有南北門能過、建築和火堆繞開）
  const E = S.geo, FIRE = E ? E.fire : [0, 11.8], GRILL = E ? E.grill : [0, 19.6], COLD = E ? E.cold : [0, 13];      // 第 7 關起版面不一樣：位置問 S.geo
  const G = 0.7, X0 = E ? -44 : -30, Z0 = -20, NX = E ? 126 : 86, NZ = 103, RC = { x0: -18, x1: 18, z0: -6, z1: 26 };
  const blocked = (x, z) => {
    if (E) { if (!E.valid(x, z) || Math.hypot(x, z - 3.5) < 2.3 || Math.hypot(x - S.BLD.tent[0], z - S.BLD.tent[1]) < 1.9) return true; if (st.b.grill && Math.abs(x - S.BLD.grill[0]) < 2.2 && Math.abs(z - S.BLD.grill[1]) < 1.5) return true; if (st.b.mine && Math.abs(x + 12) < 3.9 && z < -4.6) return true; for (const e of S.ents) if (e.g.visible && !['礦坑', '焦炭窯', '熔爐'].includes(e.key) && Math.hypot(x - e.x, z - e.z) < e.r + 0.55) return true; return false; }
    const nearX = Math.min(Math.abs(x - RC.x0), Math.abs(x - RC.x1)) < 0.75 && z > RC.z0 - 0.7 && z < RC.z1 + 0.7, nearZ = Math.min(Math.abs(z - RC.z0), Math.abs(z - RC.z1)) < 0.75 && x > RC.x0 - 0.7 && x < RC.x1 + 0.7;
    if ((nearZ && Math.abs(x) > 1.4) || nearX) return true;
    if (Math.hypot(x, z - 10) < 1.8 || Math.hypot(x - S.BLD.tent[0], z - S.BLD.tent[1]) < 1.9) return true;
    if (st.b.grill && Math.abs(x - S.BLD.grill[0]) < 2.2 && Math.abs(z - S.BLD.grill[1]) < 1.5) return true;
    for (const k of ['quarry', 'mine']) if (Math.abs(x - S.BLD[k][0]) < 3.8 && z < S.BLD[k][1] + 1.6 && st.b[k]) return true;
    for (const e of S.ents) if (e.g.visible && !(Math.hypot(e.x - S.BLD.quarry[0], e.z - S.BLD.quarry[1]) < 1 || Math.hypot(e.x - S.BLD.mine[0], e.z - S.BLD.mine[1]) < 1) && Math.hypot(x - e.x, z - e.z) < e.r + 0.55) return true;
    return false;
  };
  const push = (h, v) => { let i = h.push(v) - 1; while (i) { const q = (i - 1) >> 1; if (h[q][0] <= v[0]) break; h[i] = h[q]; i = q; } h[i] = v; };
  const pop = h => { const top = h[0][1], v = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= v[0]) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };
  const path = (tx, tz) => {
    const id = (i, j) => j * NX + i, ci = v => Math.max(0, Math.min(NX - 1, Math.round((v - X0) / G))), cj = v => Math.max(0, Math.min(NZ - 1, Math.round((v - Z0) / G)));
    const s = id(ci(P.position.x), cj(P.position.z)), gi = ci(tx), gj = cj(tz), prev = new Int32Array(NX * NZ).fill(-1), cost = new Float64Array(NX * NZ).fill(1e9), open = [[0, s]]; cost[s] = 0; prev[s] = s;
    let best = s, bh = 1e9;
    while (open.length) {
      const c = pop(open), i = c % NX, j = (c / NX) | 0, h = Math.hypot(i - gi, j - gj);
      if (h < bh) { bh = h; best = c; if (h < 1) break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const q = id(a, b), nc = cost[c] + Math.hypot(di, dj); if (nc >= cost[q] || blocked(X0 + a * G, Z0 + b * G)) continue; cost[q] = nc; prev[q] = c; push(open, [nc + Math.hypot(a - gi, b - gj), q]); }
    }
    const out = []; for (let c = best; c !== s; c = prev[c]) out.push([X0 + (c % NX) * G, Z0 + ((c / NX) | 0) * G]); out.reverse(); if (bh < 2.5) out.push([tx, tz]); return out;
  };
  // 走到 (x,z)：until 回傳 true 就提早停（例如路上要補火）
  const go = (x, z, tol = 0.9, until = null) => {
    let pts = path(x, z), n0 = 0, stuck = 0, lx = P.position.x, lz = P.position.z; mode = 'walk';
    while (D(x, z) > tol) {
      if (!pts.length) pts = [[x, z]]; while (pts.length > 1 && D(pts[0][0], pts[0][1]) < 0.8) pts.shift();
      steer(pts[0][0], pts[0][1], pts.length > 1 ? 0.3 : 0.1); if (!tick()) return false; if (until && until()) break;
      if (++n0 % 20 === 0) { if (Math.hypot(P.position.x - lx, P.position.z - lz) < 0.6) { if (++stuck > 5) { R.stuck = (R.stuck || 0) + 1; stop(); return false; } pts = path(x, z); } else stuck = 0; lx = P.position.x; lz = P.position.z; }
    }
    stop(); return true;
  };
  const idle = (sec, m = 'think', why = '') => { mode = m; waitKey = why; stop(); for (let t = 0; t < sec; t += DT) if (!tick()) return false; return true; };
  const bagN = k => S.bag.filter(b => b.type === k).length, full = () => S.bag.length >= S.CF.cap + 3 * (st.bagLv || 0);
  const RATE = { plank: 2, stone: 3, coal: 3 }, have = k => k === 'cash' ? save.cash : bagN(k) + S.store[k];
  const pad = id => { const p = S.pads.find(q => q.id === id); return p && p.show() && p.cost() ? p : null; };
  const gap = p => { const c = p.cost(); let cash = save.cash - (c.cash || 0) - (c.cash || opt.spend || st.goal > 6 ? 0 : 130), miss = null, m = 0; if (!c.cash) cash = Math.max(0, cash); if (cash < 0) return 'cash'; for (const k in c) if (k !== 'cash') { const d = c[k] - have(k) - (p.paid[k] || 0); if (d > 0) { if (k === 'smoked') return 'smoked'; cash -= d * RATE[k]; if (d > m) { m = d; miss = k; } } } return cash < 0 ? miss : null; };
  const depositAt = () => { if (E) return E.store(); const wr = st.b.wh ? S.BLD.wh : S.BLD.tent, a = Math.atan2(-wr[0], 10 - wr[1]); return [wr[0] + Math.sin(a) * 2.5, wr[1] + Math.cos(a) * 2.5]; };
  const deposit = () => { const [x, z] = depositAt(); if (!go(x, z, 1.4)) return; mode = 'act'; let t = 0; const cap = st.b.wh ? S.CF.storeCap[st.up.wh] : 40, b0 = S.bag.length; while (S.bag.some(b => b.type !== 'meat' || !st.b.grill) && t < 5) { t += DT; if (!tick()) return; if (t > 1.2 && S.bag.length === b0) { R.dump = (R.dump || 0) + b0; if (!go(FIRE[0], FIRE[1], 0.6)) return; S.bag.splice(0).forEach(b => b.m.parent && b.m.parent.remove(b.m)); return; } } };
  const pay = p => {
    const s0 = snapB(); if (!go(p.x, p.z, 0.9)) return false; mode = 'pay'; let t = 0; while (snapB() === s0 && t < 40) { t += DT; if (!tick()) return false; if (S.wolves.length && hero.hp < 50) return false; }
    if (snapB() !== s0) { R.buys.push([p.id, Math.round(T)]); idle(0.6); return true; } return false;
  };
  let calm = false; const alarm = () => (st.fuel < 28 && !calm) || hero.hp < 40 || (S.wolves.some(w => D(w.x, w.z) < 9) && hero.hp > 45);
  const gather = (k, want) => {
    if (k === 'smoked') { const rs = bagN('stone') + S.store.stone, rc = bagN('coal') + S.store.coal; if (S.bag.length >= 8 || (rs > 24 && rc > 14 && S.bag.length)) return deposit(); if (rs > 24 && rc > 14) return idle(1, 'wait', '等熔鐵'); return gather(rc < 12 && st.b.mine ? 'coal' : 'stone', 99); }
    if (full() && (k !== 'meat' || !st.b.grill || !bagN('meat'))) return deposit();
    if (k === 'meat') { const h = S.hares.filter(q => q.alive).sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0]; if (!h) return idle(1, 'wait', '等雪兔'); if (E ? P.position.x > -25 : P.position.z > -5) return E ? go(E.hare[0], E.hare[1], 1.5, alarm) : go(0, -8, 1, alarm); mode = 'act'; let t = 0; while (h.alive && t < 6) { steer(h.x, h.z, 1.2); t += DT; if (!tick()) return; } stop(); return; }
    if (k === 'plank') { const F = S.forest || []; if (E ? Math.abs(P.position.x) < 25 : P.position.z < 28) { if (!(E ? go(E.wood[0], E.wood[1], 1.5, alarm) : go(0, 29, 1.2, alarm))) return; } const t0 = F.filter(q => q.alive).sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0]; if (!t0) return idle(1, 'wait', '等樹長'); if (!go(t0.x, t0.z, 1.9, alarm)) return; mode = 'act'; let t = 0; while (t0.alive && !full() && t < 5) { t += DT; if (!tick()) return; } return; }
    const [x, z] = S.STAND[k === 'stone' ? 'quarry' : 'mine'];
    if (k === 'stone' && !st.b.quarry) return gather('plank'); if (k === 'coal' && !st.b.mine) return gather('plank');
    if (!go(x, z, 1.2, alarm)) return; const c0 = S.bag.length; let t = 0; mode = 'act'; while (!full() && bagN(k) < want && t < 25) { t += DT; if (S.ripe && k === 'stone' && !S.ripe()) { mode = 'wait'; waitKey = '等作物長大'; } else mode = 'act'; if (!tick()) return; if (alarm()) return; }
  };
  const FUEL = { 3: ['coal', 'plank'], 4: ['coal', 'plank'], 5: ['stone', 'plank'], 6: ['plank'], 7: ['coal', 'plank'] }[n];
  const refuel = () => { calm = true; try { refuel0(); } finally { calm = false; } };
  const refuel0 = () => {
    const k0 = FUEL.find(q => q !== 'plank' && (q === 'coal' ? st.b.mine : S.ripe && S.ripe())) || 'plank', nF = () => FUEL.reduce((a, q) => a + bagN(q), 0), need = st.fuel < 6 ? 3 : 7;
    let g = 0; while (nF() < need && !full() && g++ < 6) { gather(k0, 9); if (st.done || T > MAX) return; }
    if (full() && nF() < 2) return deposit();
    if (!go(FIRE[0], FIRE[1], 0.8)) return; mode = 'act'; let t = 0; while (st.fuel < 88 && nF() > 0 && t < 6) { t += DT; if (!tick()) return; }
  };
  const upPads = () => S.pads.filter(p => p.up && p.show() && p.cost()).sort((a, b) => sum(a.cost()) - sum(b.cost())), sum = c => Object.values(c).reduce((a, b) => a + b, 0);
  const nextHouse = () => pad('house' + st.b.houses), N = S.CF.need;
  // 等居民的時候做什麼：還沒雇滿的工人、升級、囤貨——會玩的人不會站著等
  const side = () => {
    for (const id of ['hire_hunter', 'hire_sled', 'hire_quarry', 'hire_mine']) { const p = pad(id); if (p && save.cash >= p.cost().cash) return { p }; }
    if (st.b.wh && S.upN() < N.ups) { const u = upPads()[0]; if (u) return gap(u) ? { k: gap(u) } : { p: u }; }
    if (st.goal >= 7 && nextHouse() && st.b.houses < N.houses) return gap(nextHouse()) ? { k: gap(nextHouse()) } : { p: nextHouse() };
    if (st.raw < 8 && st.b.grill) return { k: 'meat' };
    if (st.b.quarry && S.store.stone < N.stone) return { k: 'stone' }; if (st.b.mine && S.store.coal < N.coal) return { k: 'coal' }; return null;
  };
  const crew = () => { for (const id of ['hire_quarry', 'hire_mine']) { const p = pad(id); if (p && st.hire[id.slice(5)] < 1 && save.cash >= p.cost().cash) return { p }; } return null; };   // 目標列提示過要雇人的步驟才雇
  // 第 7 關：照 S.STEPS 做；缺鐵塊就補鐵礦和焦炭、有訂單就去鐵砧前打
  const want7 = () => {
    const Q = S.STEPS[st.goal], one = p => gap(p) ? { k: gap(p), n: p.cost()[gap(p)] } : { p }, P1 = (...ids) => { for (const id of ids) { const p = pad(id); if (p) return one(p); } return null; }, up = () => S.pads.filter(p => p.up && p.show() && p.cost()).sort((a, b) => sum(a.cost()) + (a.cost().smoked || 0) * 2 - sum(b.cost()) - (b.cost().smoked || 0) * 2)[0];
    const spare = () => { for (const id of ['hire_quarry', 'hire_mine', 'hire_hunter', 'hire_sled']) { const p = st.goal >= 7 && pad(id); if (p && save.cash >= p.cost().cash) return { p }; } if (st.order && S.store.smoked >= S.keepIron() + 2) return { anvil: 1 }; if (st.goal >= 8 && S.upN() < N.ups) return one(up()); if (st.goal >= 8 && nextHouse()) return one(nextHouse()); if (st.raw < 6 && st.b.grill) return { k: 'meat' }; if (S.store.stone < N.stone) return { k: 'stone' }; if (S.store.coal < N.coal && st.b.mine) return { k: 'coal' }; return null; };
    const pop = need => st.pop >= need ? null : st.pop >= S.beds() && nextHouse() ? one(nextHouse()) : st.raw + bagN('meat') < 4 && st.cooked < 4 ? { k: 'meat' } : Object.assign({ popWait: 1 }, spare() || {});
    if (st.goal >= 12) for (const id of ['hire_quarry', 'hire_mine', 'hire_hunter', 'hire_sled']) { const p = pad(id); if (p && save.cash >= p.cost().cash) return { p }; }
    let r = Q.buy ? P1(...Q.buy.filter(id => !(st.hire[id.slice(5)] >= 1))) : null; if (r) return r; if (Q.iron) return { k: 'smoked' }; if (Q.order) return st.order && (S.store.smoked >= 2 || st.order.prog) ? { anvil: 1 } : S.store.smoked < 10 ? { k: 'smoked' } : spare() || { idle: '等商隊' };
    if (Q.houses) return (st.b.houses < Q.houses ? one(nextHouse()) : null) || pop(Q.pop); if (Q.pop) return pop(Q.pop); if (Q.ups) return one(up());
    if (Q.last && st.fuel < 70) return { fuel: 1 }; if (S.storeCap() < N.stone) return one(pad('up_wh')); if (S.store.coal < N.coal * 0.6) return { k: 'coal' }; if (S.store.stone < N.stone) return { k: 'stone' }; if (S.store.coal < N.coal) return { k: 'coal' }; if (S.store.smoked < N.smoked) return { k: 'stone' }; if (st.pop < N.pop) return pop(N.pop); return { idle: S.lacks().join() || '等象群' };
  };
  const want = () => {
    if (E) return want7();
    const P1 = (...ids) => { for (const id of ids) { const p = pad(id); if (p) return gap(p) ? { k: gap(p), n: p.cost()[gap(p)] } : { p }; } return null; };
    const pop = need => st.pop >= need ? null : st.pop >= S.beds() && nextHouse() ? P1('house' + st.b.houses) : st.raw + bagN('meat') < 4 && st.cooked < 4 ? { k: 'meat' } : Object.assign({ popWait: 1 }, side() || {});
    switch (st.goal) {
      case 0: return P1('quarry'); case 1: return P1('house0'); case 2: return P1('grill') || pop(8); case 3: return P1('mine'); case 4: return P1('wh'); case 5: return P1('sled', 'hire_sled');
      case 6: return (st.hire.hunter ? null : P1('hire_hunter')) || pop(12); case 7: { const u = upPads()[0]; return u && (gap(u) ? { k: gap(u) } : { p: u }); }
      case 8: return P1('smoke') || (n < 5 ? { k: 'meat' } : crew() || (S.store.stone < 14 ? { k: 'stone' } : S.store.coal < 4 ? { k: 'coal' } : side()));
      default: {
        const g = st.goal - (n > 4 ? 1 : 0), left = S.GOALS.length - 1 - st.goal;       // 第 5、6 關多一步稻草人／熱水管
        if (st.goal === 9 && n > 4) return P1('scare0') || { idle: '？' };
        if (g === 9) return P1('tower2', 'tower3') || { idle: '？' };
        if (g === 10) return (st.b.houses < 3 ? P1('house' + st.b.houses) : null) || pop(18);
        if (g === 11) { const u = upPads()[0]; return gap(u) ? { k: gap(u) } : { p: u }; }
        if (g === 12) return (st.b.houses < N.houses ? P1('house' + st.b.houses) : null) || pop(N.pop);
        if (left > 0) return crew() || (S.store.stone < N.stone ? { k: 'stone' } : { k: 'coal' });
        const l = S.lacks(); if (st.fuel < 75) return { fuel: 1 }; if (S.store.stone < N.stone) return { k: 'stone' }; if (S.store.coal < N.coal) return { k: 'coal' }; if (S.store.smoked < N.smoked) return n < 5 ? { k: 'meat' } : { k: 'stone' }; if (st.pop < N.pop) return pop(N.pop); return { idle: l.join() || '等天災' }; }
    }
  };
  const cashWait = () => { const t1 = T; if (st.raw + bagN('meat') < 6 && st.b.grill && S.hares.some(h => h.alive)) gather('meat'); else if (S.store.plank < 34) gather('plank'); else if (st.b.quarry && S.store.stone < 34 && !(S.ripe && !S.ripe())) gather('stone'); else idle(1, 'wait', '等錢'); R.cashWait = (R.cashWait || 0) + T - t1; };
  for (let i = 0; i < 400; i++) S.step(0.05); T = 0;                                  // 開場動畫
  const tr = w => { if (opt.trace) console.log('TR', Math.round(T), w, S.bag.length + ':' + bagN('plank') + '/' + bagN('stone') + '/' + bagN('coal') + '/' + bagN('meat'), 'st', S.store.plank, S.store.stone, S.store.coal, S.store.smoked || 0, 'f' + Math.round(st.fuel), 'hp' + Math.round(hero.hp), 'w' + S.wolves.length, '$' + save.cash, 'raw' + st.raw + '/' + st.cooked, 'pop' + st.pop, 'at', Math.round(P.position.x), Math.round(P.position.z)); };
  let guard = 0; const wall = performance.now();
  while (!st.done && T < MAX && guard++ < 6000 && performance.now() - wall < (opt.wall || 60000)) {
    const t0 = T;
    if (E && st.dis === 2 && S.gongNow() >= 0) { tr('敲鑼'); const q = E.gong(), i = S.mig.i; go(q[0], q[1], 0.5, () => S.gongNow() < 0); idle(0.4, 'act'); if (S.mig.gong && !R['gong' + i]) R['gong' + i] = +S.mig.t.toFixed(1); }
    else if (E && st.dis === 2) { tr('災'); const el = S.herd.find(m => m.elder && !m.away && m.d > 0); if (st.fuel < 35) refuel(); else if (el && hero.hp > 50 && D(el.x, el.z) < 16) { mode = 'fight'; const a = Math.atan2(P.position.x - el.x, P.position.z - el.z); steer(el.x + Math.sin(a) * 3.6, el.z + Math.cos(a) * 3.6, 0.4); tick(); } else if (D(0, -4.6) > 2) go(1.8, -5, 1.4, () => S.gongNow() >= 0); else idle(0.3, 'act'); }
    else if (st.dis === 2) { tr('災');                                                               // 天災：待在石爐南邊，紅圈來了就閃
      const c = S.circles && S.circles.find(q => Math.hypot(P.position.x - q.x, P.position.z - q.z) < 4); mode = 'act';
      if (st.fuel < 35) { refuel(); } else if (c) { const a = Math.atan2(P.position.x - c.x, P.position.z - c.z); for (let q = 0; q < 14; q++) { steer(c.x + Math.sin(a) * 6, c.z + Math.cos(a) * 6, 0.5); if (!tick()) break; } stop(); } else if (D(0, 14) > 3) go(0, 14, 1.5); else idle(0.3, 'act');
    } else if (hero.hp < 40) { tr('回血'); go(COLD[0], COLD[1], 1.2); mode = 'wait'; waitKey = '回血'; let t = 0; stop(); while (hero.hp < 80 && t < 12) { t += DT; if (!tick()) break; } if (T === t0) idle(0.5); }
    else if (S.wolves.length && hero.hp > 45 && S.wolves.some(w => D(w.x, w.z) < 14 || w.tgt && w.tgt !== 'hero')) { const w = S.wolves.slice().sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0]; mode = 'fight'; tr('打狼'); if (D(w.x, w.z) > 6) go(w.x, w.z, 4, () => w.hp <= 0 || !S.wolves.includes(w)); mode = 'fight'; let t = 0; while (S.wolves.includes(w) && t < 3 && hero.hp > 40) { steer(w.x, w.z, 2); t += DT; if (!tick()) break; } stop(); }
    else if (st.fuel < 30) { tr('補火'); refuel(); }
    else if (bagN('meat') >= 4 && st.b.grill || full() && bagN('meat') && st.b.grill) { if (go(GRILL[0], GRILL[1], 1.2)) { mode = 'act'; let t = 0; while (bagN('meat') && t < 4) { t += DT; if (!tick()) break; } } }
    else { const w = want(); tr(w && (w.p ? w.p.id : w.k || w.idle || 'wait')); if (!w) idle(1, 'wait', '沒事做'); else if (w.fuel) refuel(); else if (w.anvil) { if (go(E.anvil[0], E.anvil[1], 1.2, alarm)) idle(1.5, 'act'); } else if (w.p) { if (!pay(w.p)) idle(0.5); } else if (w.k === 'cash') { cashWait(); } else if (w.k) gather(w.k, w.n || 99); else idle(1, 'wait', w.idle || '等居民'); }
    if (T === t0 && !idle(0.2)) break;
  }
  R.end = st.done ? '過關' : '沒過關（第 ' + (st.goal + 1) + ' 步，還缺 ' + S.lacks().join('、') + '）'; R.min = +(T / 60).toFixed(1); R.pop = st.pop; R.cash = save.cash;
  const tot = Object.values(R.use).reduce((a, b) => a + b, 0); for (const k in R.use) R.use[k] = Math.round(R.use[k] / tot * 100) + '%'; for (const k in R.waitWhy) R.waitWhy[k] = Math.round(R.waitWhy[k]);
  return R;
};
