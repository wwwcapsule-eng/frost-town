'use strict';
// ===== 第 7 關：高地鐵鎮（v1.59d；設計見 docs/第7關設計.md；介面、付款格、流程沿用第 6 關，資源 stone＝⛏️鐵礦、coal＝⚫焦炭、smoked＝🔩鐵塊，
// 建築 key 沿用：quarry＝礦坑／mine＝焦炭窯／smoke＝熔爐（中央火源）／sled＝鐵匠鋪；scare＝鐵軌和礦車的節數）=====
// 跟前六關不一樣的地方：
//   1. 版面：營地在高台上，北邊是礦脈山壁、南邊是懸崖，只有東西兩條斜坡能上下（height()＝地面高度，人、狼、象走上去會跟著升降）
//   2. 兩段加工：2 鐵礦＋1 焦炭 → 熔爐 → 1 鐵塊（鐵塊不能用錢補）
//   3. 鐵匠鋪接商隊訂單（準時交貨拿大錢，過時只是走掉）
//   4. 礦車：站上去就載著礦滑到熔爐
//   5. 天災「長毛象大遷徙」：3 群，從哪邊來就去敲哪邊的銅鑼，象群會改走台地外面；第 3 群有象王
let stage7;
if (save.stage === 7) stage7 = (() => {
  const S = { on: false };
  const CF = {
    cap: 10, burn: 0.3, coalFuel: 16, plankFuel: 12, arrive: 14, pay: 6, queueMax: 3, baseBeds: 6, houseBeds: 7, treeHp: 3, treeLogs: 3, treeRe: 40, hareRe: 25,
    storeCap: [80, 170, 250], grillMax: [6, 10, 14], grillT: [0.9, 0.6, 0.4], smeltT: [3.4, 2.4, 1.6], loggerLoad: [4, 6, 8], mul: [1, 1.5, 2], towerGap: [1.4, 1.0, 0.7], towerRange: [11, 12.5, 14.5],
    orderGap: [26, 20, 15], orderT: 90, forgeT: [6, 4.6, 3.6], orderIron: 2, cartCap: [0, 8, 14], cartT: 1.9,
    wolfHp: 24, wolfDmg: 5, kingHp: 340, kingDmg: 16, waveGap: 85, warn: 25, herds: 3, herdN: [6, 7, 8], herdSp: 6.2, elderHp: 320, gongT: 2, retry: 30, bldHp: 100,
    need: { houses: 7, pop: 52, towers: 4, ups: 15, fuel: 50, smoked: 40, stone: 130, coal: 70 },
  };
  const st0 = { fuel: 90, pop: 5, bagLv: 0, axeLv: 0, store: { plank: 40, stone: 0, coal: 12, smoked: 0 }, raw: 0, cooked: 0, goal: 0, dis: 0, disT: 0, retryT: 0, arriveT: 6, wave: 0, waveT: 60, done: false, tw: 2, scare: 0, load: 0, order: null, orderT: 8, orders: 0, gv: 2,
    b: { quarry: 0, mine: 0, wh: 0, grill: 0, smoke: 0, sled: 0, houses: 0 },
    up: { stove: 0, quarry: 0, mine: 0, wh: 0, grill: 0, smoke: 0, sled: 0, t0: 0, t1: 0, t2: 0, t3: 0 }, hire: { quarry: 0, mine: 0, hunter: 0, sled: 0 } };
  const s0 = save.s7 || {};
  const st = save.s7 = Object.assign({}, st0, s0, { store: Object.assign({}, st0.store, s0.store), b: Object.assign({}, st0.b, s0.b), up: Object.assign({}, st0.up, s0.up), hire: Object.assign({}, st0.hire, s0.hire) });
  if (st.dis === 2 || st.dis === 3) { st.dis = 0; st.retryT = 10; }                 // 象群跑到一半關掉遊戲：重來一次，不會少一段
  if (st.carry && !st.carried) { st.carried = true; const c = st.carry; if (c.includes('house')) st.b.houses = Math.max(st.b.houses, 1); if (c.includes('tower')) st.tw = Math.max(st.tw, 3); if (c.includes('wh')) st.b.wh = 1; if (c.includes('grill')) st.b.grill = 1; }
  const capN = () => CF.cap + 3 * (st.bagLv || 0);

  // ---- 版面（以格為單位）：高台 36×34，x∈[-18,18]、z∈[-9,25]；北＝礦脈山壁、南＝懸崖；東西兩個口（z＝9）各接一條斜坡到低地 ----
  // 中間一條東西向的路（z 7～11）不放建築：商隊、流民、狼、象群都走這裡。格子以建築為基準（驗算見 S.check）
  const RC = { x0: -18, x1: 18, z0: -9, z1: 25 }, ROAD = 9, GATE_W = 2.2, RAMP = 25, LOW = -2.4;
  const FIRE = [0, 3.5];
  const BLD = { quarry: [0, -10.5, 2.6], mine: [-12, -6.2, 2.4], wh: [-9, 1.2, 1.9], smoke: [0, 3.5, 1.7], sled: [11, 0, 2.0], grill: [0, 14.6, 1.8], tent: [5.4, 3.2, 1.3] };
  const HOUSES = [[-8, 15], [8, 15], [-12.6, 17.4], [12.6, 17.4], [-6.2, 20.6], [6.2, 20.6], [-11.4, 22.4]];
  const TOWERS = [[-15.8, 4.6], [15.8, 4.6], [-15.8, 15.4], [15.8, 15.4]];
  const GONGS = [[-15.6, 11.8], [15.6, 11.8]];
  const RAILS = [2.9, -3.4], RAILS2 = [-2.9, -3.4], CART0 = -7.0, CART1 = 0.6;      // 礦車在 x＝0 的鐵軌上，從坑口滑到熔爐後面
  const PADP = { quarryL: [-4.9, -6.6], quarryR: [5.2, -6.6], mineL: [-16.2, -3.8], mineR: [-8.2, -3.4], whF: [-5.2, 0.4], logger: [-12.9, 0.6], smokeF: [-3.4, 5.7], stoveF: [3.4, 6.7],
    sledF: [7.0, -1.0], grillL: [-3.6, 14.6], grillR: [3.6, 14.6], t0: [-13.0, 5.6], t1: [13.0, 5.6], t2: [-13.0, 13.4], t3: [13.0, 13.4] };
  const QUEUE = [[0, 17.8], [0, 19.2], [0, 20.6]];
  const STAND = { quarry: [2.4, -7.4], mine: [-12, -3.6], sled: [11, 3.0] };
  const PARK = [8.2, 7.9];                                                         // 商隊停車的地方（路邊，鐵匠鋪前）
  const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const inside = (x, z) => x > RC.x0 && x < RC.x1 && z < RC.z1;
  const height = (x, z) => { const a = Math.abs(x); if (z > RC.z1) return LOW; if (a <= RC.x1) return 0; if (a >= RAMP) return LOW; return LOW * smooth((a - RC.x1) / (RAMP - RC.x1)); };
  // 走得到的地方：高台、東西斜坡、兩邊低地
  const valid = (x, z) => { const a = Math.abs(x); if (a < RC.x1 - 0.5) return z > RC.z0 + 0.3 && z < RC.z1 - 0.7; if (a < RAMP) return Math.abs(z - ROAD) < GATE_W - 0.2; return a < 43 && z > -5 && z < 31; };
  const mat = c => M(c);
  const root = new THREE.Group();
  const bag = [], pads = [], ents = [], workers = [], wolves = [], hares = [], forest = [], queue = [], folks = [], shots = [], herd = [];
  let tentDepT = 0, hintT = 0, walk = 0, saveT = 0, inkT = 0, shake = 0, hudTxtT = 0, smokeT = 0, tFlame = 0, axeSpin = 0, hitT = 0, mineHit = 0, rockHit = 0, chopT = 0, grillT = 0, smeltP = 0, feedT = 0, depT = 0, whDepT = 0, fireT2 = 0, shownGoal = '', goalFlash = 0, shownAlert = '', heroH = 0;
  const ell = (m, rx, ry, rz, x, y, z, p = root) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); o.scale.set(rx, ry, rz); o.position.set(x, y, z); p.add(o); return o; };
  const bx = (w, h, d, m, x, y, z, p = root) => { const o = box(w, h, d, m); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (r0, r1, h, m, x, y, z, p = root, n = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); p.add(o); return o; };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grp = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g; };
  const faceFire = (x, z) => Math.atan2(FIRE[0] - x, FIRE[1] - z);
  const C = { rock: 0x767d88, rockD: 0x555c67, rockL: 0x9aa2ad, ore: 0xb4532f, oreL: 0xd9764a, snow: 0xf2f8fc, brick: 0xa8573d, brickD: 0x7d3d2b, iron: 0x59636f, ironL: 0x8b97a3, slate: 0x3f4853, wood: 0x9a6a3c };
  const glowM = c => new THREE.MeshBasicMaterial({ color: c });

  // ---- 地面：一整片會起伏的地（高台深灰岩石＋紅色礦紋，低地是雪），畫在一張貼圖上 ----
  {
    const N = 1024, HALF = 60, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), P = v => (v + HALF) / (2 * HALF) * N, L = v => v / (2 * HALF) * N;
    g.fillStyle = '#dfe9f0'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(190,206,220,.35)'; g.beginPath(); g.ellipse(rnd() * N, rnd() * N, 8 + rnd() * 26, 5 + rnd() * 12, rnd() * 3, 0, 7); g.fill(); }
    g.fillStyle = '#7d848f'; g.fillRect(P(RC.x0 - 1), P(-26), L(38), L(52.2));       // 高台
    for (let i = 0; i < 420; i++) { g.fillStyle = ['#878e99', '#737a85', '#6a717c', '#8f96a0'][i % 4]; const x = -18 + rnd() * 36, z = -12 + rnd() * 37, r = 0.5 + rnd() * 1.5; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + rnd() * 0.5, q = r * (0.7 + rnd() * 0.4); g.lineTo(P(x + Math.cos(a) * q), P(z + Math.sin(a) * q * 0.8)); } g.fill(); }
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = -17 + rnd() * 34, z = -12 + rnd() * 36, a = -0.5 + rnd(); const w = 0.12 + rnd() * 0.2; for (const [c, k] of [['rgba(120,58,38,.55)', 2.1], ['rgba(196,92,58,.8)', 1]]) { let X = x, Z = z, A = a; g.strokeStyle = c; g.lineWidth = L(w * k); g.beginPath(); g.moveTo(P(X), P(Z)); for (let n = 0; n < 7; n++) { A += Math.sin(n * 2.3 + i) * 0.5; X += Math.cos(A) * 0.9; Z += Math.sin(A) * 0.6; if (Math.abs(X) < 17.6 && Z < 24.4) g.lineTo(P(X), P(Z)); } g.stroke(); } }
    const road = (w, c) => { g.strokeStyle = c; g.lineWidth = L(w); g.beginPath(); g.moveTo(P(-46), P(ROAD + 3)); g.quadraticCurveTo(P(-32), P(ROAD), P(-25), P(ROAD)); g.lineTo(P(25), P(ROAD)); g.quadraticCurveTo(P(32), P(ROAD), P(46), P(ROAD + 3)); g.stroke(); };
    road(4.4, '#8a7f74'); road(3.6, '#a5988a'); g.setLineDash([L(0.7), L(1.1)]); for (const o of [-0.7, 0.7]) { g.strokeStyle = 'rgba(110,98,86,.6)'; g.lineWidth = L(0.22); g.beginPath(); g.moveTo(P(-25), P(ROAD + o)); g.lineTo(P(25), P(ROAD + o)); g.stroke(); } g.setLineDash([]);
    for (let i = 0; i < 46; i++) { const a = i / 46, x = -18 + a * 36, z = rnd() < 0.5 ? 23.4 + rnd() * 1.6 : -8 + rnd() * 1.4; g.fillStyle = 'rgba(242,248,252,.9)'; g.beginPath(); g.ellipse(P(x), P(z), L(0.6 + rnd() * 1.1), L(0.3 + rnd() * 0.5), 0, 0, 7); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.flipY = false;
    // 高度網格：1.5 格一點，崖邊多一圈
    const xs = [], zs = []; for (let v = -60; v <= 60; v += 3) { xs.push(v); zs.push(v); } xs.push(-19.6, -18, 18, 19.6, -21.3, 21.3, -23, 23, -25, 25); zs.push(25.2, 26.6, 6.4, 7.0, 11.0, 11.6); const uq = a => [...new Set(a.map(v => +v.toFixed(2)))].sort((p, q) => p - q), X = uq(xs), Z = uq(zs), pos = [], uv = [], idx = [];
    const gy = (x, z) => { const a = Math.abs(x); if (z > 26.5 || a > RAMP) return LOW; if (z > 25.3) return LOW * 0.5; if (a <= 18.01) return 0; if (z >= 6.9 && z <= 11.1) return height(x, z); return a >= 19.5 ? LOW : 0; };
    Z.forEach(z => X.forEach(x => { pos.push(x, gy(x, z), z); uv.push((x + HALF) / (2 * HALF), (z + HALF) / (2 * HALF)); }));
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, b = a + 1, c = a + X.length, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex })); m.receiveShadow = true; m.userData.noInk = true; root.add(m);
  }
  // 礦脈山壁（北）、懸崖邊的石頭（南、東、西）：低面數石塊合成一個網格，紅色礦脈嵌在上面
  const rocks = (list, noInk = true) => { // list：[x, y, z, rx, ry, rz, 顏色]
    const pos = [], col = [], nor = [], v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), base = new THREE.IcosahedronGeometry(1, 0); const g0 = base.index ? base.toNonIndexed() : base, p0 = g0.attributes.position;
    list.forEach(([x, y, z, rx, ry, rz, color], k) => { const a = k * 2.4, sa = Math.sin(a), ca = Math.cos(a), P = []; for (let i = 0; i < p0.count; i++) { v.fromBufferAttribute(p0, i); P.push([(v.x * ca - v.z * sa) * rx + x, v.y * ry + y, (v.x * sa + v.z * ca) * rz + z]); }
      for (let i = 0; i < P.length; i += 3) { const [A, B, D] = [P[i], P[i + 1], P[i + 2]]; n.set((B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])).normalize(); c.setHex(n.y > 0.62 && color !== C.ore && color !== C.oreL ? C.snow : color); for (const q of [A, B, D]) { pos.push(...q); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; m.userData.noInk = noInk; root.add(m); return m;
  };
  { const L = [], cs = [C.rock, C.rockD, 0x69717c];
    for (let i = 0; i < 19; i++) { const x = -27 + i * 3, hole = Math.abs(x) < 2.2; if (!hole) L.push([x + rnd(), 1.2 + rnd() * 0.8, -11.6 - rnd() * 0.9, 2.3 + rnd() * 0.5, 3.2 + rnd() * 1.4, 1.7, cs[i % 3]]); L.push([x + rnd(), 4.2 + rnd() * 2, -14.4 - rnd(), 2.8 + rnd(), 3.4 + rnd() * 1.6, 2.2, cs[(i + 1) % 3]], [x + rnd(), 7 + rnd() * 3, -18.4 - rnd() * 2, 3.4 + rnd(), 5 + rnd() * 2.5, 3, cs[(i + 2) % 3]]); }
    for (let i = 0; i < 30; i++) { const x = -20 + rnd() * 40; if (Math.abs(x) < 2.4) continue; const y = 0.7 + rnd() * 4.6; L.push([x, y, -9.9 - y * 0.62, 0.55 + rnd() * 0.8, 0.22 + rnd() * 0.3, 0.55, rnd() < 0.4 ? C.oreL : C.ore]); }                  // 紅色鐵礦脈
    for (let i = 0; i < 24; i++) { const x = -17.4 + i * 1.52; L.push([x, -0.6 - rnd() * 0.5, 25.4 + rnd() * 0.5, 1.0 + rnd() * 0.4, 0.95 + rnd() * 0.4, 0.8, cs[i % 3]]); if (i % 3 === 0) L.push([x, -1.9, 26.4, 1.2, 0.8, 0.9, cs[(i + 1) % 3]]); }  // 南崖
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const z = -8 + i * 1.42; if (Math.abs(z - ROAD) < 2.9) continue; L.push([s * (18.6 + rnd() * 0.5), -0.7 - rnd() * 0.4, z, 0.85, 1.15 + rnd() * 0.5, 1.0 + rnd() * 0.3, cs[i % 3]]); }                               // 東西崖
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const o of [-2.9, 2.9]) L.push([s * (19.4 + i * 1.5), height(19.4 + i * 1.5, ROAD) - 0.1, ROAD + o + rnd() * 0.3, 0.7, 0.55 + rnd() * 0.35, 0.55, cs[i % 3]]);                                             // 斜坡兩側
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; L.push([s * (46 + rnd() * 10), 0.5, -16 + i * 3.4, 5 + rnd() * 3, 5 + rnd() * 5, 5, cs[i % 3]]); }                                                                                                       // 遠方的山
    rocks(L); }
  // 路口：木樁和掛著布條的門柱，看得出「從這裡下去」
  for (const s of [-1, 1]) for (const o of [-2.6, 2.6]) { bx(0.34, 2.3, 0.34, mats.trunk, s * 17.6, 1.1, ROAD + o); bx(0.5, 0.16, 0.5, mat(C.iron), s * 17.6, 2.3, ROAD + o); bx(0.08, 0.7, 0.55, mat(0xc8452f), s * 17.4, 1.7, ROAD + o); }
  // 森林：東西斜坡下的低地（西邊多、東邊少）
  for (let n = 0; n < 240 && forest.length < 32; n++) {
    const s = n % 3 ? -1 : 1, x = s * (27 + rnd() * 13), z = 12.5 + rnd() * 16;
    if (forest.some(t => Math.hypot(t.x - x, t.z - z) < 2.6)) continue;
    const kind = rnd() < 0.5 ? 'pine' : 'fir', g = new THREE.Group(); g.userData.noInk = true; treeLook(g, kind);
    const sc = 0.85 + rnd() * 0.35; g.position.set(x, LOW, z); g.rotation.y = rnd() * 6; g.scale.setScalar(sc); root.add(g);
    forest.push({ g, x, z, hp: CF.treeHp, alive: true, t: 0, shake: 0 });
  }
  // 雪兔：西邊低地、路的北側
  const HARE = { x0: -34, x1: -26.5, z0: -2, z1: 6.5 };
  const hareMesh = () => { const g = new THREE.Group(); ell(mat(0xf4f7fa), 0.32, 0.26, 0.45, 0, 0.28, 0, g); ell(mat(0xf4f7fa), 0.2, 0.2, 0.2, 0, 0.5, 0.38, g); [-0.08, 0.08].forEach(x => ell(mat(0xe3e9ef), 0.05, 0.22, 0.05, x, 0.78, 0.36, g)); ell(mat(0x23303d), 0.04, 0.04, 0.04, 0.12, 0.55, 0.52, g); return g; };
  for (let i = 0; i < 6; i++) { const g = hareMesh(); g.userData.noInk = true; root.add(g); const h = { g, x: -27 - i * 1.2, z: 5.5 - (i % 3) * 2.4, tx: 0, tz: 0, alive: true, t: Math.random() * 3 }; g.position.set(h.x, LOW, h.z); h.tx = h.x; h.tz = h.z; hares.push(h); }

  // ---- 中央火源：一開始是石頭火塘，砌好熔爐後變成高爐 ----
  const ent = (key, x, z, r, g) => { const e = { key, x, z, r, g, hp: CF.bldHp, max: CF.bldHp, broken: false }; ents.push(e); return e; };
  const wood = mats.wood, trunk = mats.trunk;
  const stoveG = grp(FIRE[0], FIRE[1]), pitG = new THREE.Group(), furG = new THREE.Group(); stoveG.add(pitG, furG);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ell(mat(i % 2 ? C.rock : C.rockD), 0.45, 0.34, 0.4, Math.sin(a) * 1.3, 0.22, Math.cos(a) * 1.3, pitG); }
  cyl(1.1, 1.25, 0.3, mat(0x3a3230), 0, 0.12, 0, pitG); [0, 1, 2].forEach(i => { const b = cyl(0.12, 0.14, 1.3, trunk, 0, 0.42, 0, pitG, 7); b.rotation.set(Math.PI / 2, 0, i * 1.05); b.rotation.order = 'YXZ'; b.rotation.y = i * 1.05; });
  // 高爐：下寬上窄的耐火磚塔、鐵箍、爐口、加料台、煙囪
  cyl(1.72, 1.85, 0.5, mat(C.rockD), 0, 0.25, 0, furG, 10); cyl(1.3, 1.62, 1.5, mat(C.brick), 0, 1.2, 0, furG, 10); cyl(0.95, 1.3, 1.2, mat(C.brickD), 0, 2.5, 0, furG, 10); cyl(0.72, 0.95, 0.8, mat(C.brick), 0, 3.45, 0, furG, 10); cyl(0.95, 0.78, 0.35, mat(C.iron), 0, 3.95, 0, furG, 10);
  [[1.62, 0.62], [1.36, 1.86], [1.02, 3.05]].forEach(([r, y]) => cyl(r, r + 0.03, 0.16, mat(C.iron), 0, y, 0, furG, 10));
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.31; bx(0.12, 1.4, 0.12, mat(C.ironL), Math.sin(a) * 1.45, 1.2, Math.cos(a) * 1.45, furG).rotation.set(-0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)); }
  { const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 14, Math.PI), mat(C.rockL)); arch.position.set(0, 0.95, 1.56); furG.add(arch); [-0.62, 0.62].forEach(x => bx(0.32, 0.8, 0.3, mat(C.rockL), x, 0.6, 1.56, furG)); }
  const mouthM = new THREE.MeshBasicMaterial({ color: 0xff7a1f }), mouth = new THREE.Mesh(new THREE.CircleGeometry(0.58, 18), mouthM); mouth.position.set(0, 0.92, 1.58); furG.add(mouth); { const m2 = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.7), mouthM); m2.position.set(0, 0.58, 1.58); furG.add(m2); const m3 = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), glowM(0xffe08a)); m3.position.set(0, 0.82, 1.6); furG.add(m3); }
  const pour = bx(0.36, 0.08, 1.5, glowM(0xffa63a), 0, 0.12, 2.35, furG); bx(0.7, 0.12, 1.6, mat(C.rockD), 0, 0.05, 2.35, furG);                                                  // 出鐵口的鐵水槽
  bx(1.5, 0.14, 1.6, wood, 0, 2.05, -2.1, furG); [[-0.65, -2.8], [0.65, -2.8], [-0.65, -1.5], [0.65, -1.5]].forEach(([x, z]) => bx(0.14, 2.0, 0.14, trunk, x, 1.0, z, furG));       // 後面的加料台
  const ingots = []; for (let i = 0; i < 12; i++) { const y = i / 6 | 0, k = i % 6; ingots.push(bx(0.5, 0.16, 0.24, mat(i % 2 ? C.ironL : 0xa7b2bd), 1.75 + (k % 2) * 0.55, 0.16 + y * 0.18, 1.35 + (k / 2 | 0) * 0.3, furG)); }                                             // 鐵塊堆：看得到存了多少
  const bellows = new THREE.Group(); furG.add(bellows); bx(1.0, 0.16, 0.8, wood, -2.15, 0.5, 0.2, bellows); const bel = bx(0.86, 0.5, 0.66, mat(0x7a3b2a), -2.15, 0.82, 0.2, bellows); bx(1.0, 0.12, 0.8, wood, -2.15, 1.12, 0.2, bellows); const tu = cyl(0.12, 0.18, 0.7, mat(C.iron), -1.55, 0.7, 0.2, bellows, 8); tu.rotation.z = Math.PI / 2;    // 熔爐 Lv2：風箱
  const pipes = new THREE.Group(); furG.add(pipes); { const t = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.13, 8, 22), mat(0xb87333)); t.rotation.x = Math.PI / 2; t.position.y = 1.5; pipes.add(t); [0.7, 2.4, 3.9, 5.6].forEach(a => { const p = cyl(0.1, 0.1, 0.8, mat(0xb87333), Math.sin(a) * 1.7, 1.1, Math.cos(a) * 1.7, pipes, 8); }); }   // Lv3：熱風管
  const stoveX = new THREE.Group(); stoveG.add(stoveX); [-1.9, 1.9].forEach(x => { bx(0.12, 1.5, 0.12, mat(C.iron), x, 0.75, -0.6, stoveX); ell(glowM(0xffb347), 0.2, 0.24, 0.2, x, 1.6, -0.6, stoveX); });   // 火源 Lv2：兩盞火籃
  const stoveFlag = new THREE.Group(); stoveG.add(stoveFlag); bx(0.07, 1.8, 0.07, trunk, -1.5, 1.3, -1.2, stoveFlag); bx(0.7, 0.4, 0.05, mat(0xffd34d), -1.15, 2.0, -1.2, stoveFlag);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 7), glowM(0xff8a1f)), flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 7), glowM(0xffd34d)); stoveG.add(flame, flame2);
  const warm = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0xff9a50, transparent: true, opacity: 0.16, depthWrite: false })); warm.rotation.x = -Math.PI / 2; warm.position.set(FIRE[0], 0.05, FIRE[1]); root.add(warm);
  const fireLabel = makeLabel(320, 140); fireLabel.scale.set(3.2, 1.4, 1); root.add(fireLabel);
  const sparks = []; for (let i = 0; i < 7; i++) { const s = ell(glowM(i % 2 ? 0xffd34d : 0xff8a1f), 0.07, 0.07, 0.07, 0, 0, 0); s.userData.noInk = true; sparks.push(s); }
  const furnaceEnt = ent('熔爐', FIRE[0], FIRE[1], 1.7, furG);

  // ⛏️ 礦坑：山壁上的木框坑口，裡面是黑的，旁邊露出紅色鐵礦
  const quarryG = grp(BLD.quarry[0], BLD.quarry[1]); quarryG.visible = false;
  { const hole = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.7), glowM(0x15110f)); hole.position.set(0, 1.35, 0.55); quarryG.add(hole);
    bx(0.42, 2.9, 0.5, trunk, -1.6, 1.45, 0.75, quarryG); bx(0.42, 2.9, 0.5, trunk, 1.6, 1.45, 0.75, quarryG); bx(4.1, 0.44, 0.6, trunk, 0, 2.95, 0.75, quarryG); bx(3.2, 0.16, 0.2, wood, 0, 2.45, 0.85, quarryG); [-1, 1].forEach(s => { const b = bx(0.2, 1.1, 0.2, wood, s * 1.15, 2.35, 0.85, quarryG); b.rotation.z = s * 0.8; }); bx(1.5, 0.5, 0.08, mat(0xd8b27a), 0, 3.4, 0.95, quarryG); }
  [[-2.5, 0.35, 1.5, 0.5], [-3.0, 0.3, 1.0, 0.42], [2.6, 0.4, 1.3, 0.55], [3.2, 0.28, 0.9, 0.4], [3.4, 0.25, 1.8, 0.34]].forEach(([x, y, z, r], i) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(i % 2 ? C.oreL : C.ore)); o.position.set(x, y, z); o.rotation.set(i, i * 2, 0); o.castShadow = true; quarryG.add(o); });
  const quarryStairs = new THREE.Group(); quarryG.add(quarryStairs); [-1.6, 1.6].forEach(x => { bx(0.12, 0.5, 0.12, mat(C.iron), x, 2.5, 1.2, quarryStairs); ell(glowM(0xffd98a), 0.2, 0.24, 0.2, x, 2.15, 1.25, quarryStairs); });                                                   // Lv2：坑口掛燈
  const quarryCrane = new THREE.Group(); quarryG.add(quarryCrane); bx(0.22, 3.6, 0.22, trunk, 3.9, 1.8, 1.0, quarryCrane); { const a = bx(2.2, 0.18, 0.18, trunk, 3.1, 3.5, 1.0, quarryCrane); a.rotation.z = -0.12; bx(0.05, 1.4, 0.05, mat(C.iron), 2.2, 2.9, 1.0, quarryCrane); bx(0.6, 0.45, 0.6, wood, 2.2, 2.0, 1.0, quarryCrane); }   // Lv3：吊桿
  const quarryEnt = ent('礦坑', BLD.quarry[0], BLD.quarry[1], BLD.quarry[2], quarryG);
  const snowQ = grp(BLD.quarry[0], BLD.quarry[1]); snowQ.visible = false; for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + (i % 3) * 0.28, 0), mat([C.rock, C.rockD, C.ore][i % 3])); o.position.set(-1.6 + (i % 5) * 0.8, 0.4 + (i / 5 | 0) * 0.9, 1.0 + (i % 2) * 0.4); o.rotation.set(i, i * 1.7, 0); o.castShadow = true; snowQ.add(o); } { const b = bx(3.4, 0.36, 0.4, trunk, 0.2, 1.2, 1.7, snowQ); b.rotation.z = 0.35; }   // 被踩塌的坑口

  // 🛤️ 鐵軌＋礦車（scare 1＝鋪軌、一節車；2＝兩節車）
  const railG = grp(0, 0); railG.visible = false; for (let z = CART0 - 1.6; z <= CART1 + 0.5; z += 0.62) bx(1.35, 0.08, 0.24, trunk, 0, 0.05, z, railG); [-0.42, 0.42].forEach(x => bx(0.1, 0.1, CART1 - CART0 + 2.8, mat(C.ironL), x, 0.13, (CART0 + CART1) / 2 - 0.5, railG)); bx(1.3, 0.5, 0.25, trunk, 0, 0.3, CART1 + 0.95, railG);
  const cart = new THREE.Group(); railG.add(cart); const mkCart = z => { const g = new THREE.Group(); g.position.z = z; cart.add(g); bx(1.15, 0.6, 1.1, mat(C.iron), 0, 0.68, 0, g); bx(1.25, 0.1, 1.2, mat(C.ironL), 0, 1.0, 0, g); [[-0.45, -0.38], [0.45, -0.38], [-0.45, 0.38], [0.45, 0.38]].forEach(([x, q]) => { const w = cyl(0.2, 0.2, 0.1, mat(0x2b3138), x, 0.32, q, g, 10); w.rotation.z = Math.PI / 2; }); const ore = []; for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), mat(i % 2 ? C.oreL : C.ore)); o.position.set(-0.32 + (i % 3) * 0.32, 1.08 + (i > 5 ? 0.24 : 0), -0.3 + (i / 3 | 0) * 0.3); o.rotation.set(i, i, 0); g.add(o); ore.push(o); } g.userData.ore = ore; return g; };
  const cartA = mkCart(0), cartB = mkCart(-1.35); cart.position.z = CART0;
  const car = { z: CART0, state: 'top', t: 0, ride: false };

  // ⚫ 焦炭窯：三座蜂窩窯排一排，門口透紅光，頂上冒煙
  const mineG = grp(BLD.mine[0], BLD.mine[1]); mineG.visible = false; const mineLamp = new THREE.Group(), cart2 = new THREE.Group(); mineG.add(mineLamp, cart2);
  const oven = (x, z, s, p) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g); cyl(1.18, 1.25, 0.3, mat(C.rockD), 0, 0.15, 0, g, 12); const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 8, 0, 6.283, 0, Math.PI / 2), mat(C.brick)); d.position.y = 0.28; d.scale.y = 1.25; d.castShadow = true; g.add(d); cyl(0.26, 0.32, 0.45, mat(C.brickD), 0, 1.72, 0, g, 9); const a = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 7, 12, Math.PI), mat(C.rockL)); a.position.set(0, 0.62, 0.98); g.add(a); const m = new THREE.Mesh(new THREE.CircleGeometry(0.4, 14), glowM(0xff6a28)); m.position.set(0, 0.62, 1.05); g.add(m); bx(0.8, 0.34, 0.12, mat(C.rockL), 0, 0.42, 1.02, g); return g; };
  oven(-1.9, -0.6, 0.95, mineG); oven(0.35, -1.0, 1.1, mineG); const oven3 = oven(2.4, -0.4, 0.95, cart2);
  [[-0.7, 0.24, 0.9, 0.5], [-0.2, 0.2, 1.2, 0.36], [1.2, 0.22, 1.0, 0.42]].forEach(([x, y, z, r], i) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(i % 2 ? 0x2b2f36 : 0x373c45)); o.position.set(x, y, z); o.rotation.set(i, i * 2, 1); mineG.add(o); });
  bx(1.5, 0.5, 0.9, wood, 3.4, 0.4, 1.0, mineLamp); [-3.1, 3.6].forEach(x => { bx(0.14, 1.9, 0.14, trunk, x, 0.95, 0.9, mineLamp); ell(glowM(0xffd98a), 0.18, 0.22, 0.18, x, 2.0, 0.9, mineLamp); });
  const ovenPuffs = []; for (let i = 0; i < 6; i++) { const p = ell(new THREE.MeshBasicMaterial({ color: 0x9aa2ab, transparent: true, opacity: 0.5, depthWrite: false }), 0.3, 0.3, 0.3, i % 2 ? 0.35 : -1.9, 2, i % 2 ? -1 : -0.6, mineG); p.userData.noInk = true; ovenPuffs.push(p); }
  const mineEnt = ent('焦炭窯', BLD.mine[0], BLD.mine[1], BLD.mine[2], mineG);

  // 📦 倉庫：石砌底、鐵皮屋頂
  const roofM = mat(0x7f8d9a), roofR = mat(0xa1573f);
  const whG = grp(BLD.wh[0], BLD.wh[1], faceFire(BLD.wh[0], BLD.wh[1])); whG.visible = false;
  bx(3.2, 1.7, 2.4, mat(C.rockL), 0, 0.85, 0, whG); [0.45, 0.9, 1.35].forEach(y => bx(3.24, 0.05, 2.44, mat(C.rockD), 0, y, 0, whG));
  [-1, 1].forEach(s => { const r = bx(3.7, 0.14, 1.6, roofM, 0, 2.1, s * 0.68, whG); r.rotation.x = s * 0.48; for (let i = 0; i < 6; i++) { const q = bx(0.08, 0.07, 1.6, mat(C.iron), -1.6 + i * 0.64, 2.2, s * 0.68, whG); q.rotation.x = s * 0.48; } }); bx(3.7, 0.12, 0.22, mat(C.iron), 0, 2.5, 0, whG);
  { const d = new THREE.Group(); d.position.set(0, 0, 1.2); whG.add(d); [-0.62, 0.62].forEach(x => bx(0.16, 1.45, 0.14, trunk, x, 0.72, 0.05, d)); bx(1.5, 0.18, 0.16, trunk, 0, 1.5, 0.05, d); [-0.28, 0.28].forEach(x => bx(0.52, 1.3, 0.08, mat(0x4a3a2a), x, 0.68, 0.03, d)); }
  const whX = new THREE.Group(), whFlag = new THREE.Group(); whG.add(whX, whFlag); [[1.95, 0.2, 0.6], [1.95, 0.2, -0.2], [1.95, 0.6, 0.2], [-1.95, 0.2, 0.5], [-1.95, 0.2, -0.3]].forEach(([x, y, z]) => bx(0.55, 0.4, 0.5, wood, x, y, z, whX)); bx(0.06, 1.2, 0.06, trunk, 0.9, 3.0, -0.5, whFlag); bx(0.6, 0.4, 0.04, mat(0xffd34d), 1.22, 3.4, -0.5, whFlag);
  const whEnt = ent('倉庫', BLD.wh[0], BLD.wh[1], BLD.wh[2], whG);

  // 🍖 烤肉攤（跟前幾關同一個樣子）
  const grillG = grp(BLD.grill[0], BLD.grill[1], 0); grillG.visible = false;
  bx(2.8, 0.95, 1.6, mat(C.rockL), 0, 0.48, 0, grillG); [0.3, 0.62].forEach(y => bx(2.84, 0.05, 1.64, mat(C.rockD), 0, y, 0, grillG)); bx(3.0, 0.14, 1.8, wood, 0, 1.0, 0, grillG);
  [-1.3, 1.3].forEach(x => bx(0.16, 1.8, 0.16, trunk, x, 1.9, -0.7, grillG)); bx(2.9, 0.12, 0.14, trunk, 0, 2.75, -0.7, grillG);
  for (let i = 0; i < 4; i++) ell(mat(0xc97a5a), 0.1, 0.34, 0.06, -1.0 + i * 0.66, 2.35, -0.7, grillG);
  const counterMeat = []; for (let i = 0; i < 14; i++) { const j = i % 6; counterMeat.push(ell(mat(0xb5453f), 0.3, 0.1, 0.16, -0.85 + (j % 3) * 0.55 + (j > 2 ? 0.2 : 0), 1.14 + (i / 6 | 0) * 0.17, 0.1 + (j > 2 ? 0.4 : -0.3), grillG)); }
  const grillX = new THREE.Group(), grillFlag = new THREE.Group(); grillG.add(grillX, grillFlag);
  [-1.3, 1.3].forEach(x => ell(glowM(0xffd98a), 0.16, 0.2, 0.16, x, 2.15, -0.7, grillX)); bx(2.9, 0.1, 0.12, trunk, 0, 2.1, -0.7, grillX); for (let i = 0; i < 5; i++) ell(mat(0xc97a5a), 0.1, 0.3, 0.06, -1.2 + i * 0.6, 1.8, -0.7, grillX);
  bx(0.06, 1.0, 0.06, trunk, 1.3, 3.2, -0.7, grillFlag); bx(0.55, 0.36, 0.04, mat(0xffd34d), 1.6, 3.55, -0.7, grillFlag);
  const grillEnt = ent('烤肉攤', BLD.grill[0], BLD.grill[1], BLD.grill[2], grillG);

  // ⚒️ 鐵匠鋪：開放式的棚子（朝南），鐵砧、爐子、水桶、工具牆；做好的貨擺在台子上
  const sledG = grp(BLD.sled[0], BLD.sled[1]); sledG.visible = false;
  bx(4.0, 0.16, 3.0, mat(C.rockD), 0, 0.08, 0, sledG); bx(3.8, 1.9, 0.25, mat(C.rockL), 0, 1.0, -1.35, sledG); [[-1.8, 1.25], [1.8, 1.25], [-1.8, -1.2], [1.8, -1.2]].forEach(([x, z]) => bx(0.2, 2.4, 0.2, trunk, x, 1.2, z, sledG));
  { const r = bx(4.6, 0.14, 3.5, roofR, 0, 2.62, -0.05, sledG); r.rotation.x = 0.16; for (let i = 0; i < 7; i++) { const q = bx(0.09, 0.08, 3.5, mat(C.brickD), -2.0 + i * 0.67, 2.72, -0.05, sledG); q.rotation.x = 0.16; } }
  bx(1.2, 0.9, 1.0, mat(C.brick), -1.15, 0.6, -0.75, sledG); bx(0.8, 0.12, 0.6, glowM(0xff8a2a), -1.15, 1.08, -0.7, sledG); cyl(0.24, 0.3, 1.9, mat(C.brickD), -1.15, 2.6, -1.0, sledG, 9);
  bx(0.5, 0.5, 0.42, trunk, 0.1, 0.4, 0.45, sledG); bx(0.95, 0.26, 0.36, mat(C.iron), 0.1, 0.78, 0.45, sledG); { const h = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 8), mat(C.iron)); h.rotation.z = Math.PI / 2; h.position.set(-0.6, 0.8, 0.45); sledG.add(h); } const hot = bx(0.4, 0.1, 0.16, glowM(0xffb347), 0.1, 0.95, 0.45, sledG);
  cyl(0.36, 0.3, 0.7, wood, 1.35, 0.45, 0.7, sledG, 10); cyl(0.31, 0.31, 0.04, mat(0x6fb4c8), 1.35, 0.8, 0.7, sledG, 10); [0.3, 0.75, 1.2].forEach((x, i) => { bx(0.07, 0.8, 0.07, trunk, x, 1.4, -1.18, sledG); bx(i === 1 ? 0.34 : 0.26, 0.2, 0.08, mat(C.ironL), x, 1.75, -1.16, sledG); });
  const goods = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(-1.5 + i * 0.36, 0.62, 1.32); sledG.add(g); bx(0.06, 0.6, 0.06, trunk, 0, 0.1, 0, g); bx(0.26, 0.18, 0.08, mat(0xa7b2bd), 0.08, 0.34, 0, g); goods.push(g); } bx(2.0, 0.5, 0.34, wood, -0.8, 0.36, 1.3, sledG);
  const sled2 = new THREE.Group(); sledG.add(sled2); bx(0.12, 0.5, 0.12, mat(C.iron), 1.8, 2.2, 1.55, sled2); ell(glowM(0xffd98a), 0.2, 0.24, 0.2, 1.8, 1.85, 1.6, sled2); bx(0.8, 0.5, 0.7, wood, 2.5, 0.35, -0.4, sled2); bx(0.7, 0.45, 0.6, wood, 2.5, 0.8, -0.4, sled2);
  const dogG = new THREE.Group(); sledG.add(dogG); bx(0.07, 1.4, 0.07, trunk, -1.9, 3.3, -1.2, dogG); bx(0.7, 0.42, 0.05, mat(0xffd34d), -1.55, 3.75, -1.2, dogG);
  const sledEnt = ent('鐵匠鋪', BLD.sled[0], BLD.sled[1], BLD.sled[2], sledG);
  const smith = { g: null, t: 0 };
  // 訂單板（鐵匠鋪上方的標籤）
  const orderLabel = makeLabel(340, 190); orderLabel.scale.set(3.3, 1.85, 1); orderLabel.position.set(BLD.sled[0], 4.6, BLD.sled[1] + 0.6); root.add(orderLabel); orderLabel.visible = false;
  // 🐂 商隊：兩頭麝牛拉一輛有篷的車，從東邊斜坡上來
  const wagon = { g: grp(46, ROAD), state: 'away', t: 0 };
  { const g = wagon.g; g.visible = false; bx(1.5, 0.5, 2.4, wood, 0, 0.85, -0.6, g); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.3, 12, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0xe9dcc0, side: THREE.DoubleSide })); c.rotation.set(Math.PI / 2, 0, 0); c.rotation.order = 'ZXY'; c.rotation.set(Math.PI / 2, 0, Math.PI / 2); c.position.set(0, 1.1, -0.6); c.castShadow = true; g.add(c);
    g.userData.wheels = [[-0.85, 0.2], [0.85, 0.2], [-0.85, -1.4], [0.85, -1.4]].map(([x, z]) => { const w = cyl(0.48, 0.48, 0.12, trunk, x, 0.48, z, g, 12); w.rotation.z = Math.PI / 2; return w; });
    [-0.5, 0.5].forEach(x => { ell(mat(0x5b4636), 0.38, 0.44, 0.72, x, 0.82, 1.7, g); ell(mat(0x4a382b), 0.26, 0.28, 0.3, x, 0.95, 2.45, g); [-0.2, 0.2].forEach(s => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 6), mat(0xe8dcc4)); h.position.set(x + s * 1.2, 1.05, 2.5); h.rotation.z = -s * 6; g.add(h); }); [[-0.2, 1.3], [0.2, 1.3], [-0.2, 2.1], [0.2, 2.1]].forEach(([a, z]) => bx(0.13, 0.5, 0.13, mat(0x3d2e23), x + a, 0.25, z, g)); }); }

  // 🔔 銅鑼 ×2（東西路口）：平常是裝飾，象群來的時候發亮，站著敲 2 秒
  const gongG = GONGS.map(([x, z], i) => { const g = grp(x, z, i ? -0.5 : 0.5); [-0.95, 0.95].forEach(q => bx(0.2, 2.3, 0.2, trunk, q, 1.15, 0, g)); bx(2.4, 0.22, 0.26, trunk, 0, 2.35, 0, g); const d = new THREE.Group(); d.position.set(0, 2.2, 0); g.add(d); const m = new THREE.MeshToonMaterial({ color: 0xd9a03a }); const disc = cyl(0.72, 0.72, 0.1, m, 0, -0.85, 0, d, 22); disc.rotation.x = Math.PI / 2; const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 8, 24), mat(0xb87c24)); rim.position.y = -0.85; d.add(rim); const c = cyl(0.2, 0.2, 0.14, mat(0xf0c860), 0, -0.85, 0, d, 14); c.rotation.x = Math.PI / 2; [-0.3, 0.3].forEach(q => bx(0.04, 0.3, 0.04, mat(0x6b2f22), q, -0.12, 0, d));
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.1, 32), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.visible = false; ring.userData.noInk = true; g.add(ring); g.userData = { d, m, ring, hit: 0, prog: 0 }; return g; });
  const gongLabel = GONGS.map(([x, z]) => { const l = makeLabel(320, 140); l.scale.set(3.0, 1.3, 1); l.position.set(x + (x < 0 ? 1.4 : -1.4), 3.4, z); l.visible = false; root.add(l); return l; });

  // 🏕️ 帳篷、🏹 塔、🏠 鐵皮磚屋
  const tentG = grp(BLD.tent[0], BLD.tent[1], faceFire(BLD.tent[0], BLD.tent[1])); { const c = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.1, 6), mat(0xb08a5a)); c.position.y = 1.05; tentG.add(c); bx(0.8, 1.2, 0.06, mat(0x2b2118), 0, 0.6, 1.5, tentG); ell(mat(C.snow), 0.9, 0.3, 0.9, 0, 2.0, 0, tentG); }
  const towerG = TOWERS.map(([x, z], i) => { const g = grp(x, z, x < 0 ? -Math.PI / 2 : Math.PI / 2); g.visible = false;
    bx(1.6, 2.2, 1.6, wood, 0, 1.1, 0, g); bx(2.0, 0.25, 2.0, trunk, 0, 2.3, 0, g); const bow = new THREE.Group(); bow.position.y = 2.8; g.add(bow); bx(0.15, 0.15, 1.6, trunk, 0, 0, 0.3, bow); bx(1.5, 0.1, 0.1, mat(0x4a3a2a), 0, 0, 0.9, bow);
    const q = new THREE.Group(); g.add(q); bx(0.3, 0.7, 0.3, mat(0x7a5230), 0.8, 2.75, -0.7, q); [-0.07, 0.07].forEach(s => bx(0.04, 0.35, 0.04, mat(0xe8e0d0), 0.8 + s, 3.2, -0.7, q));
    const sg = new THREE.Group(); g.add(sg); bx(1.7, 2.3, 1.7, mat(C.rockL), 0, 1.15, 0, sg); [0.5, 1.7].forEach(y => bx(1.78, 0.14, 1.78, mat(C.iron), 0, y, 0, sg));
    g.userData.q = q; g.userData.sg = sg; g.userData.bow = bow; g.userData.base = g.children[0];
    ent('弩砲塔' + (i + 1), x, z, 1, g).tower = i; return g; });
  const houseG = HOUSES.map(([x, z], i) => { const g = grp(x, z, Math.atan2(FIRE[0] - x, ROAD - z)); g.visible = false;     // 磚牆＋鐵皮斜屋頂＋小煙囪，門朝路
    bx(2.5, 1.45, 2.1, mat(i % 2 ? C.brick : 0xb5664a), 0, 0.78, 0, g); bx(2.6, 0.24, 2.2, mat(C.rockD), 0, 0.12, 0, g); [0.55, 0.95].forEach(y => bx(2.53, 0.04, 2.13, mat(C.brickD), 0, y, 0, g));
    const rm = [roofM, roofR, mat(0x6d7f77)][i % 3]; [-1, 1].forEach(s => { const r = bx(1.68, 0.12, 2.6, rm, s * 0.7, 1.95, 0, g); r.rotation.z = -s * 0.62; for (let k = 0; k < 4; k++) { const q = bx(1.68, 0.06, 0.07, mat(C.iron), s * 0.72, 2.03, -0.95 + k * 0.63, g); q.rotation.z = -s * 0.62; } }); bx(0.2, 0.14, 2.62, mat(C.iron), 0, 2.45, 0, g);
    [-1, 1].forEach(s => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 1.2, 0.9, 4, 1), mat(i % 2 ? C.brick : 0xb5664a)); t.scale.z = 0.08; t.rotation.y = 0; t.position.set(0, 1.92, s * 1.0); g.add(t); });
    bx(0.62, 1.0, 0.08, mat(0x5a3a24), 0, 0.72, 1.07, g); bx(0.78, 0.1, 0.12, trunk, 0, 1.26, 1.08, g); [-0.82, 0.82].forEach(q => { bx(0.46, 0.46, 0.06, glowM(0xffd98a), q, 0.95, 1.07, g); bx(0.54, 0.07, 0.1, trunk, q, 0.68, 1.09, g); bx(0.05, 0.46, 0.08, trunk, q, 0.95, 1.09, g); }); cyl(0.17, 0.2, 0.9, mat(C.iron), 0.75, 2.5, -0.55, g, 8); cyl(0.26, 0.2, 0.12, mat(C.iron), 0.75, 3.0, -0.55, g, 8);
    ent('鐵皮磚屋' + (i + 1), x, z, 1.3, g).house = i; return g; });
  const entOf = key => ents.find(e => e.key === key);
  const tentLabel = makeLabel(320, 140); tentLabel.scale.set(3.2, 1.4, 1); tentLabel.position.set(BLD.tent[0], 3.0, BLD.tent[1]); root.add(tentLabel);

  // ---- 背包與倉庫存量 ----
  const store = st.store, TYPES = { plank: '🪵', stone: '⛏️', coal: '⚫', smoked: '🔩', meat: '🍖', cash: '💵' };
  const oreGeo = new THREE.IcosahedronGeometry(0.28, 0);
  const bagMesh = type => type === 'plank' ? new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.36), mats.wood)
    : type === 'stone' ? new THREE.Mesh(oreGeo, mat(C.oreL))
    : type === 'coal' ? new THREE.Mesh(oreGeo, mat(0x3a4049))
    : (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat(0xb5453f)); m.scale.set(1.2, 0.8, 0.9); return m; })();
  const restackBag = () => bag.forEach((b, i) => { b.m.position.set(0, i * 0.3, 0); b.m.rotation.y = 0; });
  const addBag = type => { if (bag.length >= capN()) return false; const m = bagMesh(type); stackRoot.add(m); bag.push({ type, m }); restackBag(); return true; };
  const takeBag = type => { const k = bag.findIndex(b => b.type === type); if (k < 0) return false; stackRoot.remove(bag[k].m); bag.splice(k, 1); restackBag(); return true; };
  const bagN = type => bag.filter(b => b.type === type).length;
  const storeCap = () => st.b.wh ? CF.storeCap[st.up.wh] : 40;
  const have = k => k === 'cash' ? save.cash : bagN(k) + store[k];
  const takeRes = k => { if (k === 'cash') { if (save.cash > 0) { save.cash--; return true; } return false; } if (takeBag(k)) return true; if (store[k] > 0) { store[k]--; return true; } return false; };   // 先用揹著的，再用倉庫的
  const beds = () => CF.baseBeds + st.b.houses * CF.houseBeds;
  const upN = () => Object.values(st.up).reduce((a, b) => a + b, 0);
  const towersBuilt = () => st.tw;
  const cartOn = () => st.scare > 0 && !isBuried('quarry');

  // ---- 付款格：黃＝買（蓋新建築、雇人）、綠大格＝升級；站穩付款，先用揹著的再用倉庫的（鐵塊不能用錢補）----
  const sparkleAt = (x, z) => { for (let i = 0; i < 6; i++) floatText('✨', x + (i - 2.5) * 0.4, z + (i % 2) * 0.6, '#ffe066'); };
  const mkPad = def => {
    const g = makePad(def.x, def.z, def.up ? 2.6 : 2.2, def.up ? 0x9fe870 : def.hire ? 0x7fc8ff : 0xffd34d, def.icon, true); root.add(g);
    const l = makeLabel(320, 180); l.scale.set(3.2, 1.8, 1); l.position.set(def.x, 1.9, def.z); root.add(l);
    g.visible = false; const p = Object.assign({ g, l, paid: {}, t: 0, vis: false }, def); pads.push(p); return p;
  };
  const RATE = { plank: 2, stone: 3, coal: 3 };   // 錢補材料的匯率（作者 10/29：錢一開始也要能買建築）
  const costSum = c => Object.values(c).reduce((a, b) => a + b, 0);
  const done = (k, n) => st.b[k] = n;
  const BUYS = [
    { id: 'quarry', k: 'quarry', pos: [0, -7.0], icon: '⛏️', name: '開礦坑', cost: { plank: 20 }, show: () => !st.b.quarry, fx: '站在坑口旁，自動敲出鐵礦' },
    { id: 'mine', k: 'mine', pos: [-12, -3.4], icon: '⚫', name: '砌焦炭窯', cost: { plank: 25, stone: 10 }, show: () => !st.b.mine && st.b.quarry, fx: '站在窯前，自動扒出焦炭' },
    { id: 'wh', k: 'wh', pos: BLD.wh, icon: '📦', name: '蓋倉庫', cost: { plank: 20 }, show: () => !st.b.wh && st.b.houses >= 1, fx: '存量加倍、自動補火' },
    { id: 'grill', k: 'grill', pos: BLD.grill, icon: '🍖', name: '蓋烤肉攤', cost: { plank: 25 }, show: () => !st.b.grill && st.b.houses >= 1, fx: '肉烤熟引流民，有床就留下' },
    { id: 'smoke', k: 'smoke', pos: PADP.smokeF, icon: '🔥', name: '砌熔爐', cost: { plank: 20, stone: 25 }, show: () => !st.b.smoke && st.b.wh && st.b.mine, fx: '2 鐵礦＋1 焦炭，熔成 1 鐵塊' },
    { id: 'sled', k: 'sled', pos: BLD.sled, icon: '⚒️', name: '蓋鐵匠鋪', cost: { plank: 25, smoked: 6 }, show: () => !st.b.sled && st.b.smoke, fx: '商隊帶訂單來，準時交貨拿大錢' },
  ];
  BUYS.forEach(d => mkPad({ id: d.id, x: d.pos[0], z: d.pos[1], icon: d.icon, name: () => d.name, cost: () => d.cost, show: () => d.show() && st.dis === 0, fx: () => d.fx, owner: d.k,
    buy: () => { st.b[d.k] = 1; applyLooks(); sparkleAt(d.pos[0], d.pos[1]); sfx.unlock(); if (d.k === 'sled') st.orderT = 6; toast(d.icon + ' ' + d.name.replace(/^[蓋砌開]/, '') + '完成了！'); } }));
  HOUSES.forEach(([x, z], n) => mkPad({ id: 'house' + n, x, z, icon: '🏠', name: () => '蓋鐵皮磚屋 +' + CF.houseBeds + ' 床', cost: () => n < 2 ? { stone: 10 + 6 * n } : { stone: 10, smoked: 2 + n }, show: () => st.b.quarry && n === st.b.houses && st.dis === 0, fx: () => n < 2 ? '每間 7 張床，居民才留得住' : '屋頂要用鐵塊 🔩（熔爐熔的）', owner: 'house' + n,
    buy: () => { st.b.houses = n + 1; applyLooks(); sparkleAt(x, z); sfx.unlock(); toast('🏠 鐵皮磚屋蓋好了！+' + CF.houseBeds + ' 張床'); } }));
  TOWERS.forEach(([x, z], k) => { if (k < 2) return; mkPad({ id: 'tower' + k, x, z, icon: '🏹', name: () => '蓋弩砲塔', cost: () => ({ plank: 20 + 10 * (k - 2), stone: 10 + 10 * (k - 2) }), show: () => st.b.wh && k === st.tw && st.dis === 0, fx: () => '守住' + (k === 2 ? '西' : '東') + '邊斜坡口', owner: 'tower' + k,
    buy: () => { st.tw = k + 1; applyLooks(); sparkleAt(x, z); sfx.unlock(); toast('🏹 弩砲塔蓋好了！'); } }); });
  const UPS = [
    { k: 'stove', icon: '🔥', name: '爐火', pos: PADP.stoveF, ok: () => st.goal >= 7 || st.up.stove > 0, cost: [{ stone: 25, coal: 10 }, { stone: 30, smoked: 10 }], fx: ['燒得更慢、暖光變大、多兩盞火籃', '燒得更慢、暖光再大、插金旗'] },
    { k: 'quarry', icon: '⛏️', name: '礦坑', pos: PADP.quarryR, ok: () => st.b.quarry, cost: [{ plank: 20, stone: 10 }, { plank: 30, smoked: 8 }], fx: ['挖礦 ×1.5、坑口掛燈', '挖礦 ×2、多一座吊桿'] },
    { k: 'mine', icon: '⚫', name: '焦炭窯', pos: PADP.mineR, ok: () => st.b.mine, cost: [{ plank: 20, stone: 10 }, { plank: 30, smoked: 8 }], fx: ['出焦炭 ×1.5、多一座窯', '出焦炭 ×2、掛燈加料箱'] },
    { k: 'wh', icon: '📦', name: '倉庫', pos: PADP.whF, ok: () => st.b.wh, cost: [{ stone: 20, plank: 20 }, { stone: 30, smoked: 10 }], fx: ['每樣存 170、建築變大加箱子', '每樣存 250、屋頂插金旗'] },
    { k: 'grill', icon: '🍖', name: '烤肉攤', pos: PADP.grillR, ok: () => st.b.grill, cost: [{ plank: 15, stone: 5 }, { plank: 20, smoked: 6 }], fx: ['烤更快、櫃台 10 份、掛燈籠', '更快、14 份、流民更勤、插金旗'] },
    { k: 'smoke', icon: '🔩', name: '熔爐', pos: PADP.smokeF, ok: () => st.b.smoke, cost: [{ plank: 15, stone: 20 }, { stone: 30, smoked: 10 }], fx: ['熔更快、裝上風箱', '最快、繞一圈熱風管'] },
    { k: 'sled', icon: '⚒️', name: '鐵匠鋪', pos: PADP.sledF, ok: () => st.b.sled, cost: [{ plank: 20, smoked: 5 }, { plank: 30, smoked: 10 }], fx: ['打鐵更快、訂單更值錢', '打鐵最快、商隊來得最勤、掛金旗'] },
    ...[0, 1, 2, 3].map(i => ({ k: 't' + i, icon: '🏹', name: '弩砲塔' + (i + 1), pos: PADP['t' + i], ok: () => st.tw > i, cost: [{ plank: 15, stone: 10 }, { plank: 20, smoked: 6 }], fx: ['射速變快、加箭簍', '射程更遠、換鐵箍石塔'] })),
  ];
  UPS.forEach(u => mkPad({ id: 'up_' + u.k, x: u.pos[0], z: u.pos[1], icon: u.icon, up: true, name: () => u.name + '升級 Lv' + (st.up[u.k] + 2), cost: () => u.cost[st.up[u.k]], show: () => u.ok() && st.up[u.k] < 2 && st.dis === 0 && !isBuried(u.k), fx: () => u.fx[st.up[u.k]], owner: /^t[0-9]$/.test(u.k) ? 'tower' + u.k[1] : u.k,
    buy: () => { st.up[u.k]++; applyLooks(); sparkleAt(u.pos[0], u.pos[1]); sfx.unlock(); toast(u.icon + ' ' + u.name + '升到 Lv' + (st.up[u.k] + 1) + '：' + u.fx[st.up[u.k] - 1]); } }));
  const HIRES = [
    { k: 'quarry', icon: '⛏️', name: '雇礦工', pos: PADP.quarryL, ok: () => st.b.quarry, price: [60, 120], fx: '自動挖鐵礦（有礦車就用車送）' },
    { k: 'mine', icon: '⚫', name: '雇窯工', pos: PADP.mineL, ok: () => st.b.mine, price: [60, 120], fx: '自動出焦炭送進倉庫' },
    { k: 'hunter', icon: '🏹', name: '雇獵人', pos: PADP.grillL, ok: () => st.b.grill, price: [80, 160], fx: '下西邊斜坡打雪兔，肉送去烤' },
    { k: 'sled', icon: '🪓', name: '雇伐木工', pos: PADP.logger, ok: () => st.b.wh, price: [50, 100, 150], fx: '下斜坡砍樹，木頭運進倉庫' },
  ];
  HIRES.forEach(h => mkPad({ id: 'hire_' + h.k, x: h.pos[0], z: h.pos[1], icon: h.icon, hire: true, name: () => h.name, cost: () => ({ cash: h.price[st.hire[h.k]] }), show: () => h.ok() && st.hire[h.k] < h.price.length && st.dis === 0 && !isBuried(h.k), fx: () => h.fx, owner: h.k === 'hunter' ? 'grill' : h.k === 'sled' ? 'wh' : h.k,
    buy: () => { st.hire[h.k]++; addWorkers(); sparkleAt(h.pos[0], h.pos[1]); sfx.unlock(); toast('👷 ' + h.name.replace('雇', '') + '來了：' + h.fx); } }));
  // 象群踩塌礦坑後挖開
  mkPad({ id: 'dig_quarry', x: 0, z: -7.0, icon: '⛏️', name: () => '挖開礦坑', cost: () => ({ plank: 20 }), show: () => isBuried('quarry'), fx: () => '把塌下來的石頭搬走，繼續挖', owner: 'quarry', buy: () => { st.buried_quarry = false; applyLooks(); sparkleAt(0, -7); sfx.unlock(); toast('⛏️ 礦坑挖開了！'); } });
  // 鐵軌和礦車：第 1 格鋪軌、第 2 格加掛一節
  [RAILS, RAILS2].forEach(([x, z], n) => mkPad({ id: 'scare' + n, x, z, icon: '🛤️', name: () => n ? '加掛一節礦車' : '鋪鐵軌、買礦車', cost: () => n ? { smoked: 8 } : { plank: 10, smoked: 4 }, show: () => st.b.quarry && st.b.smoke && st.scare === n && st.dis === 0 && !isBuried('quarry'), fx: () => n ? '一趟載 14 個鐵礦' : '站上礦車，載著一車礦滑到熔爐', owner: 'scare' + n,
    buy: () => { st.scare = n + 1; applyLooks(); sparkleAt(x, z); sfx.unlock(); toast(n ? '🛤️ 加掛了一節礦車' : '🛤️ 鐵軌鋪好了！站到坑口的礦車上試試'); } }));
  const isBuried = k => k === 'quarry' && !!st.buried_quarry;

  // ---- 升級／蓋好之後的外觀 ----
  function applyLooks() {
    quarryG.visible = !!st.b.quarry && !st.buried_quarry; snowQ.visible = !!st.buried_quarry; mineG.visible = !!st.b.mine;
    quarryStairs.visible = st.up.quarry >= 1; quarryCrane.visible = st.up.quarry >= 2; cart2.visible = st.up.mine >= 1; mineLamp.visible = st.up.mine >= 2;
    railG.visible = st.scare > 0; cartB.visible = st.scare > 1;
    whG.visible = !!st.b.wh; whG.scale.setScalar(1 + 0.12 * st.up.wh); whX.visible = st.up.wh >= 1; whFlag.visible = st.up.wh >= 2;
    grillG.visible = !!st.b.grill; grillG.scale.set(1 + 0.14 * st.up.grill, 1 + 0.05 * st.up.grill, 1 + 0.08 * st.up.grill); grillX.visible = st.up.grill >= 1; grillFlag.visible = st.up.grill >= 2;
    furG.visible = !!st.b.smoke; pitG.visible = !st.b.smoke; bellows.visible = st.up.smoke >= 1; pipes.visible = st.up.smoke >= 2; fireLabel.position.set(FIRE[0], st.b.smoke ? 5.9 : 3.0, FIRE[1]);
    sledG.visible = !!st.b.sled; sled2.visible = st.up.sled >= 1; dogG.visible = st.up.sled >= 2;
    tentG.visible = true; towerG.forEach((g, i) => { g.visible = i < st.tw; const lv = st.up['t' + i]; g.scale.setScalar(1 + 0.08 * lv); g.userData.q.visible = lv >= 1; g.userData.sg.visible = lv >= 2; g.userData.base.visible = lv < 2; });
    houseG.forEach((g, i) => { g.visible = i < st.b.houses; });
    stoveX.visible = st.up.stove >= 1; stoveFlag.visible = st.up.stove >= 2; warm.scale.setScalar(5 + 1.6 * st.up.stove);
    axe.scale.setScalar(1.6);
    if (st.b.sled && !smith.g) { smith.g = makePerson(41, 0x6b4a34); smith.g.position.set(BLD.sled[0] + 0.15, 0.16, BLD.sled[1] - 0.35); smith.arm = box(0.1, 0.62, 0.1, mats.trunk); smith.arm.position.set(0.36, 1.15, 0.3); smith.g.add(smith.arm); const h = box(0.34, 0.2, 0.2, mat(C.ironL)); h.position.y = 0.32; smith.arm.add(h); }
  }

  // ---- 人：居民、流民（從西邊斜坡上來，排隊吃烤肉）、工人；高台裡外要走東西兩個路口 ----
  // 從 p 走到 t 的下一個轉折點：在高台上要下去→先到路口裡面、再到坡底；反過來也一樣；兩邊低地互走要穿過高台
  const side = x => Math.abs(x) < RC.x1 ? 0 : x < 0 ? -1 : 1;
  // 直線會撞到熔爐或房子時，先繞到旁邊（沿著圓的切線走，不會在原地來回）
  function around(px, pz, tx, tz) {
    const dx = tx - px, dz = tz - pz, L = Math.hypot(dx, dz); if (L < 1) return [tx, tz]; let best = null, bk = 1e9;
    for (const e of ents) { if ((!e.g.visible && e.key !== '熔爐') || e.key === '礦坑' || e.key === '焦炭窯') continue; const R = e.r + 0.75, k = ((e.x - px) * dx + (e.z - pz) * dz) / L; if (k <= 0 || k > L || k >= bk || dist(tx, tz, e.x, e.z) < R) continue; const off = ((e.x - px) * dz - (e.z - pz) * dx) / L; if (Math.abs(off) < R) { bk = k; const s = off >= 0 ? -1 : 1; best = [e.x + s * dz / L * (R + 0.35), e.z - s * dx / L * (R + 0.35)]; } }
    return best && dist(px, pz, best[0], best[1]) > 0.4 ? best : [tx, tz];
  }
  function via(px, pz, tx, tz) {
    const v = via0(px, pz, tx, tz); return side(px) === 0 && side(v[0]) === 0 ? around(px, pz, v[0], v[1]) : v;
  }
  function via0(px, pz, tx, tz) {
    const a = side(px), b = side(tx), on = Math.abs(pz - ROAD) < 1.5, X = Math.abs(px);
    if (a === b && (a === 0 || (X >= RAMP - 0.5) === (Math.abs(tx) >= RAMP - 0.5))) return [tx, tz];
    if (a === 0) { const s = b; return X > 15.6 && on && Math.sign(px) === s ? [s * (RAMP + 0.8), ROAD] : [s * 16.4, ROAD]; }
    if (a === b) return [a * (RAMP + 0.8), ROAD];
    return X > RAMP + 1.2 && !on ? [a * (RAMP + 0.8), ROAD] : [a * 16.4, ROAD];
  }
  function walkTo(g, x, z, dt, sp = 2.2) { const dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz); if (d < 0.3) return true; g.position.x += dx / d * sp * dt; g.position.z += dz / d * sp * dt; g.rotation.y = Math.atan2(dx, dz); g.position.y = Math.abs(Math.sin(performance.now() / 90)) * 0.06; return false; }
  function routeTo(g, x, z, dt, sp = 2.2) { const [a, b] = via(g.position.x, g.position.z, x, z); if (a === x && b === z) return walkTo(g, x, z, dt, sp); walkTo(g, a, b, dt, sp); return false; }
  function makePerson(n, tint) {
    const g = new THREE.Group(), pal = [0x4a7fb0, 0x8e6b3e, 0xb5453f, 0x5b8a5f];
    const b = box(0.6, 0.75, 0.45, M(tint || pal[n % 4])); b.position.y = 0.6; g.add(b); const h = box(0.45, 0.42, 0.42, mats.skin); h.position.y = 1.2; g.add(h);
    dress(g, [b, h], 1 + (n * 5) % 11); root.add(g); return g;
  }
  const standOff = (k, i) => k === 'quarry' ? [[-2.5, -7.9], [-3.6, -8.2]][i % 2] : [BLD.mine[0] + (i % 2 ? 1.7 : -1.7), -4.2];
  function addWorkers() {
    for (const k of ['quarry', 'mine', 'hunter', 'sled']) while (workers.filter(w => w.k === k).length < st.hire[k]) {
      const i = workers.filter(w => w.k === k).length, tint = { quarry: 0xb0673f, mine: 0x2e343c, hunter: 0x5b8a5f, sled: 0x8e6b3e }[k], g = makePerson(workers.length + 3, tint);
      const home = k === 'quarry' || k === 'mine' ? standOff(k, i) : k === 'hunter' ? [BLD.grill[0] + 2.6, BLD.grill[1] + 2.2] : [BLD.wh[0] - 2.4, BLD.wh[1] + 2.4 + i * 0.9];
      g.position.set(home[0], 0, home[1]);
      const tool = box(0.12, 0.9, 0.12, mats.trunk); tool.position.set(0.42, 1.0, 0.2); tool.rotation.z = -0.4; g.add(tool);
      workers.push({ k, i, g, home, state: 'idle', t: Math.random() * 3, tool });
    }
  }
  const brokenOf = key => { const e = entOf(key); return !!e && e.broken; };
  const alive = () => st.fuel > 0;
  function updateWorkers(dt) {
    for (const w of workers) {
      w.t -= dt; const g = w.g, mul = CF.mul;
      if (w.k === 'quarry' || w.k === 'mine') {
        const on = alive() && st.b[w.k] && !isBuried(w.k) && !brokenOf(w.k === 'quarry' ? '礦坑' : '焦炭窯');
        if (routeTo(g, w.home[0], w.home[1], dt)) { g.rotation.y = 3.14; g.position.y = on ? Math.abs(Math.sin(performance.now() / 160)) * 0.12 : 0; w.tool.rotation.z = -0.4 + (on ? Math.sin(performance.now() / 120) * 0.7 : 0); }
        if (on) { w.prog = (w.prog || 0) + dt * mul[st.up[w.k]] / (w.k === 'quarry' ? 2.6 : 4); if (w.prog >= 1) { w.prog = 0; const key = w.k === 'quarry' ? 'stone' : 'coal';
          if (key === 'stone' && cartOn()) { if (car.state === 'top' && st.load < CF.cartCap[st.scare]) st.load++; else if (store.stone < storeCap()) store.stone++; }
          else if (store[key] < storeCap()) { store[key]++; if (Math.random() < 0.3) floatText('+' + TYPES[key], w.home[0], w.home[1], '#cfe6ff'); } } }
      } else if (w.k === 'hunter') {
        if (w.state === 'idle') { if (alive() && st.b.grill && w.t <= 0) { w.state = 'out'; w.target = [-28 - w.i * 2, 5 - w.i * 2]; } else routeTo(g, w.home[0], w.home[1], dt); }
        else if (w.state === 'out') { if (routeTo(g, w.target[0], w.target[1], dt, 3.4)) { w.state = 'aim'; w.t = 3; } }
        else if (w.state === 'aim') { g.rotation.y = 3.14; if (w.t <= 0) { const h = hares.find(hh => hh.alive); if (h) { killHare(h); w.got = 2; } else w.got = 0; w.state = 'back'; } }
        else if (w.state === 'back') { if (routeTo(g, BLD.grill[0] - 0.5, BLD.grill[1] - 2.0, dt, 3.4)) { if (w.got) { st.raw += w.got; floatText('+🍖×' + w.got, BLD.grill[0], BLD.grill[1], '#ffb09c'); } w.state = 'idle'; w.t = 2 + Math.random() * 3; } }
      } else if (w.k === 'sled') {
        if (w.state === 'idle') { if (alive() && st.b.wh && w.t <= 0) { w.state = 'out'; w.target = w.i % 2 ? [28, 14] : [-27.6 - w.i, 13.4]; } else routeTo(g, w.home[0], w.home[1], dt); }
        else if (w.state === 'out') { if (routeTo(g, w.target[0], w.target[1], dt, 3.4)) { w.state = 'chop'; w.t = 4; } }
        else if (w.state === 'chop') { g.position.y = Math.abs(Math.sin(performance.now() / 130)) * 0.1; if (w.t <= 0) w.state = 'back'; }
        else if (w.state === 'back') { if (routeTo(g, BLD.wh[0] + 1.6, BLD.wh[1] + 3.0, dt, 3.4)) { const n = CF.loggerLoad[st.up.wh]; store.plank = Math.min(storeCap(), store.plank + n); floatText('+' + n + '🪵', BLD.wh[0], BLD.wh[1], '#ffd9a0'); w.state = 'idle'; w.t = 2 + Math.random() * 2; } }
      }
    }
  }
  function killHare(h) { h.alive = false; h.g.visible = false; h.t = CF.hareRe; }
  function updateHares(dt) {
    const cx = v => Math.max(HARE.x0, Math.min(HARE.x1, v)), cz = v => Math.max(HARE.z0, Math.min(HARE.z1, v));
    for (const h of hares) {
      if (!h.alive) { if ((h.t -= dt) <= 0) { h.alive = true; h.g.visible = true; h.x = HARE.x0 + Math.random() * (HARE.x1 - HARE.x0); h.z = HARE.z0 + Math.random() * (HARE.z1 - HARE.z0); h.g.position.set(h.x, 0, h.z); h.tx = h.x; h.tz = h.z; } continue; }
      h.t -= dt; if (h.t <= 0) { h.t = 1.5 + Math.random() * 2.5; h.tx = cx(h.x + (Math.random() - 0.5) * 4); h.tz = cz(h.z + (Math.random() - 0.5) * 4); }
      const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz); if (d > 0.1) { h.x += dx / d * 2.2 * dt; h.z += dz / d * 2.2 * dt; h.g.rotation.y = Math.atan2(dx, dz); } h.g.position.set(h.x, d > 0.1 ? Math.abs(Math.sin(performance.now() / 110)) * 0.25 : 0, h.z);
    }
  }
  function syncFolks() {
    const want = Math.min(st.pop, 12);
    while (folks.length < want) { const g = makePerson(folks.length), a = Math.random() * 6.28, r = 3 + Math.random() * 2; g.position.set(FIRE[0] + Math.sin(a) * r, 0, FIRE[1] + 4.6 + Math.cos(a) * r * 0.5); folks.push({ g, t: Math.random() * 4, goal: null }); }
  }
  const arriveGap = () => Math.max(5, (CF.arrive - 1.5 * st.b.houses) * (st.up.grill >= 2 ? 0.7 : 1));   // v1.58：房子越多、流民來得越勤（14 秒 → 5 秒），後半不用乾等人
  function addCustomer() { const g = makePerson(st.pop + queue.length + 5); g.position.set(-RAMP - 3, 0, ROAD); queue.push({ g, state: 'walk' }); }
  function updatePeople(dt) {
    for (const f of folks) { f.t -= dt; if (!f.goal || f.t <= 0) { const a = Math.random() * 6.28, r = 2.8 + Math.random() * 3.4; f.goal = [Math.sin(a) * r * 1.7, ROAD + 0.2 + Math.cos(a) * 1.9]; f.t = 4 + Math.random() * 5; } walkTo(f.g, f.goal[0], f.goal[1], dt, 1.2); }
    // 流民：有烤肉、火沒熄，每 14 秒（烤肉攤升到 Lv3 變 9 秒）從西邊斜坡走上來排隊
    if (st.b.grill && st.cooked > 0 && st.fuel > 0 && st.dis !== 2 && queue.length < CF.queueMax && (st.arriveT -= dt) <= 0) { st.arriveT = arriveGap(); addCustomer(); toast('👣 流民聞到肉香，從西邊斜坡走上來了'); }
    queue.forEach((c, k) => {
      const g = c.g, q = QUEUE[Math.min(k, QUEUE.length - 1)];
      if (c.state === 'walk') { if (routeTo(g, q[0], q[1], dt)) c.state = 'wait'; }
      else if (c.state === 'wait') { walkTo(g, q[0], q[1], dt); g.rotation.y = Math.PI; if (k === 0 && st.cooked > 0 && Math.hypot(g.position.x - QUEUE[0][0], g.position.z - QUEUE[0][1]) < 0.5) { st.cooked--; c.state = 'eat'; c.t = 1.0; } }
      else if (c.state === 'eat') { g.position.y = 0; if ((c.t -= dt) <= 0) { if (st.pop < beds()) { st.pop++; c.state = 'stay'; toast('🏠 吃飽了，留下來當居民！居民 ' + st.pop + '/' + beds()); } else { save.cash += CF.pay; floatText('+💵' + CF.pay, g.position.x, g.position.z, '#ffd34d'); sfx.coin(); c.state = 'leave'; if (bedHintT <= 0) { bedHintT = 45; toast('💵 沒有空床，付了 ' + CF.pay + ' 元走了——蓋鐵皮磚屋才留得住人'); } } } }
      else if (c.state === 'leave') { if (routeTo(g, -RAMP - 8, ROAD + 2, dt)) c.state = 'gone'; }
    });
    for (let i = queue.length - 1; i >= 0; i--) { const c = queue[i]; if (c.state === 'stay') { queue.splice(i, 1); folks.push({ g: c.g, t: 0, goal: null }); } else if (c.state === 'gone') { root.remove(c.g); queue.splice(i, 1); } }
  }

  // ---- 狼群、熊王、弩砲塔 ----
  function wolfMesh(king) {
    const g = new THREE.Group(), c = king ? 0xe9edf0 : 0x9aa3ad, d = king ? 0xcfd6dc : 0x6f7882;
    ell(mat(c), 0.5, 0.4, 0.9, 0, 0.7, 0, g); ell(mat(c), 0.32, 0.3, 0.34, 0, 0.95, 0.85, g); ell(mat(d), 0.16, 0.14, 0.2, 0, 0.88, 1.15, g);
    [-0.14, 0.14].forEach(x => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), mat(d)); e.position.set(x, 1.28, 0.8); g.add(e); ell(mat(0xfff0a0), 0.05, 0.05, 0.05, x, 1.0, 1.12, g); });
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 5), mat(c)); t.rotation.x = -1.2; t.position.set(0, 0.85, -0.95); g.add(t);
    [[-0.25, 0.5], [0.25, 0.5], [-0.25, -0.5], [0.25, -0.5]].forEach(([x, z]) => bx(0.14, 0.5, 0.14, mat(d), x, 0.25, z, g));
    if (king) { g.scale.setScalar(2.1); const cr = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.3, 5), mat(0xffd34d)); cr.position.set(0, 1.4, 0.85); g.add(cr); }
    g.userData.noInk = true; root.add(g); return g;
  }
  function spawnWave(n, king) {
    for (let i = 0; i < n + (king ? 1 : 0); i++) {
      const isKing = king && i === 0, s = i % 2 ? 1 : -1, x = s * (RAMP + 5 + Math.random() * 4), z = 5 + Math.random() * 7;
      const g = wolfMesh(isKing); g.position.set(x, 0, z); wolves.push({ g, x, z, hp: isKing ? CF.kingHp : CF.wolfHp, max: isKing ? CF.kingHp : CF.wolfHp, king: isKing, sp: isKing ? 2.8 : 3.8, cd: 0, tgt: null, tt: 0 });
    }
    beep(180, 0.5, 'sawtooth', 0.06, 0.6);
  }
  function hurtHero(d) { hero.hp -= d; hero.hit = 0.4; hitT = 0.3; }
  function updateWolves(dt) {
    for (let i = wolves.length - 1; i >= 0; i--) {
      const w = wolves[i];
      if (w.hp <= 0) { root.remove(w.g); wolves.splice(i, 1); st.raw += w.king ? 3 : 1; floatText('+🍖', w.x, w.z, '#ffb09c'); sfx.coin(); continue; }
      w.tt -= dt; w.cd -= dt; w.age = (w.age || 0) + dt;
      if (w.tt <= 0) {
        w.tt = 0.6; let best = null, bd = 1e9;
        const heroD = Math.hypot(player.position.x - w.x, player.position.z - w.z);
        if (heroD < 6) { best = 'hero'; bd = heroD; }
        else for (const e of ents) if (e.g.visible && !e.broken) { const d = Math.hypot(e.x - w.x, e.z - w.z); if (d < bd) { bd = d; best = e; } }
        w.tgt = !best || (w.age || 0) > (w.king ? 150 : 70) ? 'hero' : best;   // 沒東西可咬、或拖太久的狼直接找主角，不會躲在外面讓血回不了、下一波不來
      }
      const t = w.tgt; if (!t) continue;
      const tx = t === 'hero' ? player.position.x : t.x, tz = t === 'hero' ? player.position.z : t.z, reach = t === 'hero' ? 1.5 : t.r + 1.3 * (w.king ? 2 : 1);
      const D0 = Math.hypot(tx - w.x, tz - w.z), [vx, vz] = D0 > reach + 1 ? via(w.x, w.z, tx, tz) : [tx, tz], dx = vx - w.x, dz = vz - w.z, d = Math.hypot(dx, dz) || 1;   // 繞路口上來，不會穿過懸崖
     
      if (D0 > reach) { w.x += dx / d * w.sp * dt; w.z += dz / d * w.sp * dt; w.g.rotation.y = Math.atan2(dx, dz); w.g.position.set(w.x, Math.abs(Math.sin(performance.now() / 90 + i)) * 0.12, w.z); }
      else if (w.cd <= 0) { w.cd = 1.0; const dmg = w.king ? CF.kingDmg : CF.wolfDmg; if (t === 'hero') hurtHero(dmg); else { t.hp -= dmg * (w.king ? 1.5 : 1); if (t.hp <= 0) { t.hp = 0; t.broken = true; t.g.position.y = -0.5; toast('🔧 ' + t.key + ' 被咬壞了，先停工！'); } } }
    }
  }
  function updateEnts(dt) {
    const anyWolf = wolves.length > 0;
    for (const e of ents) {
      if (anyWolf || e.hp >= e.max) { if (e.broken && false) {} continue; }
      e.hp = Math.min(e.max, e.hp + 3 * dt);
      if (e.broken && e.hp >= 50) { e.broken = false; e.g.position.y = 0; floatText('🔧', e.x, e.z, '#9fe870'); }
    }
  }
  function updateTowers(dt) {
    towerG.forEach((g, i) => {
      if (i >= st.tw) return; const e = ents.find(x => x.tower === i); if (!e || e.broken) return;
      g.userData.cd = (g.userData.cd || 0) - dt; if (g.userData.cd > 0) return;
      const lv = st.up['t' + i], rng = CF.towerRange[lv]; let best = null, bd = rng;
      for (const w of [...wolves, ...herd.filter(m => m.elder && !m.away && m.d > 0)]) { const d = Math.hypot(w.x - g.position.x, w.z - g.position.z); if (d < bd) { bd = d; best = w; } }
      if (!best) return; g.userData.cd = CF.towerGap[lv]; best.hp -= 5; g.userData.bow.rotation.y = Math.atan2(best.x - g.position.x, best.z - g.position.z) - g.rotation.y;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 5), mat(0xe8e0d0)); m.rotation.x = Math.PI / 2; root.add(m); shots.push({ m, x0: g.position.x, y0: 3, z0: g.position.z, x1: best.x, z1: best.z, t: 0 });
    });
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / 0.2; const k = Math.min(1, s.t); s.m.position.set(s.x0 + (s.x1 - s.x0) * k, s.y0 - 2 * k, s.z0 + (s.z1 - s.z0) * k); s.m.rotation.y = Math.atan2(s.x1 - s.x0, s.z1 - s.z0); if (k >= 1) { root.remove(s.m); shots.splice(i, 1); } }
  }

  // ---- 目標列（16 步，完成給 10×步數 的獎金）、自給自足條件；STEPS 給帶路箭頭和自動玩家看「這一步要做什麼」----
  const N = CF.need;
  const GOALS = [
    [() => '⛏️ 在北邊山壁開礦坑（🪵 20，缺木板可用錢補）', () => st.b.quarry],
    [() => '🏠 敲鐵礦蓋第 1 間鐵皮磚屋（⛏️ 10），居民才住得下', () => st.b.houses >= 1],
    [() => '🍖 蓋烤肉攤（🪵 25）；下西邊斜坡打雪兔，居民到 8（' + st.pop + '/8）', () => st.b.grill && st.pop >= 8],
    [() => '⚫ 砌焦炭窯（🪵 25＋⛏️ 10），站在窯前扒焦炭', () => st.b.mine],
    [() => '📦 蓋倉庫（🪵 20）：揹包滿了站門口自動存進去', () => st.b.wh],
    [() => '🔥 把火塘砌成熔爐（🪵 20＋⛏️ 25），倉庫的 2 鐵礦＋1 焦炭會熔成鐵塊 5（' + Math.min(5, store.smoked) + '/5）', () => st.b.smoke && (store.smoked >= 5 || st.b.sled || st.scare > 0)],
    [() => '👷 雇獵人和伐木工，居民到 12（' + st.pop + '/12）', () => st.hire.hunter >= 1 && st.hire.sled >= 1 && st.pop >= 12],
    [() => '⚒️ 蓋鐵匠鋪（🪵 25＋🔩 6），完成第 1 張訂單（' + Math.min(1, st.orders) + '/1）：站在鐵砧前打得更快', () => st.b.sled && st.orders >= 1],
    [() => '⬆️ 升級任意 3 項（綠色大格）（' + Math.min(3, upN()) + '/3）', () => upN() >= 3],
    [() => '🛤️ 鋪鐵軌、買礦車（🪵 10＋🔩 4），雇礦工（💵 120）裝車；站上去載一車礦滑到熔爐', () => st.scare >= 1 && st.hire.quarry >= 1],
    [() => '🏹 弩砲塔 ' + N.towers + ' 座（' + st.tw + '/' + N.towers + '）守住兩個斜坡口，再雇窯工（💵 120）', () => st.tw >= N.towers && st.hire.mine >= 1],
    [() => '🏠 鐵皮磚屋 3 間（' + st.b.houses + '/3）、居民 18（' + st.pop + '/18）：房子越多，流民來得越勤', () => st.b.houses >= 3 && st.pop >= 18],
    [() => '⬆️ 升級共 ' + N.ups + ' 次（' + upN() + '/' + N.ups + '）：Lv3 要用鐵塊，先升會用到的', () => upN() >= N.ups],
    [() => '🏠 鐵皮磚屋 ' + N.houses + ' 間（' + st.b.houses + '/' + N.houses + '）、居民 ' + N.pop + '（' + st.pop + '/' + N.pop + '）', () => st.b.houses >= N.houses && st.pop >= N.pop],
    [() => storeCap() < N.stone ? '⬆️ 倉庫只裝得下 ' + storeCap() + '，先升級倉庫（要囤 ⛏️ ' + N.stone + '）' : '📦 囤 ⛏️ ' + store.stone + '/' + N.stone + '、⚫ ' + store.coal + '/' + N.coal + '、🔩 ' + store.smoked + '/' + N.smoked + '：礦工、窯工、熔爐會自己做', () => store.stone >= N.stone && store.coal >= N.coal && store.smoked >= N.smoked],
    [() => '🔥 熔爐保持 ' + N.fuel + '% 以上（現在 ' + Math.round(st.fuel) + '%），遠處有號角聲……', () => false],
  ];
  // 鐵匠自己打的時候會留一批鐵塊給你蓋東西、升級（不然訂單會把鐵塊吃光）；你站到鐵砧前就照你的意思打
  const keepIron = () => st.orders < 1 ? 0 : st.goal >= GOALS.length - 2 ? N.smoked : 12; S.keepIron = keepIron; S.storeCap = storeCap;
  S.STEPS = [{ buy: ['quarry'] }, { buy: ['house0'] }, { buy: ['grill'], pop: 8 }, { buy: ['mine'] }, { buy: ['wh'] }, { buy: ['smoke'], iron: 5 }, { buy: ['hire_hunter', 'hire_sled'], pop: 12 }, { buy: ['sled'], order: 1 }, { ups: 3 }, { buy: ['scare0', 'hire_quarry'] }, { buy: ['tower2', 'tower3', 'hire_mine'] }, { houses: 3, pop: 18 }, { ups: N.ups }, { houses: N.houses, pop: N.pop }, { stock: 1 }, { last: 1 }];
  const lacks = () => [!st.b.quarry && '⛏️ 礦坑', !st.b.mine && '⚫ 焦炭窯', !st.b.wh && '📦 倉庫', !st.b.grill && '🍖 烤肉攤', !st.b.smoke && '🔥 熔爐', !st.b.sled && '⚒️ 鐵匠鋪', st.hire.hunter < 1 && '🏹 獵人', st.hire.sled < 1 && '🪓 伐木工', st.scare < 1 && '🛤️ 礦車',
    st.b.houses < N.houses && '🏠 鐵皮磚屋 ' + st.b.houses + '/' + N.houses, st.pop < N.pop && '👥 居民 ' + st.pop + '/' + N.pop, st.tw < N.towers && '🏹 塔 ' + st.tw + '/' + N.towers, upN() < N.ups && '⬆️ 升級 ' + upN() + '/' + N.ups,
    store.stone < N.stone && '⛏️ 鐵礦 ' + store.stone + '/' + N.stone, store.coal < N.coal && '⚫ 焦炭 ' + store.coal + '/' + N.coal, store.smoked < N.smoked && '🔩 鐵塊 ' + store.smoked + '/' + N.smoked, st.fuel < N.fuel && '🔥 熔爐的火'].filter(Boolean);
  const selfSufficient = () => lacks().length === 0;

  // ---- 介面：直接用第 2 關那套畫面元件 ----
  const show = (id, on) => { const e = $(id); if (e) e.style.display = on ? '' : 'none'; };
  const sideName = s => s < 0 ? '西' : '東';
  function hudText() {
    const f = Math.round(st.fuel);
    while (st.goal < GOALS.length - 1 && GOALS[st.goal][1]()) { const reward = 10 * (st.goal + 1); st.goal++; save.cash += reward; goalFlash = 1.5; toast('🎯 目標完成！獎金 +' + reward + ' 元'); sfx.coin(); }
    goalFlash -= 0.25;
    setTxt('cash', save.cash); setTxt('pop', st.pop); setTxt('capP', '/' + beds()); setTxt('beds', ' 🛏️' + Math.max(0, beds() - st.pop));
    const nW = bagN('plank'), nM = bagN('meat'), nC = bagN('coal'), nS = bagN('stone');
    setTxt('wood', nW); setTxt('meat', nM); setTxt('coal', nC); setTxt('stone', nS); ['capW', 'capM', 'capC', 'capS'].forEach(id => setTxt(id, '/' + capN()));
    [['pWood', nW], ['pMeat', nM], ['pCoal', nC], ['pStone', nS]].forEach(([id, n]) => { show(id, n > 0); $(id).classList.toggle('full', bag.length >= capN()); }); show('pEmpty', bag.length === 0);
    const any = store.plank + store.stone + store.coal + store.smoked + st.raw > 0; show('pStore', any);
    setTxt('sPlank', store.plank); setTxt('sNeed', ''); setTxt('sFood', st.raw); show('sFoodW', st.raw > 0); setTxt('sJerky', store.smoked); setTxt('sCoal', store.coal); setTxt('sStone', store.stone);
    show('sJerkyW', store.smoked > 0); show('sCoalW', store.coal > 0); show('sStoneW', store.stone > 0);
    setTxt('fuel', f); setTxt('fireName', '爐火'); $('fuelBar').firstElementChild.style.width = f + '%'; $('fuelBar').classList.toggle('danger', f < 20);
    const hv = Math.ceil(Math.max(0, hero.hp)); setTxt('hp', hv); $('hpBar').firstElementChild.style.width = hv + '%'; $('hpBar').classList.toggle('danger', hv < 35);
    setTxt('ver', '⚒️ 高地鐵鎮');
    const g = '🎯 ' + GOALS[st.goal][0]();
    if (g !== shownGoal) { $('goal').textContent = g; shownGoal = g; } $('goal').classList.toggle('done', goalFlash > 0);
    let at = '', cls = '';
    const gi = gongNow();
    if (st.dis === 1) { at = '🦣 地面在震！長毛象 ' + Math.ceil(st.disT) + ' 秒後從' + sideName(ROUTE[0].s) + '邊來：揚塵的地方是牠們的路'; cls = 'cold'; }
    else if (st.dis === 2 && gi >= 0) { at = '🦣 第 ' + (mig.i + 1) + '/' + CF.herds + ' 群從' + sideName(ROUTE[mig.i].s) + '邊來！快去敲' + sideName(ROUTE[mig.i].s) + '邊的 🔔 銅鑼'; cls = 'cold'; }
    else if (st.dis === 2) { at = mig.state === 'rest' ? '🦣 還有 ' + (CF.herds - 1 - mig.i) + ' 群，聽聽看從哪邊來……' : herd.some(m => m.elder && !m.away) ? '👑 象王衝過來了！弩砲塔和斧頭一起趕牠' : '🔔 象群改走台地外面了'; cls = 'cold'; }
    else if (st.dis === 3) at = '⛏️ 山壁塌下來了……';
    else if (st.fuel <= 0) at = '🔥 火熄了！丟焦炭或木板進去';
    else if (wolves.length) { at = '🐺 狼群來了（' + wolves.length + '）！弩砲塔和斧頭會打牠們'; cls = 'warn'; }
    else if (!st.done && st.b.grill && st.dis === 0 && st.waveT <= 10) { at = '🐺 狼群 ' + Math.ceil(st.waveT) + ' 秒後從東西斜坡衝上來'; cls = 'warn'; }
    else if (st.done) at = '🎉 全部通關！可以留下來把高地鐵鎮蓋滿，或從 ☰ 世界地圖重玩任何一關';
    else if (st.goal >= GOALS.length - 1 && !selfSufficient()) { at = '📋 還缺：' + lacks().join('、'); cls = 'warn'; }
    const key = at + cls; if (key !== shownAlert) { shownAlert = key; $('alert').textContent = at; $('alert').className = cls; $('alert').style.display = at ? 'block' : 'none'; }
    // 格子標籤：最近的一格顯示完整（名稱、花費、說明），其他只顯示小價錢，才不會互相蓋住
    let nearest = null, nd = 6.5; for (const p of pads) if (p.vis) { const d = Math.hypot(player.position.x - p.x, player.position.z - p.z); if (d < nd) { nd = d; nearest = p; } }
    for (const p of pads) {
      p.l.visible = p.vis; if (!p.vis) continue; const c = p.cost(); if (!c) { p.l.visible = false; continue; } const parts = Object.keys(c).map(k => TYPES[k] + ' ' + Math.min(c[k], (p.paid[k] || 0) + have(k) + (RATE[k] ? Math.floor(cashFree() / RATE[k]) : 0)) + '/' + c[k]).join('　');
      if (p === nearest) { p.l.set([p.icon + ' ' + p.name(), parts, (p.fx ? p.fx() : '') + (Object.keys(c).some(k => RATE[k]) ? (c.smoked ? '（🔩 不能用錢補）' : '（缺的用錢補）') : '')], '#ffe066', [34, 40, 24]); p.l.scale.set(3.2, 1.8, 1); p.l.position.y = 1.9; }
      else { p.l.set([p.icon + ' ' + p.name(), Object.keys(c).map(k => TYPES[k] + c[k]).join(' ')], '#ffe066', [30, 40]); p.l.scale.set(2.4, 1.3, 1); p.l.position.y = 0.9; }
    }
    tentLabel.set(['🏕️ 營地庫存', '站近自動存入（含生肉）'], '#d9efff', [30, 34]); tentLabel.visible = !intro;
    fireLabel.set([st.fuel <= 0 ? '🔥 火熄了' : (st.b.smoke ? '🔥 熔爐 ' : '🔥 火塘 ') + f + '%', st.b.smoke ? '2⛏️＋1⚫ → 🔩' : '丟焦炭、木板加火'], st.fuel > 40 ? '#ffd34d' : '#ff8a5c', [32, 38]);
  }

  // ---- 每一格 ----
  const dist = (x, z, X, Z) => Math.hypot(x - X, z - Z);
  let intro = null;
  const hirePrice = k => st.hire[k] ? 0 : HIRES.find(h => h.k === k).price[0];
  const cashFree = () => Math.max(0, save.cash - (st.goal >= 4 && st.goal <= 6 ? hirePrice('sled') + hirePrice('hunter') : 0));
  let keepT = 0, padX = 0, padZ = 0, moving = false, bedHintT = 0;
  function payPads(dt, X, Z) {
    keepT -= dt; moving = Math.hypot(X - padX, Z - padZ) > dt * 1.5; padX = X; padZ = Z; bedHintT -= dt; const still = Hold.still(X, Z);
    for (const p of pads) {
      p.vis = !!p.show() && !intro; p.g.visible = p.vis; if (!p.vis) { p.paid = {}; continue; }
      const c = p.cost(), tot = costSum(c); p.g.fill.scale.y = Math.max(0.0001, costSum(p.paid) / tot);
      const onPad = !still && dist(p.x, p.z, X, Z) <= 1.5; p.on = onPad ? (p.on || 0) + dt : 0;
      if (p.up && moving && p.on < 0.8) continue;                // v1.59b：升級格要停下來才付——只是路過不會把正要拿去蓋房子的材料吸走
      if (!onPad || (p.t -= dt) > 0) continue; p.t = Math.min(0.18, 2.4 / tot);   // v1.58：整筆最多站 2.4 秒（原本一塊 0.18 秒，貴的升級要站 14 秒）
     
      for (const k of Object.keys(c)) if ((p.paid[k] || 0) < c[k]) { if (takeRes(k)) { p.paid[k] = (p.paid[k] || 0) + 1; sfx.coin(); } else if (RATE[k] && cashFree() >= RATE[k]) { save.cash -= RATE[k]; p.paid[k] = (p.paid[k] || 0) + 1; sfx.coin(); }
        else if (RATE[k] && save.cash >= RATE[k] && keepT <= 0) { keepT = 6; toast('💵 這些錢先留著雇人，' + TYPES[k] + ' 要自己去採'); } break; }
      if (Object.keys(c).every(k => (p.paid[k] || 0) >= c[k])) { p.paid = {}; p.buy(); writeSave(); }
    }
  }
  function heroActs(dt, X, Z) {
    let tgt = null, kind = null, best = 99;
    for (const w of [...wolves, ...herd.filter(m => m.elder && !m.away)]) { const d = dist(w.x, w.z, X, Z) - (w.king ? 1.0 : w.elder ? 1.6 : 0); if (d < 2.9 && d < best) { best = d; tgt = w; kind = 'wolf'; } }
    if (!tgt && bag.length < capN()) {
      for (const h of hares) if (h.alive) { const d = dist(h.x, h.z, X, Z); if (d < 2.3 && d < best) { best = d; tgt = h; kind = 'hare'; } }
      for (const t of forest) if (t.alive) { const d = dist(t.x, t.z, X, Z); if (d < 2.4 && d < best) { best = d; tgt = t; kind = 'tree'; } }
      if (!tgt && st.b.quarry && !isBuried('quarry') && !brokenOf('礦坑') && Z < -5.2 && Math.abs(X) < 4.4 && Math.abs(X) > 1.25) { tgt = { x: X > 0 ? 2.8 : -2.8, z: BLD.quarry[1] + 1 }; kind = 'rock'; }
      if (!tgt && st.b.mine && !brokenOf('焦炭窯') && dist(STAND.mine[0], STAND.mine[1], X, Z) < 2.6) { tgt = { x: BLD.mine[0], z: BLD.mine[1] }; kind = 'coal'; }
    }
    if (!tgt && (hintT -= dt) <= 0) { if (!st.b.quarry && dist(0, -7, X, Z) < 3.4) { hintT = 5; toast('⛏️ 先在黃格開礦坑（缺木板可用錢補）'); } else if (st.b.quarry && bag.length >= capN() && Z < -5 && Math.abs(X) < 5) { hintT = 8; toast('🎒 揹包滿了：站到帳篷旁或倉庫門口存進去'); } }
    const act = !!tgt; axe.visible = act;
    if (act) {
      axeSpin += dt * 12; axe.position.set(X, 1.2, Z); axeArms.forEach((a, i) => { a.visible = i === 0; a.rotation.y = axeSpin; });
      swooshG.rotation.y = axeSpin - Math.PI / 2 - 2.4; swooshMat.opacity = 0.4; axeHeadMat.color.setHex((axeKK ? AXE_TINT : AXE_COLORS)[0]);
      player.rotation.y = Math.atan2(tgt.x - X, tgt.z - Z);
      if ((chopT -= dt) <= 0) {
        chopT = 0.45 - 0.08 * (st.axeLv || 0); sfx.chop(); try { burstChips(tgt.x, tgt.z); } catch (e) {}
        if (kind === 'wolf') tgt.hp -= 6;
        else if (kind === 'hare') { killHare(tgt); addBag('meat'); floatText('+🍖', tgt.x, tgt.z, '#ffb09c'); }
        else if (kind === 'tree') { tgt.hp--; tgt.shake = 0.25; if (tgt.hp <= 0) { tgt.alive = false; tgt.g.visible = false; tgt.t = CF.treeRe; let n = 0; for (let i = 0; i < CF.treeLogs; i++) if (addBag('plank')) n++; floatText('+🪵×' + n, tgt.x, tgt.z, '#ffd9a0'); } }
        else if (kind === 'rock') { if (++rockHit >= 3) { rockHit = 0; if (addBag('stone')) { floatText('+⛏️', tgt.x, tgt.z + 2, '#ffb48a'); } } }
        else if (kind === 'coal') { if (++mineHit >= 3) { mineHit = 0; if (addBag('coal')) floatText('+⚫', tgt.x, tgt.z + 2, '#aab4c0'); } }
      }
    } else { swooshMat.opacity = 0; chopT = Math.min(chopT, 0.2); }
    for (const t of forest) { if (!t.alive) { if ((t.t -= dt) <= 0) { t.alive = true; t.hp = CF.treeHp; t.g.visible = true; } } else if (t.shake > 0) { t.shake -= dt; t.g.rotation.z = Math.sin(t.shake * 60) * 0.08; } else t.g.rotation.z = 0; }
  }

  // ---- 礦車：礦工把鐵礦裝上車，主角站上去就載著滑到熔爐；沒人坐時裝滿了自己開 ----
  function carStep(dt, X, Z) {
    if (st.scare > 0) {
      const cap = CF.cartCap[st.scare];
      if (car.state === 'top') {
        car.z = CART0; const on = cartOn() && dist(X, Z, 0, CART0) < 1.35 && !joyOn();
        car.t = on ? car.t + dt : 0;
        if (cartOn() && car.t > 0.35) { st.load = Math.min(cap, st.load + 6); car.state = 'down'; car.k = 0; car.ride = true; toast('🛤️ 抓穩了！'); beep(220, 0.35, 'triangle', 0.05, 1.6); }
        else if (cartOn() && st.load >= cap) { car.state = 'down'; car.k = 0; car.ride = false; }
      } else if (car.state === 'down') {
        car.k = Math.min(1, car.k + dt / (car.ride ? CF.cartT : CF.cartT * 1.8)); const e = car.k * car.k * (2 - car.k); car.z = CART0 + (CART1 - CART0) * e;
        if (car.ride) { player.position.x = 0; player.position.z = car.z; player.rotation.y = 0; }
        if (car.k >= 1) { const n = Math.min(st.load, Math.max(0, storeCap() - store.stone)); store.stone += n; st.load = 0; if (n) { floatText('+⛏️×' + n, FIRE[0], FIRE[1] - 2, '#ffd9a0'); sfx.coin(); } shake = Math.max(shake, 0.05); if (car.ride) { car.ride = false; player.position.set(1.9, 0, CART1 - 0.4); } car.state = 'wait'; car.t = 1.2; }
      } else if (car.state === 'wait') { if ((car.t -= dt) <= 0) car.state = 'up'; }
      else { car.z -= 2.6 * dt; if (car.z <= CART0) { car.z = CART0; car.state = 'top'; car.t = 0; } }
      cart.position.z = car.z; const full = st.load / cap; [cartA, cartB].forEach(c => c.userData.ore.forEach((o, i) => { o.visible = i < Math.ceil(full * 7); }));
    }
  }
  const joyOn = () => Math.hypot(joy.x, joy.y) > 0.2 || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight;

  // ---- 鐵匠鋪：商隊帶訂單上來 → 鐵匠用倉庫的鐵塊打（主角站在鐵砧前打得快一倍多）→ 準時交貨拿錢，有人留下來 ----
  const ORDER = [['🪓', '斧頭'], ['🔨', '鐵鎚'], ['🍳', '鐵鍋'], ['🗡️', '獵刀'], ['⛏️', '十字鎬']];
  function smithy(dt, X, Z) {
    const lv = st.up.sled, open = st.b.sled && alive() && !brokenOf('鐵匠鋪') && st.dis === 0;
    if (open && !st.order && (st.orderT -= dt) <= 0) { const n = 3 + Math.floor(Math.random() * (1 + Math.min(2, st.orders))), k = Math.floor(Math.random() * ORDER.length); st.order = { k, n, made: 0, prog: 0, left: CF.orderT, pay: n * (18 + 4 * lv) }; toast('🐂 商隊帶訂單來了：' + ORDER[k][0] + ORDER[k][1] + ' ×' + n + '，' + CF.orderT + ' 秒內交貨 💵' + st.order.pay); beep(520, 0.25, 'triangle', 0.05, 1.3); }
    const o = st.order; let working = false;
    if (o) {
      if (open) { o.left -= dt; const near = dist(X, Z, STAND.sled[0], STAND.sled[1]) < 2.3; if (o.made < o.n && (o.prog > 0 || store.smoked >= CF.orderIron + (near ? 0 : keepIron()))) { if (o.prog === 0) { store.smoked -= CF.orderIron; o.prog = 0.001; } working = true; o.prog += dt * (near ? 2.3 : 1) / CF.forgeT[lv]; if (near && (hammerT -= dt) <= 0) { hammerT = 0.42; sfx.chop(); try { burstChips(BLD.sled[0] + 0.1, BLD.sled[1] + 0.45); } catch (e) {} } if (o.prog >= 1) { o.prog = 0; o.made++; floatText(ORDER[o.k][0] + ' ' + o.made + '/' + o.n, BLD.sled[0], BLD.sled[1] + 1, '#ffe066'); sfx.coin(); } } }
      if (o.made >= o.n) { save.cash += o.pay; st.orders++; floatText('+💵' + o.pay, PARK[0], PARK[1], '#ffd34d'); sfx.unlock(); const more = Math.min(2, beds() - st.pop); if (more > 0) { st.pop += more; syncFolks(); } toast('🐂 準時交貨！+' + o.pay + ' 元' + (more > 0 ? '，商隊有 ' + more + ' 個人想留下來' : '')); st.order = null; st.orderT = CF.orderGap[lv]; }
      else if (o.left <= 0) { toast('🐂 等不及，商隊先走了（沒有損失，下一隊很快就來）'); st.order = null; st.orderT = CF.orderGap[lv]; }
    }
    // 鐵匠、貨、車隊
    if (smith.g) { smith.g.visible = !!st.b.sled; smith.t += dt * (working ? 9 : 0); smith.arm.rotation.x = working ? -0.9 + Math.sin(smith.t) * 0.9 : 0.2; smith.g.rotation.y = 0; hot.visible = working; }
    goods.forEach((g, i) => { g.visible = !!st.order && i < st.order.made; });
    const W = wagon, want = !!st.order, g = W.g; if (W.state === 'away' && want) { W.state = 'come'; g.position.set(44, 0, ROAD); g.visible = true; }
    const roll = (tx, tz, sp) => { const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); if (d < 0.2) return true; const v = Math.min(d, sp * dt); g.position.x += dx / d * v; g.position.z += dz / d * v; const a = Math.atan2(dx, dz); g.rotation.y += Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)) * Math.min(1, dt * 6); g.position.y = Math.abs(Math.sin(g.position.x * 2)) * 0.04; g.userData.wheels.forEach(w => { w.rotation.x += v * 2; }); return false; };
    if (W.state === 'come') { if (roll(PARK[0], PARK[1], 6)) W.state = 'park'; if (!want) W.state = 'go'; } else if (W.state === 'park') { g.position.y = 0; if (!want) W.state = 'go'; } else if (W.state === 'go' && roll(46, ROAD + 1, 5)) { W.state = 'away'; g.visible = false; }
    orderLabel.visible = !!st.b.sled && !intro; if (!orderLabel.visible) return;
    orderLabel.set(o && st.order ? [ORDER[o.k][0] + ' ' + ORDER[o.k][1] + '　' + o.made + '/' + o.n, '⏱ ' + Math.ceil(o.left) + ' 秒　💵' + o.pay, o.made < o.n && o.prog === 0 && store.smoked < CF.orderIron ? '缺 🔩 鐵塊，去補鐵礦和焦炭' : o.made < o.n && o.prog === 0 && store.smoked < CF.orderIron + keepIron() ? '留 ' + keepIron() + ' 個 🔩 給你用，站過來才打' : '站在鐵砧前打得更快'] : ['⚒️ 鐵匠鋪', '等下一隊商隊', '訂單每件要 🔩 ' + CF.orderIron], o && o.left < 25 ? '#ff9a7c' : '#ffe066', [32, 34, 24]);
  }
  let hammerT = 0;

  function economy(dt, X, Z) {
    // 火：丟焦炭、木板（手上有）；倉庫蓋好後自動補焦炭。半徑要比箭頭指的位置（S.geo.fire）寬半格以上，不然人站在箭頭上卻丟不進去
    if (dist(X, Z, FIRE[0], FIRE[1]) < 4.2 && st.fuel < (moving ? 60 : 99) && (fireT2 -= dt) <= 0) { fireT2 = 0.18; if (takeBag('coal')) { st.fuel = Math.min(100, st.fuel + CF.coalFuel); sfx.coin(); } else if (takeBag('plank')) { st.fuel = Math.min(100, st.fuel + CF.plankFuel); sfx.coin(); } }
    if (st.b.wh && st.fuel < 70 && store.coal > 4 && (feedT -= dt) <= 0) { feedT = 1.5; store.coal--; st.fuel = Math.min(100, st.fuel + CF.coalFuel); floatText('📦→🔥', FIRE[0] - 1.6, FIRE[1], '#ffd34d'); }
    const wr = whG.rotation.y, wzx = BLD.wh[0] + Math.sin(wr) * 2.6, wzz = BLD.wh[1] + Math.cos(wr) * 2.6;
    if (st.b.wh && dist(X, Z, wzx, wzz) < 3.0 && (whDepT -= dt) <= 0) { const t = ['stone', 'coal', 'plank'].find(k => bagN(k) > 0 && store[k] < storeCap()); if (t) { whDepT = 0.12; takeBag(t); store[t]++; sfx.coin(); } else { const x = ['stone', 'coal', 'plank'].find(k => bagN(k) > 0); if (x && bag.length >= capN()) { whDepT = 0.12; while (takeBag(x)) save.cash++; toast('📦 倉庫滿了，多的換成錢'); sfx.coin(); } } }
    const tr = tentG.rotation.y;
    if (dist(X, Z, BLD.tent[0] + Math.sin(tr) * 2.4, BLD.tent[1] + Math.cos(tr) * 2.4) < 2.4 && (tentDepT -= dt) <= 0) { const t = ['stone', 'coal', 'plank'].find(k => bagN(k) > 0 && store[k] < storeCap()); if (t) { tentDepT = 0.12; takeBag(t); store[t]++; sfx.coin(); } else if (bagN('meat') > 0 && st.raw < 60) { tentDepT = 0.12; takeBag('meat'); st.raw++; sfx.coin(); } }
    if (st.b.grill && dist(X, Z, BLD.grill[0], BLD.grill[1]) < 4.2 && bagN('meat') > 0 && (depT -= dt) <= 0) { depT = 0.15; takeBag('meat'); st.raw++; sfx.coin(); }
    const gOn = st.b.grill && alive() && !brokenOf('烤肉攤'), gl = st.up.grill;
    if (gOn && st.raw > 0 && st.cooked < CF.grillMax[gl]) { if ((grillT += dt) >= CF.grillT[gl]) { grillT = 0; st.raw--; st.cooked++; } } else grillT = 0;
    counterMeat.forEach((m, i) => m.visible = !!st.b.grill && i < st.cooked);
    // 熔爐：2 鐵礦＋1 焦炭 → 1 鐵塊。兩樣料都夠才不會停；留一點底，不會把蓋房子的材料熔光
    const keep = st.goal >= GOALS.length - 2 && store.smoked >= N.smoked ? 999 : st.goal >= 12 ? 12 : 4, sOn = !!st.b.smoke && alive() && !brokenOf('熔爐') && store.smoked < storeCap() && (smeltP > 0 || (store.stone >= 2 + keep && store.coal >= 1 + Math.min(4, keep)));
    if (sOn) { if (smeltP === 0) { store.stone -= 2; store.coal--; smeltP = 0.001; } if ((smeltP += dt / CF.smeltT[st.up.smoke]) >= 1) { smeltP = 0; store.smoked++; floatText('+🔩', FIRE[0] + 1.6, FIRE[1] + 1.2, '#ffe0a0'); } }
    pour.visible = sOn; mouthM.color.setHex(st.fuel <= 0 ? 0x3a2a24 : sOn ? 0xff8a2a : 0xd0571e); ingots.forEach((m, i) => { m.visible = i < Math.min(12, Math.ceil(store.smoked / 4)); });
    bel.scale.y = sOn ? 0.75 + Math.sin(smokeT * 5) * 0.25 : 1;
    smokeT += dt; sparks.forEach((s, i) => { const k = (smokeT * 0.7 + i / 7) % 1, a = i * 2.4 + Math.floor(smokeT * 0.7 + i / 7); s.visible = sOn; s.position.set(FIRE[0] + Math.sin(a) * k * 1.3, 4.2 + k * 2.4 - k * k * 1.2, FIRE[1] + Math.cos(a) * k * 1.3); s.scale.setScalar(0.09 * (1 - k) + 0.02); });
    const kOn = st.b.mine && alive(); ovenPuffs.forEach((s, i) => { const k = (smokeT * 0.4 + i / 6) % 1; s.position.y = 1.9 + k * 2.2; s.scale.setScalar(0.22 + k * 0.45); s.material.opacity = (kOn ? 0.45 : 0) * (1 - k); });
  }
  // 狼群：火沒熄、烤肉攤蓋好後定時來，從東西兩條斜坡衝上來
  function waves(dt) {
    if (st.waveOn && !wolves.length) { st.waveOn = false; const g = 10 + 5 * Math.min(st.wave, 4); save.cash += g; toast('🐺 打退狼群了！獎金 +' + g + ' 元'); sfx.coin(); }   // v1.58：打贏要有回饋
    if (st.done || st.dis !== 0 || !st.b.grill || wolves.length) return;
    if ((st.waveT -= dt) <= 0) { const n = 3 + 2 * Math.min(st.wave, 2); st.wave++; st.waveOn = true; st.waveT = CF.waveGap; spawnWave(n, false); toast('🐺 狼群來了！弩砲塔、斧頭都能打牠們'); }
  }

  // ---- 🦣 長毛象大遷徙：自給自足 → 預告 25 秒 → 3 群（東、西、東），每群先揚塵 6 秒 → 敲那一邊的銅鑼 2 秒就改走台地外面 → 礦坑被踩塌 ----
  const mammothMesh = elder => {
    const g = new THREE.Group(), f = mat(elder ? 0x9a8574 : 0x6b4a36), d = mat(elder ? 0x7e6b5d : 0x523728), t = mat(0xf0e6cf);
    ell(f, 1.0, 1.05, 1.45, 0, 1.75, 0, g); ell(f, 0.72, 0.62, 0.7, 0, 2.55, 0.55, g); ell(f, 0.68, 0.78, 0.66, 0, 2.35, 1.5, g); ell(d, 0.4, 0.42, 0.4, 0, 2.95, 1.45, g);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; bx(0.5, 0.85, 0.3, d, Math.sin(a) * 0.85, 1.05, Math.cos(a) * 1.2, g).rotation.y = a; }                        // 垂到肚子下的長毛
    [[-0.55, 0.85], [0.55, 0.85], [-0.55, -0.85], [0.55, -0.85]].forEach(([x, z], i) => { const l = new THREE.Group(); l.position.set(x, 1.0, z); g.add(l); cyl(0.3, 0.34, 1.0, d, 0, -0.5, 0, l, 8); (g.userData.legs = g.userData.legs || []).push(l); });
    let px = 0, py = 2.05, pz = 2.05; [[0.24, 0.55, 0.15], [0.2, 0.5, 0.05], [0.16, 0.42, 0.2]].forEach(([r, h, q]) => { const s = cyl(r * 0.85, r, h, f, 0, py - h / 2, pz, g, 8); s.rotation.x = -q; py -= h * 0.92; pz += q * 0.5; });
    [-1, 1].forEach(s => { const k = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 7, 12, 2.3), t); k.position.set(s * 0.45, 2.2, 1.75); k.rotation.set(0, Math.PI / 2 + s * 0.35, -2.2); k.castShadow = true; g.add(k); const e = ell(d, 0.1, 0.42, 0.34, s * 0.72, 2.45, 1.2, g); e.rotation.z = s * 0.3; ell(mat(0x16110d), 0.07, 0.07, 0.07, s * 0.42, 2.6, 2.02, g); });
    if (elder) { g.scale.setScalar(1.55); ell(mat(C.snow), 0.8, 0.2, 1.1, 0, 2.75, -0.2, g); }
    g.userData.noInk = !elder; root.add(g); return g;
  };
  const ROUTE = [   // 每群穿過高台的路線（從 +1 東邊寫，西邊來的左右相反）：第 1 群掃過鐵匠鋪和火邊、第 2 群掃過房子、第 3 群跟著象王走過熔爐
    { s: 1, p: [[16, 9], [10.4, 4.0], [4, 8.8], [-6, 8.6], [-16, 9]] },
    { s: -1, p: [[16, 9], [9, 12.7], [2, 11.4], [-8, 12.7], [-16, 9]] },
    { s: 1, p: [[16, 9], [6, 7.6], [0, 8.0], [-7.4, 4.6], [-16, 9]] },
  ];
  const routeOf = i => { const r = ROUTE[i], s = r.s; return [[s * 44, ROAD + 1.5], [s * 26, ROAD], ...r.p.map(([x, z]) => [x * s, z]), [-s * 26, ROAD], [-s * 48, ROAD + 2]]; };
  const awayOf = i => { const s = ROUTE[i].s; return [[s * 29, 14], [s * 28, 29.5], [0, 31.5], [-s * 28, 29.5], [-s * 48, 22]]; };
  const mig = { i: -1, state: 'idle', t: 0, gong: false, hit: null, heroT: 0 };
  const dust = []; { const dm = new THREE.MeshBasicMaterial({ color: 0xd8c4a4, transparent: true, opacity: 0.5, depthWrite: false }); for (let i = 0; i < 26; i++) { const p = ell(dm, 0.6, 0.35, 0.6, 0, -9, 0); p.userData.noInk = true; dust.push(p); } }
  const along = (P, d) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l) { const k = d / l; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k, Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])]; } d -= l; } return null; };
  const gongNow = () => (mig.state === 'dust' || mig.state === 'run') && !mig.gong ? (ROUTE[mig.i].s < 0 ? 0 : 1) : -1;
  function spawnHerd(i) {
    mig.hit = new Set(); const P = routeOf(i), n = CF.herdN[i];
    for (let k = 0; k < n; k++) { const elder = i === 2 && k === 0, g = mammothMesh(elder); if (!elder) g.scale.setScalar(0.92 + (k % 3) * 0.07); herd.push({ g, d: -k * 2.6 - (k ? 1.4 : 0), lane: elder ? 0 : (k % 2 ? 0.9 : -0.9), P, away: false, elder, hp: elder ? CF.elderHp : 1e9, x: P[0][0], z: P[0][1], ph: k }); g.position.set(P[0][0], 0, P[0][1]); }
  }
  function herdStep(dt) {
    shake = Math.max(shake, herd.length ? 0.05 : 0);
    const X = player.position.x, Z = player.position.z; mig.heroT -= dt;
    for (let i = herd.length - 1; i >= 0; i--) {
      const m = herd[i], sp = CF.herdSp * (m.elder && mig.gong ? 0.45 : m.elder ? 0.8 : 1) * (m.away ? 1.25 : 1); m.d += sp * dt;
      const q = along(m.P, Math.max(0, m.d)); if (!q || (m.elder && m.hp <= 0 && m.gone)) { root.remove(m.g); herd.splice(i, 1); continue; }
      // 敲過鑼：還在坡底外的改走台地外面（象王只會慢下來）
      if (mig.gong && !m.away && !m.elder && Math.abs(m.x) > RAMP - 0.5) { m.away = true; m.P = [[m.x, m.z], ...awayOf(mig.i)]; m.d = 0; }
      const a = q[2], lx = Math.cos(a) * m.lane, lz = -Math.sin(a) * m.lane, narrow = Math.abs(q[0]) > 14 && Math.abs(q[0]) < 27 && !m.away ? 0.7 : 1; m.x = q[0] + lx * narrow; m.z = q[1] + lz * narrow; m.g.position.set(m.x, Math.abs(Math.sin(m.d * 1.1 + m.ph)) * 0.16, m.z); m.g.rotation.y += Math.atan2(Math.sin(a - m.g.rotation.y), Math.cos(a - m.g.rotation.y)) * Math.min(1, dt * 5);
      m.g.userData.legs.forEach((l, k) => { l.rotation.x = Math.sin(m.d * 1.7 + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.55; });
      if (m.elder && m.hp <= 0 && !m.away) { m.away = true; m.P = [[m.x, m.z], [Math.sign(m.x || 1) * 16, ROAD], [Math.sign(m.x || 1) * 26, ROAD], [Math.sign(m.x || 1) * 48, 20]]; m.d = 0; toast('🦣 象王被趕走了！'); save.cash += 60; floatText('+💵60', m.x, m.z, '#ffd34d'); sfx.unlock(); }
      if (m.d < 0 || m.away) continue;
      for (const e of ents) if (e.g.visible && !e.broken && !mig.hit.has(e) && dist(e.x, e.z, m.x, m.z) < e.r + (m.elder ? 2.0 : 1.3)) { mig.hit.add(e); e.hp -= m.elder ? 60 : 45; shake = 0.16; sfx.chop(); if (e.hp <= 0) { e.hp = 0; e.broken = true; e.g.position.y = -0.5; toast('🔧 ' + e.key + ' 被象群撞壞了，先停工！'); } }
      if (mig.heroT <= 0 && dist(X, Z, m.x, m.z) < (m.elder ? 2.4 : 1.7)) { mig.heroT = 1.3; hurtHero(m.elder ? 26 : 18); const lose = bag.splice(Math.ceil(bag.length / 2)); lose.forEach(b => stackRoot.remove(b.m)); restackBag(); toast('🦣 被象群撞到了' + (lose.length ? '，掉了 ' + lose.length + ' 個東西' : '') + '！離開揚塵的路'); }
    }
  }
  function disaster(dt) {
    const X = player.position.x, Z = player.position.z, gi = gongNow();
    gongG.forEach((g, i) => { const u = g.userData, on = gi === i; u.ring.visible = on; u.ring.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(smokeT * 5)); u.m.color.setHex(on ? 0xffd34d : 0xd9a03a); u.hit = Math.max(0, u.hit - dt * 1.4); u.d.rotation.x = Math.sin(smokeT * 16) * 0.35 * u.hit; gongLabel[i].visible = on; if (on) gongLabel[i].set(['🔔 敲銅鑼！', u.prog > 0 ? Math.round(u.prog / CF.gongT * 100) + '%' : '站在這裡 ' + CF.gongT + ' 秒'], '#ffe066', [36, 32]);
      if (on && dist(X, Z, g.position.x, g.position.z) < 2.5) { u.prog += dt; if ((mig.beat = (mig.beat || 0) - dt) <= 0) { mig.beat = 0.5; u.hit = 1; beep(196, 0.9, 'sine', 0.09, 0.96); } if (u.prog >= CF.gongT) { mig.gong = true; u.prog = 0; toast(mig.i === 2 ? '🔔 象群改走外圍了！象王沒停，只是慢下來，一起打牠' : '🔔 象群聽到鑼聲，改走台地外面了！'); save.cash += 20; floatText('+💵20', g.position.x, g.position.z, '#ffd34d'); sfx.unlock(); } } else if (!on) u.prog = 0; });
    const dusty = st.dis === 1 || mig.state === 'dust'; { const P = routeOf(Math.max(0, mig.i)); dust.forEach((p, i) => { p.visible = dusty; if (!dusty) return; const q = along(P, 14 + (i / 26 * 64 + smokeT * 5) % 64); if (q) { p.position.set(q[0] + Math.sin(i * 7) * 0.9, height(q[0], q[1]) + 0.3, q[1] + Math.cos(i * 5) * 0.8); p.scale.setScalar(0.35 + (Math.sin(smokeT * 6 + i) + 1) * 0.22); } }); }
    if (herd.length) herdStep(dt);
    if (st.done) return;
    if (st.dis === 0) { if ((st.retryT -= dt) <= 0 && st.goal >= GOALS.length - 1 && selfSufficient() && !wolves.length) { st.dis = 1; st.disT = CF.warn; mig.i = 0; mig.state = 'idle'; toast('🦣 地面一下一下地震，遠處有號角聲——長毛象要過來了'); beep(110, 1.2, 'sawtooth', 0.07, 1.2); } }
    else if (st.dis === 1) { if (Math.floor(st.disT) !== Math.floor(st.disT - dt)) shake = Math.max(shake, 0.07); if ((st.disT -= dt) <= 0) { st.dis = 2; startHerd(0); } }
    else if (st.dis === 2) {
      mig.t -= dt;
      if (mig.state === 'dust' && mig.t <= 0) { mig.state = 'run'; spawnHerd(mig.i); if (mig.i === 1) { spawnWave(0, true); toast('🐻 熊王也跟著衝上來了！'); } }
      else if (mig.state === 'run' && !herd.length) { if (mig.i >= CF.herds - 1) { st.dis = 3; st.disT = 4; mig.state = 'idle'; st.buried_quarry = true; car.state = 'top'; car.ride = false; applyLooks(); beep(90, 1.0, 'sawtooth', 0.08, 0.5); shake = 0.25; toast('⛏️ 山壁被震鬆，礦坑塌了！'); } else { mig.state = 'rest'; mig.t = 4; } }
      else if (mig.state === 'rest' && mig.t <= 0) startHerd(mig.i + 1);
      if (st.fuel <= 0) { st.dis = 0; st.retryT = CF.retry; mig.state = 'idle'; herd.splice(0).forEach(m => root.remove(m.g)); toast('🔥 熔爐熄了…象群轉了方向，晚點再來'); }
    }
    else if (st.dis === 3) { if ((st.disT -= dt) <= 0) finish(); }
  }
  function startHerd(i) { mig.i = i; mig.state = 'dust'; mig.t = 7; mig.gong = false; gongG.forEach(g => { g.userData.prog = 0; }); toast('🦣 第 ' + (i + 1) + '/' + CF.herds + ' 群從' + sideName(ROUTE[i].s) + '邊來了！去敲' + sideName(ROUTE[i].s) + '邊的銅鑼'); beep(130, 0.9, 'sawtooth', 0.07, 1.3); }
  function finish() {
    st.dis = 0; st.done = true; save.cleared = true; writeSave();
    story('🎉 象群走遠了！', ['塵土慢慢落下來。礦坑塌了一角，但熔爐還紅著，鐵匠鋪又傳出叮叮噹噹的聲音。', '長老望著遠去的長毛象說：「牠們每年都走這條路。以後聽到號角，我們就敲鑼，替牠們讓一條路。」', '從一間冰屋走到會打鐵的鎮子——<b>恭喜通關！謝謝你一路帶著大家走過來。</b>', '可以留下來把高地鐵鎮蓋滿，或從 ☰ 世界地圖重玩任何一關。'], '繼續蓋高地鐵鎮');
  }

  // ---- 開場動畫（跟第 2 關開場同一套）：白畫面淡入、上下黑邊，先生起石爐、再把營地一樣樣蓋起來 ----
  function startIntro() {
    delete save.arrive; writeSave();
    const items = [stoveG, tentG, ...towerG.slice(0, 2)].map((g, i) => ({ g, s: g.scale.y, sx: g.scale.x, at: 1.4 + i * 1.3, done: false }));
    items.forEach(o => o.g.scale.set(o.sx, 0.001, o.sx));
    pads.forEach(p => { p.g.visible = false; p.l.visible = false; });   // 蓋營地時格子先藏起來
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none';
    el.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:14%;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:14%;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:4%;text-align:center;color:#fff;font:700 19px sans-serif;text-shadow:0 2px 6px #000;padding:0 16px"></div><div style="position:absolute;inset:0;background:#fff;opacity:1"></div>';
    document.body.appendChild(el); intro = { t: 0, items, el, txt: el.children[2], fade: el.children[3], end: 1.4 + items.length * 1.3 + 1.2 };
  }
  function introStep(dt) {
    const k = intro; k.t += dt; const t = k.t; k.fade.style.opacity = Math.max(0, 1 - t / 1.2);
    k.items.forEach(o => { const q = (t - o.at) / 0.9; if (q <= 0) return; const e = Math.min(1, q), c1 = 1.70158, back = 1 + (c1 + 1) * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); o.g.scale.set(o.sx, Math.max(0.001, o.s * back), o.sx); });
    const n = k.items.filter(o => t >= o.at).length;
    k.txt.textContent = t < 1.4 ? '風很大的高地，山壁上一條條紅色的礦脈。' : n <= 1 ? '先生起火……' : n < k.items.length ? '搭起帳篷，在兩個斜坡口架起弩砲塔……' : '準備好了！';
    camera.position.lerp(tmp.set(0, 0.8, 5).add(camOffset), 1 - Math.exp(-dt * 2)); camera.lookAt(0, 0.8, 5);
    if (t > k.end) { k.items.forEach(o => o.g.scale.set(o.sx, o.s, o.sx)); k.el.remove(); intro = null; }
  }
  // 方形建築擋路：推到最近的邊（人站在裡面時也走得出來；v1.58）
  const outBox = (x, z, cx, cz, w, d) => { const a = x - cx, b = z - cz, ox = w - Math.abs(a), oz = d - Math.abs(b); if (ox <= 0 || oz <= 0) return [x, z]; return ox < oz ? [cx + (a < 0 ? -w : w), z] : [x, cz + (b < 0 ? -d : d)]; };
  function step(dt) {
    undeclutter();
    if (intro) { introStep(dt); hudTxtT = 0; return; }
    movers(-1);                                                                    // 先回到平地的高度，移動和動作照平地算；最後再墊上斜坡的高度
    const px = player.position.x, pz = player.position.z;
    let ix = joy.x, iy = joy.y;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.KeyW || keys.ArrowUp) iy -= 1; if (keys.KeyS || keys.ArrowDown) iy += 1;
    if (camMode.on || car.ride) ix = iy = 0;
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const mx = right.x * ix + fwd.x * -iy, mz = right.y * ix + fwd.y * -iy, moving = Math.hypot(mx, mz) > 0.05;
    if (moving) {
      if (hintOn) { hintOn = false; $('hint').style.display = 'none'; }
      let nx = px + mx * CFG.speed * dt, nz = pz + mz * CFG.speed * dt;
      if (!valid(nx, nz) && valid(px, pz)) { if (valid(nx, pz)) nz = pz; else if (valid(px, nz)) nx = px; else { nx = px; nz = pz; } }
      const ox = nx, oz = nz;
      for (const e of ents) if (e.g.visible && e.key !== '礦坑' && e.key !== '焦炭窯' && e.key !== '熔爐') { const d = Math.hypot(nx - e.x, nz - e.z), rr = e.r + 0.4; if (d < rr && d > 0) { nx = e.x + (nx - e.x) / d * rr; nz = e.z + (nz - e.z) / d * rr; } }
      if (st.b.mine) [nx, nz] = outBox(nx, nz, BLD.mine[0], BLD.mine[1] - 1.6, 3.6, 3.0);
      if (st.b.grill) [nx, nz] = outBox(nx, nz, BLD.grill[0], BLD.grill[1], 1.9, 1.2);
      for (const [x, z, r] of [[BLD.tent[0], BLD.tent[1], 1.7], [FIRE[0], FIRE[1], st.b.smoke ? 2.15 : 1.6], [GONGS[0][0], GONGS[0][1], 0.7], [GONGS[1][0], GONGS[1][1], 0.7]]) { const d = Math.hypot(nx - x, nz - z); if (d < r && d > 0) { nx = x + (nx - x) / d * r; nz = z + (nz - z) / d * r; } }
      for (const t of forest) if (t.alive) { const d = Math.hypot(nx - t.x, nz - t.z); if (d < 0.7 && d > 0) { nx = t.x + (nx - t.x) / d * 0.7; nz = t.z + (nz - t.z) / d * 0.7; } }
      if (!valid(nx, nz)) { nx = valid(ox, oz) ? ox : px; nz = valid(ox, oz) ? oz : pz; }
      player.position.x = nx; player.position.z = nz; player.rotation.y = Math.atan2(mx, mz); walk += dt * 12;
    }
    carStep(dt, player.position.x, player.position.z);
    player.tick(walk, moving); updateMixers(dt);
    const X = player.position.x, Z = player.position.z;
    st.fuel = Math.max(0, st.fuel - CF.burn * [1, 0.8, 0.65][st.up.stove] * (st.dis === 2 ? 1.2 : 1) * dt);
    const fp = st.fuel / 100, fy = st.b.smoke ? 4.45 : 1.0; flame.visible = flame2.visible = st.fuel > 0; flame.position.y = fy + 0.15; flame2.position.y = fy; flame.scale.set(0.7 + fp * 0.6, 0.4 + fp * 0.9 + Math.sin(tFlame += dt * 18) * 0.06, 0.7 + fp * 0.6); flame2.scale.copy(flame.scale);
    warm.visible = st.fuel > 0;
    heroActs(dt, X, Z); economy(dt, X, Z); smithy(dt, X, Z); payPads(dt, X, Z);
    updatePeople(dt); updateWorkers(dt); updateHares(dt); updateWolves(dt); updateEnts(dt); updateTowers(dt); waves(dt); disaster(dt);
    if (hero.hit > 0) hero.hit -= dt; player.flash.forEach(mt => mt.emissive && mt.emissive.setHex(hero.hit > 0 ? 0x661111 : 0));
    if (!wolves.some(w => dist(X, Z, w.x, w.z) < 10) && dist(X, Z, FIRE[0], FIRE[1]) < 7) hero.hp = Math.min(CFG.playerHp, hero.hp + CFG.heal * dt);
    if (hero.hp <= 0) { const lose = bag.splice(Math.ceil(bag.length / 2)); lose.forEach(b => stackRoot.remove(b.m)); restackBag(); player.position.set(0, 0, 7.6); Hold.rest(0, 7.6); car.ride = false; hero.hp = CFG.playerHp; toast(lose.length ? '被打倒了！掉了 ' + lose.length + ' 個東西' : '被打倒了！'); beep(140, 0.5, 'sawtooth', 0.07, 0.5); }
    movers(1);
    // 鏡頭
    if (shake > 0) shake = Math.max(0, shake - dt * 0.1);
    camera.position.lerp(tmp.copy(player.position).add(camOffset), 1 - Math.exp(-dt * 6));
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake * 0.6; }
    heroH += (height(player.position.x, player.position.z) - heroH) * Math.min(1, dt * 8); camera.lookAt(player.position.x, 0.8 + heroH, player.position.z);
    sunC.copy(player.position).applyMatrix4(sunInv); sunC.x = Math.round(sunC.x / SUN_TEX) * SUN_TEX; sunC.y = Math.round(sunC.y / SUN_TEX) * SUN_TEX; sunC.applyMatrix4(sunRot);
    sun.target.position.copy(sunC); sun.position.set(sunC.x - 10, sunC.y + 20, sunC.z + 8);
    for (let i = 0; i < snowN; i++) { snowPos[i * 3 + 1] -= dt * (st.dis === 2 ? 4 : 1.5); if (snowPos[i * 3 + 1] < 0) { snowPos[i * 3 + 1] = 18; snowPos[i * 3] = X + rand(-25, 25); snowPos[i * 3 + 2] = Z + rand(-25, 25); } }
    snowGeo.attributes.position.needsUpdate = true;
    for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.t += dt; const k = Math.min(1, f.t / f.dur), to = f.toFn(); f.mesh.position.lerpVectors(f.from, to, k); f.mesh.position.y += Math.sin(k * Math.PI) * f.arc; if (f.spin !== false) f.mesh.rotation.y += dt * 8; if (k >= 1) { flies.splice(i, 1); f.onDone && f.onDone(); } }
    for (let i = chips.length - 1; i >= 0; i--) { const c = chips[i]; c.life -= dt; c.vy -= 18 * dt; c.m.position.x += c.vx * dt; c.m.position.y = Math.max(0.08, c.m.position.y + c.vy * dt); c.m.position.z += c.vz * dt; c.m.rotation.x += dt * 10; c.m.scale.setScalar(Math.max(0.01, c.life / 0.6)); if (c.life <= 0) { scene.remove(c.m); chips.splice(i, 1); } }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
    if ((inkT -= dt) <= 0) { inkT = 0.5; inkAll(scene); }
    if ((hudTxtT -= dt) <= 0) { hudTxtT = 0.25; hudText(); hudT = 0; }   // v1.48：介面文字有更新時才重量介面範圍（以前每格都量，手機會卡）
    if ((saveT += dt) > 2) { saveT = 0; writeSave(); }
    declutter();
  }
  // 走在斜坡、低地上的人和動物跟著地面升降：dir -1＝拿掉上一格墊的高度、1＝照現在的位置墊上
  function movers(dir) {
    const f = g => { const u = g.userData; if (dir < 0) { g.position.y -= u.lift || 0; u.lift = 0; } else { u.lift = height(g.position.x, g.position.z); g.position.y += u.lift; } };
    f(player); for (const L of [folks, workers, queue, wolves, hares, herd]) for (const o of L) f(o.g); f(wagon.g); if (axe.visible) f(axe);
  }

  // ---- 最小間距檢查（給 layout-check 用）：格子互隔 ≥3、離建築邊緣 ≥1.5（離熔爐 ≥1.8）、建築互隔 ≥半徑和＋0.4；中間那條路不擋、排隊位置離東西 ≥2.2 ----
  const idOf = e => e.house != null ? 'house' + e.house : e.tower != null ? 'tower' + e.tower : { 礦坑: 'quarry', 焦炭窯: 'mine', 倉庫: 'wh', 烤肉攤: 'grill', 熔爐: 'smoke', 鐵匠鋪: 'sled' }[e.key];
  S.check = () => {
    const out = [], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const bld = [{ id: 'tent', n: '營地帳篷', x: BLD.tent[0], z: BLD.tent[1], r: BLD.tent[2] }, ...GONGS.map((g, i) => ({ id: 'gong' + i, n: '銅鑼' + i, x: g[0], z: g[1], r: 1.0 })), ...ents.map(e => ({ id: idOf(e), n: e.key, x: e.x, z: e.z, r: e.r }))];
    for (let i = 0; i < bld.length; i++) for (let j = i + 1; j < bld.length; j++) { const a = bld[i], b = bld[j], dd = d([a.x, a.z], [b.x, b.z]); if (dd < a.r + b.r + 0.4 && !(/^house/.test(a.id) && /^house/.test(b.id) && dd >= 4.6)) out.push('第7關建築太近：' + a.n + ' 和 ' + b.n + '（' + dd.toFixed(1) + '）'); }
    const buy = id => /^(quarry|mine|wh|grill|smoke|sled|house\d|tower[23]|dig_.*)$/.test(id), P = pads.map(p => ({ n: p.id, x: p.x, z: p.z, o: p.owner, buy: buy(p.id) }));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dd = d([a.x, a.z], [b.x, b.z]); if (dd < 3.0 && !(a.o === b.o && (a.buy || b.buy))) out.push('第7關格子太近：' + a.n + ' 和 ' + b.n + '（' + dd.toFixed(1) + '）'); }
    for (const p of P) for (const b of bld) { if (p.o === b.id && p.buy) continue; const dd = d([p.x, p.z], [b.x, b.z]); if (dd < b.r + (b.id === 'smoke' ? 1.8 : 1.5)) out.push('第7關格子離建築太近：' + p.n + ' 和 ' + b.n + '（' + dd.toFixed(1) + '）'); }
    QUEUE.forEach(q => { bld.forEach(b => { if (b.id !== 'grill' && d(q, [b.x, b.z]) < b.r + 0.8) out.push('第7關排隊位置太靠近：' + b.n); }); P.forEach(p => { if (d(q, [p.x, p.z]) < 2.2) out.push('第7關排隊位置太靠近：' + p.n); }); });
    bld.forEach(b => { if (!/gong/.test(b.id) && Math.abs(b.z - ROAD) < b.r + 1.6) out.push('第7關建築擋到東西向的路：' + b.n); });
    P.forEach(p => { if (Math.abs(p.z - ROAD) < 1.6) out.push('第7關格子擋到東西向的路：' + p.n); });
    pads.forEach(p => { if (!valid(p.x, p.z)) out.push('第7關格子走不到：' + p.id); });
    return out;
  };
  S.spots = [[0, 7.6], [0, -7], [2.4, -7.4], [-4.9, -6.6], [5.2, -6.6], [2.9, -3.4], [-2.9, -3.4], [-12, -3.6], [-16.2, -3.8], [-8.2, -3.4], [-5.2, 0.4], [-12.9, 0.6], [-6.5, 2], [-3.4, 5.7], [3.4, 6.7], [3.2, 3.6], [7, -1], [11, 3], [-13, 5.6], [13, 5.6], [-13, 13.4], [13, 13.4], [-3.6, 14.6], [3.6, 14.6], [0, 19.2], [-8, 17.6], [8, 17.6], [12.6, 20], [-15, 9], [15, 9]];
  // 給工具看的版面資料（帶路箭頭、自動玩家不寫死座標）
  S.geo = { valid, via, fire: [0, 6.6], cold: [0, 7.6], grill: [0, 11.6], store: () => { const b = st.b.wh ? BLD.wh : BLD.tent, a = faceFire(b[0], b[1]); return [b[0] + Math.sin(a) * 2.5, b[1] + Math.cos(a) * 2.5]; }, wood: [-27.5, 13], hare: [-27, 6], anvil: STAND.sled, gong: () => { const i = gongNow(); return i < 0 ? null : [GONGS[i][0] + (i ? -1.6 : 1.6), GONGS[i][1]]; }, road: ROAD };
  S.mig = mig; S.herd = herd; S.car = car; S.gongNow = gongNow; S.via = via; S.height = height;
  S.STAND = STAND; S.BLD = BLD; S.state = st; S.step = step; S.pads = pads; S.ents = ents; S.bag = bag; S.wolves = wolves; S.workers = workers; S.store = store; S.GOALS = GOALS; S.CF = CF; S.beds = beds; S.upN = upN; S.hudText = hudText; S.lacks = lacks; S.cashFree = cashFree; S.spawnWave = spawnWave; S.applyLooks = applyLooks; S.addWorkers = addWorkers; S.addBag = addBag; S.selfSufficient = selfSufficient; S.addCustomer = addCustomer; S.syncFolks = syncFolks; S.finish = finish; S.queue = queue; S.hares = hares; S.forest = forest;
  S.enter = () => {
    S.on = true; undeclutter(); save.level = 0; save.territory = 0; resize();
    scene.children.slice().forEach(o => { if (!(o.isLight || o === player || o.isPoints || o === sun.target)) o.visible = false; });
    scene.add(root); root.visible = true; root.add(axe);
    { const e = $('planBtn'); if (e) e.style.display = 'none'; }
    $('pStone').innerHTML = '⛏️ <b id="stone">0</b><span class="cap" id="capS"></span>'; $('pCoal').innerHTML = '⚫ <b id="coal">0</b><span class="cap" id="capC"></span>';
    $('pStore').innerHTML = '📦 🪵<b id="sPlank">0</b><span class="cap" id="sNeed"></span><span id="sFoodW" style="display:none">🍖<b id="sFood">0</b></span><span id="sJerkyW"> 🔩<b id="sJerky">0</b></span><span id="sCoalW"> ⚫<b id="sCoal">0</b></span><span id="sStoneW"> ⛏️<b id="sStone">0</b></span>'; $('pStore').classList.add('tight');
    applyLooks(); addWorkers(); syncFolks();
    Hold.bag().forEach(addBag); pads.forEach(q => { q.paid = Hold.take(q.id) || {}; }); Hold.rest(0, 7.6);
    Hold.src = () => ({ bag: bag.map(b => b.type), paid: Object.fromEntries(pads.filter(q => costSum(q.paid)).map(q => [q.id, q.paid])) });
    player.position.set(0, 0, 7.6); player.rotation.y = Math.PI; camera.position.copy(player.position).add(camOffset);
    hintOn = false; $('hint').style.display = 'none';
    if (scene.fog) { scene.fog.near = 90; scene.fog.far = 240; }
    if (save.arrive) startIntro();
    hudText();
  };
  return S;
})();
if (stage7) { window.__game && (window.__game.stage7 = stage7); stage7.enter(); }
