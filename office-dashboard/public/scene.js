/* Ackermann GARAGE — Tokyo Midnight Carbon & Neon Tuning Shop · Pixel Office scene
 * Logical canvas 480×270, imageSmoothing off, scaled crisp via CSS (pixelated).
 * Exposes window.PixelScene = { init, update, focus, positions }.
 */
(() => {
  'use strict';
  const W = 480, H = 270;
  const P = {
    void: '#05060a', carbonA: '#11131b', carbonB: '#0c0e15', carbonHi: '#1a1d28', wallO: '#0b0e1a', wallO2: '#0f1324',
    epoxy: '#0a0d15', epoxy2: '#0d111b', seam: '#080a10', officeA: '#13151d', officeB: '#111219',
    cyan: '#2de2e6', cyanD: '#127b82', crimson: '#ff2e63', crimsonD: '#7a1030', gold: '#ffc94a', goldD: '#a8761c',
    grello: '#d4ff1f', grelloD: '#93c000', grelloG: '#21c45a', white: '#f4f6fb', steel: '#8a93a3', steelD: '#4a5160',
    red: '#e10600', redD: '#8c0400', black: '#08090c', tire: '#121318', glass: '#0e1626', wood: '#2a1f18', woodHi: '#46342a',
    woodD: '#1a130f', leather: '#2a1719', leatherHi: '#47262a', green: '#39ff88', purple: '#9b5cff', amber: '#ffb000',
  };

  // ───────────── 3×5 bitmap pixel font ─────────────
  const G = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
    9: '111101111001110', ':': '000010000010000', '.': '000000000000010', '-': '000000111000000', '/': '001001010100100',
    '+': '000010111010000', ' ': '000000000000000', '%': '101001010100101', '#': '101111101111101', '>': '100010001010100',
    '!': '010010010000010', '·': '000000010000000',
  };
  function text(ctx, str, x, y, color, s = 1, alpha = 1) {
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    let cx = x;
    for (const ch of String(str).toUpperCase()) {
      const g = G[ch] || G[' '];
      for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(cx + (i % 3) * s, y + Math.floor(i / 3) * s, s, s);
      cx += 4 * s;
    }
    ctx.globalAlpha = 1;
  }
  const textW = (str, s = 1) => String(str).length * 4 * s - s;
  function neonText(ctx, str, x, y, color, glow, s = 1, on = 1) {
    if (on > 0.5) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) text(ctx, str, x + dx, y + dy, glow, s, 0.22 * on);
    text(ctx, str, x, y, on > 0.5 ? color : glow, s, on > 0.5 ? 1 : 0.55);
  }

  // ───────────── raster helpers ─────────────
  const R = (ctx, x, y, w, h, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1; };
  function poly(ctx, pts, c, a = 1) {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    ctx.globalAlpha = a; ctx.fillStyle = c;
    for (let y = Math.floor(minY); y < Math.ceil(maxY); y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a1, b1) => a1 - b1);
      for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1); }
    }
    ctx.globalAlpha = 1;
  }
  function disc(ctx, cx, cy, r, c, a = 1) {
    ctx.globalAlpha = a; ctx.fillStyle = c;
    for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); ctx.fillRect(cx - hw, cy + y, hw * 2 + 1, 1); }
    ctx.globalAlpha = 1;
  }
  function ellipse(ctx, cx, cy, rx, ry, c, a = 1) {
    ctx.globalAlpha = a; ctx.fillStyle = c;
    for (let y = -ry; y <= ry; y++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); ctx.fillRect(cx - hw, cy + y, hw * 2, 1); }
    ctx.globalAlpha = 1;
  }
  function wheel(ctx, cx, cy, r, rim, rimD, opts = {}) {
    disc(ctx, cx, cy, r, P.tire);
    disc(ctx, cx, cy, r - 1, '#1b1d24');
    if (opts.stripe) { disc(ctx, cx, cy, r - 2, opts.stripe); disc(ctx, cx, cy, r - 3, '#1b1d24'); }
    const rr = opts.stripe ? r - 4 : r - 3;
    disc(ctx, cx, cy, rr, rim);
    disc(ctx, cx, cy, Math.max(1, rr - 2), rimD);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; for (let d = 1; d < rr; d++) R(ctx, cx + Math.round(Math.cos(a) * d), cy + Math.round(Math.sin(a) * d), 1, 1, rim); }
    R(ctx, cx - 1, cy - 1, 2, 2, opts.hub || P.gold);
    R(ctx, cx - r + 2, cy - r + 3, 1, 2, '#3a3d48');
  }
  // deterministic hash noise (no Math.random)
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ───────────── static background (cached offscreen) ─────────────
  function buildBackground() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    R(g, 0, 0, W, H, P.void);
    // Garage carbon weave wall
    for (let y = 0; y < 78; y += 4) for (let x = 0; x < 262; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      R(g, x, y, 4, 4, alt ? P.carbonA : P.carbonB);
      R(g, x + (alt ? 0 : 2), y + (alt ? 0 : 2), 2, 1, P.carbonHi, 0.55);
    }
    for (let y = 0; y < 78; y++) R(g, 0, y, 262, 1, '#000', (78 - y) / 78 * 0.0 + (y < 10 ? 0.25 - y * 0.02 : 0));
    R(g, 0, 72, 262, 6, '#151925'); R(g, 0, 72, 262, 1, '#232838');
    // Office back wall (midnight navy panels)
    R(g, 268, 0, 212, 78, P.wallO);
    for (let x = 268; x < 480; x += 16) R(g, x, 0, 1, 78, P.wallO2);
    R(g, 268, 72, 212, 6, '#151a2c'); R(g, 268, 72, 212, 1, '#262d47');
    // Tokyo night window
    R(g, 272, 6, 100, 54, '#2a3145');
    for (let y = 8; y < 58; y++) { const k = (y - 8) / 50; R(g, 274, y, 96, 1, k < 0.5 ? '#0a1132' : k < 0.8 ? '#1a1246' : '#3a1450'); }
    disc(g, 286, 17, 4, '#fff3c4'); disc(g, 288, 16, 3, '#0a1132');
    for (let i = 0; i < 18; i++) R(g, 276 + hash(i) * 92, 9 + hash(i + 50) * 20, 1, 1, '#cfd8ff', 0.7);
    let bx = 274;
    let bi = 0;
    while (bx < 370) {
      const bw = 6 + Math.floor(hash(bi + 9) * 10), bh = 10 + Math.floor(hash(bi + 3) * 30);
      const top = 58 - bh, col = bi % 2 ? '#070a18' : '#0b1024';
      R(g, bx, top, Math.min(bw, 370 - bx), bh, col);
      for (let wy = top + 2; wy < 56; wy += 3) for (let wx = bx + 1; wx < Math.min(bx + bw, 369); wx += 2) if (hash(wx * 7 + wy * 13) > 0.62) R(g, wx, wy, 1, 1, hash(wx + wy) > 0.5 ? '#ffd27a' : '#7ff3ff', 0.8);
      bx += bw + 1; bi++;
    }
    // Tokyo Tower silhouette
    poly(g, [[338, 58], [344, 22], [346, 22], [352, 58]], '#c81e3a'); poly(g, [[341, 58], [344.5, 34], [345.5, 34], [349, 58]], '#0a1132');
    R(g, 340, 40, 10, 2, '#f4f6fb'); R(g, 342, 30, 6, 1, '#f4f6fb'); R(g, 344, 16, 2, 6, '#c81e3a');
    R(g, 272, 32, 100, 1, '#2a3145'); R(g, 321, 6, 2, 54, '#2a3145');
    // Trophy shelf
    R(g, 278, 62, 62, 3, P.woodHi); R(g, 278, 65, 62, 1, P.woodD);
    for (const [tx, tall] of [[284, 10], [296, 13], [309, 9], [322, 11]]) {
      R(g, tx, 61 - 3, 6, 3, '#3a3f4f');
      R(g, tx + 2, 61 - tall, 2, tall - 3, P.goldD);
      R(g, tx, 61 - tall - 4, 6, 4, P.gold); R(g, tx - 1, 61 - tall - 3, 1, 2, P.gold); R(g, tx + 6, 61 - tall - 3, 1, 2, P.gold); R(g, tx + 1, 61 - tall - 4, 1, 3, '#fff1b8');
    }
    // Monitor wall frame
    R(g, 380, 8, 94, 54, '#1d2232'); R(g, 382, 10, 90, 50, '#03100b'); R(g, 424, 62, 6, 6, '#1d2232'); R(g, 416, 68, 22, 3, '#252b3d');

    // Floors
    for (let y = 78; y < H; y++) { const k = (y - 78) / (H - 78); R(g, 0, y, 262, 1, y % 2 ? P.epoxy : P.epoxy2); R(g, 0, y, 262, 1, '#1d2a4a', 0.10 * (1 - k)); }
    for (let x = 0; x < 262; x += 32) R(g, x, 78, 1, H - 78, P.seam, 0.7);
    for (let y = 110; y < H; y += 40) R(g, 0, y, 262, 1, P.seam, 0.7);
    for (let y = 78; y < H; y += 8) for (let x = 268; x < 480; x += 8) R(g, x, y, 8, 8, ((x + y) / 8) % 2 ? P.officeA : P.officeB);
    // Lift bay marking + pit box
    for (let x = 8; x < 152; x += 6) { R(g, x, 156, 3, 2, '#e8c000', 0.8); R(g, x + 3, 156, 3, 2, '#111', 0.8); }
    R(g, 10, 196, 178, 1, '#d8dde6', 0.55); R(g, 10, 252, 178, 1, '#d8dde6', 0.55); R(g, 10, 196, 1, 57, '#d8dde6', 0.55); R(g, 187, 196, 1, 57, '#d8dde6', 0.55);
    text(g, 'PIT 01', 150, 244, '#d8dde6', 1, 0.5);
    text(g, 'BAY A', 12, 160, '#e8c000', 1, 0.55);

    // Wall rack: wheels + carbon spoilers
    R(g, 160, 6, 98, 58, '#0b0c11'); R(g, 160, 6, 98, 1, '#2b2f3d'); R(g, 160, 63, 98, 1, '#2b2f3d');
    R(g, 162, 22, 94, 2, '#3a3f4f'); R(g, 162, 40, 94, 2, '#3a3f4f');
    const rims = [[P.gold, P.goldD], ['#c9d1dc', '#6e7685'], [P.gold, P.goldD], ['#c9d1dc', '#6e7685'], [P.gold, P.goldD], ['#2b2f3d', '#15171d']];
    for (let i = 0; i < 6; i++) { const cx = 176 + (i % 3) * 32, cy = i < 3 ? 15 : 33; wheel(g, cx, cy, 8, rims[i][0], rims[i][1], { hub: i === 5 ? P.crimson : P.white }); }
    for (const [wy, wc] of [[48, '#1a1c24'], [56, '#16181f']]) { poly(g, [[166, wy + 4], [172, wy], [248, wy], [252, wy + 4]], wc); R(g, 172, wy, 76, 1, '#3d4252'); R(g, 166, wy + 4, 2, 4, '#2b2f3d'); R(g, 250, wy + 4, 2, 4, '#2b2f3d'); }
    text(g, 'AERO', 236, 9, P.cyan, 1, 0.6);

    // Neon sign backplate
    R(g, 6, 5, 140, 21, '#07080c'); R(g, 6, 5, 140, 1, '#1c2030'); R(g, 6, 25, 140, 1, '#1c2030');
    text(g, 'TOKYO MIDNIGHT TUNING · EST 2026', 12, 31, P.cyan, 1, 0.55);

    // 2-post lift
    for (const px of [18, 138]) { R(g, px, 34, 7, 118, '#b0182a'); R(g, px, 34, 2, 118, '#d8344a'); R(g, px + 5, 34, 2, 118, '#7a0f1d'); R(g, px - 2, 30, 11, 5, P.steel); R(g, px - 3, 150, 13, 4, P.steelD); }
    R(g, 18, 30, 127, 3, '#5a6170');
    ellipse(g, 82, 152, 64, 4, '#000', 0.45);
    R(g, 25, 110, 30, 3, P.steelD); R(g, 108, 110, 30, 3, P.steelD); R(g, 25, 110, 30, 1, P.steel); R(g, 108, 110, 30, 1, P.steel);
    drawPorsche(g, 26, 82);
    // Tool chest + nitrogen
    R(g, 152, 116, 26, 36, '#b3122a'); R(g, 152, 116, 26, 2, '#e0364d'); for (let y = 122; y < 150; y += 6) { R(g, 153, y, 24, 1, '#6d0b19'); R(g, 161, y + 2, 8, 1, '#c9d1dc'); }
    R(g, 154, 110, 14, 6, '#1d2232'); R(g, 155, 111, 12, 4, '#0f3b4a');
    R(g, 182, 104, 9, 48, '#178fa0'); R(g, 183, 104, 2, 48, '#4fd6e6'); R(g, 189, 104, 2, 48, '#0d5a66'); R(g, 184, 98, 5, 6, P.steel); R(g, 182, 120, 9, 7, '#e8eef6'); text(g, 'N2', 183, 121, '#0d5a66');
    R(g, 196, 120, 3, 32, P.steelD); R(g, 194, 118, 7, 3, P.steel); // air line pole
    // Tire stack
    for (let i = 0; i < 3; i++) { const ty = 238 - i * 9; R(g, 198, ty, 22, 8, P.tire); R(g, 198, ty + 3, 22, 1, i === 1 ? P.amber : P.red); R(g, 199, ty, 20, 1, '#2a2c34'); }
    drawF1(g, 22, 196);
    // Reflection of F1 car on epoxy
    g.save(); g.globalAlpha = 0.16; g.translate(0, 238 * 2); g.scale(1, -1); g.drawImage(c, 18, 196, 172, 42, 18, 196, 172, 42); g.restore();
    for (let y = 238; y < 270; y += 2) R(g, 18, y, 172, 1, P.epoxy, 0.35);

    // Glass partition
    R(g, 262, 0, 6, H, '#9fefff', 0.08); R(g, 262, 0, 1, H, '#2c3550'); R(g, 267, 0, 1, H, '#2c3550');
    R(g, 262, 78, 6, 2, '#2c3550'); R(g, 262, 200, 6, 2, '#2c3550');
    for (let i = 0; i < 6; i++) { const yy = 20 + i * 44; for (let k = 0; k < 10; k++) R(g, 263 + (k % 4), yy + k, 1, 1, '#cfffff', 0.25); }

    // ── Office furniture ──
    // Desk 1 — คุณ Acker
    desk(g, 282, 96, 54);
    monitor(g, 287, 83, 19, 12); monitor(g, 310, 83, 19, 12);
    R(g, 331, 86, 1, 10, P.goldD); R(g, 328, 84, 6, 3, P.gold); R(g, 330, 96, 4, 1, P.goldD); // lamp
    R(g, 300, 98, 16, 3, '#1b1e28'); // keyboard
    chair(g, 303, 116);
    // Desk 2 — Strategist
    desk(g, 344, 96, 54);
    monitor(g, 349, 83, 19, 12); monitor(g, 372, 83, 19, 12);
    R(g, 362, 98, 16, 3, '#1b1e28'); R(g, 390, 95, 5, 5, '#e8eef6'); R(g, 391, 96, 3, 1, P.purple);
    chair(g, 365, 116);
    // Kanban easel
    R(g, 404, 82, 72, 48, '#d7dce6'); R(g, 405, 83, 70, 46, '#f1f3f8'); R(g, 406, 130, 2, 10, P.steelD); R(g, 472, 130, 2, 10, P.steelD);
    text(g, 'DEC 31D PLAN', 408, 85, '#2a2f3d');
    // Desk 3 — Editor rig (wide)
    desk(g, 282, 152, 84);
    monitor(g, 285, 138, 22, 13); monitor(g, 309, 135, 30, 16); monitor(g, 341, 138, 22, 13);
    R(g, 312, 154, 20, 3, '#1b1e28'); R(g, 334, 154, 6, 4, '#1b1e28');
    chair(g, 317, 172);
    // GPU tower
    R(g, 368, 138, 16, 36, '#0b0d12'); R(g, 368, 138, 16, 1, '#2b2f3d'); R(g, 370, 140, 12, 32, '#0f1420');
    text(g, 'RTX', 370, 166, '#6e7685');
    // Monitor bot charging pad
    ellipse(g, 446, 146, 9, 2, P.cyanD, 0.9); ellipse(g, 446, 146, 6, 1, P.cyan, 0.8);
    // Lounge rug, sofa, espresso, plant
    R(g, 384, 196, 94, 68, '#1d0d14'); R(g, 386, 198, 90, 64, '#2a1019'); for (let x = 388; x < 474; x += 6) { R(g, x, 199, 3, 1, P.crimsonD); R(g, x + 2, 260, 3, 1, P.crimsonD); }
    R(g, 396, 210, 60, 12, P.leather); R(g, 396, 210, 60, 2, P.leatherHi); for (let x = 400; x < 454; x += 6) R(g, x, 214, 1, 6, '#1a0d0f');
    R(g, 396, 222, 60, 12, '#341c20'); R(g, 396, 222, 60, 1, P.leatherHi); R(g, 415, 222, 1, 12, '#1a0d0f'); R(g, 436, 222, 1, 12, '#1a0d0f');
    R(g, 392, 212, 5, 22, P.leatherHi); R(g, 455, 212, 5, 22, P.leatherHi); R(g, 396, 233, 60, 2, P.crimson, 0.6);
    R(g, 398, 235, 3, 3, '#111'); R(g, 451, 235, 3, 3, '#111');
    R(g, 452, 186, 24, 26, '#1c1f2a'); R(g, 452, 186, 24, 2, '#2c3142');
    R(g, 456, 174, 14, 13, '#9aa3b5'); R(g, 456, 174, 14, 2, '#cfd6e4'); R(g, 458, 177, 10, 4, '#2a2f3d'); R(g, 461, 183, 4, 3, '#3a2a1c');
    R(g, 388, 238, 10, 10, '#5a3a24'); R(g, 388, 238, 10, 2, '#7a5034');
    for (const [lx, ly, lw] of [[386, 230, 6], [392, 226, 6], [389, 222, 5], [395, 232, 5], [384, 234, 4]]) R(g, lx, ly, lw, 3, lx % 2 ? '#1f8a3e' : '#2fbf57');
    // Ceiling light cones (garage)
    for (const [lx, col] of [[70, '#9fefff'], [210, '#ffd6e4']]) poly(g, [[lx - 4, 0], [lx + 4, 0], [lx + 40, 160], [lx - 40, 160]], col, 0.035);
    R(g, 66, 0, 8, 2, '#e8f6ff'); R(g, 206, 0, 8, 2, '#ffe8f0');
    return c;
  }
  function desk(g, x, y, w) { R(g, x, y, w, 12, P.wood); R(g, x, y, w, 1, P.woodHi); R(g, x, y + 12, w, 8, P.woodD); R(g, x + 2, y + 20, 3, 4, '#111'); R(g, x + w - 5, y + 20, 3, 4, '#111'); }
  function monitor(g, x, y, w, h) { R(g, x - 1, y - 1, w + 2, h + 2, '#20242f'); R(g, x, y, w, h, '#05070c'); R(g, x + (w >> 1) - 1, y + h + 1, 3, 2, '#20242f'); R(g, x + (w >> 1) - 3, y + h + 3, 7, 1, '#2b2f3d'); }
  function chair(g, x, y) { R(g, x, y, 12, 3, '#1b1e2a'); R(g, x + 5, y + 3, 2, 4, '#2b2f3d'); R(g, x + 1, y + 7, 10, 1, '#2b2f3d'); }

  function drawPorsche(g, x, y) {
    // x,y top-left of a ~110×28 side profile facing right (Manthey Grello GT3 R)
    const Y = (v) => y + v, X = (v) => x + v;
    poly(g, [[X(2), Y(24)], [X(2), Y(14)], [X(10), Y(12)], [X(22), Y(10)], [X(36), Y(3)], [X(70), Y(2)], [X(82), Y(10)], [X(100), Y(14)], [X(110), Y(18)], [X(110), Y(24)]], P.grello);
    poly(g, [[X(38), Y(5)], [X(68), Y(4)], [X(78), Y(11)], [X(26), Y(11)]], '#0c1018');
    R(g, X(52), Y(5), 1, 6, P.grello); R(g, X(40), Y(6), 8, 1, '#3a4a5a');
    poly(g, [[X(2), Y(17)], [X(110), Y(19)], [X(110), Y(21)], [X(2), Y(20)]], P.grelloG);
    R(g, X(2), Y(22), 108, 2, '#11141a');
    R(g, X(14), Y(13), 96, 1, '#efff7a');
    disc(g, X(54), Y(16), 4, P.white); text(g, '911', X(49), Y(14), '#111', 1);
    for (const wx of [22, 90]) { disc(g, X(wx), Y(24), 11, '#0a0b10'); }
    R(g, X(0), Y(24), 112, 2, P.grello, 0); // spacer
    wheel(g, X(22), Y(24), 9, P.gold, P.goldD, { hub: P.crimson });
    wheel(g, X(90), Y(24), 9, P.gold, P.goldD, { hub: P.crimson });
    R(g, X(1), Y(14), 2, 3, P.crimson); R(g, X(107), Y(15), 3, 2, '#fff7c0');
    R(g, X(0), Y(-3), 22, 2, '#111318'); R(g, X(0), Y(-3), 2, 6, '#111318'); R(g, X(9), Y(-1), 2, 12, '#111318');
    R(g, X(96), Y(20), 14, 2, '#111318');
    text(g, 'ACKERMANN', X(62), Y(17), '#0c1018', 1, 0.0);
  }
  function drawF1(g, x, y) {
    const X = (v) => x + v, Y = (v) => y + v;
    R(g, X(8), Y(36), 140, 4, '#15161a');
    poly(g, [[X(16), Y(36)], [X(16), Y(22)], [X(46), Y(18)], [X(72), Y(14)], [X(84), Y(9)], [X(96), Y(9)], [X(102), Y(16)], [X(128), Y(24)], [X(150), Y(31)], [X(152), Y(36)]], P.red);
    poly(g, [[X(48), Y(18)], [X(60), Y(2)], [X(72), Y(2)], [X(76), Y(14)]], P.red);
    R(g, X(60), Y(2), 12, 2, '#111318');
    poly(g, [[X(16), Y(30)], [X(152), Y(33)], [X(152), Y(36)], [X(16), Y(36)]], '#1a1b20');
    R(g, X(30), Y(24), 60, 1, P.white, 0.8);
    R(g, X(86), Y(6), 6, 5, P.amber); R(g, X(87), Y(7), 4, 2, '#111318');
    R(g, X(80), Y(4), 18, 1, '#3a3d48'); R(g, X(80), Y(4), 1, 7, '#3a3d48'); R(g, X(97), Y(4), 1, 7, '#3a3d48');
    R(g, X(2), Y(0), 18, 3, '#111318'); R(g, X(2), Y(5), 16, 2, P.redD); R(g, X(2), Y(0), 2, 26, '#111318'); R(g, X(16), Y(3), 2, 19, '#111318');
    R(g, X(138), Y(36), 26, 2, '#111318'); R(g, X(160), Y(31), 3, 7, P.red);
    wheel(g, X(32), Y(30), 11, '#2b2f3d', '#15171d', { stripe: P.red, hub: P.gold });
    wheel(g, X(130), Y(32), 9, '#2b2f3d', '#15171d', { stripe: P.red, hub: P.gold });
    ellipse(g, X(84), Y(41), 78, 2, '#000', 0.5);
  }

  // ───────────── characters ─────────────
  const T_FRONT = ['...hhhh...', '..hhhhhh..', '..hhhhhh..', '..hssssh..', '..sesses..', '..ssssss..', '...ssss...', '..ttaatt..', '.tttaattt.', '.tttaattt.', '.s.tttt.s.', '...pppp...', '...pppp...', '...p..p...', '...p..p...', '..bb..bb..'];
  const T_BACK = ['...hhhh...', '..hhhhhh..', '..hhhhhh..', '..hhhhhh..', '..hhhhhh..', '..shhhhs..', '...ssss...', '..tttttt..', '.tttttttt.', '.tttttttt.', '.s.tttt.s.', '...pppp...', '...pppp...', '...p..p...', '...p..p...', '..bb..bb..'];
  const T_SIDE = ['...hhhh...', '..hhhhhh..', '..hhhhhhh.', '..hhssss..', '..hhsses..', '..hsssss..', '...ssss...', '...tttt...', '...ttatt..', '...ttatt..', '...tsst...', '...pppp...', '...pppp...', '...p..p...', '...p..p...', '...bb.bb..'];
  const LEGS_B = { front: ['...pp.p...', '..p....p..', '.bb....bb.'], side: ['....pp....', '...p..p...', '..bb..bb..'] };
  const T_BOT = ['....a.....', '....r.....', '..wwwwww..', '.wvvvvvvw.', '.wvvvvvvw.', '..wwwwww..', '...dddd...', '.wwddddww.', '.w.dddd.w.', '...dddd...', '..tt..tt..', '..tt..tt..'];

  const CHAR_DEF = {
    acker: { pal: { h: '#17110d', s: '#e9b48e', e: '#1a1410', t: '#1f2a44', a: P.gold, p: '#14161f', b: '#0a0a0c' }, accent: P.gold, label: 'ACKER' },
    strategist: { pal: { h: '#3b2617', s: '#d9a07a', e: '#1a1410', t: '#3b2a5c', a: P.purple, p: '#2a2f3d', b: '#0a0a0c' }, accent: P.purple, label: 'STRAT' },
    editor: { pal: { h: '#0f0f12', s: '#c98d66', e: '#1a1410', t: '#c8102e', a: P.white, p: '#14161f', b: '#f4f6fb' }, accent: P.crimson, label: 'EDIT' },
    monitor: { pal: { a: '#9aa3b5', r: P.crimson, w: '#d8dee9', v: P.cyan, d: '#8a93a3', t: '#3a3f4f' }, accent: P.cyan, label: 'BOT', bot: true },
  };
  const DESK = { acker: { x: 309, y: 128 }, strategist: { x: 371, y: 128 }, editor: { x: 323, y: 184 }, monitor: { x: 446, y: 145 } };
  const LOUNGE = { acker: { x: 408, y: 232 }, strategist: { x: 426, y: 232 }, editor: { x: 444, y: 232 }, monitor: { x: 466, y: 252 } };
  const COFFEE = { x: 463, y: 216 };
  const AISLE_X = 392;

  function drawSprite(g, tpl, pal, x, y, flip, legsAlt, opts = {}) {
    const rows = tpl.slice();
    if (legsAlt) { const alt = opts.side ? LEGS_B.side : LEGS_B.front; rows[13] = alt[0]; rows[14] = alt[1]; rows[15] = alt[2]; }
    const maxRow = opts.seated ? 11 : rows.length;
    for (let r = 0; r < maxRow; r++) {
      const row = rows[r];
      for (let i = 0; i < row.length; i++) {
        const ch = row[flip ? row.length - 1 - i : i];
        if (ch === '.' || !pal[ch]) continue;
        g.fillStyle = pal[ch]; g.fillRect(x + i, y + r, 1, 1);
      }
    }
  }

  function drawCharacter(g, a, t) {
    const def = CHAR_DEF[a.id];
    const x0 = Math.round(a.x) - 5, footY = Math.round(a.y);
    const moving = a.moving;
    const step = moving ? Math.floor(t * 8) % 2 === 1 : false;
    const seated = !moving && a.pose === 'desk' && a.id !== 'monitor';
    const sofa = !moving && a.pose === 'lounge' && a.id !== 'monitor';
    ellipse(g, Math.round(a.x), footY, 5, 1, '#000', 0.45);
    if (def.bot) {
      const bob = Math.round(Math.sin(t * 3 + 1) * 1.2);
      const top = footY - 14 + bob;
      drawSprite(g, T_BOT, def.pal, x0, top, a.dir === 'left', false);
      const scan = Math.floor((t * 6) % 6);
      R(g, x0 + 2 + scan, top + 3, 1, 2, '#ffffff');
      if (Math.floor(t * 2) % 2) R(g, x0 + 4, top + 1, 1, 1, '#ff8aa8');
      // radar ping
      const ph = (t % 2.4) / 2.4;
      if (a.state !== 'idle') { g.globalAlpha = 0.35 * (1 - ph); g.strokeStyle = P.cyan; g.lineWidth = 1; g.beginPath(); g.arc(x0 + 5, top + 4, 3 + ph * 12, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      return;
    }
    let tpl = T_FRONT, flip = false, side = false;
    if (moving) { if (a.dir === 'up') tpl = T_BACK; else if (a.dir === 'left' || a.dir === 'right') { tpl = T_SIDE; side = true; flip = a.dir === 'left'; } }
    else if (seated) tpl = T_BACK;
    const top = footY - 16 + (seated ? 3 : 0) + (sofa ? 2 : 0) + (moving && step ? -1 : 0);
    drawSprite(g, tpl, def.pal, x0, top, flip, step, { side, seated: seated || sofa });
    if (sofa) { R(g, x0 + 2, top + 11, 6, 2, def.pal.p); R(g, x0 + 1, top + 13, 2, 1, def.pal.b); R(g, x0 + 7, top + 13, 2, 1, def.pal.b); }
    // seated typing arms
    if (seated) {
      const k = a.state === 'rendering' ? Math.floor(t * 14) % 2 : a.state === 'idle' ? 0 : Math.floor(t * 7) % 2;
      R(g, x0 + (k ? 1 : 2), top + 9, 1, 2, def.pal.s); R(g, x0 + (k ? 7 : 8), top + 9, 1, 2, def.pal.s);
    }
    // accessories
    const back = tpl === T_BACK;
    if (a.id === 'acker') { R(g, x0 + 2, top + 1, 6, 1, '#2b2f3d'); R(g, x0 + (flip ? 7 : 2), top + 3, 1, 2, '#2b2f3d'); if (!back) R(g, x0 + (flip ? 6 : 3), top + 5, 2, 1, '#2b2f3d'); R(g, x0 + 4, top + 7, 2, 1, P.gold); }
    if (a.id === 'strategist') {
      R(g, x0 + 2, top, 6, 2, P.cyan); R(g, x0 + (flip ? 1 : 6), top + 1, 3, 1, P.cyanD);
      if (!back && !side) { R(g, x0 + 2, top + 4, 6, 1, '#11131a'); R(g, x0 + 3, top + 4, 1, 1, '#9fefff'); R(g, x0 + 6, top + 4, 1, 1, '#9fefff'); }
      if (side) R(g, x0 + (flip ? 2 : 5), top + 4, 3, 1, '#11131a');
      if (!seated && !sofa && !back) { R(g, x0 + (flip ? 0 : 7), top + 8, 4, 5, '#7a5034'); R(g, x0 + (flip ? 1 : 8), top + 9, 2, 3, '#f1f3f8'); }
    }
    if (a.id === 'editor') {
      R(g, x0 + 1, top + 3, 2, 3, '#111318'); R(g, x0 + 7, top + 3, 2, 3, '#111318'); R(g, x0 + 2, top, 6, 1, '#111318');
      R(g, x0 + (Math.floor(t * 3) % 2 ? 1 : 8), top + 4, 1, 1, P.cyan);
      if (back) { R(g, x0 + 3, top + 7, 4, 2, '#a00d25'); }
      R(g, x0 + 4, top + 8, 1, 3, P.white, back ? 0 : 0.8);
    }
  }

  // ───────────── state & movement ─────────────
  let canvas, ctx, bg, overlay, data = null, focusId = null, clickCb = null, frameCb = null;
  const agents = {};
  const SPEED = 26; // logical px / s
  const t0 = performance.now();

  function targetFor(a) {
    if (a.station === 'lounge') {
      // idle agents occasionally walk to the espresso machine (deterministic schedule)
      const tt = (performance.now() - t0) / 1000;
      const idx = { acker: 0, strategist: 1, editor: 2, monitor: 3 }[a.id];
      const cyc = (tt + idx * 11) % 44;
      if (a.state === 'idle' && a.id !== 'monitor' && cyc < 8) return { ...COFFEE, pose: 'stand' };
      return { ...LOUNGE[a.id], pose: 'lounge' };
    }
    return { ...DESK[a.id], pose: 'desk' };
  }
  const rowOf = (p) => (p.y <= 150 ? 133 : p.y <= 196 ? 192 : 204);
  function pathTo(from, to) {
    const pts = [];
    const r1 = rowOf(from), r2 = rowOf(to);
    if (Math.abs(from.x - to.x) < 2 && r1 === r2) return [{ x: to.x, y: to.y }];
    pts.push({ x: from.x, y: r1 });
    if (r1 !== r2) { pts.push({ x: AISLE_X, y: r1 }); pts.push({ x: AISLE_X, y: r2 }); }
    pts.push({ x: to.x, y: r2 }); pts.push({ x: to.x, y: to.y });
    return pts;
  }
  function syncAgents(list) {
    for (const s of list || []) {
      let a = agents[s.id];
      if (!a) {
        const tg = targetFor(s);
        a = agents[s.id] = { id: s.id, x: tg.x, y: tg.y, path: [], dir: 'down', moving: false, pose: tg.pose, goal: null };
      }
      Object.assign(a, { state: s.state, station: s.station, name: s.name, task: s.currentTask });
    }
  }
  function stepAgents(dt) {
    for (const a of Object.values(agents)) {
      const tg = targetFor(a);
      const key = `${tg.x},${tg.y}`;
      if (a.goal !== key) { a.goal = key; a.path = pathTo({ x: a.x, y: a.y }, tg); a.targetPose = tg.pose; }
      if (a.path.length) {
        const n = a.path[0];
        const dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy);
        const mv = SPEED * dt;
        if (d <= mv) { a.x = n.x; a.y = n.y; a.path.shift(); }
        else { a.x += (dx / d) * mv; a.y += (dy / d) * mv; }
        a.moving = true;
        a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      } else { a.moving = false; a.pose = a.targetPose || a.pose; a.dir = 'down'; }
    }
  }

  // ───────────── dynamic layers ─────────────
  function drawDynamic(g, t) {
    const st = data || {};
    const agentsById = Object.fromEntries((st.agents || []).map((a) => [a.id, a]));
    const editorState = agentsById.editor?.state || 'idle';
    const rendering = editorState === 'rendering';
    // Neon sign with rare flicker
    const fl = hash(Math.floor(t * 12)) > 0.985 ? 0 : 1;
    neonText(g, 'ACKERMANN', 12, 9, '#ffe0ea', P.crimson, 2, fl);
    neonText(g, 'GARAGE', 88, 9, '#e9ffff', P.cyan, 2, 1);
    const wall = 0.5 + 0.5 * Math.sin(t * 1.4);
    R(g, 0, 71, 262, 1, P.cyan, 0.35 + wall * 0.35);
    R(g, 268, 71, 212, 1, P.crimson, 0.25 + wall * 0.25);
    // Floor neon shimmer (garage epoxy)
    for (let y = 80; y < H; y += 1) {
      const cx = ((t * 34) % 520) - 120 + (y - 80) * 0.55;
      R(g, cx, y, 16, 1, P.cyan, 0.045);
      R(g, cx + 22, y, 5, 1, '#ffffff', 0.035);
    }
    for (let y = 160; y < 190; y++) R(g, 12, y, 128, 1, P.crimson, 0.02 * (1 - (y - 160) / 30) * (0.6 + wall * 0.4));
    // Welding glint under the Porsche (every ~3.6s)
    const wcy = t % 3.6;
    if (wcy < 0.7) {
      const sx = 92, sy = 112;
      R(g, sx - 1, sy - 1, 3, 3, '#fff', 0.9 - wcy);
      for (let i = 0; i < 8; i++) {
        const ang = Math.PI * (0.15 + hash(i + Math.floor(t / 3.6) * 9) * 0.7), sp = 18 + hash(i * 3) * 22, tt = wcy;
        const px = sx + Math.cos(ang) * sp * tt * (i % 2 ? 1 : -1), py = sy + Math.sin(ang) * sp * tt + 30 * tt * tt;
        R(g, px, py, 1, 1, i % 3 ? P.amber : '#fff', 1 - wcy / 0.7);
      }
    }
    // F1 exhaust heat shimmer
    for (let i = 0; i < 5; i++) { const ph = (t * 1.2 + i * 0.2) % 1; R(g, 34 - ph * 16, 220 - i * 2 - ph * 6, 2, 1, '#9fb3c8', 0.25 * (1 - ph)); }
    // Tool-chest laptop flicker
    R(g, 156, 112, 8 * (0.5 + 0.5 * Math.sin(t * 2)), 1, P.cyan, 0.8);

    // Monitor wall screen
    const cdE = st.countdownToEdit1930?.label || '--:--:--', cdP = st.countdownToPublish1830?.label || '--:--:--';
    text(g, 'AUTO-EDIT 19:30', 386, 14, P.green, 1, 0.95);
    text(g, 'IN ' + cdE, 386, 21, '#c6ffd9', 1);
    text(g, 'PRIME 18:30', 386, 31, P.amber, 1, 0.95);
    text(g, 'IN ' + cdP, 386, 38, '#ffe3a6', 1);
    const pub = st.calendar?.publishedCount ?? 0, tot = st.calendar?.total || 31;
    R(g, 386, 49, 60, 4, '#0b2a1c'); R(g, 386, 49, Math.round(60 * pub / tot), 4, P.green);
    text(g, `${pub}/${tot}`, 450, 48, P.green);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    R(g, 463, 14, 4, 4, P.green, 0.4 + pulse * 0.6); R(g, 462, 13, 6, 6, P.green, 0.15 * pulse);
    for (let y = 10; y < 60; y += 2) R(g, 382, y, 90, 1, '#000', 0.18);

    // Acker monitors: queue strip + platform status
    const items = st.calendar?.items || [];
    const col = { published: P.gold, ready_for_review: P.cyan, producing: P.crimson, scripted: P.purple, approved: P.green, calendar_approved: '#3b4256', planned: '#2a2f3d', scheduled: P.amber };
    for (let i = 0; i < Math.min(items.length, 31); i++) R(g, 288 + (i % 8) * 2 + (i % 8 > 3 ? 1 : 0), 85 + Math.floor(i / 8) * 2, 1, 1, col[items[i].status] || '#2a2f3d');
    text(g, 'Q', 300, 89, P.gold, 1, 0.6);
    R(g, 312, 85, 6, 4, '#ff0033'); R(g, 314, 86, 2, 2, '#fff');
    R(g, 320, 85, 6, 4, '#111'); R(g, 321, 86, 2, 2, '#25f4ee'); R(g, 323, 86, 2, 2, '#fe2c55');
    R(g, 312, 91, Math.round(14 * pub / tot) + 1, 1, P.green);
    // Strategist monitors: scrolling script lines + calendar
    for (let i = 0; i < 5; i++) { const w = 4 + Math.floor(hash(i + Math.floor(t * 1.5)) * 12); R(g, 351, 85 + i * 2, w, 1, i === 0 ? P.purple : '#7d86a8', 0.85); }
    for (let i = 0; i < 12; i++) R(g, 374 + (i % 6) * 3, 85 + Math.floor(i / 6) * 4, 2, 3, i < 7 ? P.purple : '#3b4256');
    // Kanban 31 cells (real statuses)
    const tomorrow = st.calendar?.tomorrow;
    for (let i = 0; i < 31; i++) {
      const it = items[i]; const cx = 408 + (i % 8) * 8, cy = 93 + Math.floor(i / 8) * 9;
      let c = it ? col[it.status] || '#cfd4de' : '#e3e6ee';
      R(g, cx, cy, 7, 7, '#c3c8d4');
      if (it && it.status === 'producing') R(g, cx, cy, 7, 7, P.crimson, 0.5 + 0.5 * Math.sin(t * 6)); else R(g, cx + 1, cy + 1, 5, 5, c);
      if (it && it.publishDate === tomorrow && Math.floor(t * 2) % 2) { R(g, cx - 1, cy - 1, 9, 1, '#111'); R(g, cx - 1, cy + 7, 9, 1, '#111'); R(g, cx - 1, cy - 1, 1, 9, '#111'); R(g, cx + 7, cy - 1, 1, 9, '#111'); }
    }
    // Editor triple monitors
    if (rendering || editorState === 'working') {
      for (let i = 0; i < 20; i++) { const h = 1 + Math.round(Math.abs(Math.sin(t * 6 + i * 0.7)) * 9 * (0.4 + hash(i) * 0.6)); R(g, 286 + i, 145 - Math.floor(h / 2), 1, h, i % 2 ? P.cyan : '#7ff3ff', 0.85); }
      for (let y = 136; y < 144; y++) R(g, 310, y, 28, 1, y < 140 ? '#1a1246' : '#3a1450');
      const carX = 310 + ((t * 18) % 34) - 6; R(g, carX, 141, 6, 2, P.grello); R(g, carX + 1, 140, 3, 1, P.grello);
      const tracks = [[P.crimson, 0], [P.cyan, 3], [P.gold, 6]];
      for (const [c2, oy] of tracks) for (let k = 0; k < 4; k++) R(g, 311 + k * 7, 145 + Math.floor(oy / 3) * 2, 5, 1, c2, 0.85);
      const ph = 311 + ((t * 10) % 26); R(g, ph, 144, 1, 7, '#fff');
      if (rendering) { const pr = (t * 0.07) % 1; R(g, 342, 140, 20, 2, '#2a1018'); R(g, 342, 140, Math.round(20 * pr), 2, P.crimson); text(g, Math.floor(pr * 100) + '%', 343, 144, '#ffd0dc'); }
      else { for (let i = 0; i < 18; i++) R(g, 342 + i, 148 - Math.round(3 + Math.sin(t * 2 + i * 0.6) * 3), 1, 1, P.green); }
    } else {
      text(g, 'ZZ', 292, 142, '#2b3550'); text(g, 'ACK', 318, 140, '#2b3550'); text(g, 'GPU', 346, 142, '#2b3550');
    }
    // GPU tower RGB + fans
    const hot = rendering ? 1 : editorState === 'working' ? 0.6 : 0.25;
    const hue = (Math.sin(t * (rendering ? 3 : 1)) + 1) / 2;
    const bar = hue > 0.5 ? P.crimson : P.cyan;
    R(g, 370, 140, 1, 32, bar, 0.5 + hot * 0.5); R(g, 381, 140, 1, 32, hue > 0.5 ? P.cyan : P.crimson, 0.5 + hot * 0.5);
    const spin = Math.floor(t * (rendering ? 20 : editorState === 'working' ? 10 : 3)) % 4;
    for (let f = 0; f < 3; f++) {
      const fx = 376, fy = 144 + f * 8;
      R(g, fx - 3, fy - 3, 7, 7, '#151b28');
      const pts = [[[0, -2], [0, 2], [-2, 0], [2, 0]], [[-2, -2], [2, 2], [-2, 2], [2, -2]]][spin % 2];
      for (const [dx, dy] of pts) R(g, fx + dx, fy + dy, 1, 1, bar, 0.6 + hot * 0.4);
      R(g, fx, fy, 1, 1, '#fff');
    }
    if (rendering) R(g, 366, 136, 20, 40, P.crimson, 0.06 + 0.04 * Math.sin(t * 8));
    // Espresso glow & steam
    R(g, 458, 178, 2, 1, P.amber, 0.6 + 0.4 * Math.sin(t * 3)); R(g, 466, 178, 2, 1, P.cyan, 0.9);
    for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + i * 0.25) % 1; R(g, 462 + Math.round(Math.sin(ph * 6 + i) * 1.5), 182 - ph * 14, 1, 1, '#dfe6f2', 0.5 * (1 - ph)); }
    // Lamp pools
    ellipse(g, 330, 97, 10, 3, P.gold, 0.08);
  }

  function buildOverlay() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    return c;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    stepAgents(dt);
    ctx.drawImage(bg, 0, 0);
    drawDynamic(ctx, t);
    const list = Object.values(agents).sort((a, b) => a.y - b.y);
    for (const a of list) {
      if (focusId === a.id) { const pr = 0.5 + 0.5 * Math.sin(t * 5); ellipse(ctx, Math.round(a.x), Math.round(a.y), 8, 2, CHAR_DEF[a.id].accent, 0.35 + 0.35 * pr); }
      drawCharacter(ctx, a, t);
    }
    // sofa front arm overlap for lounge sitters
    ctx.drawImage(overlay, 0, 0);
    if (frameCb) frameCb(positions());
    requestAnimationFrame(frame);
  }
  function positions() {
    return Object.values(agents).map((a) => ({ id: a.id, x: a.x, y: a.y - (CHAR_DEF[a.id].bot ? 16 : a.pose === 'desk' && !a.moving ? 14 : 18), moving: a.moving }));
  }

  window.PixelScene = {
    init(cv, { onClickAgent, onFrame } = {}) {
      canvas = cv; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      clickCb = onClickAgent; frameCb = onFrame;
      bg = buildBackground(); overlay = buildOverlay();
      cv.addEventListener('click', (e) => {
        const r = cv.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
        let hit = null, best = 1e9;
        for (const a of Object.values(agents)) { const d = Math.hypot(a.x - x, a.y - 8 - y); if (Math.abs(a.x - x) < 9 && y > a.y - 20 && y < a.y + 3 && d < best) { best = d; hit = a.id; } }
        if (hit && clickCb) clickCb(hit);
      });
      cv.addEventListener('mousemove', (e) => {
        const r = cv.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
        cv.style.cursor = Object.values(agents).some((a) => Math.abs(a.x - x) < 9 && y > a.y - 20 && y < a.y + 3) ? 'pointer' : 'default';
      });
      requestAnimationFrame(frame);
    },
    update(state) { data = state; syncAgents(state.agents); },
    focus(id) { focusId = id; },
    positions,
    size: { W, H },
    pixelText: text, textW,
  };
})();
