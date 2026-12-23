// 第 2 關（森林營地）程式模擬通關測試（v1.56 加）：先 layoutCheck.preset(0)（開場），console 貼 `await stage2Test()`。
// 過關點＝營地升級成村莊（正式玩法這時跳遷徙卡，往第 3 關）。只測「目標能不能一步一步走完、付款格站得上去、不卡關」，資源和熟肉直接補滿（不測數值難易；難易要作者手機實玩）。
window.stage2Test = async function () {
  const g = __game, P = g.player, s = g.save, bad = [], log = [], seen = [];
  const tick = sec => { for (let t = 0; t < sec; t += 0.1) g.step(0.1); };
  const fill = () => { s.cash = 99999; for (const k in s.store) s.store[k] = k === 'food' ? 80 : 300; s.pile && (s.pile.food = 40); g.furnace.fuel = 100; };   // 火要旺，不然木屋受凍、床位歸零
  let steps = 0;
  for (; steps < 900 && s.level < 1; steps++) {
    fill();
    const ok = document.getElementById('lvOk'); if (ok.offsetParent) ok.click();   // 過場說明卡：像玩家一樣按掉
    for (const m of g.mills) if (m.cookedMeshes) while (m.cookedMeshes.length < 3) { const q = new THREE.Mesh(); (m.g || window.scene || g.camera).add(q); m.cookedMeshes.push(q); }   // 打獵、烤肉省略：熟肉直接補
    if (!s.wh) for (let i = 0; i < 6; i++) { const t = g.trees.find(t => t.alive !== false && !t.dead && (t.hp == null || t.hp > 0)); if (t) { P.position.set((t.x ?? t.position.x) + 0.9, 0, t.z ?? t.position.z); tick(2); } }   // 蓋倉庫要背木頭
    const bear = g.bears.find(b => b.alive && b.aggro);                            // 獸潮：走過去打熊（跟玩家一樣自動揮斧）
    if (bear) { const p = bear.g ? bear.g.position : bear; P.position.set(p.x + 1, 0, p.z); tick(2); continue; }
    const open = g.unlocks.filter(u => !u.done && !(u.cool > 0) && !(u.need && u.need()));
    const u = open[steps % Math.max(1, open.length)];
    if (u) { P.position.set(u.x, 0, u.z); tick(6); } else tick(10);
    if (seen[seen.length - 1] !== s.goal) { seen.push(s.goal); log.push('目標 ' + s.goal + '（第 ' + steps + ' 步，居民 ' + s.res + '，石爐 ' + s.stove + '）'); }
  }
  if (s.level < 1) bad.push('卡在目標 ' + s.goal + '：' + document.getElementById('goal').textContent + '｜付款格：' + g.unlocks.filter(u => !u.done).map(u => u.name() + (u.need && u.need() ? '（' + u.need() + '）' : '')).join('、'));
  // v1.59：新手期放著不管不會失守；被拆光後按「重新搭起來」能接著玩
  $('retry').click(); if (gameOver) bad.push('按「重新搭起來」後還是停在失守畫面'); if (buildings.some(b => b.hp <= 0)) bad.push('重新搭起來後還有倒掉的建築');
  if (!Object.values(s).every(v => typeof v !== 'number' || isFinite(v))) bad.push('存檔有壞掉的數字');
  return { pass: log.length, fail: bad.length, bad, log, state: { goal: s.goal, res: s.res, level: s.level, hordeDone: s.hordeDone, steps } };
};
