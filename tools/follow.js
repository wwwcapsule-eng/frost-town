// 帶路測試（v1.59b）：只跟著帶路箭頭走的人能不能過關。箭頭指哪就走到哪、站在那裡等箭頭換；沒有箭頭就在火邊等；狼來了就打。
// 用法：第 1 關清空存檔後、第 3～7 關先載入開場（layoutCheck.preset 7／9／11／13／15），再 `await follow()`。回傳過關分鐘、同一個地方站最久、沒有箭頭的秒數。
window.follow = function (opt = {}) {
  const S = [__game.stage1, __game.stage3, __game.stage4, __game.stage5, __game.stage6, __game.stage7].find(s => s && s.on), st = S.state, P = __game.player, hero = __game.hero, DT = 0.05, MAX = (opt.max || 60) * 60, s1 = S === __game.stage1;
  const cold = S.geo ? { x: S.geo.cold[0], z: S.geo.cold[1] } : { x: 0, z: 13 };
  let T = 0, goal = st.goal, gT = 0, last = '', hold = 0, side = 0, sideT = 0, mv = 0, lx = P.position.x, lz = P.position.z; const R = { stage: s1 ? 1 : __game.save.stage, goals: [], none: 0, hold: [0, ''], fireOut: 0, dodge: 0 };
  const D = (x, z) => Math.hypot(P.position.x - x, P.position.z - z), wall = performance.now(); let fuel = st.fuel;
  const steer = (tx, tz) => { let dx = tx - P.position.x, dz = tz - P.position.z, d = Math.hypot(dx, dz) || 1; if (sideT > 0) { const q = side; [dx, dz] = [dx * Math.cos(q) - dz * Math.sin(q), dx * Math.sin(q) + dz * Math.cos(q)]; }
    const ux = dx / d, uz = dz / d, det = -right.x * fwd.y + fwd.x * right.y; joy.x = (-ux * fwd.y + fwd.x * uz) / det; joy.y = (right.x * uz - right.y * ux) / det; const l = Math.hypot(joy.x, joy.y); if (l > 1) { joy.x /= l; joy.y /= l; } };
  while (!st.done && T < MAX && performance.now() - wall < (opt.wall || 80000)) {
    let t = waypoint.target(), tol = 0.7; const W = S.wolves || [];
    if (W.length) { const w = W.slice().sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0]; t = S.gongNow && S.gongNow() >= 0 ? t : hero.hp > 45 ? w : cold; tol = 1.8; }
    else if (!s1 && hero.hp < 45) t = cold;
    if (!t) { R.none += DT; t = s1 ? { x: 0, z: 10.6 } : cold; if (st.dis === 2 && S.circles) { const c = S.circles.find(q => D(q.x, q.z) < 4); if (c) t = { x: c.x + (P.position.x - c.x || 1) * 3, z: c.z + (P.position.z - c.z) * 3 }; } }
    const moving = t.alive !== undefined || t.hp !== undefined, near = D(t.x, t.z) < tol; const v = near ? null : waypoint.viaGate({ x: t.x, z: t.z });
    if (near) { joy.x = joy.y = 0; } else steer(v.x, v.z);
    const k = Math.round(t.x) + ',' + Math.round(t.z); if (near && k === last) { hold += DT; if (hold > R.hold[0]) R.hold = [+hold.toFixed(1), '第' + (st.goal + 1) + '步 ' + k]; } else hold = 0; last = k;
    S.step(DT); T += DT; if (sideT > 0) sideT -= DT;
    if ((mv += DT) > 0.5) { mv = 0; if (!near && Math.hypot(P.position.x - lx, P.position.z - lz) < 0.5) { side = (R.dodge++ % 2 ? -1 : 1) * (0.9 + (R.dodge % 5) * 0.25); sideT = 0.8; } lx = P.position.x; lz = P.position.z; }
    if (fuel > 0 && st.fuel <= 0) R.fireOut++; fuel = st.fuel;
    if (st.goal !== goal) { R.goals.push([goal + 1, +((T - gT) / 60).toFixed(1)]); goal = st.goal; gT = T; }
    if (opt.trace && Math.round(T / DT) % 100 === 0) console.log('TR', Math.round(T), 'g' + (st.goal + 1), 'to', k, 'at', Math.round(P.position.x), Math.round(P.position.z), S.bag.map(b => b.type[0]).join(''), 'f' + Math.round(st.fuel), S.store ? 'st' + S.store.plank + '/' + S.store.stone + '/' + S.store.coal + ' $' + save.cash + ' pop' + st.pop + '/' + S.beds() + ' r' + st.raw + '/' + st.cooked + ' hp' + Math.round(hero.hp) + ' w' + W.length + ' h' + Object.values(st.hire) : 'lg' + st.logs + '/' + st.bricks);
  }
  joy.x = joy.y = 0; R.end = st.done ? '過關' : '沒過關 第' + (st.goal + 1) + '步，箭頭指 ' + last; R.min = +(T / 60).toFixed(1); R.none = Math.round(R.none); return R;
};
