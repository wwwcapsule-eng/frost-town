'use strict';
// ===== 每一關自己的地面（v1.59e）=====
// 原本第 1～6 關的地面是一整片單色，看不出在哪裡、也看不出路。這裡把每一關的地面畫成一張貼圖：
//   第 1 關＝冰湖邊的雪地、第 2 關＝踩實的泥土營地、第 3 關＝碎石高地、第 4 關＝河谷草地和紅土路、第 5 關＝麥田平原、第 6 關＝暖泉谷的礦物灘地。
// 只有畫面，不影響走路和碰撞。畫法：座標直接用遊戲的格子（x、z），所以建築搬家時把下面的 WAY／位置一起改就對了。
const Ground = (() => {
  const HALF = 40, CZ = 10;                                          // 貼圖蓋住 x ±40、z −30～50；外面接同一個底色
  const N = (navigator.deviceMemory || 4) < 4 ? 1024 : 2048;         // 記憶體小的手機用小張
  const LIT = 0xbcbcbc;                                              // 燈光加起來會把顏色照亮約 1.38 倍：先壓回來，畫什麼顏色看到就是什麼顏色
  let g, seed = 5;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[(rnd() * a.length) | 0];

  // ---- 筆刷 ----
  function blob(x, z, r, col, sq = 0.8, n = 9, j = 0.28, rot = rnd() * 6.28) {       // 邊緣不規則、圓潤的一塊
    const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = r * (1 - j + rnd() * j * 2), X = Math.cos(a) * q, Z = Math.sin(a) * q * sq; p.push([x + X * Math.cos(rot) - Z * Math.sin(rot), z + X * Math.sin(rot) + Z * Math.cos(rot)]); }
    g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; i ? g.quadraticCurveTo(a[0], a[1], mx, mz) : g.moveTo(mx, mz); } g.fill();
  }
  const oval = (x, z, rx, rz, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, z, rx, rz, rot, 0, 7); g.fill(); };
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  function curve(pts, step = 0.45) {                                                 // 折線變成平滑曲線上的點（Catmull-Rom）
    const o = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let k = 0; k < n; k++) { const t = k / n, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } }
    o.push(pts[pts.length - 1]); return o;
  }
  let used = [];                                                                     // 走過的地方：草、石頭、積雪不要長在路中間
  const free = (x, z, m = 0.3) => !used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + m);
  function band(pts, w, col, j = 0.16) { line(pts, w * 0.9, col); for (const [x, z] of pts) { const r = w / 2 * (1 - j + rnd() * j * 2); oval(x + (rnd() - 0.5) * 0.12, z + (rnd() - 0.5) * 0.12, r, r * 0.94, col); } }
  const paths = (list, edge, col, inner) => {                                        // 一次畫完所有的路：先邊、再面、再中間踩得最亮的地方，路口才會連在一起
    const C = list.map(([w, ...p]) => [w, curve(p)]); C.forEach(([w, p]) => p.forEach(q => used.push([q[0], q[1], w / 2])));
    C.forEach(([w, p]) => band(p, w + 0.55, edge, 0.1)); C.forEach(([w, p]) => band(p, w, col, 0.09)); if (inner) C.forEach(([w, p]) => band(p, w * 0.5, inner, 0.3)); return C;
  };
  const plot = (x, z, r, edge, col) => { blob(x, z, r + 0.35, edge, 0.9, 14, 0.07); blob(x, z, r, col, 0.9, 14, 0.07); used.push([x, z, r]); };
  const stone = (x, z, r, c, lt, sh = 'rgba(40,50,70,.22)') => { const a = rnd() * 3; oval(x + r * 0.18, z + r * 0.24, r * 1.08, r * 0.8, sh, a); oval(x, z, r, r * 0.72, c, a); oval(x - r * 0.16, z - r * 0.18, r * 0.6, r * 0.38, lt, a); };
  const tuft = (x, z, h, c1, c2) => { oval(x, z + 0.04, h * 0.6, h * 0.22, 'rgba(50,60,40,.18)'); for (let i = -2; i <= 2; i++) line([[x + i * h * 0.12, z], [x + i * h * 0.3, z - h * (1 - Math.abs(i) * 0.16)]], h * 0.13, i % 2 ? c1 : c2); };
  const drift = (x, z, w, hi, lo) => { const b = 0.14 + rnd() * 0.12, p = []; for (let k = 0; k <= 12; k++) { const t = k / 12 * 2 - 1; p.push([x + t * w, z + t * t * w * b + Math.sin(t * 5 + x) * 0.06]); } line(p.map(q => [q[0], q[1] + 0.12]), 0.2, lo); line(p, 0.12, hi); };   // 風吹出來的雪紋
  const steps = (p, col, every = 1.6) => { for (let i = 4; i < p.length - 3; i++) if (i % Math.round(every / 0.45) === 0) { const a = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]), s = (i / Math.round(every / 0.45) | 0) % 2 ? 0.17 : -0.17; oval(p[i][0] - Math.sin(a) * s, p[i][1] + Math.cos(a) * s, 0.16, 0.085, col, a); } };
  const ruts = (p, col, gap = 0.42) => { for (const s of [-gap, gap]) { const q = p.map((v, i) => { const n = p[Math.min(p.length - 1, i + 1)], m = p[Math.max(0, i - 1)], a = Math.atan2(n[1] - m[1], n[0] - m[0]); return [v[0] - Math.sin(a) * s, v[1] + Math.cos(a) * s]; }); line(q, 0.13, col); } };
  const many = (n, fn, x0 = -39, x1 = 39, z0 = -29, z1 = 49) => { for (let i = 0; i < n; i++) fn(x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), i); };
  const patches = (n, cols, r0, r1, sq = 0.7) => many(n, (x, z) => blob(x, z, r0 + rnd() * (r1 - r0), pick(cols), sq, 10, 0.3));
  const foot = (RC, col, w = 0.8) => { for (const [a, b, c, d] of [[RC.x0, RC.z0, RC.x1, RC.z0], [RC.x0, RC.z1, RC.x1, RC.z1], [RC.x0, RC.z0, RC.x0, RC.z1], [RC.x1, RC.z0, RC.x1, RC.z1]]) { const n = Math.hypot(c - a, d - b) / 0.6; for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, z = b + (d - b) * i / n; if (free(x, z, 0.2)) blob(x, z, w * (0.6 + rnd() * 0.6), col, 0.8, 7); } } };

  // ---- 第 3～6 關共用的路（版面一樣，只差材質）----
  const WAY = [
    [2.0, [0, 6.9], [0, 0], [0, -6], [0, -9.6]], [2.0, [0, 13], [0, 20], [0, 26], [0, 33]],                        // 南北主路
    [1.7, [0, -7.6], [-5, -9.8], [-13, -9.6]], [1.7, [0, -7.6], [5, -9.8], [13, -9.6]],                            // 北門外往兩邊工地
    [1.4, [-1.4, 9.6], [-5, 8.6], [-8, 7.8]], [1.4, [1.4, 9.6], [5, 8.6], [8, 7.8]], [1.3, [-8, 8.2], [-12, 7.6], [-15.2, 6.8]], [1.3, [8, 8.2], [12, 7.4], [15.2, 6.8]],
    [1.4, [-1.6, 11.6], [-6, 15.4], [-8, 17]], [1.3, [-6, 15.2], [-10.5, 16], [-14, 15]], [1.3, [-10.5, 16], [-12, 18.4], [-14, 19.4]],
    [1.4, [1.8, 11.6], [6.5, 15.8], [11, 16.6], [14.6, 16.7]], [1.2, [9.6, 16.4], [10.6, 14.8]], [1.2, [9.6, 16.4], [10.6, 18.8]],
    [1.5, [0, 30], [6, 33.4], [12, 36]], [1.5, [0, 30], [-6, 33.4], [-12, 36]],
  ];
  const PLOTS = [[-8, 7.5, 2.3], [8, 7.5, 1.9], [-8, 19, 2.1], [0, 17, 2.3], [6, 13.4, 1.7], [11, 13.5, 1.7], [11, 20, 1.7], [16, 16.7, 1.6], [-15, 14, 1.7], [-15, 20, 1.7], [16, 6, 1.6], [-16, 6, 1.6], [-4.2, -4.4, 1.2], [4.2, -4.4, 1.2], [-13, -11.6, 4.2], [13, -11.6, 4.2]];
  const RC3 = { x0: -18, x1: 18, z0: -6, z1: 26 };
  const hearth = (x, z, a, b, c) => { blob(x, z, 3.3, a, 0.95, 16, 0.06); blob(x, z, 2.6, b, 0.95, 16, 0.07); blob(x, z, 1.8, c, 0.95, 12, 0.1); many(26, (i, k) => oval(i, k, 0.06, 0.04, 'rgba(40,34,34,.5)'), x - 2.2, x + 2.2, z - 2, z + 2); used.push([x, z, 3]); };   // 火堆旁烤乾、有灰的地

  const PAINT = {
    // 🧊 冰湖邊：乾淨的雪地、風吹的雪紋、踩出來的藍灰小路
    1: { base: '#dbe9f3', draw() {
      patches(150, ['#e6f1f8', '#d0e1ee', '#d6e6f1'], 1.4, 4.4, 0.55);
      const P = [[1.9, [0, 7], [0, 0], [0, -5]], [1.9, [0, 10], [0, 18], [0, 24], [0, 31]], [1.7, [-1, 8.5], [-9, 8.7], [-15, 8.5], [-20, 8.4]], [1.7, [1, 8.5], [9, 8.7], [15, 8.5], [20, 8.4]],
        [1.3, [-1.4, 7], [-4.4, 5.4]], [1.3, [1.4, 7], [4.4, 5.4]], [1.2, [-8, 8.6], [-10.4, 4], [-11, 2]], [1.2, [8, 8.6], [10.4, 4], [11, 2]], [1.2, [-8, 8.6], [-10.4, 12], [-11, 14]], [1.2, [8, 8.6], [10.4, 12], [11, 14]],
        [1.2, [-17.4, 8.4], [-17.8, 2], [-17.6, -1]], [1.2, [-17.4, 8.4], [-17.8, 15], [-17.4, 22]], [1.2, [17.4, 8.4], [17.8, 2], [17.6, -1]], [1.2, [17.4, 8.4], [17.8, 15], [17.4, 22]]];
      [[-11, -0.5], [11, -0.5], [-11, 16.5], [11, 16.5]].forEach(([x, z]) => plot(x, z, 3.0, '#c6daea', '#cfe0ec')); [[-4.8, 4.2, 1.9], [4.8, 4.2, 1.7], [0, 15.6, 2.4]].forEach(([x, z, r]) => plot(x, z, r, '#b9cfe1', '#c6d8e6'));
      const C = paths(P, '#c0d5e6', '#b1c9dd', '#a7c1d7'); hearth(0, 8.5, '#c3ccd3', '#b7a698', '#8d7a70'); C.forEach(([, p]) => steps(p, 'rgba(92,124,158,.55)'));
      many(130, (x, z) => { if (free(x, z, 0.9) && Math.hypot(x, z + 13) > 9) drift(x, z, 0.8 + rnd() * 1.7, '#ffffff', '#c2d7e7'); });
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; blob(Math.cos(a) * 8.6, -13 + Math.sin(a) * 8.6, 0.9 + rnd() * 0.7, i % 2 ? '#f6fbff' : '#eaf4fb', 0.7); }                                              // 湖邊堆起來的雪
      many(70, (x, z) => { if (free(x, z, 0.4) && Math.hypot(x, z + 13) > 9) stone(x, z, 0.12 + rnd() * 0.18, '#aebfd0', '#eef6fb'); });
      foot({ x0: -15, x1: 15, z0: -3, z1: 24 }, '#f4fafe', 0.6); many(240, (x, z) => { if (free(x, z)) oval(x, z, 0.05, 0.05, '#ffffff'); });
    } },
    // 🪨 石器村莊：碎石高地，路是壓平的石板，背風處積雪
    3: { base: '#b7c1ca', draw() {
      patches(170, ['#bec8d0', '#adb8c2', '#b3bdc7', '#c5ced5'], 1.2, 3.8, 0.7);
      PLOTS.forEach(([x, z, r]) => plot(x, z, r, '#97a2ad', '#a4aeb8')); const C = paths(WAY, '#919ca8', '#a2acb7'); hearth(0, 10, '#8f98a3', '#9c8f86', '#776a66');
      C.forEach(([w, p]) => p.forEach(([x, z], i) => { if (i % 2) return; for (let k = -1; k <= 1; k++) { const a = k * w * 0.3; blob(x + (rnd() - 0.5) * 0.25 + (Math.abs((p[i + 1] || p[i - 1])[0] - x) < 0.3 ? a : 0), z + (rnd() - 0.5) * 0.2 + (Math.abs((p[i + 1] || p[i - 1])[0] - x) < 0.3 ? 0 : a), 0.24 + rnd() * 0.12, pick(['#b6c0ca', '#c0c9d2', '#acb7c1']), 0.8, 7, 0.15); } }));   // 石板
      many(90, (x, z) => { if (!free(x, z, 0.8)) return; const r = 0.9 + rnd() * 2.0; blob(x + 0.1, z + 0.14, r, '#a3b2c1', 0.55, 11, 0.3, 0); blob(x, z, r * 0.95, '#eaf2f8', 0.55, 11, 0.3, 0); });
      many(230, (x, z) => { if (free(x, z, 0.2)) stone(x, z, 0.1 + rnd() * 0.26, pick(['#8d97a3', '#99a3ae', '#818b98']), '#c3ccd4'); });
      many(26, (x, z) => { if (!free(x, z, 1)) return; let X = x, Z = z, a = rnd() * 6; const p = [[X, Z]]; for (let k = 0; k < 5; k++) { a += (rnd() - 0.5) * 1.4; X += Math.cos(a) * 0.6; Z += Math.sin(a) * 0.5; p.push([X, Z]); } line(p, 0.07, 'rgba(74,84,98,.6)'); });   // 岩縫
      foot(RC3, '#eef5fa', 0.7);
    } },
    // 🧱 河谷磚村：草地、紅土路、東邊一條河
    4: { base: '#a9bb8b', draw() {
      patches(170, ['#b2c394', '#9fb282', '#a4b787', '#bac99c'], 1.2, 4.0, 0.7);
      const R = curve([[27, -30], [25.6, -12], [26.6, 2], [28.4, 14], [26, 27], [28, 38], [27, 50]]);
      band(R, 9.4, '#cdb98f', 0.12); band(R, 8.2, '#d9c8a2', 0.1); band(R, 6.6, '#4f94b8', 0.07); band(R, 5.6, '#66acca', 0.08); R.forEach(q => used.push([q[0], q[1], 4.7]));
      many(120, (x, z) => { const q = R.reduce((b, c) => Math.abs(c[1] - z) < Math.abs(b[1] - z) ? c : b); const X = q[0] + (x / 39) * 2.2; line([[X - 0.1, z - 0.5 - rnd() * 0.6], [X + 0.08, z], [X - 0.05, z + 0.5]], 0.09, rnd() < 0.5 ? '#a9dbe9' : '#d9f3f8'); });                        // 水紋
      for (let i = 0; i < 90; i++) { const q = R[(rnd() * R.length) | 0], s = rnd() < 0.5 ? -1 : 1; stone(q[0] + s * (3.3 + rnd() * 1.2), q[1], 0.16 + rnd() * 0.3, pick(['#8f9a94', '#a7a99a', '#7f8a88']), '#d0d4c8'); }
      PLOTS.forEach(([x, z, r]) => plot(x, z, r, '#9d7a58', '#b88f6a')); const C = paths(WAY, '#a07656', '#c1916b', '#cda07b'); hearth(0, 10, '#ad8260', '#96705a', '#6f554a'); C.slice(0, 4).forEach(([, p]) => ruts(p, 'rgba(120,78,54,.45)'));
      C.forEach(([w, p]) => p.forEach(([x, z], i) => { if (i % 3 === 0 && rnd() < 0.55) { const a = rnd() * 3, bx = x + (rnd() - 0.5) * w * 0.8; g.save(); g.translate(bx, z); g.rotate(a); g.fillStyle = '#8f4f3a'; g.fillRect(-0.17, -0.07, 0.36, 0.2); g.fillStyle = pick(['#c4694c', '#b65c43', '#d07c5c']); g.fillRect(-0.18, -0.1, 0.36, 0.18); g.restore(); } }));   // 鋪在泥裡的碎磚
      many(900, (x, z) => { if (free(x, z, 0.25)) tuft(x, z, 0.28 + rnd() * 0.26, '#7f9a5c', '#8fac68'); });
      many(46, (x, z) => { if (!free(x, z, 0.9)) return; const r = 0.6 + rnd() * 1.5; blob(x + 0.08, z + 0.12, r, '#93a67c', 0.55, 11, 0.3, 0); blob(x, z, r * 0.94, '#f0f5ef', 0.55, 11, 0.3, 0); });                                               // 還沒融的雪
      many(220, (x, z, i) => { if (free(x, z, 0.3)) for (let k = 0; k < 4; k++) oval(x + rnd() * 0.6, z + rnd() * 0.4, 0.07, 0.07, i % 2 ? '#fffdf2' : '#f3d773'); });
    } },
    // 🌾 下游平原：秋天的草、圍欄外一塊塊翻好的田和麥田
    5: { base: '#cfc283', draw() {
      patches(170, ['#d8cc92', '#c5b777', '#cabd7d', '#ddd39d'], 1.3, 4.2, 0.65);
      const field = (x, z, w, d, rot, kind) => { g.save(); g.translate(x, z); g.rotate(rot); const [e, a, b] = kind ? ['#b08f45', '#e3bd55', '#cfa642'] : ['#80613f', '#a17c52', '#8a6843']; g.fillStyle = e; g.fillRect(-w / 2 - 0.3, -d / 2 - 0.3, w + 0.6, d + 0.6); g.fillStyle = a; g.fillRect(-w / 2, -d / 2, w, d);
        for (let i = 0; i * 0.7 < d; i++) { g.fillStyle = b; g.fillRect(-w / 2, -d / 2 + i * 0.7 + 0.35, w, 0.26); if (kind) for (let k = 0; k * 0.4 < w; k++) { g.fillStyle = '#f2d67e'; g.beginPath(); g.ellipse(-w / 2 + k * 0.4 + rnd() * 0.2, -d / 2 + i * 0.7 + 0.18, 0.08, 0.15, 0, 0, 7); g.fill(); } } g.restore(); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) used.push([x + (i / 5 - 0.5) * w, z + (k / 5 - 0.5) * d, 1.2]); };
      [[25.6, -3, 10, 8, 0.04, 1], [26, 8, 11, 9, -0.03, 0], [25.4, 19, 10, 9, 0.02, 1], [-25.6, -2, 10, 9, -0.04, 0], [-26, 10, 11, 10, 0.02, 1], [-25.6, 21, 10, 8, -0.02, 0], [35.6, 2, 7, 18, 0.02, 0], [-35.6, 14, 7, 20, 0.02, 1]].forEach(f => field(...f));
      PLOTS.forEach(([x, z, r]) => plot(x, z, r, '#b2925f', '#c9a874')); const C = paths(WAY, '#b08e5c', '#d2b07b', '#dfc190'); hearth(0, 10, '#bd9a68', '#9d7c5c', '#755e4c'); C.slice(0, 4).forEach(([, p]) => ruts(p, 'rgba(142,108,66,.5)'));
      many(900, (x, z) => { if (free(x, z, 0.25)) tuft(x, z, 0.3 + rnd() * 0.3, '#a89a4e', '#bba95a'); });
      many(300, (x, z) => { if (free(x, z, 0.3)) for (let k = 0; k < 3; k++) { const a = rnd() * 3; line([[x + rnd() * 0.4, z + rnd() * 0.3], [x + rnd() * 0.4 + Math.cos(a) * 0.3, z + Math.sin(a) * 0.2]], 0.05, '#f0dd96'); } });                      // 散落的麥稈
      many(30, (x, z) => { if (!free(x, z, 0.9)) return; const r = 0.6 + rnd() * 1.4; blob(x + 0.08, z + 0.12, r, '#b6a96c', 0.5, 11, 0.3, 0); blob(x, z, r * 0.94, '#f7f5ea', 0.5, 11, 0.3, 0); });
      many(60, (x, z) => { if (free(x, z, 0.3)) stone(x, z, 0.1 + rnd() * 0.18, '#a39a80', '#ded6bd'); });
    } },
    // ♨️ 暖泉谷：礦物結成的白邊熱水池、青苔、石板路
    6: { base: '#d3bf9b', draw() {
      patches(170, ['#dccaa9', '#c8b28c', '#cfba94', '#e2d3b5'], 1.3, 4.0, 0.7);
      many(60, (x, z) => { if (Math.hypot(x, z - 10) > 7) blob(x, z, 0.8 + rnd() * 1.8, pick(['#a8b27a', '#b5bd88', '#9aa66c']), 0.7, 10, 0.32); });                                                                       // 青苔
      const pool = (x, z, r) => { const s = seed; [['#b99a6c', 1.42], ['#e9b878', 1.3], ['#f7ecd6', 1.18], ['#fffaf0', 1.08], ['#8fdcd6', 0.96], ['#54bcc4', 0.78], ['#2f96ac', 0.5]].forEach(([c, k]) => { seed = s; blob(x, z, r * k, c, 0.78, 12, 0.13); }); used.push([x, z, r * 1.5]); };
      [[25, -1, 2.8], [29.6, 4, 2.0], [24.4, 10, 2.3], [28.6, 15, 3.2], [24.2, 22, 1.8], [-25, 2, 2.6], [-29.4, 8, 3.0], [-24.2, 13.4, 1.9], [-28, 20, 2.6], [-24, 26, 1.7], [34, -6, 2.6], [-34, -4, 2.4], [35, 24, 2.8], [-35.4, 28, 2.8], [21.4, 29.4, 1.2], [-21.6, -4.6, 1.3], [21.8, -8.4, 1.1]].forEach(p => pool(...p));
      PLOTS.forEach(([x, z, r]) => plot(x, z, r, '#ad9570', '#c0a881')); const C = paths(WAY, '#aa926d', '#c4ad87'); hearth(0, 10, '#b59c76', '#997f69', '#73605a');
      C.forEach(([, p]) => p.forEach(([x, z], i) => { if (i % 2) return; const c = pick(['#dcdbd4', '#cfcdc4', '#e5e3dc']), q = [x + (rnd() - 0.5) * 0.5, z + (rnd() - 0.5) * 0.3], r = 0.36 + rnd() * 0.14, s = seed; blob(q[0] + 0.05, q[1] + 0.08, r, '#8f7c5f', 0.75, 8, 0.12, 0.4); seed = s; blob(q[0], q[1], r, c, 0.75, 8, 0.12, 0.4); }));   // 踏腳石
      many(520, (x, z) => { if (free(x, z, 0.25)) tuft(x, z, 0.24 + rnd() * 0.22, '#7f9456', '#95aa66'); });
      many(150, (x, z) => { if (free(x, z, 0.25)) stone(x, z, 0.12 + rnd() * 0.24, pick(['#a3937c', '#b3a48d', '#928573']), '#e6dcc8'); });
      many(46, (x, z) => { if (!free(x, z, 0.8)) return; const r = 0.4 + rnd() * 0.8; for (const [c, k] of [['rgba(247,236,214,.9)', 1], ['#d3bf9b', 0.84], ['rgba(247,236,214,.7)', 0.62], ['#dccaa9', 0.48]]) blob(x, z, r * k, c, 0.75, 10, 0.1, 0); });     // 乾掉的礦物圈
    } },
  };

  function stage(n, root) {                                                           // 第 1、3～6 關
    if (save.stage !== n) return;                                                      // 第 1、3 關的程式每次都會跑，沒在玩那一關就不畫（換關會重新載入）
    const P = PAINT[n], cv = document.createElement('canvas'); cv.width = cv.height = N; g = cv.getContext('2d'); seed = 5 + n * 31; used = [];
    g.fillStyle = P.base; g.fillRect(0, 0, N, N); const k = N / (HALF * 2); g.setTransform(k, 0, 0, k, HALF * k, (HALF - CZ) * k); P.draw();
    g.setTransform(1, 0, 0, 1, 0, 0); const rgb = [1, 3, 5].map(i => parseInt(P.base.slice(i, i + 2), 16)).join(','), f = N * 0.07;                       // 四邊淡出到底色，跟外圈接得起來
    for (let i = 0; i < 4; i++) { g.setTransform(...[[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, N, 0], [-1, 0, 0, -1, N, N], [0, -1, 1, 0, 0, N]][i]); const h = g.createLinearGradient(0, 0, 0, f); h.addColorStop(0, `rgba(${rgb},1)`); h.addColorStop(0.15, `rgba(${rgb},1)`); h.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = h; g.fillRect(0, 0, N, f); }
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    const phong = o => new THREE.MeshPhongMaterial(Object.assign({ specular: 0x000000, shininess: 0 }, o));
    const far = new THREE.Mesh(new THREE.CircleGeometry(75, 40), phong({ color: new THREE.Color(P.base).multiplyScalar(0xbc / 255) })); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.12, CZ); root.add(far);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), phong({ color: LIT, map: tex })); m.rotation.x = -Math.PI / 2; m.position.z = CZ; m.receiveShadow = true; m.userData.noInk = far.userData.noInk = true; root.add(m);
    g = null; used = [];
  }

  // ---- 第 2 關：營地會越來越大，用可以無限接下去的小圖，照世界座標貼 ----
  function tile(size, base, draw) {
    const n = 1024, cv = document.createElement('canvas'); cv.width = cv.height = n; g = cv.getContext('2d'); const k = n / size; g.fillStyle = base; g.fillRect(0, 0, n, n); used = [];
    const put = (x, z, fn) => { const s = seed; let e = s; for (const dx of [0, -size, size]) for (const dz of [0, -size, size]) { seed = s; g.setTransform(k, 0, 0, k, dx * k, dz * k); fn(x, z); e = seed; } seed = e; };                    // 每一筆都在四周多畫一次，接縫才看不出來
    draw(put, size); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; g = null; return t;
  }
  function worldMap(mat, tex, size) {                                                  // 貼圖座標改用世界座標：地面放大、路轉彎都不會拉長
    mat.map = tex; mat.color.setHex(LIT); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', 'vUv = (modelMatrix * vec4(position, 1.0)).xz / ' + size.toFixed(1) + ';'); }; mat.needsUpdate = true;
  }
  function town() {
    seed = 77;
    worldMap(mats.snow, tile(24, '#e6eff6', (put, S) => {
      for (let i = 0; i < 46; i++) put(rnd() * S, rnd() * S, (x, z) => blob(x, z, 1.2 + rnd() * 2.4, pick(['#eef5fa', '#dbe7f1', '#e1ebf4']), 0.55, 10));
      for (let i = 0; i < 26; i++) put(rnd() * S, rnd() * S, (x, z) => drift(x, z, 0.8 + rnd() * 1.4, '#ffffff', '#cddceb'));
      for (let i = 0; i < 26; i++) put(rnd() * S, rnd() * S, (x, z) => tuft(x, z, 0.24 + rnd() * 0.16, '#a9b79a', '#bcc7a9'));
    }), 24);
    worldMap(mats.dirt, tile(16, '#c79b70', (put, S) => {
      for (let i = 0; i < 60; i++) put(rnd() * S, rnd() * S, (x, z) => blob(x, z, 0.8 + rnd() * 1.9, pick(['#cfa67c', '#bd9064', '#c39569', '#d3ae86']), 0.7, 10));
      for (let i = 0; i < 40; i++) put(rnd() * S, rnd() * S, (x, z) => { const a = rnd() * 3; oval(x, z, 0.16, 0.08, 'rgba(140,96,62,.55)', a); oval(x + 0.34, z + 0.16, 0.16, 0.08, 'rgba(140,96,62,.55)', a); });
      for (let i = 0; i < 52; i++) put(rnd() * S, rnd() * S, (x, z) => stone(x, z, 0.07 + rnd() * 0.13, pick(['#a88a6e', '#b7a089', '#98806a']), '#e0cdb6'));
      for (let i = 0; i < 26; i++) put(rnd() * S, rnd() * S, (x, z) => tuft(x, z, 0.22 + rnd() * 0.16, '#a3904e', '#b5a45e'));
      for (let i = 0; i < 40; i++) put(rnd() * S, rnd() * S, (x, z) => { const a = rnd() * 3; line([[x, z], [x + Math.cos(a) * 0.26, z + Math.sin(a) * 0.2]], 0.05, '#e6c896'); });
    }), 16);
    worldMap(roadMat, tile(6, '#8f959d', (put, S) => {                                 // 石板路
      const n = 9, d = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put((i + 0.5 + (j % 2) * 0.5) * d, (j + 0.5) * d, (x, z) => { blob(x + 0.02, z + 0.04, d * 0.5, '#7b828b', 0.86, 8, 0.12, 0); blob(x, z, d * 0.47, pick(['#b2b8bf', '#bcc2c8', '#a8aeb6', '#b7bbbf']), 0.86, 8, 0.12, 0); });
    }), 6);
  }
  return { stage, town };
})();
if (save.stage === 2) Ground.town();
