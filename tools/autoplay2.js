// 自動玩家（第 2 關森林營地，v1.59）：照目標列從頭玩到「村莊站穩」（過關點），不傳送、不送資源。
// 用法：layoutCheck.preset(0) 載入開場後 `await autoPlay2({ max: 60, trace: true })`；回傳每一步幾分鐘、買了什麼、死幾次、火熄幾次、時間花在哪。
window.autoPlay2 = function (opt = {}) {
  const DT = 0.05, MAX = (opt.max || 60) * 60, P = player, R = { stage: 2, goals: [], buys: [], down: 0, fireOut: 0, minFuel: 100, gateOut: 0, use: {}, waitWhy: {}, end: '' };
  let T = 0, mode = 'think', why = '', lastGoal = save.goal, goalT = 0, lastFuel = furnace.fuel, lastBuys = save.buys, lastGate = gate.hp, hp0 = hero.hp;
  const D = (x, z) => Math.hypot(P.position.x - x, P.position.z - z), cnt = k => carried.filter(m => m.userData.type === k).length, cap = () => CFG.capacity[save.bag];
  const over = () => save.level >= 1 || T > MAX;
  const tick = () => {
    const ok = document.getElementById('lvOk'); if (paused && $('lvup').style.display !== 'none') { const t = $('lvTitle').textContent; ok.click(); R.story = (R.story || []).concat([[t, Math.round(T)]]); }
    step(DT); T += DT; R.use[mode] = (R.use[mode] || 0) + DT; if (mode === 'wait') R.waitWhy[why] = (R.waitWhy[why] || 0) + DT;
    if (save.goal !== lastGoal) { R.goals.push([lastGoal + 1, +((T - goalT) / 60).toFixed(1), Math.round(T)]); goalT = T; lastGoal = save.goal; }
    if (lastFuel > 0 && furnace.fuel <= 0) R.fireOut++; lastFuel = furnace.fuel; R.minFuel = Math.min(R.minFuel, Math.round(furnace.fuel));
    if (lastGate > 0 && gate.hp <= 0) R.gateOut++; lastGate = gate.hp; if (hero.hp <= 0 && hp0 > 0) R.down++; hp0 = hero.hp; return !over();
  };
  const stop = () => { joy.x = joy.y = 0; };
  const steer = (tx, tz, tol) => { const dx = tx - P.position.x, dz = tz - P.position.z, d = Math.hypot(dx, dz); if (d < tol) { stop(); return true; } const ux = dx / d, uz = dz / d, det = -right.x * fwd.y + fwd.x * right.y; joy.x = (-ux * fwd.y + fwd.x * uz) / det; joy.y = (right.x * uz - right.y * ux) / det; const l = Math.hypot(joy.x, joy.y); if (l > 1) { joy.x /= l; joy.y /= l; } return false; };
  const G = 0.6, X0 = -42, NX = 141; let grid = null, gridT = -9;
  const blocked = (x, z) => { const r = fd(x, z); if (Math.abs(r - FENCE_R) < 0.75 && !inGate(x, z, 0.6, true)) return true; if (!save.east && x > 16 * TS - 1) return true; const [a, b] = pushMine(...pushOut(x, z, 0.5), 0.5); return Math.hypot(a - x, b - z) > 0.05; };
  const build = () => { grid = new Uint8Array(NX * NX); for (let j = 0; j < NX; j++) for (let i = 0; i < NX; i++) if (blocked(X0 + i * G, X0 + j * G)) grid[j * NX + i] = 1; for (const t of trees) if (t.alive && !(t.ore && t.locked)) { const i0 = Math.round((t.x - X0) / G), j0 = Math.round((t.z - X0) / G); for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) if (i >= 0 && j >= 0 && i < NX && j < NX && Math.hypot(X0 + i * G - t.x, X0 + j * G - t.z) < 0.85) grid[j * NX + i] = 1; } gridT = T; };
  const push = (h, v) => { let i = h.push(v) - 1; while (i) { const q = (i - 1) >> 1; if (h[q][0] <= v[0]) break; h[i] = h[q]; i = q; } h[i] = v; };
  const pop = h => { const top = h[0][1], v = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= v[0]) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };
  const path = (tx, tz) => {
    if (T - gridT > 2 || !grid) build(); const c1 = v => Math.max(0, Math.min(NX - 1, Math.round((v - X0) / G))), s = c1(P.position.z) * NX + c1(P.position.x), gi = c1(tx), gj = c1(tz), prev = new Int32Array(NX * NX).fill(-1), cost = new Float64Array(NX * NX).fill(1e9), open = [[0, s]]; cost[s] = 0; prev[s] = s; let best = s, bh = 1e9;
    while (open.length) { const c = pop(open), i = c % NX, j = (c / NX) | 0, h = Math.hypot(i - gi, j - gj); if (h < bh) { bh = h; best = c; if (h < 1) break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NX) continue; const q = b * NX + a, nc = cost[c] + Math.hypot(di, dj); if (nc >= cost[q] || grid[q]) continue; cost[q] = nc; prev[q] = c; push(open, [nc + Math.hypot(a - gi, b - gj), q]); } }
    const out = []; for (let c = best; c !== s; c = prev[c]) out.push([X0 + (c % NX) * G, X0 + ((c / NX) | 0) * G]); out.reverse(); if (bh < 4) out.push([tx, tz]); return out;
  };
  const go = (x, z, tol, until) => { let pts = path(x, z), k = 0, stuck = 0, lx = P.position.x, lz = P.position.z; if (mode !== 'fight') mode = 'walk'; while (D(x, z) > tol) { if (!pts.length) pts = [[x, z]]; while (pts.length > 1 && D(pts[0][0], pts[0][1]) < 0.7) pts.shift(); steer(pts[0][0], pts[0][1], pts.length > 1 ? 0.3 : 0.1); if (!tick()) return false; if (until && until()) break; if (++k % 20 === 0) { if (Math.hypot(P.position.x - lx, P.position.z - lz) < 0.5) { if (++stuck > 4) { R.stuck = (R.stuck || 0) + 1; stop(); return false; } gridT = -9; pts = path(x, z); } else stuck = 0; lx = P.position.x; lz = P.position.z; } } stop(); return true; };
  const idle = (sec, m = 'think', w = '') => { mode = m; why = w; stop(); for (let t = 0; t < sec; t += DT) if (!tick()) return false; return true; };
  const hurt = () => hero.hp < 45;
  const heal = () => { mode = 'wait'; why = '回血'; go(FX, FZ + 1.9, 0.6); let t = 0; while (hero.hp < 90 && t < 12) { mode = 'wait'; why = '回血'; t += DT; if (!tick()) return; } };
  const chop = want => { let g = 0; while (cnt('log') < want && g++ < 12 && !hurt()) { const L = trees.filter(t => t.alive && !t.locked && !t.ore && !t.gone).sort((a, b) => D(a.x, a.z) - D(b.x, b.z)); const t = L[0]; if (!t) return idle(1, 'wait', '等樹'); if (!go(t.x, t.z, 1.6, () => !t.alive)) { idle(0.4); continue; } mode = 'act'; let k = 0; while (t.alive && k < 5) { k += DT; if (!tick()) return; } if (threat()) return; } idle(0.4, 'act'); };
  const threat = () => bears.some(b => b.alive && b.aggro);
  const hunt = want => { let g = 0; while (cnt('meat') < want && g++ < 10 && !hurt()) { const b = bears.filter(b => b.alive).sort((a, c) => D(a.x, a.z) - D(c.x, c.z))[0]; if (!b) return idle(1.5, 'wait', '等熊'); mode = 'fight'; let k = 0; while (b.alive && !hurt() && k < 25) { const x = b.x, z = b.z; if (D(x, z) > 1.8) { if (!go(x, z, 1.7, () => !b.alive || Math.hypot(b.x - x, b.z - z) > 2 || hurt())) break; } mode = 'fight'; k += DT; if (!tick()) return; } mode = 'act'; idle(0.6, 'act'); } };
  const defend = () => { const L = bears.filter(b => b.alive && b.aggro).sort((a, c) => D(a.x, a.z) - D(c.x, c.z)), b = L[0]; if (!b) return; mode = 'fight'; let k = 0; while (b.alive && !hurt() && k < 20) { const x = b.x, z = b.z; if (D(x, z) > 1.8) { if (!go(x, z, 1.7, () => !b.alive || Math.hypot(b.x - x, b.z - z) > 1.5 || hurt())) break; } mode = 'fight'; k += DT; if (!tick()) return; } };
  const stand = (x, z, sec, until, m = 'act') => { if (!go(x, z, 0.8)) return false; mode = m; let t = 0; while (t < sec && !(until && until())) { t += DT; if (!tick()) return false; } return true; };
  const refuel = () => { if (cnt('log') < Math.min(10, cap())) chop(Math.min(cap(), 12)); stand(FX, FZ + 1.4, 3, () => !cnt('log') || furnace.fuel > 96); };
  const deposit = () => { if (save.wh) return stand(wh.pad.position.x, wh.pad.position.z, 5, () => !cnt('log')); const m = mills[0]; return stand(m.inPad.position.x, m.inPad.position.z, 5, () => !cnt('log')); };
  const sellMeat = () => { const m = bbq; return stand(m.inPad.position.x, m.inPad.position.z, 5, () => !cnt('meat')); };
  const collect = () => { const m = mills.find(m => m.out.length && m.outPad.visible); if (m) stand(m.outPad.position.x, m.outPad.position.z, 1); return !!m; };
  const have = u => u.mat === 'plank' || u.mat === 'stone' ? (save.wh ? save.store[u.mat] : 0) : u.mat === 'log' ? cnt('log') : save.cash;
  const left = u => u.price() - u.paid, find = s => unlocks.find(u => !u.done && u.price() != null && u.name().includes(s));
  const canBuy = u => u && !(u.cool > 0) && !(u.need && u.need());
  const buy = u => { const n = u.name(), b0 = save.buys; R.buys.push([n, Math.round(T)]); stand(u.x, u.z, 4, () => save.buys > b0 || have(u) <= 0, 'pay'); if (save.buys > b0) idle(0.6); else R.buys.pop(); return save.buys > b0; };
  // 要買某一格：夠就去付，不夠就去賺（木頭或錢）
  const work = u => {
    if (!u) return idle(1, 'wait', '沒格子'); if (!canBuy(u)) { if (u.cool > 0) return idle(0.5, 'wait', '升級冷卻'); why = u.need && u.need(); return needPop(); }
    const lack = left(u) - have(u); if (lack <= 0 || (u.mat === 'log' && cnt('log') >= cap())) return buy(u);
    if (u.mat === 'log') return chop(Math.min(cap(), left(u))); if (u.mat) { chop(cap()); return deposit(); }
    if (collect()) return; earn();
  };
  const earn = () => { if (save.wh) { const m = cnt('meat'); if (m < Math.min(cap(), 8)) hunt(Math.min(cap(), 8)); return sellMeat(); } chop(cap()); deposit(); for (let t = 0; t < 12 && mills[0].queue; t += 1) idle(1, 'wait', '等鋸木'); collect(); };
  const needPop = () => {                                         // 要人：先看床，再看烤肉
    if (beds() <= save.res) { const L = [find('搭帳篷'), find('改建木屋'), find('蓋民房')].filter(canBuy).sort((a, b) => left(a) - left(b)); if (L.length) return work(L[0]); }
    if (bbq.cookedMeshes.length + bbq.queue + cnt('meat') < 4 || cnt('meat') >= Math.min(cap(), 6)) { if (cnt('meat') < 4) hunt(Math.min(cap(), 8)); return sellMeat(); }
    if (save.wh && !save.tower && find('弩砲塔')) return work(find('弩砲塔'));
    const h = [find('雇用獵人'), find('雇用伐木工')].find(u => canBuy(u) && left(u) <= save.cash); if (h) return buy(h);
    const up = [find('背包擴充'), find('斧頭升級')].filter(u => canBuy(u) && left(u) <= save.cash)[0]; if (up) return buy(up);
    chop(cap()); deposit(); if (!T) idle(1);
  };
  const w0 = performance.now(); let guard = 0;
  while (!over() && guard++ < 5000 && performance.now() - w0 < (opt.wall || 90000)) {
    const t0 = T; if (opt.trace) console.log('TR', Math.round(T), 'g' + save.goal, '$' + save.cash, 'L' + cnt('log') + 'M' + cnt('meat') + '/' + cap(), 'f' + Math.round(furnace.fuel), 'hp' + Math.round(hero.hp), 'res' + save.res + '/' + beds(), 'pl' + (save.store ? save.store.plank : 0), 'food' + (save.store ? save.store.food : 0), 'ck' + bbq.cookedMeshes.length, 'gate' + Math.round(gate.hp), 'buy' + save.buys, mode, Math.round(P.position.x), Math.round(P.position.z), horde.wave ? '獸潮' + horde.wave : horde.warn > 0 ? '獸潮預告' : '');
    idle(0.4);
    if (hurt()) heal();
    else if (threat()) defend();
    else if (furnace.fuel < 35) refuel();
    else if ((horde.warn > 0 || gate.hp < 50) && gate.hp < 90) { chop(Math.min(cap(), 10)); stand(repairPad.position.x, repairPad.position.z, 3, () => !cnt('log') || gate.hp >= 100); }
    else if (horde.wave || horde.warn > 0) { if (furnace.fuel < 70) refuel(); else if (save.wh && !save.tower2 && find('弩砲塔')) work(find('弩砲塔')); else { mode = 'wait'; go(0, -FENCE_R + 3, 1); idle(1, 'wait', '等獸潮'); } }
    else switch (save.goal) {
      case 0: work([find('背包擴充'), find('斧頭升級'), find('搭帳篷')].filter(Boolean).sort((a, b) => (a.mat ? left(a) * 1.5 : left(a)) - (b.mat ? left(b) * 1.5 : left(b)))[0]); break;
      case 1: work(find('蓋倉庫')); break;
      case 2: work(find('營火升級') || find('升級')); break;
      case 3: work(find('開拓東邊')); break;
      default: if (save.wh && (save.tower ? false : save.res >= 6)) work(find('弩砲塔')); else needPop();
    }
    if (T - t0 < 0.45) idle(0.6);
  }
  R.end = save.level >= 1 ? '過關' : '沒過關 第' + (save.goal + 1) + '步'; R.min = +(T / 60).toFixed(1); R.res = save.res; R.cash = save.cash; R.wave = save.hordeDone; const tot = Object.values(R.use).reduce((a, b) => a + b, 0); for (const k in R.use) R.use[k] = Math.round(R.use[k] / tot * 100) + '%'; for (const k in R.waitWhy) R.waitWhy[k] = Math.round(R.waitWhy[k]); return R;
};
