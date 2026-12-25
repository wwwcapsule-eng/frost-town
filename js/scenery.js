'use strict';
// ===== 第 1、3～6 關的圍牆、遠山、圍欄外的景物（v1.59f）=====
// 原本第 3～6 關都是同一道白牆、同六顆大橢圓當山，每關只換底色。這裡讓每一關有自己的材料：
//   第 3 關＝石頭砌的矮牆和岩峰、第 4 關＝磚牆和長滿樹的丘陵、第 5 關＝木柵欄和金黃丘陵、第 6 關＝竹籬和一階一階的礦物山。
// 很多小零件合成一個網格（一面牆原本要畫 400 次，現在 2 次）。只有畫面：擋路的範圍照舊由各關的 onFence 決定，牆要畫在原本的寬度（0.55）裡。
const Scenery = (() => {
  let seed = 3;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[(rnd() * a.length) | 0], R = (a, b) => a + rnd() * (b - a);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color();
  const non = g => (g.index ? g.toNonIndexed() : g);
  const BOX = non(new THREE.BoxGeometry(1, 1, 1)), CYL = non(new THREE.CylinderGeometry(1, 1, 1, 8)), ROD = non(new THREE.CylinderGeometry(1, 1, 1, 5)), CONE = non(new THREE.ConeGeometry(1, 1, 7)), ICO = non(new THREE.IcosahedronGeometry(1, 0)), BALL = non(new THREE.IcosahedronGeometry(1, 1));

  // 一桶零件：box／cyl／cone／ico／ball 先記下來，done() 合成一個網格（加一層黑邊）
  function bucket() {
    const pos = [], nor = [], col = [], ink = [];
    const put = (geo, sx, sy, sz, color, x, y, z, rx = 0, ry = 0, rz = 0, edge = 0.035, snow) => {
      _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); const P = geo.attributes.position, V = geo.attributes.normal;
      _m.compose(_v.set(x, y, z), _q, _n.set(sx, sy, sz)); const out = []; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(_m); out.push(_v.x, _v.y, _v.z); }
      const flat = geo === ICO || geo === BALL;
      for (let i = 0; i < P.count; i += 3) { let nx, ny, nz; if (flat) { const a = i * 3, ux = out[a + 3] - out[a], uy = out[a + 4] - out[a + 1], uz = out[a + 5] - out[a + 2], wx = out[a + 6] - out[a], wy = out[a + 7] - out[a + 1], wz = out[a + 8] - out[a + 2]; _n.set(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx).normalize(); nx = _n.x; ny = _n.y; nz = _n.z; }
        for (let k = 0; k < 3; k++) { if (!flat) { _n.fromBufferAttribute(V, i + k); _n.set(_n.x / sx, _n.y / sy, _n.z / sz).normalize().applyQuaternion(_q); nx = _n.x; ny = _n.y; nz = _n.z; } _c.setHex(snow && ny > snow ? 0xcbdae7 : color); nor.push(nx, ny, nz); col.push(_c.r, _c.g, _c.b); } }
      for (const v of out) pos.push(v);
      if (edge) { _m.compose(_v.set(x, y, z), _q, _n.set(sx + (geo === BOX ? edge * 2 : edge), sy + (geo === BOX || geo === CYL || geo === ROD || geo === CONE ? edge * 2 : edge), sz + (geo === BOX ? edge * 2 : edge))); for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(_m); ink.push(_v.x, _v.y, _v.z); } }
    };
    return {
      box: (w, h, d, c, x, y, z, ...r) => put(BOX, w, h, d, c, x, y, z, ...r), cyl: (r, h, c, x, y, z, ...q) => put(r < 0.17 ? ROD : CYL, r, h, r, c, x, y, z, ...q), cone: (r, h, c, x, y, z, ...q) => put(CONE, r, h, r, c, x, y, z, ...q),
      ico: (rx, ry, rz, c, x, y, z, ...q) => put(ICO, rx, ry, rz, c, x, y, z, ...q), ball: (rx, ry, rz, c, x, y, z, ...q) => put(BALL, rx, ry, rz, c, x, y, z, ...q),
      done(parent, shadow = true) {
        const mk = (p, n, c, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const o = new THREE.Mesh(g, m); o.userData.noInk = true; parent.add(o); return o; };
        const o = mk(pos, nor, col, new THREE.MeshToonMaterial({ gradientMap: TOON, vertexColors: true, color: save.stage === 2 ? 0xadadad : 0xd4d4d4 })); o.castShadow = shadow; o.receiveShadow = true;
        if (ink.length) { const k = mk(ink, null, null, INK); k.userData.isInk = true; } return o;
      },
    };
  }

  // ---- 圍牆 ----
  // run：沿著六段牆走，(x, z) 是中心、a 是方向角、len 是這一段多長
  function runs(RC, GW) { return [[RC.x0, RC.z0, -GW, RC.z0], [GW, RC.z0, RC.x1, RC.z0], [RC.x0, RC.z1, -GW, RC.z1], [GW, RC.z1, RC.x1, RC.z1], [RC.x0, RC.z0, RC.x0, RC.z1], [RC.x1, RC.z0, RC.x1, RC.z1]]; }
  const along = ([x0, z0, x1, z1], t, off = 0) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; return [x0 + ux * t - uz * off, z0 + uz * t + ux * off]; };
  const WALL = {
    3(B, S, ry, L) {                                                                     // 大小不一的石頭疊兩層，上面蓋著雪
      for (let j = 0; j < 2; j++) for (let t = 0; t < L - 0.1;) { const w = Math.min(L - t, R(0.55, 1.05)), [x, z] = along(S, t + w / 2); B.box(w - 0.05, 0.46, 0.5 - j * 0.08, pick([0x8d96a1, 0x9ba4ae, 0x7f8894, 0xa8b0b9]), x, 0.25 + j * 0.47, z, 0, ry + R(-0.04, 0.04), R(-0.03, 0.03)); t += w; }
      for (let t = 0; t < L - 0.2;) { const w = Math.min(L - t, R(0.7, 1.6)), [x, z] = along(S, t + w / 2); if (rnd() < 0.86) B.box(w - 0.04, R(0.1, 0.2), 0.52, 0xdfe9f1, x, 1.03, z, 0, ry, R(-0.03, 0.03), 0.02); t += w; }
    },
    4(B, S, ry, L) {                                                                     // 磚牆：三層錯開的磚、上面淺色壓頂
      const n = Math.max(1, Math.round(L / 0.62)), w = L / n; B.box(...(Math.abs(Math.sin(ry)) > 0.5 ? [0.4, 0.86, L] : [L, 0.86, 0.4]), 0xc9b59c, ...(([x, z]) => [x, 0.43, z])(along(S, L / 2)), 0, 0, 0, 0);
      for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const half = j % 2, a = Math.max(0, (i - half * 0.5) * w), b = Math.min(L, (i + 1 - half * 0.5) * w); if (b - a < 0.08) continue; const [x, z] = along(S, (a + b) / 2); B.box(b - a - 0.05, 0.24, 0.47, pick([0xb4573f, 0xa64d38, 0xc06449, 0xad5340]), x, 0.15 + j * 0.285, z, 0, ry, 0, 0); }
      for (let i = 0; i < L / 1.3; i++) { const q = Math.min(1.3, L - i * 1.3); if (q < 0.15) continue; const [x, z] = along(S, i * 1.3 + q / 2); B.box(q - 0.04, 0.15, 0.6, pick([0xd9ccb4, 0xcdbfa6]), x, 0.95, z, 0, ry); }
    },
    5(B, S, ry, L) {                                                                     // 木柵欄：石頭墊腳、柱子、兩根粗橫木，柱子上偶爾綁一束麥
      const n = Math.max(1, Math.round(L / 1.7)), w = L / n;
      for (let i = 0; i <= n; i++) { const [x, z] = along(S, i * w); B.cyl(0.13, 1.15, pick([0x9a6b3e, 0x8c5f36, 0xa67648]), x, 0.57, z, R(-0.05, 0.05), rnd(), R(-0.05, 0.05)); if (i % 3 === 1) { B.cone(0.2, 0.62, 0xd9b04a, x, 1.02, z, Math.PI, 0, 0.1); B.cone(0.26, 0.4, 0xe7c466, x, 1.38, z, Math.PI, 0.4, -0.1); B.cyl(0.14, 0.09, 0xb5533b, x, 1.08, z); } else B.box(0.3, 0.09, 0.3, 0xe9ecdf, x, 1.17, z, 0, ry, 0, 0.02); }
      for (let i = 0; i < n; i++) for (const y of [0.4, 0.8]) { const [x, z] = along(S, (i + 0.5) * w); B.box(w + 0.14, 0.13, 0.1, pick([0xb58452, 0xa97747, 0xbf9060]), x, y, z, 0, ry, R(-0.035, 0.035)); }
      for (let i = 0; i < L * 1.1; i++) { const [x, z] = along(S, rnd() * L, R(-0.22, 0.22)); B.ico(R(0.12, 0.26), R(0.1, 0.18), R(0.12, 0.24), pick([0xa89f8b, 0x978e7b, 0xb8b09d]), x, 0.07, z, 0, rnd() * 3, 0, 0.02); }
    },
    6(B, S, ry, L) {                                                                     // 竹籬：高高低低的竹子、兩道綁繩的橫竹
      for (let t = 0.1; t < L; t += 0.27) { const [x, z] = along(S, t), h = R(0.92, 1.16); B.cyl(0.105, h, pick([0xc7b469, 0xb7a75c, 0xd2c07a, 0x9fa85c]), x, h / 2, z, 0, rnd() * 3, R(-0.03, 0.03), 0.025); }
      const n = Math.max(1, Math.round(L / 2.1)), w = L / n; for (let i = 0; i < n; i++) for (const y of [0.34, 0.78]) { const [x, z] = along(S, (i + 0.5) * w); B.box(w + 0.02, 0.1, 0.34, 0xa8924c, x, y, z, 0, ry, 0, 0.025); }
      for (let i = 0; i <= n; i++) { const [x, z] = along(S, Math.min(L - 0.1, Math.max(0.1, i * w))); B.cyl(0.16, 1.24, 0x8a6f3c, x, 0.62, z); B.cyl(0.18, 0.09, 0x5f3a2a, x, 0.78, z, 0, 0, 0, 0.01); B.cyl(0.18, 0.09, 0x5f3a2a, x, 0.34, z, 0, 0, 0, 0.01); }
    },
  };
  const POST = {                                                                         // 門柱（一根高 2 左右）
    3(B, x, z) { for (let j = 0; j < 4; j++) B.box(0.84 - j * 0.06, 0.5, 0.84 - j * 0.06, pick([0x8d96a1, 0x9ba4ae, 0x7f8894]), x, 0.25 + j * 0.5, z, 0, R(-0.08, 0.08)); B.box(1.0, 0.2, 1.0, 0xdfe9f1, x, 2.08, z, 0, 0, 0, 0.02); B.ico(0.34, 0.22, 0.34, 0xdfe9f1, x, 2.2, z, 0, 0, 0, 0); },
    4(B, x, z) { for (let j = 0; j < 7; j++) B.box(0.78 + (j % 2) * 0.05, 0.255, 0.78 + ((j + 1) % 2) * 0.05, j % 2 ? 0xa64d38 : 0xb85c43, x, 0.14 + j * 0.27, z, 0, 0, 0, 0.02); B.box(1.0, 0.16, 1.0, 0xd9ccb4, x, 2.0, z); B.box(0.62, 0.16, 0.62, 0xcdbfa6, x, 2.15, z); B.ball(0.26, 0.26, 0.26, 0xd9ccb4, x, 2.42, z); },
    5(B, x, z) { B.cyl(0.2, 2.3, 0x8c5f36, x, 1.15, z); B.box(0.5, 0.12, 0.5, 0x6f4a2b, x, 2.33, z); B.cone(0.3, 0.8, 0xd9b04a, x, 1.62, z, Math.PI); B.cone(0.38, 0.55, 0xe7c466, x, 2.06, z, Math.PI, 0.4); B.cyl(0.2, 0.12, 0xb5533b, x, 1.72, z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; B.ico(0.2, 0.2, 0.2, i % 2 ? 0xa89f8b : 0x978e7b, x + Math.cos(a) * 0.32, 0.12, z + Math.sin(a) * 0.32, 0, a, 0, 0.02); } },
    6(B, x, z) { B.box(0.8, 0.22, 0.8, 0x8d857a, x, 0.11, z); B.cyl(0.24, 0.9, 0x9e968a, x, 0.65, z); B.box(0.72, 0.16, 0.72, 0x8d857a, x, 1.16, z); B.box(0.5, 0.42, 0.5, 0xf3cf7a, x, 1.45, z, 0, 0, 0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(0.12, 0.44, 0.12, 0x9e968a, x + a * 0.24, 1.45, z + b * 0.24, 0, 0, 0, 0.02); B.box(0.98, 0.14, 0.98, 0x8d857a, x, 1.73, z); B.cone(0.62, 0.34, 0x9e968a, x, 1.96, z, 0, Math.PI / 7); B.ball(0.13, 0.15, 0.13, 0x8d857a, x, 2.2, z); },   // 石燈籠
  };
  function wall(n, g, RC, GW) {
    seed = 100 + n;                                                                      // 長的牆切成兩半、每段一個網格：不在畫面裡的就不用畫
    runs(RC, GW).forEach(S => { const L = Math.hypot(S[2] - S[0], S[3] - S[1]), ry = Math.abs(S[3] - S[1]) > 0.1 ? Math.PI / 2 : 0, k = L > 24 ? 2 : 1; for (let i = 0; i < k; i++) { const B = bucket(), a = along(S, L * i / k), b = along(S, L * (i + 1) / k); WALL[n](B, [...a, ...b], ry, L / k); B.done(g); } });
    for (const z of [RC.z0, RC.z1]) { const B = bucket(); for (const x of [-GW, GW]) POST[n](B, x, z); B.done(g); }
  }

  // ---- 遠山（都在 z < −17 或 |x| > 32，不擋路）----
  const RIDGE = [[-30, -25, 9], [-20, -28, 11], [-9, -27, 12], [1, -30, 13], [11, -27, 12], [21, -28, 10], [31, -25, 9], [-42, -14, 9], [-45, 2, 8], [-46, 20, 8], [44, -14, 9], [46, 2, 8], [47, 20, 8]];
  const HILLS = {
    3(B) {                                                                               // 岩峰：一根根斜斜的石柱擠在一起，朝上的面積雪
      RIDGE.forEach(([x, z, h], i) => { for (let k = 0; k < 7; k++) { const q = k / 7, r = h * R(0.36, 0.5) * (1 - q * 0.35); B.ico(r, h * R(0.5, 0.95) * (1 - q * 0.35), r * 0.8, pick([0x79838f, 0x87919d, 0x6b7581, 0x929ca7]), x + R(-1, 1) * h * 0.45, h * R(0.05, 0.3), z + R(-0.6, 0.35) * h * 0.4, R(-0.2, 0.2), rnd() * 6, R(-0.25, 0.25), 0, 0.5); } });
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * R(20.5, 34), z = R(-14, 40), r = R(0.4, 1.3); B.ico(r, r * R(0.7, 1.2), r, pick([0x87919d, 0x79838f, 0x99a3ae]), x, r * 0.3, z, R(-0.3, 0.3), rnd() * 6, 0, 0.05, 0.6); }
    },
    4(B) {                                                                               // 丘陵：圓圓的綠坡，坡上一叢叢針葉樹，山頂一點雪
      RIDGE.forEach(([x, z, h], i) => { const H = h * 0.62; B.ball(h * 0.95, H, h * 0.6, pick([0x7f9a66, 0x8ca671, 0x74905e]), x, -H * 0.18, z - 1.5, 0, i, 0, 0, 0.93); B.ball(h * 0.6, H * 0.62, h * 0.45, pick([0x94ad78, 0x86a06b]), x + R(-1, 1) * h * 0.5, -H * 0.12, z + h * 0.22, 0, i * 2, 0, 0);
        for (let k = 0; k < 13; k++) { const a = R(-1, 1), d = rnd(), X = x + a * h * 0.8, Z = z - 1.5 + d * h * 0.5, u = 1 - (a * 0.84) ** 2 - (d * 0.84) ** 2; if (u < 0.04) continue; const y = -H * 0.18 + H * Math.sqrt(u) - 0.25, s = R(0.7, 1.25); B.cone(0.8 * s, 1.7 * s, pick([0x4c7350, 0x567f59, 0x446848]), X, y + 0.85 * s, Z, 0, rnd() * 3, 0, 0.05); B.cone(0.56 * s, 1.2 * s, pick([0x5f8a60, 0x567f59]), X, y + 1.65 * s, Z, 0, rnd() * 3, 0, 0.05); } });
      const rx = z => 26.6 + Math.sin(z * 0.21) * 1.2;                                   // 河邊：蘆葦、石頭、一座小碼頭和一條船
      for (let i = 0; i < 44; i++) { const z = R(-12, 42), s = rnd() < 0.7 ? -1 : 1, x = rx(z) + s * R(3.7, 4.6), n = 3 + (rnd() * 3 | 0); for (let k = 0; k < n; k++) { const h = R(0.8, 1.5), X = x + R(-0.25, 0.25), Z = z + R(-0.25, 0.25), t = R(-0.12, 0.12); B.box(0.06, h, 0.06, 0x7d9a55, X, h / 2, Z, 0, 0, t, 0); B.box(0.09, 0.3, 0.09, 0x8a5a37, X - t * h, h, Z, 0, 0, t, 0.012); } }
      for (let i = 0; i < 9; i++) B.box(0.44, 0.1, 1.7, i % 2 ? 0xa97747 : 0xb58452, 22 + i * 0.46, 0.42, 11); for (const x of [22.4, 24, 25.6]) for (const s of [-0.75, 0.75]) B.cyl(0.11, 0.95, 0x7a5230, x, 0.3, 11 + s);
      B.box(0.9, 0.12, 2.5, 0x8c5f36, 26.6, 0.2, 13.8, 0, 0.35); for (const s of [-1, 1]) B.box(0.12, 0.42, 2.6, 0xb5533b, 26.6 + s * 0.46 * Math.cos(0.35), 0.4, 13.8 - s * 0.46 * Math.sin(0.35), 0, 0.35); for (const s of [-1, 1]) B.box(0.9, 0.42, 0.12, 0xa64d38, 26.6 + s * 1.28 * Math.sin(0.35), 0.4, 13.8 + s * 1.28 * Math.cos(0.35), 0, 0.35); B.box(0.8, 0.08, 0.34, 0xd2a878, 26.6, 0.5, 13.8, 0, 0.35);
    },
    5(B) {                                                                               // 平原：低低的金黃丘陵、圓圓的秋樹；田邊有草捆和一台推車
      RIDGE.forEach(([x, z, h], i) => { const H = h * 0.42; B.ball(h * 1.05, H, h * 0.6, pick([0xc3b066, 0xb5a35a, 0xcdbb74]), x, -H * 0.2, z - 1.5, 0, i, 0, 0); for (let k = 0; k < 6; k++) { const a = R(-0.9, 0.9), d = rnd() * 0.8, u = 1 - (a * 0.76) ** 2 - (d * 0.84) ** 2; if (u < 0.05) continue; tree(B, x + a * h * 0.8, -H * 0.2 + H * Math.sqrt(u) - 0.2, z - 1.5 + d * h * 0.5, R(0.8, 1.2)); } });
      const bale = (x, z, a, y = 0) => { B.cyl(0.72, 1.1, 0xdcb653, x, 0.72 + y, z, Math.PI / 2, 0, a); B.cyl(0.74, 0.1, 0xb98d35, x, 0.72 + y, z, Math.PI / 2, 0, a, 0); };
      [[22.2, 1.6, 0.4], [23.8, 2.6, 1.2], [22.6, 24.6, 0.9], [27.4, 13.6, 0.2], [-22.4, 15.4, 0.6], [-23.8, 3.6, 1.4], [-22.2, 26.2, 0.1], [-28.6, 4.4, 0.8], [30.6, 25, 0.5]].forEach(q => bale(...q));
      for (const [x, z] of [[21.6, 14.4], [-22, -8.4], [30.8, 3.4], [-31.4, 16.4], [22.4, 28.6], [-21.8, 29.4]]) tree(B, x, 0, z, R(1.1, 1.5));
      { const x = -22.6, z = 8.6; B.box(1.7, 0.14, 1.1, 0xa97747, x, 0.72, z); for (const s of [-0.55, 0.55]) { B.box(1.7, 0.36, 0.1, 0xb58452, x, 0.95, z + s); B.cyl(0.46, 0.12, 0x7a5230, x + 0.2, 0.46, z + s * 1.25, Math.PI / 2); B.cyl(0.12, 0.16, 0xd9b04a, x + 0.2, 0.46, z + s * 1.25, Math.PI / 2, 0, 0, 0); } B.box(1.5, 0.08, 0.1, 0x8c5f36, x - 1.4, 0.5, z - 0.3, 0, 0, 0.3); B.box(1.5, 0.08, 0.1, 0x8c5f36, x - 1.4, 0.5, z + 0.3, 0, 0, 0.3); for (let i = 0; i < 7; i++) B.cone(0.24, 0.8, i % 2 ? 0xe7c466 : 0xd9b04a, x - 0.6 + i * 0.2, 1.2, z + R(-0.3, 0.3), R(-0.4, 0.4), 0, R(-0.4, 0.4), 0.02); }   // 裝滿麥子的推車
    },
    6(B) {                                                                               // 礦物山：一階一階的平台，白、橘、紅土交錯
      const band = [0xb0714d, 0xd49a63, 0xe6cfa8, 0xc4835a, 0xeee2c8, 0xb97850];
      RIDGE.forEach(([x, z, h], i) => { let y = 0; for (let k = 0; k < 6; k++) { const q = 1 - k * 0.145, t = h * R(0.09, 0.14); B.cyl(h * 0.72 * q, t, band[(k + i) % 6], x + R(-0.4, 0.4), y + t / 2, z - 2 + k * -0.25, 0, i + k * 0.4, 0, 0.05); y += t; } B.ball(h * 0.24, h * 0.1, h * 0.22, 0xe2ebf1, x, y, z - 3.2, 0, 0, 0, 0); for (let k = 0; k < 3; k++) B.ico(h * R(0.1, 0.18), h * R(0.1, 0.2), h * 0.12, pick(band), x + R(-1, 1) * h * 0.66, 0.2, z + h * 0.5 - 1.6, 0, rnd() * 6, 0, 0.05); });
      for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, r = R(0.3, 0.8); B.ico(r, r * R(0.6, 1), r, pick([0xb9a184, 0xa8916f, 0xc9b495]), s * R(20.6, 34), r * 0.25, R(-12, 40), 0, rnd() * 6, 0, 0.04); }
      for (const [x, z] of [[21.4, 3.4], [22, 14.6], [21.2, 24.8], [-21.2, -1.4], [-21.4, 9.6], [-21.6, 17.6]]) { for (let k = 0; k < 5; k++) { const h = R(2.0, 3.0), X = x + R(-0.6, 0.6), Z = z + R(-0.6, 0.6), t = R(-0.08, 0.08); B.cyl(0.09, h, pick([0x8fa551, 0x9fb35f]), X, h / 2, Z, t, 0, t, 0.025); for (let j = 0; j < 7; j++) B.ico(0.46, 0.05, 0.15, pick([0x7d9a48, 0x92ad58, 0xa3bb66]), X + R(-0.4, 0.4), h * R(0.72, 1.02), Z + R(-0.4, 0.4), 0, rnd() * 6, R(-0.5, 0.5), 0.015); } }   // 竹叢
    },
  };
  function tree(B, x, y, z, s) {                                                         // 秋天的圓樹
    const c = pick([[0xc9793b, 0xdb9449], [0xb85f38, 0xcc7a45], [0xc99a3a, 0xdcb04b]]); B.cyl(0.16 * s, 1.3 * s, 0x7a5230, x, y + 0.6 * s, z, 0, 0, 0, 0.03); B.ball(0.95 * s, 0.85 * s, 0.95 * s, c[0], x, y + 1.7 * s, z, 0, rnd() * 3, 0, 0.05); B.ball(0.62 * s, 0.56 * s, 0.62 * s, c[1], x + 0.3 * s, y + 2.2 * s, z + 0.25 * s, 0, rnd() * 3, 0, 0.04);
  }
  const STEAM = [[25, -1], [29.6, 4], [24.4, 10], [28.6, 15], [24.2, 22], [-25, 2], [-29.4, 8], [-24.2, 13.4], [-28, 20], [-24, 26]];   // 跟 ground.js 第 6 關的熱水池同一批位置
  function hills(n, root) {
    seed = 300 + n; const B = bucket(); HILLS[n](B); B.done(root, false);
    if (n === 6) { const geo = new THREE.SphereGeometry(1, 8, 6), mats6 = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));   // 熱水池冒的煙：三組輪流升起
      mats6.forEach((m, k) => { const o = new THREE.InstancedMesh(geo, m, STEAM.length); o.userData.noInk = true; o.frustumCulled = false; root.add(o); let last = -1;
        o.onBeforeRender = () => { const t = performance.now() / 1000; if (t - last < 0.03) return; last = t; const u = (t / 5 + k / 3) % 1; m.opacity = 0.34 * Math.sin(u * Math.PI); STEAM.forEach(([x, z], i) => { const r = 0.5 + u * 0.9; _m.makeScale(r, r * 0.85, r); _m.setPosition(x + Math.sin(i * 2 + u * 3) * 0.4, 0.4 + u * 3, z + (k - 1) * 0.5); o.setMatrixAt(i, _m); }); o.instanceMatrix.needsUpdate = true; }; }); }
  }
  function mound(root, x, z) {                                                           // 第 1 關南邊的大雪堆：幾座雪丘疊在一起
    seed = 42; const B = bucket(); [[0, 0, 8.6, 2.1, 6.2], [-4.6, 1.2, 4.6, 1.7, 4.2], [4.8, 0.8, 4.4, 1.6, 4.4], [0.6, -2.2, 5.4, 1.8, 3.6]].forEach(([a, b, rx, ry, rz], i) => B.ball(rx, ry, rz, [0x94b0c8, 0xa2bcd2, 0x9bb6cd, 0xabc3d7][i], x + a, 0.05, z + b, 0, i * 1.3, 0, 0));
    for (let i = 0; i < 20; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * 0.86, y = 2.0 * Math.sqrt(1 - q * q) - 0.12; B.ball(R(1.4, 2.8), R(0.16, 0.26), R(0.5, 0.9), pick([0xa9c1d5, 0xb1c7d9, 0xa3bcd1]), x + Math.cos(a) * 8.2 * q, y, z + Math.sin(a) * 5.9 * q, Math.sin(a) * q * 0.45, 0, -Math.cos(a) * q * 0.4, 0); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; B.ball(R(0.8, 1.5), R(0.4, 0.7), R(0.7, 1.2), pick([0xc4d5e3, 0xb8ccdc]), x + Math.cos(a) * 8.6, 0.05, z + Math.sin(a) * 6.3, 0, a, 0, 0); } B.done(root);
  }
  return { wall, hills, mound, bucket };
})();
