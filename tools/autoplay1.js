// 自動玩家（第 1 關冰湖營地，v1.59）：從頭照目標列走，不傳送、不送資源。用法：清空存檔載入第 1 關後 `await autoPlay1()`。
window.autoPlay1 = function (opt = {}) {
  const S = __game.stage1, st = S.state, P = __game.player, DT = 0.05, MAX = (opt.max || 40) * 60;
  const FIRE = [0, 8.5], WH = [-4.8, 4.2], AXEPAD = [0, 11.7], STALL = [0, 15.6], RAW = [-3.5, 15.6], HOLE = [0, -10.5], SLOTS = [[-11, -0.5], [11, -0.5], [-11, 16.5], [11, 16.5]];
  const UP = { wh: [-4.8, 7.9], stall: [3.5, 15.6], axe: AXEPAD, bag: [4.8, 7.3], rod: [5.2, -10.5] }, COST = { wh: [[10, 8], [20, 16]], stall: [[8, 6], [16, 12]], axe: [[12, 0], [24, 0]], bag: [[10, 0], [24, 0]], rod: [[8, 4], [16, 8]] };
  const R = { stage: 1, goals: [], buys: [], fireOut: 0, minFuel: 100, use: {}, waitWhy: {}, end: '' };
  let T = 0, mode = 'think', why = '', lastGoal = st.goal, goalT = 0, lastFuel = st.fuel;
  const D = (x, z) => Math.hypot(P.position.x - x, P.position.z - z), cap = () => 4 + 2 * st.up.bag, n = k => S.bag.filter(b => b.type === k).length, full = () => S.bag.length >= cap();
  const tick = () => {
    S.step(DT); T += DT; R.use[mode] = (R.use[mode] || 0) + DT; if (mode === 'wait') R.waitWhy[why] = (R.waitWhy[why] || 0) + DT;
    if (st.goal !== lastGoal) { R.goals.push([lastGoal + 1, +((T - goalT) / 60).toFixed(1), Math.round(T)]); goalT = T; lastGoal = st.goal; }
    if (lastFuel > 0 && st.fuel <= 0) R.fireOut++; lastFuel = st.fuel; R.minFuel = Math.min(R.minFuel, Math.round(st.fuel)); return !(st.done || T > MAX);
  };
  const stop = () => { joy.x = joy.y = 0; };
  const steer = (tx, tz, tol) => { const dx = tx - P.position.x, dz = tz - P.position.z, d = Math.hypot(dx, dz); if (d < tol) { stop(); return true; } const ux = dx / d, uz = dz / d, det = -right.x * fwd.y + fwd.x * right.y; joy.x = (-ux * fwd.y + fwd.x * uz) / det; joy.y = (right.x * uz - right.y * ux) / det; const l = Math.hypot(joy.x, joy.y); if (l > 1) { joy.x /= l; joy.y /= l; } return false; };
  const G = 0.6, X0 = -30, Z0 = -17, NX = 101, NZ = 102, RC = { x0: -15, x1: 15, z0: -3, z1: 24 };
  const blocked = (x, z) => {
    const nx = Math.min(Math.abs(x - RC.x0), Math.abs(x - RC.x1)) < 0.6 && z > RC.z0 - 0.6 && z < RC.z1 + 0.6, nz = Math.min(Math.abs(z - RC.z0), Math.abs(z - RC.z1)) < 0.6 && x > RC.x0 - 0.6 && x < RC.x1 + 0.6;
    if ((nz && Math.abs(x) > 1.4) || (nx && Math.abs(z - 8.5) > 1.4)) return true; if (Math.hypot(x - FIRE[0], z - FIRE[1]) < 1.2) return true;
    for (const o of S.igloos) if (Math.hypot(x - o.x, z - o.z) < 3.2) return true; for (const b of S.banks) if (b.alive && Math.hypot(x - b.x, z - b.z) < 1.6) return true;
    if (st.wh && Math.abs(x - WH[0]) < 2.2 && Math.abs(z - WH[1]) < 1.8) return true; if (st.stall && Math.abs(x - STALL[0]) < 2.1 && Math.abs(z - STALL[1]) < 1.4) return true;
    for (const t of S.forest) if (t.alive && Math.hypot(x - t.x, z - t.z) < 0.9) return true; return false;
  };
  const push = (h, v) => { let i = h.push(v) - 1; while (i) { const q = (i - 1) >> 1; if (h[q][0] <= v[0]) break; h[i] = h[q]; i = q; } h[i] = v; };
  const pop = h => { const top = h[0][1], v = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= v[0]) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };
  const path = (tx, tz) => {
    const ci = v => Math.max(0, Math.min(NX - 1, Math.round((v - X0) / G))), cj = v => Math.max(0, Math.min(NZ - 1, Math.round((v - Z0) / G))), s = cj(P.position.z) * NX + ci(P.position.x), gi = ci(tx), gj = cj(tz), prev = new Int32Array(NX * NZ).fill(-1), cost = new Float64Array(NX * NZ).fill(1e9), open = [[0, s]]; cost[s] = 0; prev[s] = s; let best = s, bh = 1e9;
    while (open.length) { const c = pop(open), i = c % NX, j = (c / NX) | 0, h = Math.hypot(i - gi, j - gj); if (h < bh) { bh = h; best = c; if (h < 1) break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const q = b * NX + a, nc = cost[c] + Math.hypot(di, dj); if (nc >= cost[q] || blocked(X0 + a * G, Z0 + b * G)) continue; cost[q] = nc; prev[q] = c; push(open, [nc + Math.hypot(a - gi, b - gj), q]); } }
    const out = []; for (let c = best; c !== s; c = prev[c]) out.push([X0 + (c % NX) * G, Z0 + ((c / NX) | 0) * G]); out.reverse(); if (bh < 3) out.push([tx, tz]); return out;
  };
  const go = (x, z, tol, until) => { let pts = path(x, z), k = 0, stuck = 0, lx = P.position.x, lz = P.position.z; mode = 'walk'; while (D(x, z) > tol) { if (!pts.length) pts = [[x, z]]; while (pts.length > 1 && D(pts[0][0], pts[0][1]) < 0.7) pts.shift(); steer(pts[0][0], pts[0][1], pts.length > 1 ? 0.3 : 0.1); if (!tick()) return false; if (until && until()) break; if (++k % 20 === 0) { if (Math.hypot(P.position.x - lx, P.position.z - lz) < 0.6) { if (++stuck > 4) { R.stuck = (R.stuck || 0) + 1; stop(); return false; } pts = path(x, z); } else stuck = 0; lx = P.position.x; lz = P.position.z; } } stop(); return true; };
  const idle = (sec, m = 'think', w = '') => { mode = m; why = w; stop(); for (let t = 0; t < sec; t += DT) if (!tick()) return false; return true; };
  const near = (L, f = 1e9) => L.filter(o => o.alive).sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0];
  const dump = () => { if (st.wh) { go(WH[0], WH[1] + 2.4, 0.9); mode = 'act'; let t = 0; while ((n('brick') || n('log') || n('fish')) && t < 3) { t += DT; if (!tick()) return; } } };
  const wood = () => st.axe ? 'log' : 'twig', woods = () => n('log') + n('twig') + st.logs, bricks = () => n('brick') + st.bricks;
  const gather = k => {
    if (full()) return false;
    if (k === 'brick') { const b = near(S.banks); if (!b) return idle(1, 'wait', '等雪堆'); if (P.position.z < 25 && !go(0, 26, 1.5)) return; const q = near(S.banks); if (!go(q.x, q.z, 2.2)) return; mode = 'act'; let t = 0; while (q.alive && !full() && t < 5) { t += DT; if (!tick()) return; } return true; }
    if (k === 'twig') { const b = near(S.twigs); if (!b) return idle(1, 'wait', '等枯枝'); go(b.x, b.z, 0.9); return true; }
    if (k === 'log') { const b = near(S.forest); if (!b) return idle(1, 'wait', '等樹'); if (!go(b.x, b.z, 1.8)) return; mode = 'act'; let t = 0; while (b.alive && !full() && t < 5) { t += DT; if (!tick()) return; } return true; }
    if (!go(HOLE[0], HOLE[1] + 2.6, 0.7)) return; mode = 'act'; let t = 0; while (!full() && t < 16) { t += DT; if (!tick()) return; } return true;
  };
  // 站上格子付：東西不夠就先付揹著的，再回去拿
  const bring = (x, z, doneFn, needW, needB) => { // needW/needB：還差幾個（扣掉已付）
    let g = 0; while (!doneFn() && g++ < 40) {
      if (st.fuel < 25) return; const w = needW(), b = needB(), wantW = w > st.logs, wantB = b > st.bricks; if (n('fish')) deliver();
      let k = 0; while (!full() && k++ < 12 && (w - st.logs > n('log') + n('twig') || b - st.bricks > n('brick'))) { const t0 = T; gather(w - st.logs > n('log') + n('twig') ? wood() : 'brick'); if (T === t0) idle(0.3); if (T > MAX) return; }
      if (!go(x, z, 0.9)) { idle(0.5); continue; } mode = 'pay'; let t = 0, s0 = S.bag.length + st.logs + st.bricks, still = 0; while (!doneFn() && t < 12 && still < 0.8) { t += DT; if (!tick()) return; const s1 = S.bag.length + st.logs + st.bricks; if (s1 === s0) still += DT; else { still = 0; s0 = s1; } }
      if (still >= 0.8 && S.bag.length >= cap()) { go(FIRE[0], FIRE[1] + 1.8, 0.5); idle(1.2, 'act'); if (full()) dump(); if (full()) S.bag.splice(0).forEach(q => q.m.parent && q.m.parent.remove(q.m)); }
    }
    if (doneFn()) idle(0.6);
  };
  const deliver = () => { if (!st.stall) return; if (!go(RAW[0], RAW[1], 0.9)) return; mode = 'act'; let t = 0; while (n('fish') && t < 3) { t += DT; if (!tick()) return; } };
  const buy = (id, x, z, w, b, doneFn) => { const key = id.startsWith('igloo') ? 'igloo' : id === 'axe' ? 'axe0' : id.replace('up_', ''); R.buys.push([id, Math.round(T)]); bring(x, z, doneFn, () => Math.max(0, w - S.paid(key).w), () => Math.max(0, b - S.paid(key).b)); R.buys.push([id + '✓', Math.round(T)]); };
  const refuel = () => { let g = 0; while (n('log') + n('twig') < Math.min(cap(), 4) && g++ < 10) { if (full()) dump(); if (full()) break; gather(wood()); if (T > MAX) return; } go(FIRE[0], FIRE[1] + 1.9, 0.6); mode = 'act'; let t = 0; while (n('log') + n('twig') && t < 2.5) { t += DT; if (!tick()) return; } };
  const upgrade = k => { const lv = st.up[k], c = COST[k][lv]; buy('up_' + k, UP[k][0], UP[k][1], c[0], c[1], () => st.up[k] > lv); };
  const popUp = need => { if (st.pop >= st.igloos * 2 && st.igloos < 4) { const i = st.igloos; return buy('igloo' + (i + 1), SLOTS[i][0], SLOTS[i][1], 0, 5 + i, () => st.igloos > i); } if (st.raw + st.cooked + n('fish') + st.fishS < 3) { gather('fish'); return deliver(); } if (n('fish')) return deliver(); if (!st.wh && st.pop >= 3) return buy('wh', WH[0], WH[1], 10, 12, () => st.wh); idle(1, 'wait', '等流民'); };
  const wall = performance.now(); let guard = 0;
  while (!st.done && T < MAX && guard++ < 3000 && performance.now() - wall < 80000) {
    const t0 = T; if (opt.trace) console.log('TR', Math.round(T), 'g' + st.goal, 'bag', S.bag.map(b => b.type[0]).join(''), 'f' + Math.round(st.fuel), 'pop' + st.pop, 'ig' + st.igloos, 'lg' + st.logs, 'br' + st.bricks, 'raw' + st.raw + '/' + st.cooked, 'dis' + st.dis, Math.round(P.position.x), Math.round(P.position.z));
    if (st.dis >= 1 && st.dis < 3) { if (st.fuel < 70 || st.dis === 2) refuel(); else idle(0.5, 'wait', '等暴風雪'); }
    else if (st.fuel < 30) refuel();
    else switch (st.goal) {
      case 0: buy('igloo1', SLOTS[0][0], SLOTS[0][1], 0, 5, () => st.igloos >= 1); break;
      case 1: buy('axe', AXEPAD[0], AXEPAD[1], 8, 0, () => st.axe); break;
      case 2: buy('stall', STALL[0], STALL[1], 6, 4, () => st.stall); break;
      case 3: popUp(2); break; case 4: popUp(6); break; case 5: if (st.pop < 3) popUp(3); else buy('wh', WH[0], WH[1], 10, 12, () => st.wh); break;
      case 6: { let g = 0; while (!full() && g++ < 6) gather('log'); dump(); break; }
      case 7: upgrade(st.up.bag ? 'axe' : 'bag'); break;
      default: if (st.fuel < 70) refuel(); else if (st.logs < 15) { let g = 0; while (!full() && g++ < 6) gather('log'); dump(); } else idle(1, 'wait', '等暴風雪');
    }
    if (T === t0) idle(0.3);
  }
  R.end = st.done ? '過關' : '沒過關 第' + (st.goal + 1) + '步 dis' + st.dis; R.min = +(T / 60).toFixed(1); R.pop = st.pop; const tot = Object.values(R.use).reduce((a, b) => a + b, 0); for (const k in R.use) R.use[k] = Math.round(R.use[k] / tot * 100) + '%'; for (const k in R.waitWhy) R.waitWhy[k] = Math.round(R.waitWhy[k]); return R;
};
