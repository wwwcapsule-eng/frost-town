'use strict';
// ===== 第 3～6 關共用的建築外形（v1.59g）=====
// 石爐、倉庫、烤肉攤、燻肉坊／麵包坊／湯屋、帳篷、弩砲塔、雪橇站、挖坑。四關的位置、大小、升級方式一樣，
// 材料照每一關換：3＝石頭和石板瓦、4＝磚和紅瓦、5＝木板和茅草、6＝木架白牆和灰瓦。正面都朝 +z。
// 零件用 scenery.js 的 bucket() 合成一個網格。只有畫面：擋路和操作位置照舊由各關的 BLD 決定，外形不要超過原本的大小太多。
const House = (() => {
  let seed = 9;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a), pick = a => a[(rnd() * a.length) | 0];
  const WOOD = [0x9a6b3e, 0x8c5f36, 0xa67648], DARK = 0x5d4029;
  const MAT = {
    2: { core: 0x6f7884, blk: [0x8a929b, 0x9aa2aa, 0x7c848e, 0xa6adb4], bw: 0.58, bh: 0.34, roof: [0x7a5230, 0x8c5f36, 0x6f4a2b], snow: 0.6, trim: 0x7a5230, cloth: 0xb8503c, cloth2: 0xefdfc0 },   // 第 2 關：林子裡的營地，原木、獸皮、河邊撿的石頭
    3: { core: 0x6f7884, blk: [0x8d96a1, 0x9ba4ae, 0x7f8894, 0xa8b0b9], bw: 0.58, bh: 0.34, roof: [0x4f5a67, 0x596472, 0x465160], snow: 0.75, trim: 0x7a5230, cloth: 0x5d86ad, cloth2: 0xcfdbe5 },
    4: { core: 0xc9b59c, blk: [0xb4573f, 0xa64d38, 0xc06449, 0xad5340], bw: 0.44, bh: 0.22, roof: [0x8f4534, 0x9e4f3b, 0x833d2e], snow: 0.22, trim: 0xd9ccb4, cloth: 0xc8452f, cloth2: 0xf0d9b0 },
    5: { core: 0x8a6a42, blk: [0xb58452, 0xa97747, 0xbf9060], bw: 0.3, bh: 9, roof: [0xcfae5c, 0xc2a04f, 0xdabb6b], snow: 0.12, trim: 0x7a5230, cloth: 0xe0a92f, cloth2: 0xf6ebc6 },
    6: { core: 0xe9ddc6, blk: null, bw: 0.8, bh: 0.8, roof: [0x5c6670, 0x67717b, 0x525c66], snow: 0.14, trim: 0x6b4a2f, cloth: 0x2f96ac, cloth2: 0xf3ead6 },
  };
  // 四面牆：core 是底，外面貼一塊塊石頭／磚／木板；第 6 關是白牆加木架
  function walls(B, n, w, h, d, y0 = 0) {
    const m = MAT[n]; B.box(w - 0.06, h, d - 0.06, m.core, 0, y0 + h / 2, 0);
    if (n === 6) {
      for (const s of [-1, 1]) { for (const u of [-1, 1]) B.box(0.17, h, 0.17, m.trim, s * (w / 2 - 0.05), y0 + h / 2, u * (d / 2 - 0.05)); for (const y of [0.09, h - 0.09]) { B.box(w, 0.15, 0.12, m.trim, 0, y0 + y, s * (d / 2 - 0.02), 0, 0, 0, 0.02); B.box(0.12, 0.15, d, m.trim, s * (w / 2 - 0.02), y0 + y, 0, 0, 0, 0, 0.02); } B.box(0.1, h * 1.02, 0.1, m.trim, s * (w / 2 - 0.02), y0 + h / 2, 0, 0.72 * s, 0, 0, 0.02); B.box(0.11, h, 0.1, m.trim, s * w * 0.22, y0 + h / 2, -(d / 2 - 0.02), 0, 0, 0, 0.02); }
      return;
    }
    const rows = Math.max(1, Math.round(h / m.bh)), rh = h / rows;
    for (let j = 0; j < rows; j++) for (const [len, off, side] of [[w, d / 2, 0], [w, -d / 2, 0], [d, w / 2, 1], [d, -w / 2, 1]]) { const k = Math.max(1, Math.round(len / m.bw)), q = len / k; for (let i = 0; i <= k; i++) { const a = Math.max(0, (i - (j % 2) * 0.5) * q), b = Math.min(len, (i + 1 - (j % 2) * 0.5) * q); if (b - a < 0.06) continue; const c = (a + b) / 2 - len / 2, t = 0.07 + rnd() * 0.05; side ? B.box(t, rh - 0.05, b - a - 0.05, pick(m.blk), off, y0 + (j + 0.5) * rh, c, 0, 0, 0, 0) : B.box(b - a - 0.05, rh - 0.05, t, pick(m.blk), c, y0 + (j + 0.5) * rh, off, 0, 0, 0, 0); } }
    if (n === 5) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, x = Math.max(-w / 2, Math.min(w / 2, Math.cos(a) * w * 0.75)), z = Math.max(-d / 2, Math.min(d / 2, Math.sin(a) * d * 0.75)); B.ico(R(0.18, 0.28), R(0.14, 0.22), R(0.16, 0.24), pick([0xa89f8b, 0x978e7b, 0xb8b09d]), x, y0 + 0.08, z, 0, rnd() * 3, 0, 0.02); }
  }
  // 兩面斜屋頂（屋脊沿 x）：一排排瓦片錯開疊下來，背風面留一點雪
  function roof(B, n, w, d, y, h, ov = 0.28) {
    const m = MAT[n], half = d / 2 + ov, a = Math.atan2(h, half), len = Math.hypot(h, half), rows = n === 5 ? 3 : 4, W = w + ov * 1.4;
    for (let i = 0; i < 5; i++) { const t = i / 5; B.box(w - 0.1, h / 5 + 0.02, (d - 0.1) * (1 - t) , n === 6 ? 0xe9ddc6 : m.blk[i % m.blk.length], 0, y + (i + 0.4) * h / 5, 0, 0, 0, 0, 0); }   // 山牆
    for (const s of [-1, 1]) for (let j = 0; j < rows; j++) {
      const t = (j + 0.5) / rows, cz = s * half * t, cy = y + h * (1 - t) + 0.09 + (rows - j) * -0.004, th = n === 5 ? 0.24 : 0.12, k = n === 5 ? 1 : Math.round(W / 0.46), q = W / k;
      for (let i = 0; i < k; i++) { const X = -W / 2 + (i + 0.5) * q; B.box(q - (n === 5 ? 0 : 0.03), th, len / rows + 0.12, pick(m.roof), X, cy + (n === 5 ? 0.04 * (rows - j) : R(0, 0.02)), cz, s * (a - 0.07), 0, 0, 0.022); }
      if (n === 5) for (let i = 0; i < W / 0.22; i++) B.box(0.13, 0.12, 0.3, pick([0xb89344, 0xd9bb68]), -W / 2 + (i + 0.5) * 0.22, cy - h / rows * 0.42, cz + s * half / rows * 0.52, s * (a - 0.02), 0, 0, 0);
    }
    B.box(W + 0.08, 0.2, 0.26, n === 5 ? 0xa67648 : m.roof[2], 0, y + h + 0.16, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) if (rnd() < m.snow + 0.05) { const t = R(0.25, 0.8); B.box(W * R(0.22, 0.4), 0.1, len * R(0.22, 0.4), 0xdfe9f1, (rnd() - 0.5) * W * 0.55, y + h * (1 - t) + 0.21, s * half * t, s * (a - 0.05), 0, 0, 0.015); }
    if (n === 3) B.box(W * 0.94, 0.12, 0.42, 0xdfe9f1, 0, y + h + 0.29, 0, 0, 0, 0, 0.02);
  }
  const door = (B, x, z, w, h, c = 0x6b4527) => { B.box(w + 0.26, h + 0.14, 0.12, 0x4b3220, x, h / 2 + 0.05, z); for (let i = 0; i < 4; i++) B.box(w / 4 - 0.025, h, 0.1, i % 2 ? c : 0x7a5230, x - w / 2 + (i + 0.5) * w / 4, h / 2, z + 0.06, 0, 0, 0, 0); for (const y of [0.28, h - 0.24]) B.box(w, 0.09, 0.05, 0x3a4048, x, y, z + 0.13, 0, 0, 0, 0); B.ball(0.05, 0.05, 0.05, 0xf0c85a, x + w * 0.32, h * 0.5, z + 0.16, 0, 0, 0, 0.01); };
  const lantern = (B, x, y, z) => { B.box(0.06, 0.06, 0.3, 0x3a4048, x, y + 0.24, z - 0.1, 0, 0, 0, 0.01); B.box(0.17, 0.22, 0.17, 0xffd98a, x, y, z, 0, 0, 0, 0.02); B.cone(0.17, 0.13, 0x3a4048, x, y + 0.17, z, 0, Math.PI / 7, 0, 0.01); };

  // KayKit 小屋的藍屋頂照每一關換色（第 4 關紅瓦、第 5 關麥草黃、第 6 關青瓦）：把貼圖裡藍色的部分轉成別的顏色
  const HUE = { 4: [0.035, 0.72, 0.84], 5: [0.115, 0.8, 1.12], 6: [0.5, 0.5, 0.82] }, dyed = {};
  function dye(m, n) {
    const t = HUE[n]; if (!t) return;
    m.traverse(o => { if (!o.isMesh || !o.material.map || !o.material.map.image) return; const src = o.material.map;
      if (!dyed.tex) { const im = src.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, c = new THREE.Color(), h = {};
        for (let i = 0; i < p.length; i += 4) { c.setRGB(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255).getHSL(h); if (h.h > 0.52 && h.h < 0.68 && h.s > 0.45) { c.setHSL(t[0], Math.min(1, h.s * t[1]), Math.min(0.9, h.l * t[2])); p[i] = c.r * 255; p[i + 1] = c.g * 255; p[i + 2] = c.b * 255; } }
        g.putImageData(d, 0, 0); const x = new THREE.CanvasTexture(cv); x.flipY = src.flipY; x.encoding = src.encoding; x.wrapS = src.wrapS; x.wrapT = src.wrapT; dyed.tex = x; }
      if (!dyed.mat || dyed.from !== o.material) { dyed.from = o.material; dyed.mat = o.material.clone(); dyed.mat.map = dyed.tex; } o.material = dyed.mat; });
  }

  const make = (n, s, parent, fn, sh = true) => { seed = n * 97 + s; const B = Scenery.bucket(); fn(B, MAT[n]); return B.done(parent, sh); };
  return {
    dye,
    // 石爐：一圈石頭、砌起來的爐身、正面有火光的爐口；火焰（各關的 flame）在上面
    stove: (g, n) => make(n, 1, g, (B, m) => {
      const st = n === 4 ? m.blk : n === 5 ? [0xb0a48c, 0x9c9079, 0xbfb49c] : n === 6 ? [0x7f776d, 0x928a7e, 0x6f675e] : m.blk;
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; B.ico(R(0.3, 0.42), R(0.24, 0.34), R(0.28, 0.38), pick([0x9ba4ae, 0x8d96a1, 0xafb6bd]), Math.sin(a) * 1.32, 0.17, Math.cos(a) * 1.32, 0, a, 0, 0.03); }
      for (let j = 0; j < 4; j++) { const k = 9, r = 0.86 - j * 0.045; for (let i = 0; i < k; i++) { const a = (i + (j % 2) * 0.5) / k * 6.28; if (j < 2 && Math.cos(a) > 0.86) continue; B.box(0.56 - j * 0.03, 0.25, 0.3, pick(st), Math.sin(a) * r, 0.15 + j * 0.265, Math.cos(a) * r, 0, a, 0, 0.02); } }
      B.cyl(0.74, 1.0, 0x3b2e2a, 0, 0.5, 0, 0, 0, 0, 0); B.cyl(0.62, 0.06, 0xff7a24, 0, 1.03, 0, 0, 0, 0, 0); B.box(0.5, 0.36, 0.12, 0xffa23c, 0, 0.28, 0.72, 0, 0, 0, 0); B.box(0.78, 0.18, 0.34, pick(st), 0, 0.6, 0.86, 0, 0, 0, 0.02);
      for (let i = 0; i < 4; i++) B.cyl(0.1, 0.9, pick(WOOD), -1.35 + (i % 2) * 0.2 + (i > 1 ? 0.1 : 0), 0.12 + (i > 1 ? 0.19 : 0), 1.45, Math.PI / 2, 0, 0.5, 0.02);
    }),
    chimney: (g, n) => make(n, 2, g, (B, m) => { const c = n === 4 ? m.blk : [0x7f8894, 0x8d96a1, 0x737c88]; for (let j = 0; j < 5; j++) B.box(0.56 - j * 0.03, 0.25, 0.56 - j * 0.03, c[j % c.length], 0.5, 1.12 + j * 0.26, -0.5, 0, j % 2 * 0.05, 0, 0.02); B.box(0.66, 0.12, 0.66, 0x59626e, 0.5, 2.36, -0.5); }),
    warehouse: (g, n) => make(n, 3, g, (B, m) => {
      walls(B, n, 3.2, 1.6, 2.4); roof(B, n, 3.2, 2.4, 1.6, 0.95); door(B, 0, 1.2, 1.2, 1.3);
      for (const s of [-1, 1]) { lantern(B, s * 1.0, 1.15, 1.45); }
      B.box(0.62, 0.5, 0.08, 0xd9b27a, 0, 1.92, 1.36); B.box(0.38, 0.3, 0.06, 0xa67648, 0, 1.9, 1.42, 0, 0, 0, 0.02); B.box(0.4, 0.05, 0.02, 0x6b4527, 0, 1.9, 1.46, 0, 0, 0, 0);                       // 招牌：一個木箱
      B.cyl(0.27, 0.62, 0xa97747, -1.32, 0.31, 1.62); for (const y of [0.14, 0.48]) B.cyl(0.285, 0.06, 0x4b5560, -1.32, y, 1.62, 0, 0, 0, 0);
    }),
    // 燻肉坊／麵包坊／湯屋：門開在左邊，右邊窗口有火光，前面掛東西的架子由各關自己做
    kitchen: (g, n) => make(n, 4, g, (B, m) => {
      walls(B, n, 2.4, 1.5, 2.0); roof(B, n, 2.4, 2.0, 1.5, 0.85, 0.24); door(B, 0, 1.0, 0.86, 1.15); const c = n === 4 ? m.blk : [0x7f8894, 0x8d96a1, 0x737c88];
      for (let j = 0; j < 6; j++) B.box(0.52, 0.25, 0.52, c[j % c.length], 0.7, 1.6 + j * 0.25, -0.5, 0, 0, 0, 0.02); B.box(0.64, 0.12, 0.64, 0x59626e, 0.7, 3.06, -0.5);
      for (const s of [-1, 1]) { B.box(0.12, 0.62, 0.7, m.trim, s * 1.2, 0.92, 0); B.box(0.14, 0.46, 0.52, 0xffc76a, s * 1.21, 0.92, 0, 0, 0, 0, 0); B.box(0.16, 0.46, 0.05, m.trim, s * 1.21, 0.92, 0, 0, 0, 0, 0); }
    }),
    // 烤肉攤的檯子：三面砌牆、前面兩個有火光的灶口、厚木檯面；肉和架子由各關自己放
    counter: (g, n) => make(n, 5, g, (B, m) => {
      walls(B, n === 6 ? 3 : n, 2.8, 0.92, 1.6); for (const x of [-0.7, 0.7]) { B.box(0.86, 0.6, 0.14, 0x4b3a33, x, 0.36, 0.82); B.box(0.62, 0.42, 0.12, 0xff9a34, x, 0.32, 0.86, 0, 0, 0, 0); B.box(0.3, 0.2, 0.1, 0xffd36a, x, 0.24, 0.89, 0, 0, 0, 0); for (let i = 0; i < 3; i++) B.box(0.04, 0.44, 0.05, 0x2f343b, x - 0.2 + i * 0.2, 0.33, 0.94, 0, 0, 0, 0); }
      for (let i = 0; i < 4; i++) B.box(3.04, 0.13, 0.43, WOOD[i % 3], 0, 0.99, -0.68 + i * 0.45, 0, 0, 0, 0.02);
      for (const s of [-1, 1]) { B.box(0.5, 0.06, 0.05, m.cloth, s * 1.3, 0.94, 0.93, 0, 0, 0, 0); for (let i = 0; i < 3; i++) B.box(0.16, 0.2, 0.04, i % 2 ? m.cloth2 : m.cloth, s * 1.3 + (i - 1) * 0.165, 0.84, 0.94, 0, 0, 0, 0.012); }
    }),
    // 帳篷：八片拼布的尖頂帳，頂上露出木杆，門簾掀開看得到裡面的燈光
    tent: (g, n) => make(n, 6, g, (B, m) => {
      const K = 9, H = 2.05, r0 = 1.85, hide = [0xc09a68, 0xb48d5b, 0xcba877];
      for (let i = 0; i < K; i++) { const a = (i + 0.5) / K * 6.28; for (let j = 0; j < 4; j++) { const t0 = j / 4, tm = (j + 0.5) / 4, r = r0 * (1 - tm) + 0.12 * tm, w = 2 * r * Math.tan(Math.PI / K) * (j === 0 ? 1.13 : 1.04) + 0.05; if (j < 2 && Math.cos(a) > 0.9) continue; B.box(w, Math.hypot(H, r0) / 4 + 0.05, 0.07, j === 1 ? m.cloth : j === 2 && i % 2 ? m.cloth2 : hide[(i + j) % 3], Math.sin(a) * r, H * tm, Math.cos(a) * r, -Math.atan2(r0 - 0.12, H), a, 0, 0.02); } }
      B.ball(0.55, 0.5, 0.5, 0xffc76a, 0, 0.42, 0.62, 0, 0, 0, 0); B.box(1.5, 0.05, 0.9, m.cloth, 0, 0.04, 1.35, 0, 0, 0, 0.015); B.box(1.5, 0.055, 0.12, m.cloth2, 0, 0.045, 1.62, 0, 0, 0, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.3; B.cyl(0.055, 0.8, pick(WOOD), Math.sin(a) * 0.17, 2.3, Math.cos(a) * 0.17, Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42, 0.015); }
      for (let i = 0; i < 9; i++) { const a = 0.75 + i / 8 * 4.8; B.ico(0.2, 0.14, 0.18, 0x9ba4ae, Math.sin(a) * 1.95, 0.08, Math.cos(a) * 1.95, 0, a, 0, 0.02); }
    }),
    // ---- v1.59j：第 2 關森林營地 ----
    // 獸皮帳篷：兩邊各四排縫起來的皮，兩頭交叉的木杆，門簾掀開看得到燈光和鋪蓋；i＝第幾頂（花色輪流）。門朝 +z，佔地半徑 1
    campTent: (g, i) => make(2, 60 + i, g, B => {
      const HIDE = [[0xc9a06a, 0xbb9159, 0xd4ae7b], [0xb98d5e, 0xa97e50, 0xc79c6c], [0xd2b083, 0xc4a072, 0xdcbd93], [0xc29a72, 0xb28961, 0xcfa982]][i % 4], BAND = [0xb8503c, 0x3f7f8c, 0xd79a2f, 0x6a8a4a][i % 4], CREAM = 0xefdfc0;
      const W = 1.12, H = 1.62, D = 2.0, a = Math.atan2(H, W), L = Math.hypot(W, H);
      const on = (s, u, up) => [s * (W * (1 - u) + Math.sin(a) * up), H * u + Math.cos(a) * up];                                                              // 斜面上的點：u＝從下往上、up＝浮起多少
      for (const s of [-1, 1]) {
        let [x, y] = on(s, 0.5, 0); B.box(L + 0.05, 0.08, D, HIDE[1], x, y + 0.02, 0, 0, 0, -s * a, 0.028);                                                    // 一整片皮
        for (const [u, z, w, d, c] of [[0.6, -0.55, 0.62, 0.7, 0], [0.42, 0.45, 0.7, 0.8, 2], [0.8, 0.5, 0.5, 0.62, 0]]) { [x, y] = on(s, u, 0.05); B.box(L * w * 0.62, 0.03, d, HIDE[c], x, y + 0.02, z, 0, R(-0.12, 0.12), -s * a, 0); }   // 補上去的皮
        for (const [u, h, c] of [[0.2, 0.2, BAND], [0.2, 0.05, CREAM], [0.32, 0.05, BAND]]) { [x, y] = on(s, u, 0.062 + (h < 0.1 ? 0.012 : 0)); B.box(h, 0.03, D - 0.02, c, x, y + 0.02, 0, 0, 0, -s * a, 0); }                               // 織帶花邊
        for (let k = 0; k < 7; k++) { [x, y] = on(s, 0.2, 0.09); B.box(0.1, 0.02, 0.1, CREAM, x, y + 0.02, -D / 2 + (k + 0.5) * D / 7, 0, 0.785, -s * a, 0); }
        for (let k = 0; k < 8; k++) B.ball(0.13, 0.1, 0.17, 0xf2ece0, s * (W + 0.03), 0.07, -D / 2 + (k + 0.5) * D / 8, 0, k, 0, 0.015);                      // 皮毛滾邊
        for (const [u, z, r] of [[0.9, -0.45, 0.36], [0.86, -0.02, 0.3], [0.9, 0.42, 0.34], [0.68, -0.3, 0.24]]) { [x, y] = on(s, u, 0.05); B.ball(r * 0.62, 0.075, r, 0xdfe9f1, x, y + 0.02, z, 0, 0, -s * a, 0); }                          // 屋脊兩邊的積雪
      }
      for (const z of [-D / 2 - 0.05, D / 2 + 0.05]) for (const s of [-1, 1]) B.cyl(0.055, L + 0.62, pick(WOOD), s * (W / 2 - 0.13), H / 2 + 0.16, z, 0, 0, s * (Math.PI / 2 - a), 0.018);
      B.cyl(0.06, D + 0.5, 0x7a5230, 0, H + 0.08, 0, Math.PI / 2, 0, 0, 0.018);
      for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5; B.box(2 * W * (1 - t) * 0.95 + 0.06, H / 5 + 0.02, 0.06, pick(HIDE), 0, H * t, -D / 2 + 0.03, 0, 0, 0, 0.015); }                       // 背面
      for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5, w = 2 * W * (1 - t) * 0.92; B.box(w, H / 5 + 0.01, 0.04, 0x3a2a20, 0, H * t, D / 2 - 0.5, 0, 0, 0, 0); }                             // 裡面暗暗的
      B.box(0.62, 0.62, 0.05, 0xffb454, 0, 0.42, D / 2 - 0.46, 0, 0, 0, 0); B.box(0.34, 0.36, 0.05, 0xffdf94, 0, 0.36, D / 2 - 0.43, 0, 0, 0, 0);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const t = (j + 0.5) / 4; B.box(0.42 * (1 - t * 0.7), H / 4 + 0.03, 0.06, j === 1 ? BAND : pick(HIDE), s * (W * (1 - t) - 0.2 * (1 - t * 0.6)), H * t + 0.02, D / 2 + 0.05 + 0.12 * (1 - t), 0.1, s * 0.55, 0, 0.018); }                 // 掀開的門簾
      B.box(0.78, 0.09, 0.62, BAND, 0, 0.05, D / 2 + 0.18, 0, 0, 0, 0.015); B.box(0.78, 0.1, 0.12, CREAM, 0, 0.052, D / 2 + 0.38, 0, 0, 0, 0);
      for (const s of [-1, 1]) for (const z of [-0.75, 0.05, 0.8]) B.ico(0.13, 0.1, 0.13, pick([0x9aa2aa, 0x8a929b]), s * (W + 0.17), 0.05, z, 0, rnd() * 6, 0, 0.015);
      if (i % 2) { for (let k = 0; k < 3; k++) B.cyl(0.1, 0.6, pick(WOOD), 0.95 + (k === 2 ? 0 : (k - 0.5) * 0.22), 0.11 + (k === 2 ? 0.17 : 0), D / 2 + 0.2, 0, 0.25, Math.PI / 2, 0.015); } else { B.cyl(0.05, 0.95, 0x7a5230, -0.98, 0.47, D / 2 + 0.22, 0, 0, 0, 0.015); lantern(B, -0.98, 0.78, D / 2 + 0.42); }
    }),
    // 石爐第 6 級：爐邊掛著大鐵鍋和一串臘肉
    kettle: g => make(2, 70, g, B => {
      for (const x of [-1.5, 1.5]) { B.cyl(0.08, 1.9, 0x7a5230, x, 0.95, 0.7, 0, 0, 0, 0.018); B.box(0.12, 0.3, 0.12, 0x6f4a2b, x, 1.85, 0.7, 0, 0, 0, 0.015); } B.cyl(0.07, 3.3, 0x8c5f36, 0, 1.86, 0.7, 0, 0, Math.PI / 2, 0.018);
      B.cyl(0.02, 0.4, 0x2f343b, -1.05, 1.64, 0.7, 0, 0, 0, 0); B.ball(0.27, 0.24, 0.27, 0x3a4048, -1.05, 1.3, 0.7); B.cyl(0.24, 0.06, 0x59626e, -1.05, 1.46, 0.7, 0, 0, 0, 0.012); B.cyl(0.2, 0.05, 0xd9813a, -1.05, 1.49, 0.7, 0, 0, 0, 0);
      for (let i = 0; i < 4; i++) { B.box(0.12, 0.34, 0.09, i % 2 ? 0xa8412f : 0xc25a3f, 0.72 + i * 0.2, 1.6, 0.7, 0, 0, R(-0.1, 0.1), 0.015); }
    }),
    // 煤礦坑（坑口朝 +x，原點＝山的中心；坑口平面在 x＝2.1、寬 2、高 1.7）：大石頭堆的山，原木搭的坑口和小棚頂
    mineHill: g => make(2, 71, g, B => {
      const ROCK = [0x6b7380, 0x767e8a, 0x616975, 0x808893];
      for (const [x, y, z, a, b, c] of [[-0.3, 0.5, 0, 1.75, 2.5, 1.7], [-0.4, 0.3, -1.6, 1.4, 1.9, 1.3], [-0.4, 0.3, 1.6, 1.4, 1.8, 1.3], [0.7, 0.4, -1.55, 1.25, 1.75, 0.95], [0.7, 0.4, 1.6, 1.25, 1.6, 0.95], [0.7, 1.9, 0, 1.2, 1.0, 1.4], [-1.3, 0.2, 0.7, 0.9, 1.3, 1.2], [-1.3, 0.2, -0.8, 0.9, 1.1, 1.2]]) B.ico(a, b, c, pick(ROCK), x, y, z, R(-0.12, 0.12), rnd() * 6, R(-0.12, 0.12), 0.04, 0.6);
      B.box(0.5, 2.3, 3.0, 0x4a515c, 1.62, 1.15, 0, 0, 0, 0, 0);
      for (const s of [-1, 1]) for (const [y, z, r] of [[0.35, 1.5, 0.52], [1.05, 1.42, 0.44], [1.7, 1.34, 0.42], [0.2, 2.1, 0.42]]) B.ico(r * 0.8, r, r * 0.85, pick(ROCK), 1.75, y, s * z, 0, rnd() * 6, 0, 0.03, 0.75);
      for (const s of [-1, 1]) { B.cyl(0.17, 2.0, pick(WOOD), 2.22, 1.0, s * 1.08, 0, 0, 0, 0.022); B.cyl(0.12, 0.75, 0x7a5230, 2.24, 1.62, s * 0.84, -s * 0.8, 0, 0, 0.018); B.box(0.4, 0.14, 0.4, 0x8a929b, 2.22, 0.07, s * 1.08, 0, 0, 0, 0.018); }
      B.cyl(0.18, 2.75, 0x8c5f36, 2.22, 2.08, 0, Math.PI / 2, 0, 0, 0.022);
      for (let i = 0; i < 6; i++) B.box(1.0, 0.1, 0.46, WOOD[i % 3], 2.2, 2.38 + 0.02 * (i % 2), -1.2 + i * 0.48, 0, 0, -0.28, 0.02); B.box(0.8, 0.12, 2.5, 0xdfe9f1, 2.08, 2.5, 0.05, 0, 0, -0.28, 0.015);                                 // 坑口小棚頂和積雪
      B.box(0.07, 0.42, 0.9, 0xd9b27a, 2.72, 2.12, 0, 0, 0, 0, 0.018); for (const s of [-1, 1]) B.box(0.05, 0.06, 0.5, 0x4b5560, 2.77, 2.12, 0, s * 0.7, 0, 0, 0); B.ico(0.1, 0.1, 0.1, 0x23272d, 2.78, 2.0, 0, 0, 0, 0, 0);                     // 招牌：交叉的十字鎬
      for (const [x, y, z, s] of [[-0.6, 2.5, -0.5, 1], [-1.0, 1.7, 1.2, 0.75], [0.1, 1.9, -1.7, 0.7]]) { B.cyl(0.1 * s, 0.5 * s, 0x7a5230, x, y + 0.1, z, 0, 0, 0, 0.02); for (let k = 0; k < 3; k++) B.cone((0.55 - k * 0.13) * s, 0.62 * s, k === 2 ? 0xdfe9f1 : [0x2f7f5a, 0x378c64][k], x, y + (0.5 + k * 0.36) * s, z, 0, k, 0, 0.025); }
      for (let i = 0; i < 7; i++) B.ico(R(0.1, 0.18), R(0.08, 0.15), R(0.1, 0.18), pick([0x2b3038, 0x363c46]), 2.35 + R(0, 0.35), 0.07, (i % 2 ? 1 : -1) * R(1.25, 1.85), 0, rnd() * 6, 0, 0.012);
    }),
    // 採石場（岩壁朝 +x，原點＝山的中心；岩壁正面在 x＝1.5，一階一階切到 x＝2.7）：一塊塊切下來的石階、木吊臂吊著一塊石頭
    quarryCliff: g => make(2, 72, g, B => {
      const ROCK = [0x7f8792, 0x8b939d, 0x747c87], CUT = [0xa9b1b9, 0x9ba3ac, 0xb5bcc3, 0x929aa4];
      for (const [x, y, z, a, b, c] of [[-0.5, 0.4, 0, 1.35, 2.0, 1.5], [-0.4, 0.2, -1.5, 1.2, 1.6, 1.0], [-0.4, 0.2, 1.4, 1.2, 1.4, 1.0], [0.5, 0.2, -1.9, 0.9, 1.1, 0.6], [0.5, 0.2, 1.85, 0.9, 0.9, 0.6], [-1.2, 0.1, 0.4, 0.8, 1.0, 1.2]]) B.ico(a, b, c, pick(ROCK), x, y, z, R(-0.12, 0.12), rnd() * 6, R(-0.12, 0.12), 0.04, 0.6);
      [[2.25, 3.5, 0.9], [1.5, 2.7, 1.35], [0.75, 1.7, 1.8]].forEach(([h, w, x], j) => { const n = 3 - j, k = Math.round(w / 0.85); for (let r = 0; r < n; r++) { const q = w / k, off = (r % 2) * 0.12 - 0.06; for (let i = 0; i < k; i++) if (!(r === n - 1 && rnd() < 0.16)) B.box(0.62, 0.73, q - 0.04, pick(CUT), x + R(-0.04, 0.04), 0.37 + r * 0.75, -w / 2 + (i + 0.5) * q + off, 0, R(-0.03, 0.03), 0, 0.02); } if (j < 2) B.box(0.5, 0.09, w * 0.8, 0xdfe9f1, x - 0.02, h + 0.05, 0.1, 0, 0, 0, 0.012); });
      B.cyl(0.11, 2.9, 0x8c5f36, 1.55, 1.45, -1.72, 0, 0, 0, 0.02); B.cyl(0.08, 2.3, 0x9a6b3e, 2.1, 2.62, -1.35, 0, -0.58, -1.25, 0.018); B.cyl(0.06, 1.1, 0x7a5230, 1.8, 2.1, -1.55, 0, -0.58, -0.6, 0.015); B.box(0.4, 0.12, 0.4, 0x6f4a2b, 1.55, 0.06, -1.72, 0, 0, 0, 0.015);                  // 吊臂
      B.cyl(0.02, 0.95, 0xe8dcc0, 3.0, 2.38, -0.78, 0, 0, 0, 0); B.box(0.42, 0.34, 0.42, 0xb5bcc3, 3.0, 1.75, -0.78, 0, 0.3, 0, 0.02); for (const a of [0, 1.57]) B.box(0.46, 0.38, 0.06, 0xa67648, 3.0, 1.75, -0.78, 0, 0.3 + a, 0, 0);
    }),
    blocks: g => make(2, 73, g, B => { for (let i = 0; i < 5; i++) B.box(0.55, 0.35, 0.45, pick([0xa9b1b9, 0x9ba3ac, 0xb5bcc3]), (i % 3) * 0.6 + (i > 2 ? 0.3 : 0), 0.18 + (i > 2 ? 0.36 : 0), R(-0.05, 0.05), 0, R(-0.1, 0.1), 0, 0.02); }),
    // 原木柵：一根根削尖的木頭，裡外各一道橫木，腳邊堆著雪；segs＝每一邊連續的木樁位置 [[x, z], …]，門的地方會斷開
    palisade: (g, segs) => segs.forEach((run, j) => make(2, 80 + j, g, B => {
      run.forEach(([x, z, ry], i) => { const h = R(0.86, 1.06), r = R(0.125, 0.155), dx = Math.cos(ry), dz = -Math.sin(ry); B.cyl(r + 0.02, h, pick([0x9a6b3e, 0x8c5f36, 0xa67648, 0x7f5733]), x, h / 2, z, R(-0.04, 0.04), rnd() * 3, R(-0.04, 0.04), 0.02); B.cone(r + 0.03, 0.26, rnd() < 0.45 ? 0xdfe9f1 : 0xd3a873, x, h + 0.12, z, 0, 0, 0, 0.018);
        const nx = run[i + 1]; if (nx && i % 2 === 0) { const e = run[i + 2] || nx, L = Math.hypot(e[0] - x, e[1] - z); B.box(L + 0.1, 0.1, 0.09, 0xb58452, (x + e[0]) / 2 + dz * 0.17, 0.62, (z + e[1]) / 2 - dx * 0.17, 0, ry, R(-0.02, 0.02), 0.015); B.box(L + 0.1, 0.1, 0.09, 0xa97747, (x + e[0]) / 2 - dz * 0.17, 0.62, (z + e[1]) / 2 + dx * 0.17, 0, ry, R(-0.02, 0.02), 0.015); }
        if (rnd() < 0.42) B.ball(R(0.3, 0.55), R(0.12, 0.22), R(0.22, 0.34), 0xdfe9f1, x + R(-0.2, 0.2), 0.02, z + R(-0.2, 0.2), 0, ry, 0, 0); });
    })),
    // 弩砲塔：四隻腳的瞭望台＋交叉撐木＋欄杆；第 3 級換成砌起來的塔身（各關的 sg）
    towerBase: (g, n) => make(n, 7, g, (B, m) => {
      for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(0.2, 2.25, 0.2, pick(WOOD), x * 0.74, 1.12, z * 0.74, z * -0.055, 0, x * 0.055);
      for (const s of [-1, 1]) for (const k of [-1, 1]) { B.box(1.95, 0.12, 0.09, 0x7a5230, 0, 0.95, s * 0.8, 0, 0, k * 0.72, 0.02); B.box(0.09, 0.12, 1.95, 0x7a5230, s * 0.8, 0.95, 0, k * 0.72, 0, 0, 0.02); }
      for (let i = 0; i < 6; i++) B.box(0.62, 0.07, 0.09, 0xb58452, 0, 0.3 + i * 0.34, -0.98 + i * 0.02, 0, 0, 0, 0.015); for (const s of [-0.32, 0.32]) B.box(0.08, 2.2, 0.08, 0x8c5f36, s, 1.1, -0.95, 0, 0, 0, 0.015);
    }),
    towerStone: (g, n) => make(n, 8, g, (B, m) => { walls(B, n === 5 || n === 6 ? 3 : n, 1.62, 2.2, 1.62); door(B, 0, -0.84, 0.6, 1.05); for (const s of [-1, 1]) B.box(0.1, 0.5, 0.16, 0x2c333c, s * 0.83, 1.45, 0, 0, 0, 0, 0.02); }),
    towerTop: (g, n) => make(n, 9, g, (B, m) => {
      for (let i = 0; i < 6; i++) B.box(2.06, 0.15, 0.33, WOOD[i % 3], 0, 2.32, -0.86 + i * 0.345, 0, 0, 0, 0.02); for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(0.14, 0.62, 0.14, 0x7a5230, x * 0.95, 2.66, z * 0.95);
      for (const s of [-1, 1]) { B.box(0.08, 0.1, 1.8, 0xa67648, s * 0.96, 2.86, 0, 0, 0, 0, 0.02); B.box(1.8, 0.1, 0.08, 0xa67648, 0, 2.86, -0.96, 0, 0, 0, 0.02); for (let i = 0; i < 3; i++) B.box(0.07, 0.36, 0.42, i % 2 ? m.cloth2 : m.cloth, s * 0.99, 2.6, -0.5 + i * 0.5, 0, 0, 0, 0.015); }
    }),
    // 弩：弩身、彎弓、弦、搭好的箭；原點在轉軸
    bow: (g, n) => make(n, 10, g, (B, m) => {
      B.cyl(0.2, 0.42, 0x4b5560, 0, -0.18, 0); B.box(0.2, 0.18, 1.7, 0x8c5f36, 0, 0.1, 0.25); B.box(0.1, 0.06, 1.6, 0x4b5560, 0, 0.21, 0.28, 0, 0, 0, 0);
      for (const s of [-1, 1]) { B.box(0.56, 0.13, 0.13, 0x5d4029, s * 0.32, 0.13, 0.92, 0, s * 0.18, 0); B.box(0.5, 0.11, 0.11, 0x6f4a2b, s * 0.79, 0.13, 0.76, 0, s * 0.5, 0); B.ball(0.08, 0.08, 0.08, 0xd9ccb4, s * 1.0, 0.13, 0.63, 0, 0, 0, 0.02); B.box(1.07, 0.03, 0.03, 0xf0e8d6, s * 0.5, 0.17, 0.34, 0, -s * 0.52, 0, 0); }
      B.box(0.07, 0.07, 1.3, 0xd9b27a, 0, 0.28, 0.55, 0, 0, 0, 0.015); B.cone(0.11, 0.26, 0x9aa5b1, 0, 0.28, 1.3, Math.PI / 2, 0, 0, 0.02); for (const s of [-1, 1]) B.box(0.1, 0.03, 0.24, m.cloth, s * 0.06, 0.29, 0.0, 0, 0, 0, 0);
      B.box(0.5, 0.08, 0.08, 0x4b5560, 0, 0.12, -0.55, 0, 0, 0, 0.015);
    }),
    shed: (g, n) => make(n, 11, g, (B, m) => {                                          // 雪橇站的棚子
      for (const x of [-1.15, 1.15]) for (const z of [-0.9, 0.9]) B.box(0.2, 1.6, 0.2, pick(WOOD), x, 0.8, z); roof(B, n, 2.4, 1.9, 1.55, 0.7, 0.22);
    }),
    // 靠著山壁的礦場（第 3 關採石場、煤礦）：大石塊堆成的岩壁；c 是石頭顏色
    crag: (g, n, c) => make(n, 12, g, B => {
      for (let i = 0; i < 9; i++) { const x = -4 + i, a = 1 - Math.abs(x) / 6; if (Math.abs(x) < 3.2) B.ico(1.7, 2.6 * a + 1.2, 1.3, pick(c), x, 2.3 * a, -2.4 - rnd() * 0.8, R(-0.15, 0.15), rnd() * 6, R(-0.15, 0.15), 0.05, 0.62); else B.ico(1.5, 2.2, 1.6, pick(c), x, 0.9, -1.8 - rnd() * 0.5, 0, rnd() * 6, 0, 0.05, 0.62); }
      for (let i = 0; i < 6; i++) B.ico(1.5, R(1.4, 2.0), 1.2, pick(c), -2.6 + i * 1.04, 4.0 + R(-0.5, 0.5), -3.2, 0, rnd() * 6, 0, 0.05, 0.45); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.ico(R(0.4, 0.8), R(0.4, 0.8), R(0.4, 0.7), pick(c), s * R(3.6, 4.6), 0.25, R(-1.2, 0.4), 0, rnd() * 6, 0, 0.04, 0.7);
    }),
    // 挖開的坑（泥炭田、菜園、蒸氣口、磚窯的黏土坡）：翻起來的土塊圍一圈，中間一畦一畦；e＝土的顏色、t＝土畦上的顏色（可以不給）
    pit: (g, n, e, t) => make(n, 13, g, B => {
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, r = 1 + R(-0.06, 0.06); if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.6) continue; B.ico(R(0.45, 0.75), R(0.28, 0.5), R(0.4, 0.6), pick(e), Math.cos(a) * 4.3 * r, 0.12, -1.8 + Math.sin(a) * 2.7 * r, 0, a * 3, 0, 0.03); }
      B.cyl(1, 0.12, e[0], 0, 0.02, -1.8, 0, 0, 0, 0); for (let j = 0; j < 5; j++) { const z = -3.9 + j * 0.92, w = 7.2 * Math.sqrt(Math.max(0.1, 1 - ((z + 1.8) / 3.1) ** 2)); if (j < 4 || Math.abs(z) > 9) { B.box(w, 0.26, 0.56, e[j % e.length], 0, 0.1, z, 0, 0, 0, 0.02); if (t) for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.72) if (Math.abs(x) > 1.7 || z < -2.4) { B.ico(0.26, 0.2, 0.24, pick(t), x + R(-0.1, 0.1), 0.34, z, 0, rnd() * 6, 0, 0.025); } } }
    }),
    pile: (g, n, x, z, c) => make(n, 14, g, B => { for (let i = 0; i < 15; i++) { const k = i < 9 ? 0 : i < 13 ? 1 : 2, a = i * 2.4, r = (0.95 - k * 0.36) * Math.sqrt(rnd()); B.ico(R(0.2, 0.32), R(0.17, 0.26), R(0.2, 0.3), pick(c), x + Math.cos(a) * r, 0.17 + k * 0.28, z + Math.sin(a) * r * 0.8, rnd(), rnd() * 6, 0, 0.022); } }),
    // ---- v1.59i：四關各自的招牌建築 ----
    // 第 4 關磚窯：一圈圈往內收的磚砌圓頂、拱形窯口、靠著黏土坡；x＝0 本體、1 旁邊的小窯、2 高煙囪和晾磚架
    kiln: (g, x) => make(4, 20 + x, g, (B, m) => {
      const RED = [0xb4573f, 0xa64d38, 0xc06449, 0xad5340, 0x98452f], CLAY = [0xa67c56, 0x96704d, 0xb58a62];
      const dome = (cx, cz, r, h, mw, mh) => {                                         // 圓頂：每一排的磚照弧度往內倒，窯口的地方空出來
        const rows = Math.round(h * 1.35 / 0.27), mz = cz + r; B.ball(r * 0.93, h * 0.95, r * 0.93, 0x7a3a2a, cx, 0.02, cz, 0, 0, 0, 0);
        for (let j = 0; j < rows; j++) { const e = (j + 0.5) / rows * 1.42, q = r * Math.cos(e), y = h * Math.sin(e), k = Math.max(4, Math.round(q * 6.28 / 0.5)); for (let i = 0; i < k; i++) { const a = (i + (j % 2) * 0.5) / k * 6.28, X = Math.sin(a) * q, Z = Math.cos(a) * q; if (Z > 0 && Math.abs(X) < mw * 0.62 && y < mh) continue; B.box(q * 6.28 / k - 0.04, 0.27, 0.2, pick(RED), cx + X, y, cz + Z, -e, a, 0, 0.018); } }
        B.box(mw, mh * 0.9, 0.3, 0x2a1510, cx, mh * 0.42, mz - 0.28, 0, 0, 0, 0); B.box(mw * 0.74, mh * 0.5, 0.1, 0xff7a24, cx, mh * 0.27, mz - 0.1, 0, 0, 0, 0); B.box(mw * 0.42, mh * 0.27, 0.08, 0xffd36a, cx, mh * 0.17, mz - 0.04, 0, 0, 0, 0);
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.box(0.26, mh * 0.2, 0.46, pick(RED), cx + s * (mw / 2 + 0.1), mh * (0.1 + i * 0.2), mz - 0.12, 0, 0, 0, 0.02);
        for (let i = 0; i < 7; i++) { const a = -1.35 + i * 0.45; B.box(mw * 0.27, 0.27, 0.5, i === 3 ? 0xe0c9a4 : pick(RED), cx + Math.sin(a) * (mw / 2 + 0.1), mh * 0.62 + Math.cos(a) * mh * 0.4, mz - 0.1, 0, 0, -a, 0.02); }
        for (let i = 0; i < 9; i++) { const a = 0.9 + i / 8 * 4.5; B.ico(0.26, 0.18, 0.22, pick([0x9c8f80, 0x8b7f72, 0xaea08f]), cx + Math.sin(a) * (r + 0.12), 0.08, cz + Math.cos(a) * (r + 0.12), 0, a * 3, 0, 0.02); }
      };
      const stack = (cx, cz, w, y0, y1) => { const k = Math.round((y1 - y0) / 0.25); for (let j = 0; j < k; j++) for (const s of [-1, 1]) { const v = j % 2; B.box(v ? w : w / 2 - 0.02, 0.23, v ? w / 2 - 0.02 : w, pick(RED), cx + (v ? 0 : s * w / 4), y0 + (j + 0.5) * 0.25, cz + (v ? s * w / 4 : 0), 0, 0, 0, 0.018); } B.box(w + 0.2, 0.16, w + 0.2, 0xd9ccb4, cx, y1 + 0.06, cz); B.box(w * 0.55, 0.1, w * 0.55, 0x2a1a14, cx, y1 + 0.16, cz, 0, 0, 0, 0); };
      const bricks = (cx, cz, a, k) => { for (let i = 0; i < 3; i++) B.box(1.15, 0.07, 0.13, 0x8c5f36, cx + Math.sin(a) * (i - 1) * 0.3, 0.05, cz + Math.cos(a) * (i - 1) * 0.3, 0, a, 0, 0.012); for (let j = 0; j < k; j++) for (let i = 0; i < 6 - (j === k - 1 ? 2 : 0); i++) { const u = (i % 3 - 1) * 0.36, v = (i > 2 ? 0.16 : -0.16); B.box(0.33, 0.17, 0.27, pick(RED), cx + Math.cos(a) * u + Math.sin(a) * v, 0.18 + j * 0.18, cz - Math.sin(a) * u + Math.cos(a) * v, 0, a, 0, 0.014); } };
      if (x === 0) {
        for (const [X, Y, Z, a, b, c] of [[-0.6, 0.6, -3.7, 3.0, 2.3, 1.6], [-3.2, 0.3, -2.6, 1.9, 1.5, 1.6], [3.1, 0.3, -2.8, 1.9, 1.7, 1.6], [1.6, 0.6, -3.9, 2.2, 2.7, 1.4], [-4.1, 0.1, -1.4, 1.0, 0.8, 0.9], [4.2, 0.1, -1.5, 1.0, 0.9, 1.0]]) B.ico(a, b, c, pick(CLAY), X, Y, Z, 0, rnd() * 6, 0, 0.045);
        for (const [X, Z, w, y] of [[-3.0, -1.3, 1.9, 0.5], [-3.3, -1.8, 1.6, 0.95], [3.2, -1.4, 1.8, 0.5], [3.4, -1.9, 1.5, 1.0]]) B.box(w, 0.36, 0.9, pick(CLAY), X, y - 0.2, Z, 0, R(-0.1, 0.1), 0, 0.03);   // 挖成一階一階的黏土
        dome(0, -0.95, 1.8, 2.45, 1.15, 1.25); stack(1.15, -1.75, 0.72, 1.3, 3.8);
        bricks(3.0, 1.15, 0.12, 2); bricks(-3.1, 1.2, -0.2, 1);
        B.cyl(0.05, 1.35, 0x8c5f36, -3.75, 0.7, -0.35, 0, 0, 0.3, 0.015); B.box(0.3, 0.36, 0.06, 0x6f7a86, -3.98, 0.2, -0.33, 0, 0, 0.3, 0.02);                          // 鏟子
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) B.cyl(0.13, 0.85, pick(WOOD), 1.72 + i * 0.27 + j * 0.135, 0.14 + j * 0.23, 0.55, Math.PI / 2, 0.05, 0, 0.02);           // 木柴
      } else if (x === 1) { dome(-2.15, 0.35, 0.95, 1.35, 0.66, 0.72); stack(-2.15, -0.1, 0.36, 1.15, 1.85); }
      else {
        stack(-0.95, -2.2, 0.8, 0.8, 4.9); for (const y of [2.6, 3.9]) B.box(0.88, 0.1, 0.88, 0x4b5560, -0.95, y, -2.2, 0, 0, 0, 0.015);
        for (const X of [1.75, 3.35]) for (const Z of [-0.15, 0.6]) B.box(0.12, 2.0, 0.12, 0x7a5230, X, 1.0, Z, 0, 0, 0, 0.02);                                        // 晾磚架
        for (let j = 0; j < 3; j++) { B.box(1.8, 0.07, 0.72, WOOD[j], 2.55, 0.5 + j * 0.46, 0.22, 0, 0, 0, 0.015); for (let i = 0; i < 4; i++) if (rnd() < 0.86) B.box(0.33, 0.18, 0.44, j === 2 ? 0xc98d6c : pick(RED), 1.94 + i * 0.41, 0.63 + j * 0.46, 0.25, 0, 0, 0, 0.014); }
        for (let i = 0; i < 5; i++) B.box(0.42, 0.09, 1.15, pick(MAT[4].roof), 1.71 + i * 0.42, 2.06, 0.22, 0.2, 0, 0, 0.018);
      }
    }),
    // 第 5 關風車：石頭基座、往上收的木板塔身、一圈走道、茅草帽；x＝0 本體、1 麥袋、2 屋頂的旗子
    mill: (g, x) => make(5, 24 + x, g, (B, m) => {
      if (x === 1) { for (const [X, Y, Z] of [[1.75, 0.34, 0.95], [2.2, 0.34, 0.35], [1.98, 0.92, 0.62]]) { B.ball(0.36, 0.42, 0.32, 0xe6d6b2, X, Y, Z, 0, X * 5, 0, 0.025); B.cyl(0.1, 0.16, 0xd1bd92, X, Y + 0.42, Z, 0, 0, 0, 0.015); B.cyl(0.125, 0.05, 0xa67648, X, Y + 0.38, Z, 0, 0, 0, 0.01); } B.box(0.16, 0.2, 0.03, 0xe0a92f, 2.02, 0.96, 0.94, 0, 0, 0.78, 0.01); return; }
      if (x === 2) { B.cyl(0.05, 1.1, 0x7a5230, 0, 5.05, 0, 0, 0, 0, 0.015); B.ball(0.09, 0.09, 0.09, 0xf0c85a, 0, 5.62, 0, 0, 0, 0, 0.015); for (let i = 0; i < 3; i++) B.box(0.24, 0.34 - i * 0.09, 0.05, i % 2 ? 0xf6ebc6 : 0xe0a92f, 0.17 + i * 0.23, 5.36 + i * 0.02, 0, 0, 0, 0, 0.015); return; }
      const K = 8, tan = Math.tan(Math.PI / K), rad = y => 1.42 - 0.142 * y, lean = 0.141, STONE = [0xb0a48c, 0x9c9079, 0xbfb49c, 0xa89a80], BOARD = [0xf2e2ba, 0xe8d5a6, 0xf8ebca];
      for (let i = 0; i < K; i++) {
        const a = i / K * 6.28, S = Math.sin(a), Cz = Math.cos(a), c = (i + 0.5) / K * 6.28;
        for (let j = 0; j < 3; j++) { const y = 0.15 + j * 0.29, r = rad(y) + 0.06, w = 2 * r * tan; for (let u = 0; u < 2; u++) { const o = (u - 0.5) * w / 2 + (j % 2 ? 0.05 : -0.05); if (i === 0 && j < 3) continue; B.box(w / 2 - 0.04, 0.27, 0.18, pick(STONE), S * r + Cz * o, y, Cz * r - S * o, -lean, a, 0, 0.02); } }
        for (let j = 0; j < 2; j++) { const y0 = j ? 2.12 : 0.92, h = 1.2, y = y0 + h / 2, r = rad(y), w = 2 * r * tan; for (let u = 0; u < 3; u++) { const o = (u - 1) * w / 3; B.box(w / 3 - 0.012, h + 0.02, 0.1, pick(BOARD), S * r + Cz * o, y, Cz * r - S * o, -lean, a, 0, 0); } B.box(w + 0.1, 0.13, 0.17, 0x7a5230, S * (rad(y0) + 0.02), y0 + 0.02, Cz * (rad(y0) + 0.02), -lean, a, 0, 0.018); }
        for (let j = 0; j < 2; j++) { const y = 0.9 + 0.62 + j * 1.2, r = rad(y) / Math.cos(Math.PI / K); B.box(0.12, 1.24, 0.12, 0x8c5f36, Math.sin(c) * r, y, Math.cos(c) * r, -lean, c, 0, 0.018); }
        const rg = rad(1.6) + 0.24;                                                                  // 走道：木地板、斜撐、欄杆（正面讓給葉片）
        B.box(2 * rg * tan + 0.3, 0.09, 0.62, WOOD[i % 3], S * (rg - 0.12), 1.62, Cz * (rg - 0.12), 0, a, 0, 0.018); B.box(0.09, 0.72, 0.09, 0x7a5230, Math.sin(c) * (rg + 0.02), 1.32, Math.cos(c) * (rg + 0.02), 0.62, c, 0, 0.015);
        B.box(0.075, 0.44, 0.075, 0x7a5230, Math.sin(c) * (rg + 0.22), 1.86, Math.cos(c) * (rg + 0.22), 0, c, 0, 0.012); B.box(2 * (rg + 0.14) * tan + 0.05, 0.07, 0.07, 0xa67648, S * (rg + 0.13), 2.06, Cz * (rg + 0.13), 0, a, 0, 0.012);
        for (let j = 0; j < 3; j++) { const t0 = j / 3, t = (j + 0.5) / 3, r = 1.36 * (1 - t) + 0.1 * t, w = 2 * r * tan * 1.12 + 0.12; B.box(w, 1.62 / 3 + 0.14, 0.2, pick(m.roof), S * r, 3.4 + 1.25 * t, Cz * r, -(Math.PI / 2 - Math.atan2(1.25, 1.26)), a, 0, 0.022); if (j === 0) for (let u = 0; u < 5; u++) { const o = (u - 2) * w / 5; B.box(0.17, 0.26, 0.13, pick([0xb89344, 0xd9bb68]), S * 1.4 + Cz * o, 3.3, Cz * 1.4 - S * o, -0.35, a, 0, 0); } }
      }
      B.cone(0.34, 0.36, 0xb89344, 0, 4.72, 0); door(B, 0, 1.36, 0.82, 1.2); B.box(1.3, 0.14, 0.5, 0x9c9079, 0, 0.07, 1.72, 0, 0, 0, 0.02);
      for (const a of [1.571, 3.1416, 4.712]) { const r = rad(2.55) + 0.05; B.box(0.46, 0.52, 0.1, 0x7a5230, Math.sin(a) * r, 2.62, Math.cos(a) * r, -lean, a, 0, 0.018); B.box(0.32, 0.38, 0.12, 0xffc76a, Math.sin(a) * (r + 0.01), 2.62, Math.cos(a) * (r + 0.01), -lean, a, 0, 0); B.box(0.05, 0.4, 0.14, 0x7a5230, Math.sin(a) * (r + 0.01), 2.62, Math.cos(a) * (r + 0.01), -lean, a, 0, 0); }
      B.box(0.6, 0.56, 0.7, 0x8c5f36, 0, 3.3, 0.92); B.cyl(0.1, 0.8, 0x4b5560, 0, 3.3, 1.45, Math.PI / 2, 0, 0, 0.015); lantern(B, 0.72, 1.12, 1.5);
      B.cyl(0.5, 0.2, 0xb0a48c, -1.85, 0.12, 0.75, 0, 0, 0, 0.025); B.cyl(0.11, 0.24, 0x5d4029, -1.85, 0.14, 0.75, 0, 0, 0, 0);                                    // 換下來的石磨
    }),
    // 風車葉片：四支格子葉，一半張著布；原點在轉軸，整組一起轉
    sails: g => make(5, 27, g, B => {
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, P = (u, v) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)], box = (w, h, d, c, u, v, z, e) => { const [X, Y] = P(u, v); B.box(w, h, d, c, X, Y, z, 0, 0, a, e); };
        box(0.13, 2.75, 0.1, 0x6f4a2b, 0, 1.45, 0, 0.018); box(0.06, 1.95, 0.05, 0x8c5f36, 0.66, 1.8, 0, 0.01); for (let j = 0; j < 7; j++) box(0.7, 0.045, 0.05, 0x8c5f36, 0.33, 0.84 + j * 0.32, 0, 0.008); box(0.05, 1.95, 0.05, 0x8c5f36, 0.34, 1.8, 0.01, 0);
        for (let j = 0; j < 3; j++) box(0.57, 0.6, 0.025, j % 2 ? 0xe0a92f : 0xf6efdc, 0.35, 1.18 + j * 0.62, -0.045, 0.012); }
      B.cyl(0.24, 0.2, 0x4b5560, 0, 0, 0.02, Math.PI / 2); B.cone(0.17, 0.26, 0xf0c85a, 0, 0, 0.2, Math.PI / 2, 0, 0, 0.018);
    }),
    // 第 6 關溫室：石頭矮牆、白木框、斜玻璃屋頂（玻璃由 stage6.js 放）、三條木箱菜畦；x＝0 本體、1 熱水管、2 裝菜的木箱
    greenhouse: (g, x) => make(6, 28 + x, g, B => {
      const F = 0xf3ead6, COP = 0xb87333, X0 = 4.55, Z0 = -3.35, Z1 = 0.75, ZM = (Z0 + Z1) / 2, H = 1.75, RH = 2.75, HZ = (Z1 - Z0) / 2;
      if (x === 1) { const pipe = (len, X, Y, Z, ry, rz = Math.PI / 2) => B.cyl(0.11, len, COP, X, Y, Z, 0, ry, rz, 0.018); pipe(9.3, 0, 0.3, 1.12, 0); pipe(3.9, -4.78, 0.3, ZM, Math.PI / 2); pipe(3.9, 4.78, 0.3, ZM, Math.PI / 2); for (const X of [-4.7, -2.3, 2.3, 4.7]) { B.box(0.3, 0.3, 0.3, 0x9a5c25, X, 0.3, 1.12, 0, 0, 0, 0.018); B.box(0.12, 0.2, 0.3, 0x6f675e, X, 0.08, 1.12, 0, 0, 0, 0.012); } B.cyl(0.24, 0.07, 0xc8452f, 2.3, 0.56, 1.12, 0, 0, 0, 0.015); B.cyl(0.05, 0.3, 0x4b5560, 2.3, 0.46, 1.12, 0, 0, 0, 0); pipe(1.5, -4.78, 0.95, 0.6, 0, 0); B.cone(0.17, 0.2, 0x9a5c25, -4.78, 1.78, 0.6, 0, 0, 0, 0.015); return; }
      if (x === 2) { for (const [X, Y, Z, k] of [[2.65, 0.27, 1.95, 0], [3.6, 0.27, 1.9, 1], [3.1, 0.77, 1.95, 2]]) { for (const s of [-1, 1]) for (const y of [-0.12, 0.1]) { B.box(0.84, 0.17, 0.05, WOOD[(k + (y > 0 ? 1 : 0)) % 3], X, Y + y, Z + s * 0.3, 0, 0, 0, 0.014); B.box(0.05, 0.17, 0.6, WOOD[k], X + s * 0.4, Y + y, Z, 0, 0, 0, 0.012); } B.box(0.76, 0.3, 0.52, 0x5d4029, X, Y - 0.02, Z, 0, 0, 0, 0); for (let i = 0; i < 6; i++) B.ball(0.15, 0.14, 0.15, k === 1 ? pick([0xe8503a, 0xd9402c]) : k === 2 ? pick([0xf08a2a, 0xe07a1e]) : pick([0x7fd05a, 0x5fb84a]), X - 0.24 + (i % 3) * 0.24, Y + 0.2, Z - 0.13 + (i > 2 ? 0.26 : 0), 0, i, 0, 0.012); } return; }
      B.box(9.0, 0.08, 4.0, 0x8b7355, 0, 0.03, ZM, 0, 0, 0, 0); for (const [z, w] of [[Z0, 9.1], [Z1, 9.1]]) for (let j = 0; j < 2; j++) for (let t = -w / 2; t < w / 2 - 0.1;) { const q = Math.min(R(0.42, 0.72), w / 2 - t); if (!(z === Z1 && Math.abs(t + q / 2) < 0.62)) B.box(q - 0.04, 0.2, 0.26, pick([0x8f877c, 0x9f978b, 0x7f776d]), t + q / 2, 0.11 + j * 0.2, z, 0, 0, 0, 0.018); t += q; }
      for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let t = Z0 + 0.2; t < Z1 - 0.15;) { const q = Math.min(R(0.42, 0.72), Z1 - 0.1 - t); B.box(0.26, 0.2, q - 0.04, pick([0x8f877c, 0x9f978b, 0x7f776d]), s * X0, 0.11 + j * 0.2, t + q / 2, 0, 0, 0, 0.018); t += q; }
      const n = 6; for (let i = 0; i <= n; i++) { const X = -X0 + i * 2 * X0 / n, end = i === 0 || i === n, w = end ? 0.13 : 0.075; for (const z of [Z0, Z1]) if (end || Math.abs(X) > 0.1 || z === Z0) B.box(w, H - 0.4, w, F, X, 0.4 + (H - 0.4) / 2, z, 0, 0, 0, 0.014); const L = Math.hypot(HZ, RH - H), a = Math.atan2(RH - H, HZ); for (const s of [-1, 1]) B.box(w, w, L, F, X, (H + RH) / 2, ZM + s * HZ / 2, s * a, 0, 0, 0.012); if (end) { B.box(0.1, 0.1, HZ * 2, F, X, H, ZM, 0, 0, 0, 0.014); B.box(0.1, RH - H, 0.1, F, X, (H + RH) / 2, ZM, 0, 0, 0, 0.012); B.box(0.1, H - 0.4, 0.1, F, X, 0.4 + (H - 0.4) / 2, ZM, 0, 0, 0, 0.012); } }
      for (const z of [Z0, Z1]) { B.box(2 * X0 + 0.2, 0.12, 0.12, F, 0, H, z, 0, 0, 0, 0.014); } B.box(2 * X0 + 0.3, 0.16, 0.16, F, 0, RH + 0.03, ZM, 0, 0, 0, 0.018); for (const s of [-1, 1]) { B.ball(0.13, 0.17, 0.13, 0x2f96ac, s * (X0 + 0.12), RH + 0.24, ZM, 0, 0, 0, 0.018); B.box(0.1, H, 0.12, F, s * 0.56, H / 2, Z1, 0, 0, 0, 0.014); B.box(0.5, 1.45, 0.07, 0x2f96ac, s * 0.98, 0.76, Z1 + 0.32, 0, s * 0.5, 0, 0.018); B.box(0.34, 0.6, 0.09, 0xcfeef5, s * 0.98, 1.0, Z1 + 0.32, 0, s * 0.5, 0, 0); }
      for (let j = 0; j < 3; j++) { const z = -2.75 + j * 1.2; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.box(2.08, 0.28, 0.07, WOOD[(i + j) % 3], -3.15 + i * 2.1, 0.16, z + s * 0.42, 0, 0, 0, 0.014); for (const s of [-1, 1]) B.box(0.08, 0.32, 0.9, 0x7a5230, s * 4.2, 0.18, z, 0, 0, 0, 0.014); B.box(8.3, 0.2, 0.78, 0x4a3628, 0, 0.2, z, 0, 0, 0, 0); }
      B.cyl(0.19, 0.34, 0x6f8fa3, 1.35, 0.2, 1.35, 0, 0, 0, 0.018); B.cyl(0.045, 0.4, 0x6f8fa3, 1.62, 0.34, 1.35, 0, 0, -0.9, 0.012);                             // 澆水壺
    }),
    // 溫室的菜：k＝0 剛播種、1 長大、2 成熟（高麗菜、綁著木棍的番茄、紅蘿蔔三畦）
    crops: (g, k) => make(6, 32, g, B => {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const x = -3.7 + c * 0.925, z = -2.75 + r * 1.2 + (c % 2 ? 0.1 : -0.1), a = rnd() * 6, G1 = [0x7fd05a, 0x6cc24b, 0x8fdc68], G2 = [0x4fa83a, 0x5fb84a, 0x459a34];
        if (k === 0) { B.ico(0.17, 0.09, 0.15, 0x3e2f22, x, 0.32, z, 0, a, 0, 0.012); for (const s of [-1, 1]) B.box(0.05, 0.12, 0.03, 0x8fdc68, x + s * 0.035, 0.42, z, 0, 0, -s * 0.6, 0); continue; }
        const q = k === 1 ? 0.66 : 1;
        if (r === 0) { for (let i = 0; i < 5; i++) { const b = a + i * 1.257; B.ico(0.2 * q, 0.07, 0.17 * q, pick(G2), x + Math.sin(b) * 0.2 * q, 0.38, z + Math.cos(b) * 0.2 * q, -0.55, b, 0, 0.014); } B.ball(0.2 * q, 0.19 * q, 0.2 * q, pick(G1), x, 0.4 + 0.08 * q, z, 0, a, 0, 0.016); }
        else if (r === 1) { B.cyl(0.025, 0.95 * q, 0xb58452, x, 0.3 + 0.47 * q, z, 0, 0, 0, 0.008); for (let i = 0; i < 3; i++) B.ico(0.21 * q, 0.16 * q, 0.19 * q, pick(G2), x + (i % 2 ? 0.08 : -0.07) * q, 0.4 + i * 0.24 * q, z + (i % 2 ? -0.05 : 0.05), 0, a + i, 0, 0.014); if (k === 2) for (let i = 0; i < 4; i++) B.ball(0.085, 0.08, 0.085, i % 2 ? 0xe8503a : 0xf0643a, x + Math.sin(a + i * 1.7) * 0.19, 0.44 + i * 0.13, z + 0.12, 0, 0, 0, 0.01); }
        else { for (let i = 0; i < 4; i++) { const b = a + i * 1.57; B.box(0.07, 0.36 * q, 0.03, pick(G1), x + Math.sin(b) * 0.07, 0.34 + 0.17 * q, z + Math.cos(b) * 0.07, 0.4, b, 0, 0.01); } if (k === 2) B.cone(0.11, 0.18, 0xf08a2a, x, 0.33, z, Math.PI, 0, 0, 0.012); } }
    }),
    // 溫泉池：天然石頭圍起來的池子、木平台、竹管流水、木桶毛巾；x＝0 本體、1 竹籬、2 掛著布的木架
    bath: (g, x) => make(6, 33 + x, g, B => {
      const BAM = [0xc9b36a, 0xb9a258, 0xd6c27c];
      if (x === 1) { for (let i = 0; i < 26; i++) { const a = 1.72 + i / 25 * 2.86, r = 2.35; B.cyl(0.075, 1.25 + (i % 3) * 0.06, BAM[i % 3], Math.sin(a) * r, 0.64, Math.cos(a) * r, 0, 0, 0, 0.012); } for (let i = 0; i < 9; i++) { const a = 1.72 + (i + 0.5) / 9 * 2.86; for (const y of [0.4, 1.0]) B.box(0.78, 0.07, 0.07, 0x7a5230, Math.sin(a) * 2.27, y, Math.cos(a) * 2.27, 0, a, 0, 0.012); } return; }
      if (x === 2) { for (const s of [-1, 1]) B.box(0.14, 2.6, 0.14, 0x6b4a2f, s * 1.15, 1.3, -2.05, 0, 0, 0, 0.02); B.box(2.9, 0.14, 0.18, 0x6b4a2f, 0, 2.5, -2.05, 0, 0, 0, 0.02); B.box(2.5, 0.09, 0.1, 0x7a5230, 0, 2.12, -2.05, 0, 0, 0, 0.014); for (let i = 0; i < 4; i++) B.box(0.5, 0.6, 0.04, i % 2 ? 0xf3ead6 : 0x2f96ac, -0.8 + i * 0.53, 1.8, -2.0, 0.05, 0, 0, 0.015); for (const s of [-1, 1]) { B.ball(0.19, 0.24, 0.19, 0xffb45a, s * 1.35, 2.12, -1.95, 0, 0, 0, 0.018); B.cyl(0.1, 0.06, 0x3a2a22, s * 1.35, 2.36, -1.95, 0, 0, 0, 0); } return; }
      B.cyl(1.35, 0.5, 0x5f7f86, 0, 0.3, 0, 0, 0, 0, 0);
      for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + 0.2, f = Math.cos(a) > 0.86, r = 1.46 + R(-0.03, 0.06); B.ico(R(0.33, 0.42), f ? 0.3 : R(0.38, 0.6), R(0.28, 0.36), pick([0x928a7e, 0x7f776d, 0xa39b8e, 0x877f75]), Math.sin(a) * r, 0.34, Math.cos(a) * r, 0, a + R(-0.4, 0.4), R(-0.1, 0.1), 0.03); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; B.ico(0.24, 0.16, 0.2, pick([0xb3ab9d, 0x9f978b]), Math.sin(a) * 1.86, 0.08, Math.cos(a) * 1.86, 0, a * 2, 0, 0.018); }
      for (let i = 0; i < 5; i++) B.box(1.5, 0.1, 0.2, WOOD[i % 3], 0, 0.42 - (i > 2 ? 0.2 : 0), 1.5 + i * 0.22, 0, 0, 0, 0.014); for (const s of [-1, 1]) B.box(0.12, 0.4, 0.12, 0x7a5230, s * 0.66, 0.2, 1.9, 0, 0, 0, 0.014);                                                    // 木平台和踏階
      B.cyl(0.09, 1.25, BAM[0], -1.25, 1.12, -0.95, 1.15, 0.92, 0, 0.016); B.cyl(0.1, 1.15, BAM[1], -1.62, 0.6, -1.25, 0, 0, 0, 0.016); B.cyl(0.05, 0.42, 0xd6f4f7, -0.83, 0.86, -0.62, 0, 0, 0, 0);                                                                             // 竹管流水
      for (const [X, Z] of [[1.15, 1.72], [1.52, 1.45]]) { B.cyl(0.18, 0.24, 0xc98f55, X, 0.14, Z, 0, 0, 0, 0.018); B.cyl(0.19, 0.05, 0x8c5f36, X, 0.16, Z, 0, 0, 0, 0); } B.box(0.42, 0.16, 0.3, 0xf3ead6, -0.42, 0.55, 1.58, 0, 0.2, 0, 0.014); B.box(0.44, 0.05, 0.31, 0x2f96ac, -0.42, 0.55, 1.58, 0, 0.2, 0, 0);
      B.box(0.26, 0.5, 0.26, 0x928a7e, 1.62, 0.3, -1.3, 0, 0.4, 0, 0.02); B.box(0.24, 0.24, 0.24, 0xffc76a, 1.62, 0.66, -1.3, 0, 0.4, 0, 0.015); B.cone(0.33, 0.24, 0x7f776d, 1.62, 0.9, -1.3, 0, 0.4, 0, 0.02);                                                                    // 石燈籠
    }),
  };
})();
