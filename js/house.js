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
  };
})();
