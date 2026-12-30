// ===== 帶路箭頭（v1.59b，第 1、3～6 關）：目標列只寫「去北邊冰洞」「南邊大雪堆」，手機畫面看不出哪邊是北 =====
// 腳邊的黃色箭頭指方向（目的地太遠、在畫面外才出現；要出圍欄就先指向門），目的地上面一個跳動的黃色錐（跟第 2 關同一個）。
// 只指「現在這一步該去哪」：揹包有東西就指交付的地方，還缺材料就指最近的材料，火快熄了先指補火。waypoint.target() 給 tools/follow.js 測試用。
const waypoint = (() => {
  const chev = (() => {
    const mk = (k, c, o) => { const s = new THREE.Shape([[0, 0.62], [0.52, -0.3], [0.2, -0.16], [0, -0.42], [-0.2, -0.16], [-0.52, -0.3]].map(([x, y]) => new THREE.Vector2(x * k, y * k + (k - 1) * 0.02)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = o; m.userData.noInk = true; return m; };
    const g = new THREE.Group(); g.add(mk(1.3, 0x5a3a00, 23), mk(1, 0xffc400, 24)); g.userData.noInk = true; g.visible = false; scene.add(g); return g;
  })();
  const D = (x, z) => Math.hypot(player.position.x - x, player.position.z - z);
  const near = L => { let b = null, d = 1e9; for (const o of L || []) if (o.alive !== false) { const q = D(o.x, o.z); if (q < d) { d = q; b = o; } } return b && { x: b.x, z: b.z }; };
  const at = p => ({ x: p[0], z: p[1] });
  const cur = () => typeof stage1 !== 'undefined' && stage1.on ? stage1 : [typeof stage3 !== 'undefined' && stage3, typeof stage4 !== 'undefined' && stage4, typeof stage5 !== 'undefined' && stage5, typeof stage6 !== 'undefined' && stage6, typeof stage7 !== 'undefined' && stage7].find(s => s && s.on) || null;

  // ---- 第 1 關 ----
  const s1 = { door: false, fire: false };
  function goal1(S) {
    const st = S.state, n = k => S.bag.filter(b => b.type === k).length, cap = 4 + 2 * st.up.bag, wood = n('log') + n('twig'), tree = () => near(st.axe ? S.forest : S.twigs), door = { x: -4.8, z: 6.6 };
    s1.door = !!st.wh && (S.bag.length >= cap || (s1.door && n('log') + n('brick') > 0)); s1.fire = st.fuel < 25 || (s1.fire && st.fuel < 60 && wood > 0); const full = S.bag.length >= cap || s1.door;
    if (s1.fire || (st.goal >= S.GOALS.length - 1 && st.fuel < S.CF.need.fuel + 15)) return wood ? { x: 0, z: 10.4 } : full ? unload(S) : tree();
    if (n('fish') && st.stall && (full || st.goal !== 3 || n('fish') >= 2) && n('fish') + wood + n('brick') >= Math.min(cap, 2)) return { x: -3.5, z: 15.6 };
    const pay = (pos, needW, needB) => { const w = needW - wood, b = needB - n('brick'), sw = Math.max(0, w - st.logs), sb = Math.max(0, b - st.bricks); if ((sw <= 0 && sb <= 0) || (full && ((needW > 0 && wood) || (needB > 0 && n('brick'))))) return at(pos); if (full) return unload(S); return sb > 0 && needB > n('brick') ? near(S.banks) : tree(); };
    const igloo = () => pay(S.SLOTS[Math.min(3, st.igloos)], 0, S.price() - S.paid('igloo').b);
    const fish = () => st.raw + st.cooked + n('fish') >= 4 && !full ? null : { x: 0, z: -7.9 };
    const people = need => st.pop >= need ? null : st.pop >= st.igloos * 2 && st.igloos < 4 ? igloo() : fish();
    switch (st.goal) {
      case 0: return igloo();
      case 1: return pay([0, 11.7], S.CF.axePrice - S.paid('axe0').w, 0);
      case 2: return pay([0, 15.6], S.CF.stallWood - S.paid('stall').w, S.CF.stallBrick - S.paid('stall').b);
      case 3: return people(2);
      case 4: return st.igloos < S.CF.need.igloos && st.pop >= st.igloos * 2 ? igloo() : people(S.CF.need.pop);
      case 5: return st.pop < S.CF.whPop ? people(S.CF.whPop) : pay([-4.8, 4.2], S.CF.whWood - S.paid('wh').w, S.CF.whBrick - S.paid('wh').b);
      case 6: return full ? (n('log') ? door : { x: 0, z: 10.4 }) : near(S.forest);
      case 7: { const u = S.ups.filter(q => q.ok() && st.up[q.k] < 2).map(q => ({ q, w: q.cost[st.up[q.k]][0] - q.paid.w, b: q.cost[st.up[q.k]][1] - q.paid.b })).sort((a, b) => a.w + a.b * 1.5 - b.w - b.b * 1.5)[0]; return u ? pay(u.q.pos, u.w, u.b) : null; }
      default: return st.logs < S.CF.needLogs ? (full ? (n('log') ? door : { x: 0, z: 10.4 }) : near(S.forest)) : null;
    }
  }
  // v1.59p：冰窖還沒蓋、揹包塞滿冰磚時，火堆不收冰磚，以前箭頭還是指火堆，火熄了就撿不了柴、永遠卡住。改成指「還收冰磚」的格子，騰出揹包再去撿柴
  const brickPad = S => { const st = S.state; if (st.pop >= S.CF.whPop && S.paid('wh').b < S.CF.whBrick) return { x: -4.8, z: 4.2 }; if (st.igloos < S.SLOTS.length) return at(S.SLOTS[st.igloos]);
    const u = S.ups.find(q => q.ok() && st.up[q.k] < 2 && q.paid.b < q.cost[st.up[q.k]][1]); return u ? at(u.pos) : null; };
  const unload = S => S.state.wh && S.bag.some(b => b.type !== 'twig') ? { x: -4.8, z: 6.6 } : S.bag.some(b => b.type === 'fish') && S.state.stall ? { x: -3.5, z: 15.6 } : !S.bag.some(b => b.type !== 'brick') && brickPad(S) || { x: 0, z: 10.4 };

  // ---- 第 3～6 關（四關的格子、建築位置、目標順序一樣，第 5、6 關多一步）----
  const RATE = { plank: 2, stone: 3, coal: 3 }, stick = { store: false, fire: false, grill: false };   // stick：開始卸貨／補火就做到完，不會卸一個又叫你回去採
  function goal3(S) {
    const st = S.state, lv = save.stage, N = S.CF.need, n = k => S.bag.filter(b => b.type === k).length, full = S.bag.length >= S.CF.cap + 3 * (st.bagLv || 0), have = k => k === 'cash' ? save.cash : n(k) + S.store[k];
    const pad = id => { const p = S.pads.find(q => q.id === id); return p && p.show() && p.cost() ? p : null; };
    const wr = st.b.wh ? S.BLD.wh : S.BLD.tent, wa = Math.atan2(-wr[0], 10 - wr[1]), store = { x: wr[0] + Math.sin(wa) * 2.5, z: wr[1] + Math.cos(wa) * 2.5 }, grill = { x: 0, z: 19.6 }, fire = { x: 0, z: 12 };
    const fuels = { 3: ['coal', 'plank'], 4: ['coal', 'plank'], 5: ['stone', 'plank'], 6: ['plank'] }[lv] || ['plank'];
    stick.store = full || (stick.store && n('plank') + n('stone') + n('coal') > 0); stick.fire = st.fuel < 25 || (stick.fire && st.fuel < 60 && fuels.some(k => n(k))); stick.grill = !!st.b.grill && (n('meat') >= 4 || (stick.grill && n('meat') > 0));
    const src = k => {
      if (stick.store && !(k === 'meat' && st.b.grill && n('meat'))) return store;
      if (k === 'meat' || k === 'cash') return stick.grill || (full && n('meat')) ? grill : near(S.hares);
      if (k === 'stone' && st.b.quarry && !st.buried_quarry) return at(S.STAND.quarry); if (k === 'coal' && st.b.mine && !st.buried_mine) return at(S.STAND.mine);
      return near(S.forest);
    };
    if (stick.fire) return fuels.some(k => n(k)) ? fire : full ? store : fuels[0] === 'coal' && st.b.mine && !st.buried_mine ? at(S.STAND.mine) : near(S.forest);
    if (stick.grill) return grill;
    const pay = p => { // 缺的可以用錢補（跟付款格同一個算法）；差最多的那一樣去拿
      if (!p) return null; const c = p.cost(); let cash = c.cash ? save.cash - c.cash : S.cashFree(), miss = null, m = 0; if (cash < 0) return src('cash');
      for (const k in c) if (k !== 'cash') { const d = c[k] - have(k) - (p.paid[k] || 0); if (d > 0) { cash -= d * RATE[k]; if (d > m) { m = d; miss = k; } } }
      return cash >= 0 ? { x: p.x, z: p.z } : src(miss);
    };
    const first = (...ids) => { for (const id of ids) { const p = pad(id); if (p) return pay(p); } return null; }, sum = c => Object.values(c).reduce((a, b) => a + b, 0);
    const cheap = () => pay(S.pads.filter(p => p.up && p.show() && p.cost()).sort((a, b) => sum(a.cost()) - sum(b.cost()))[0]);
    // 等居民上門的空檔：指去雇還沒雇的人、最便宜的升級、囤過關要的東西，不讓人站著發呆
    const side = () => {
      if (st.goal < 7) return n('meat') ? src('meat') : null;
      const h = ['hunter', 'sled', 'quarry', 'mine'].map(k => pad('hire_' + k)).find(p => p && save.cash >= (p.cost().cash || 0)); if (h) return { x: h.x, z: h.z };
      const u = cheap(); if (u) return u; if (st.b.houses < N.houses && pad('house' + st.b.houses)) return first('house' + st.b.houses);
      if (st.b.quarry && S.store.stone < N.stone) return src('stone'); if (st.b.mine && S.store.coal < N.coal) return src('coal'); return null;
    };
    const people = need => st.pop >= need ? null : st.pop >= S.beds() ? first('house' + st.b.houses) : st.raw + st.cooked < 6 ? src('meat') : side();
    const g = st.goal, late = g - (lv > 4 ? 1 : 0), crew = () => { for (const k of ['quarry', 'mine']) if (st.hire[k] < 1 && pad('hire_' + k) && save.cash >= pad('hire_' + k).cost().cash) return pay(pad('hire_' + k)); return null; };
    if (g <= 5) return [() => first('quarry'), () => first('house0'), () => first('grill') || people(8), () => first('mine'), () => first('wh'), () => first('sled', 'hire_sled')][g]();
    if (g === 6) return (st.hire.hunter ? null : first('hire_hunter')) || people(12);
    if (g === 7) return cheap();
    if (g === 8) return first('smoke') || (lv < 5 ? src('meat') : crew() || src('stone'));
    if (g === 9 && lv > 4) return first('scare0');
    if (late === 9) return first('tower2', 'tower3');
    if (late === 10) return (st.b.houses < 3 ? first('house' + st.b.houses) : null) || people(18);
    if (late === 11) return cheap();
    if (late === 12) return (st.b.houses < N.houses ? first('house' + st.b.houses) : null) || people(N.pop);
    if (g < S.GOALS.length - 1) return crew() || src(S.store.stone < N.stone ? 'stone' : 'coal');
    if (st.fuel < N.fuel + 15) return fuels.some(k => n(k)) ? fire : src(fuels[0] === 'coal' && st.b.mine ? 'coal' : 'plank');
    if (S.store.stone < N.stone) return src('stone'); if (S.store.coal < N.coal) return src('coal'); if (S.store.smoked < N.smoked) return src(lv < 5 ? 'meat' : 'stone'); if (st.pop < N.pop) return people(N.pop); return null;
  }
  // ---- 第 7 關：這一步要做什麼寫在 S.STEPS，位置寫在 S.geo ----
  function goal7(S) {
    const st = S.state, N = S.CF.need, E = S.geo, n = k => S.bag.filter(b => b.type === k).length, full = S.bag.length >= S.CF.cap + 3 * (st.bagLv || 0), have = k => k === 'cash' ? save.cash : n(k) + S.store[k], sum = c => Object.values(c).reduce((a, b) => a + b, 0);
    const pad = id => { const p = S.pads.find(q => q.id === id); return p && p.show() && p.cost() ? p : null; }, store = at(E.store()), grill = at(E.grill), fire = at(E.fire);
    stick.store = full || (stick.store && ['plank', 'stone', 'coal'].some(k => n(k) && S.store[k] < S.storeCap())); stick.fire = st.fuel < 25 || (stick.fire && st.fuel < 60 && (n('coal') || n('plank'))); stick.grill = !!st.b.grill && (n('meat') >= 4 || (stick.grill && n('meat') > 0));
    const ore = () => at(S.STAND.quarry), coke = () => at(S.STAND.mine);
    const src = k => {
      if (stick.store && !(k === 'meat' && st.b.grill && n('meat'))) return store;
      if (k === 'smoked') return n('stone') + n('coal') > 5 ? store : S.store.coal < 6 && st.b.mine ? coke() : ore();
      if (k === 'meat' || k === 'cash') return stick.grill || (full && n('meat')) ? grill : near(S.hares);
      if (k === 'stone' && st.b.quarry && !st.buried_quarry) return ore(); if (k === 'coal' && st.b.mine) return coke();
      return near(S.forest);
    };
    if (stick.fire) return n('coal') || n('plank') ? fire : full ? store : st.b.mine ? coke() : near(S.forest);
    if (stick.grill) return grill;
    const pay = p => { if (!p) return null; const c = p.cost(); let cash = c.cash ? save.cash - c.cash : S.cashFree(), miss = null, m = 0; if (cash < 0) return st.order && S.store.smoked >= 2 ? at(E.anvil) : src('cash');
      for (const k in c) if (k !== 'cash') { const d = c[k] - have(k) - (p.paid[k] || 0); if (d > 0) { if (k === 'smoked') return src('smoked'); cash -= d * RATE[k]; if (d > m) { m = d; miss = k; } } } return cash >= 0 ? { x: p.x, z: p.z } : src(miss); };
    const first = (...ids) => { for (const id of ids) { const p = pad(id); if (p) return pay(p); } return null; }, ups = () => S.pads.filter(p => p.up && p.show() && p.cost()).sort((a, b) => sum(a.cost()) + (a.cost().smoked || 0) * 2 - sum(b.cost()) - (b.cost().smoked || 0) * 2)[0];
    const idle = () => { // 等居民上門的空檔：雇人、打訂單、升級、蓋房子、囤貨
      for (const k of ['quarry', 'mine', 'hunter', 'sled']) { const p = st.goal >= 7 && pad('hire_' + k); if (p && save.cash >= p.cost().cash) return { x: p.x, z: p.z }; }
      if (st.order && S.store.smoked >= S.keepIron() + 2) return at(E.anvil); if (st.goal >= 8) { const u = ups(); if (u && S.upN() < N.ups) return pay(u); if (st.b.houses < N.houses) return first('house' + st.b.houses); }
      if (st.raw + st.cooked < 6 && st.b.grill) return src('meat'); if (S.store.stone < N.stone) return src('stone'); if (st.b.mine && S.store.coal < N.coal) return src('coal'); return null; };
    const people = need => st.pop >= need ? null : st.pop >= S.beds() ? first('house' + st.b.houses) : st.raw + st.cooked < 5 ? src('meat') : idle();
    const g = S.STEPS[st.goal]; let r = g.buy ? first(...g.buy.filter(id => !(st.hire[id.slice(5)] >= 1))) : null; if (r) return r;   // 工人這一步只要雇 1 個，第二個以後有空再雇
    if (g.iron) return src('smoked'); if (g.order) return S.store.smoked < 2 && !(st.order && st.order.prog) ? src('smoked') : st.order ? at(E.anvil) : S.store.smoked < 10 ? src('smoked') : idle();
    if (g.houses) return (st.b.houses < g.houses ? first('house' + st.b.houses) : null) || people(g.pop); if (g.pop) return people(g.pop); if (g.ups) return pay(ups());
    if (g.last && st.fuel < N.fuel + 12) return n('coal') || n('plank') ? fire : src('coal');
    if (S.storeCap() < N.stone) return pay(pad('up_wh')); if (S.store.coal < N.coal * 0.6) return src('coal'); if (S.store.stone < N.stone) return src('stone'); if (S.store.coal < N.coal) return src('coal'); if (S.store.smoked < N.smoked) return src('stone'); if (st.pop < N.pop) return people(N.pop); return null;
  }
  function target() {
    const S = cur(); if (!S || S.state.done) return null; if (S.gongNow && S.gongNow() >= 0) return at(S.geo.gong()); if (S.state.dis > 1) return null;                    // 天災的時候不插嘴
    // v1.59c：打狼的時候只指「離你還很遠的狼」（紅色）。砲塔被咬壞那一側，狼會在畫面外一直啃房子，狼沒打完整個營地都不會自己修
    if (S.wolves && S.wolves.length) { const w = near(S.wolves); return w && D(w.x, w.z) > 9 && hero.hp > 45 ? { x: w.x, z: w.z, foe: true } : null; }
    return S === stage1 ? goal1(S) : S.geo ? goal7(S) : goal3(S);
  }
  // 圍欄裡外不同邊就先指向門。v1.59o：改成真的找最短的路（門裡、門外、圍欄外四個角當路口，走不過圍欄的不連）。
  // 以前只比「到門多遠＋門到目的地多遠」，沒看中間隔著圍欄：人在南門邊、要去北邊山腳，箭頭會叫人出南門、出去又叫人進來，在門口來回好幾分鐘
  const webs = {};
  function web(one) {
    const k = one ? 1 : 3; if (webs[k]) return webs[k];
    const R = one ? { x0: -15, x1: 15, z0: -3, z1: 24 } : { x0: -18, x1: 18, z0: -6, z1: 26 }, G = [[0, R.z0, 0, -1], [0, R.z1, 0, 1]]; if (one) G.push([R.x0, 8.5, -1, 0], [R.x1, 8.5, 1, 0]);
    const inn = (x, z) => x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1;
    const cut = (a, b) => { for (let i = 0; i <= 24; i++) if (inn(a.x + (b.x - a.x) * i / 24, a.z + (b.z - a.z) * i / 24)) return true; return false; };
    const N = []; G.forEach((q, g) => { for (const s of [1.4, -1.4]) N.push({ x: q[0] + q[2] * s, z: q[1] + q[3] * s, g, in: s < 0 }); });
    for (const x of [R.x0 - 2, R.x1 + 2]) for (const z of [R.z0 - 2, R.z1 + 2]) N.push({ x, z, g: -1, in: false });
    const link = (a, b) => (a.in && b.in) || (a.g >= 0 && a.g === b.g) || (!a.in && !b.in && !cut(a, b)), len = (a, b) => link(a, b) ? Math.hypot(a.x - b.x, a.z - b.z) : 1e9;
    return webs[k] = { G, N, inn, len };
  }
  function viaGate(S, t) {
    if (S.geo) { const v = S.via(player.position.x, player.position.z, t.x, t.z); return { x: v[0], z: v[1] }; }
    const { G, N, inn, len } = web(S === stage1), p = player.position, end = q => ({ x: q.x, z: q.z, in: inn(q.x, q.z), g: G.findIndex(g => Math.hypot(q.x - g[0], q.z - g[1]) < 1.6) }), a = end(p), b = end(t);   // 站在門口＝裡外兩邊都通
    if (len(a, b) < 1e9) return t;
    const d = N.map(n => len(n, b)), left = new Set(N.keys());                                             // 從目的地往回算每個路口還有多遠
    while (left.size) { let u = -1; for (const i of left) if (u < 0 || d[i] < d[u]) u = i; left.delete(u); for (const i of left) d[i] = Math.min(d[i], d[u] + len(N[i], N[u])); }
    let w = 0, best = Infinity; N.forEach((n, i) => { const c = len(a, n) + d[i]; if (D(n.x, n.z) > 0.05 && c < best) { best = c; w = i; } });
    return N[w];
  }
  let T = 0, calcT = 0, goal = null, show = 0, hang = 0, lastKey = '';
  function step(dt) {
    const S = cur(); if (!S) return;
    T += dt; if ((calcT -= dt) <= 0) { calcT = 0.25; const q = camMode.on || plan.on ? null : target(), key = q ? Math.round(q.x) + ',' + Math.round(q.z) : ''; if (key === lastKey || ++hang > 1) { goal = q; lastKey = key; hang = 0; } }   // 目的地換了要連續兩次一樣才跟著換，不會左右跳
    const d = goal ? D(goal.x, goal.z) : 0, on = !!goal && d > 1.6; guide.visible = on && !goal.foe;
    if (on) chev.children[1].material.color.setHex(goal.foe ? 0xff4a36 : 0xffc400);
    if (guide.visible) { guide.position.set(goal.x, 3 + Math.abs(Math.sin(T * 4)) * 0.6, goal.z); guide.rotation.y += dt * 3; }
    show += ((on && d > 6 ? 1 : 0) - show) * Math.min(1, dt * 6); chev.visible = show > 0.05; if (!chev.visible || !goal) return;
    const v = viaGate(S, goal), a = Math.atan2(v.x - player.position.x, v.z - player.position.z), r = 2.0 + Math.sin(T * 5) * 0.18;
    chev.position.set(player.position.x + Math.sin(a) * r, player.position.y + 0.12, player.position.z + Math.cos(a) * r); chev.rotation.y = a + Math.PI; chev.children.forEach(m => { m.material.opacity = show; });
  }
  return { step, target, viaGate: t => viaGate(cur(), t) };
})();
