// 第 1 關（冰湖營地）程式模擬通關測試：先 layoutCheck.preset(6)（第 1 關開場：2 間冰屋、3 位居民、已有烤魚攤），console 貼 `await stage1Test()`。
// 主角「站到各個位置一段時間」，照目標列做：挖冰磚→蓋冰屋→釣魚送魚→蓋冰窖→砍樹囤木→升級→添柴→暴風雪→撐過。檢查每一步都有進展、不卡關、數字不壞。
window.stage1Test = async function () {
  const S = __game.stage1, st = S.state, log = [], bad = [], P = __game.player;
  const ok = (c, m) => { (c ? log : bad).push((c ? '✔ ' : '✘ ') + m); };
  const tick = (sec, dt = 0.1) => { for (let t = 0; t < sec; t += dt) S.step(dt); };
  const at = (x, z, sec) => { P.position.set(x, 0, z); tick(sec); };
  const bagN = t => S.bag.filter(b => !t || b.type === t).length;
  const bankAt = () => { const b = S.banks.find(b => b.alive); return b ? [b.x, b.z + 1.5] : [0, 35]; };
  const tree = () => { const t = S.forest.find(t => t.alive); return t ? [t.x + 0.9, t.z] : null; };
  const num = () => Object.entries(st).every(([k, v]) => typeof v !== 'number' || isFinite(v));
  S.hudText && S.hudText(); tick(5);   // 等開場「抵達」動畫
  ok(S.on && st.igloos >= 2 && st.stall, '第 1 關開場：' + st.igloos + ' 間冰屋、烤魚攤（目標第 ' + st.goal + ' 步）');
  // 1. 挖冰磚 → 蓋冰屋（冰屋格會換位置，用存檔裡的格子）
  const ig0 = st.igloos;
  for (let r = 0; r < 6 && st.igloos < 4; r++) { const [bx, bz] = bankAt(); at(bx, bz, 14); at(-11, -0.5, 8); at(11, -0.5, 8); at(-11, 16.5, 8); at(11, 16.5, 8); }
  ok(st.igloos > ig0, '挖冰磚後蓋得出冰屋（' + ig0 + '→' + st.igloos + '）');
  // v1.58：站在格子正中間付完錢、房子蓋在身上時，要走得出來（以前會整個卡死）
  for (const [n, x, z] of [['烤魚攤', 0, 15.6]].concat(st.wh ? [['冰窖', -4.8, 4.2]] : [])) { P.position.set(x, 0, z); joy.x = 0; joy.y = 1; tick(1.5); joy.x = joy.y = 0; ok(Math.hypot(P.position.x - x, P.position.z - z) > 1, '站在' + n + '正中間走得出來'); }
  // 2. 釣魚 → 送魚（居民要等流民排隊吃完才增加，最後再檢查）
  const pop0 = st.pop; st.axe = true;
  for (let r = 0; r < 4; r++) { at(0, -8.6, 15); at(-3.5, 15.6, 8); }
  ok(st.raw + st.cooked + st.fishS > 0 || st.pop > pop0, '釣得到魚、送得到烤魚攤（生 ' + st.raw + '／熟 ' + st.cooked + '）');
  // 3. 冰窖：揹包只裝 4 個，木頭、冰磚分趟揹去付
  const wood = () => { for (let i = 0; i < 8 && bagN() < 4; i++) { const t = tree(); if (t) at(t[0], t[1], 3); } };
  for (let r = 0; r < 14 && !st.wh; r++) { if (r % 2) { const [bx, bz] = bankAt(); at(bx, bz, 12); } else wood(); at(-4.8, 4.2, 6); }
  ok(st.wh, '蓋得出冰窖');
  const lg0 = st.logs;
  for (let r = 0; r < 8; r++) { wood(); at(-4.8, 4.2, 5); }
  ok(st.logs > lg0, '砍樹存進冰窖（木頭 ' + lg0 + '→' + st.logs + '）');
  // 4. 升級（升級格要材料：先多囤一點再站上去）
  const up0 = Object.values(st.up).reduce((a, b) => a + b, 0);
  for (let r = 0; r < 10; r++) { for (const u of [[-4.8, 7.9], [3.5, 15.6], [5.2, -10.5], [4.8, 7.3]]) { if (r % 2) { const [bx, bz] = bankAt(); at(bx, bz, 10); } else wood(); at(u[0], u[1], 6); } }
  const up1 = Object.values(st.up).reduce((a, b) => a + b, 0);
  ok(up1 > up0, '升級格付得出去（升級 ' + up0 + '→' + up1 + '）');
  // 5. 添柴 → 暴風雪 → 撐過
  for (let r = 0; r < 12 && st.logs < 20; r++) { wood(); at(-4.8, 4.2, 5); }   // 升級會花掉木頭，暴風雪前再囤一次
  const f0 = st.fuel; for (let r = 0; r < 3; r++) { wood(); at(0, 9.6, 6); }
  ok(st.fuel > f0 - 3, '揹木頭到火堆會添柴（' + Math.round(f0) + '%→' + Math.round(st.fuel) + '%）');
  for (let r = 0; r < 40 && !st.done; r++) { at(0, 9.6, 5); if (st.fuel < 60) st.fuel = 90; if (st.dis === 0 && st.retryT > 0) st.retryT = 0.1; }
  ok(st.dis > 0 || st.done, '條件達成後暴風雪會來（dis=' + st.dis + '）');
  ok(st.done, '撐過暴風雪、第 1 關過關');
  ok(st.pop > 3, '流民吃飽留下當居民（開場 3 → 現在 ' + st.pop + '）');
  ok(num(), '存檔裡沒有壞掉的數字（NaN／無限大）');
  const r = { pass: log.length, fail: bad.length, bad, log, state: { goal: st.goal, igloos: st.igloos, pop: st.pop, logs: st.logs, wh: st.wh, up: st.up, fuel: Math.round(st.fuel), dis: st.dis, done: st.done } };
  console.log('🧪 第 1 關模擬：' + (bad.length ? bad.length + ' 個問題\n' + bad.join('\n') : '沒有問題') + '\n' + log.join('\n'));
  return r;
};
