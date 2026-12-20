'use strict';
const GFX = (() => {
  let W = 1920, H = 1080;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const PAL = {
    night: { ground: ['#191326', '#211a31'], moss: ['rgba(47,62,58,', 'rgba(58,44,78,', 'rgba(30,24,44,', 'rgba(52,40,60,'],
             clear: ['#4a3833', '#3a2c34', 'rgba(33,26,49,0)'], path: ['#3a2c31', 'rgba(80,60,62,.35)', '#3d2e33'], pebble: ['#55485e', '#463b4f'],
             grass: ['#2c2440', '#332a4a', '#3b3156', '#2b3340', '#36405a', '#40375e'], flower: ['#c084fc', '#f0abfc', '#fda4af', '#a5b4fc'], stem: '#3d4a3e',
             rock: ['#6d6588', '#2c2640', 'rgba(70,100,80,.55)'], bush: ['#3b3060', '#1c1530'], pine: ['#120c1f', '#1e1534', '#33264f', 'rgba(80,60,120,.25)', '#21152a'] },
    day:   { ground: ['#35502a', '#3e5a30'], moss: ['rgba(84,122,56,', 'rgba(110,128,64,', 'rgba(46,70,38,', 'rgba(120,108,66,'],
             clear: ['#6e5a40', '#5c4e38', 'rgba(62,90,48,0)'], path: ['#5e4c36', 'rgba(140,118,86,.45)', '#4c3f2e'], pebble: ['#8c8472', '#6e675a'],
             grass: ['#4d7438', '#588040', '#66904c', '#486c3c', '#76a052', '#5a8444'], flower: ['#fde047', '#f472b6', '#fafaf9', '#a5b4fc'], stem: '#4a6e3a',
             rock: ['#b4b0b8', '#5a5662', 'rgba(110,156,90,.6)'], bush: ['#6aa04c', '#335a28'], pine: ['#1a3420', '#2a5430', '#4a8442', 'rgba(170,220,130,.24)', '#4a301c'] },
  };
  let P = PAL.night;
  function setWorld(w, h) { W = w; H = h; fog.forEach(f => { f.x = rnd(0, W); f.y = rnd(0, H); }); api.WORLD_W = W; api.WORLD_H = H; }

  const glowCache = {};
  function glow(color) {
    if (glowCache[color]) return glowCache[color];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.45)')); gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (glowCache[color] = c);
  }
  function drawGlow(ctx, x, y, r, color, alpha = 1) {
    ctx.globalAlpha = alpha; ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }

  function buildBackground(cx, cy, SC = 2, opts = {}) {
    P = opts.day ? PAL.day : PAL.night;
    const AF = (W * H) / (1920 * 1080);
    const avoid = opts.avoid || [];
    const blocked = (x, y, pad = 0) => avoid.some(a => Math.hypot(x - a.x, (y - a.y) * 1.2) < a.r + pad);
    const c = document.createElement('canvas'); c.width = Math.round(W * SC); c.height = Math.round(H * SC);
    const g = c.getContext('2d'); g.scale(SC, SC);
    const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, P.ground[0]); base.addColorStop(1, P.ground[1]);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 520 * AF; i++) {
      const x = rnd(0, W), y = rnd(0, H), r = rnd(20, 90);
      const col = P.moss[i % 4];
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + '0.45)'); gr.addColorStop(1, col + '0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    const cl = g.createRadialGradient(cx, cy, 10, cx, cy, 260);
    cl.addColorStop(0, P.clear[0]); cl.addColorStop(0.45, P.clear[1]); cl.addColorStop(1, P.clear[2]);
    g.fillStyle = cl; g.beginPath(); g.ellipse(cx, cy, 290, 210, 0, 0, Math.PI * 2); g.fill();
    const paths = [[0, H * 0.22], [W, H * 0.3], [0, H * 0.8], [W, H * 0.78], [W * 0.45, 0], [W * 0.58, H], [W * 0.2, 0], [W * 0.82, H]];
    paths.forEach(([x, y]) => {
      const mx = (x + cx) / 2 + rnd(-50, 50), my = (y + cy) / 2 + rnd(-50, 50);
      g.save(); g.lineCap = 'round'; g.shadowColor = P.path[2]; g.shadowBlur = 10;
      g.strokeStyle = P.path[0]; g.lineWidth = 24; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, cx, cy); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = P.path[1]; g.lineWidth = 10; g.stroke(); g.restore();
      for (let k = 0; k < 40 * Math.sqrt(AF); k++) {
        const t = Math.random(), px = (1 - t) ** 2 * x + 2 * (1 - t) * t * mx + t * t * cx + rnd(-9, 9), py = (1 - t) ** 2 * y + 2 * (1 - t) * t * my + t * t * cy + rnd(-9, 9);
        g.fillStyle = P.pebble[Math.random() < .5 ? 0 : 1]; g.beginPath(); g.ellipse(px, py, rnd(1, 2.4), rnd(.8, 1.6), 0, 0, Math.PI * 2); g.fill();
      }
    });
    const grassCols = P.grass;
    g.lineCap = 'round';
    for (let i = 0; i < 19000 * AF; i++) {
      const x = rnd(0, W), y = rnd(0, H);
      if (Math.hypot(x - cx, (y - cy) * 1.35) < 130 && Math.random() < 0.85) continue;
      const h = rnd(2.5, 7), lean = rnd(-2, 2);
      g.strokeStyle = grassCols[(Math.random() * grassCols.length) | 0]; g.lineWidth = rnd(0.6, 1.2);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h); g.stroke();
    }
    for (let i = 0; i < 260 * AF; i++) {
      const x = rnd(30, W - 30), y = rnd(30, H - 30); if (Math.hypot(x - cx, y - cy) < 160) continue;
      g.strokeStyle = P.stem; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 4); g.stroke();
      g.fillStyle = P.flower[i % 4]; g.beginPath(); g.arc(x, y - 4.5, 1.4, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 110 * AF; i++) {
      const x = rnd(20, W - 20), y = rnd(20, H - 20); if (Math.hypot(x - cx, y - cy) < 175 || blocked(x, y)) continue;
      rock(g, x, y, rnd(5, 13));
    }
    for (let i = 0; i < 26 * AF; i++) {
      const x = rnd(60, W - 60), y = rnd(60, H - 60); if (Math.hypot(x - cx, y - cy) < 200 || blocked(x, y)) continue;
      stump(g, x, y);
    }
    (opts.pois || []).forEach(p => drawPoi(g, p));
    const shrooms = [];
    for (let i = 0; i < 40 * (opts.day ? AF * 0.6 : 1); i++) {
      const x = rnd(40, W - 40), y = rnd(40, H - 40); if (Math.hypot(x - cx, y - cy) < 190 || blocked(x, y)) continue;
      const col = i % 3 ? '#67e8f9' : '#f0abfc';
      for (let k = 0; k < 3; k++) shroom(g, x + rnd(-6, 6), y + rnd(-3, 3), col);
      shrooms.push({ x, y, col });
    }
    for (let i = 0; i < 90 * AF; i++) {
      const x = rnd(0, W), y = rnd(0, H); if (Math.hypot(x - cx, y - cy) < 230 || blocked(x, y, 10)) continue;
      bush(g, x, y, rnd(8, 16));
    }
    crate(g, cx + 46, cy - 30); crate(g, cx + 56, cy - 20); barrel(g, cx - 56, cy - 26);
    tent(g, cx - 4, cy - 22);
    [[-36, 22, 0.25], [32, 24, -0.3], [0, 44, 0]].forEach(([dx, dy, a]) => logBench(g, cx + dx, cy + dy, a));
    palisade(g, cx, cy);
    const trees = [];
    const nearPath = (x, y) => paths.some(([px, py]) => {
      const dx = cx - px, dy = cy - py, t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - (px + dx * t), y - (py + dy * t)) < 60;
    });
    for (let i = 0; i < 260 * Math.sqrt(AF); i++) {
      const side = i % 4; let x, y;
      if (side === 0) { x = rnd(-10, W + 10); y = rnd(-20, 50); }
      else if (side === 1) { x = rnd(-25, 50); y = rnd(20, H); }
      else if (side === 2) { x = rnd(W - 50, W + 25); y = rnd(20, H); }
      else { x = rnd(-10, W + 10); y = rnd(H - 14, H + 40); }
      if (nearPath(x, y)) continue;
      trees.push([x, y, rnd(50, 96)]);
    }
    for (let k = 0; k < (opts.groves === false ? 0 : 9); k++) {
      const gx = rnd(120, W - 120), gy = rnd(120, H - 120);
      if (Math.hypot(gx - cx, (gy - cy) * 1.3) < 420) continue;
      for (let i = 0; i < 9; i++) { const x = gx + rnd(-70, 70), y = gy + rnd(-45, 45); if (!nearPath(x, y)) trees.push([x, y, rnd(44, 80)]); }
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, h]) => pine(g, x, y, h, cx));
    const lamps = opts.day ? [[cx - 190, cy - 120], [cx + 210, cy - 125]] : [[cx - 190, cy - 120], [cx + 200, cy + 130], [cx + 210, cy - 125], [cx - 205, cy + 128]];
    lamps.forEach(([x, y]) => lampPost(g, x, y));
    return { canvas: c, lamps: lamps.map(([x, y]) => [x, y - 27]), shrooms };
  }
  function rock(g, x, y, r) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 2, y + r * 0.45, r * 1.05, r * 0.35, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, P.rock[0]); gr.addColorStop(1, P.rock[1]);
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - r, y + r * 0.3); g.quadraticCurveTo(x - r * 0.9, y - r * 0.7, x - r * 0.1, y - r * 0.75);
    g.quadraticCurveTo(x + r * 0.9, y - r * 0.6, x + r, y + r * 0.3); g.closePath(); g.fill();
    g.fillStyle = P.rock[2]; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.55, r * 0.5, r * 0.18, -0.2, 0, Math.PI * 2); g.fill();
  }
  function stump(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 2, y + 3, 11, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2717'; g.fillRect(x - 8, y - 8, 16, 10);
    g.fillStyle = '#7a5434'; g.beginPath(); g.ellipse(x, y - 8, 8, 3.2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5a3c24'; g.lineWidth = 0.6; [5, 2.5].forEach(r => { g.beginPath(); g.ellipse(x, y - 8, r, r * 0.4, 0, 0, Math.PI * 2); g.stroke(); });
  }
  function shroom(g, x, y, col) {
    g.fillStyle = '#d8d0e8'; g.fillRect(x - 0.6, y - 3, 1.2, 3);
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y - 3.2, 2.4, 1.5, 0, Math.PI, 0); g.fill();
  }
  function bush(g, x, y, r) {
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 2, r * 1.2, r * 0.35, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 5; i++) {
      const bx = x + rnd(-r * 0.7, r * 0.7), by = y - rnd(0, r * 0.6), br = r * rnd(0.45, 0.7);
      const gr = g.createRadialGradient(bx - br * 0.3, by - br * 0.4, 0, bx, by, br);
      gr.addColorStop(0, P.bush[0]); gr.addColorStop(1, P.bush[1]); g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    }
  }
  function pine(g, x, y, h, cx, shadow = true) {
    if (shadow) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 4, y + 2, h * 0.32, h * 0.08, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = P.pine[4]; g.fillRect(x - 2.5, y - h * 0.22, 5, h * 0.24);
    const lit = x < cx ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const w = h * (0.62 - i * 0.12), top = y - h + i * h * 0.17, bot = top + h * 0.42;
      const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      const dark = P.pine[0], mid = P.pine[1], light = P.pine[2];
      gr.addColorStop(0, lit > 0 ? dark : light); gr.addColorStop(0.55, mid); gr.addColorStop(1, lit > 0 ? light : dark);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, top);
      g.quadraticCurveTo(x - w * 0.2, top + h * 0.25, x - w / 2, bot); g.lineTo(x + w / 2, bot);
      g.quadraticCurveTo(x + w * 0.2, top + h * 0.25, x, top); g.fill();
      g.strokeStyle = P.pine[3]; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - w / 2 + 2, bot - 0.5); g.lineTo(x + w / 2 - 2, bot - 0.5); g.stroke();
    }
  }
  function tent(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x + 4, y + 5, 50, 9, 0, 0, Math.PI * 2); g.fill();
    let gr = g.createLinearGradient(x - 40, y - 30, x + 4, y + 4); gr.addColorStop(0, '#4a3460'); gr.addColorStop(1, '#2a1c3a');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 42, y + 4); g.lineTo(x - 18, y - 32); g.lineTo(x + 4, y + 4); g.fill();
    gr = g.createLinearGradient(x - 18, y - 32, x + 40, y + 4); gr.addColorStop(0, '#7a5596'); gr.addColorStop(1, '#4b3364');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 18, y - 32); g.lineTo(x + 28, y - 28); g.lineTo(x + 46, y + 4); g.lineTo(x + 4, y + 4); g.fill();
    g.strokeStyle = 'rgba(30,18,40,.5)'; g.lineWidth = 0.8;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - 18 + i * 11.5, y - 31 + i); g.lineTo(x + 4 + i * 10.5, y + 4); g.stroke(); }
    g.fillStyle = '#120a18'; g.beginPath(); g.moveTo(x - 28, y + 4); g.lineTo(x - 18, y - 16); g.lineTo(x - 8, y + 4); g.fill();
    g.fillStyle = '#c8a46a'; g.fillRect(x - 19, y - 35, 2, 5);
    g.strokeStyle = '#a08a6a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - 18, y - 32); g.lineTo(x - 52, y + 6); g.moveTo(x + 28, y - 28); g.lineTo(x + 58, y + 4); g.stroke();
  }
  function crate(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 6, y + 1, 14, 3);
    g.fillStyle = '#6b4a2a'; g.fillRect(x - 6, y - 10, 12, 11); g.strokeStyle = '#3d2817'; g.lineWidth = 1; g.strokeRect(x - 6, y - 10, 12, 11);
    g.beginPath(); g.moveTo(x - 6, y - 10); g.lineTo(x + 6, y + 1); g.stroke();
  }
  function barrel(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 1, y + 2, 8, 3, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(x - 6, 0, x + 6, 0); gr.addColorStop(0, '#3d2817'); gr.addColorStop(0.5, '#7a5032'); gr.addColorStop(1, '#3d2817');
    g.fillStyle = gr; g.fillRect(x - 6, y - 14, 12, 15); g.fillStyle = '#2b2233'; g.fillRect(x - 6, y - 11, 12, 1.5); g.fillRect(x - 6, y - 3, 12, 1.5);
    g.fillStyle = '#5a3c24'; g.beginPath(); g.ellipse(x, y - 14, 6, 2, 0, 0, Math.PI * 2); g.fill();
  }
  function logBench(g, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-16, 2, 33, 4);
    const gr = g.createLinearGradient(0, -5, 0, 4); gr.addColorStop(0, '#8a5a36'); gr.addColorStop(1, '#4a2f1b');
    g.fillStyle = gr; g.beginPath(); g.roundRect(-16, -5, 32, 9, 4); g.fill();
    g.fillStyle = '#a77a4c'; g.beginPath(); g.ellipse(16, -0.5, 2.2, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(40,24,14,.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-12, -2); g.lineTo(10, -2); g.moveTo(-8, 1); g.lineTo(13, 1); g.stroke();
    g.restore();
  }
  function palisade(g, cx, cy) {
    const logs = [];
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      if (Math.abs(a - Math.PI / 2) < 0.3) continue;
      logs.push({ x: cx + Math.cos(a) * 92, y: cy + Math.sin(a) * 66, h: 17 + Math.sin(a * 7) * 2.5 });
    }
    logs.sort((p, q) => p.y - q.y).forEach(({ x, y, h }) => {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 1, y + 2, 5, 1.8, 0, 0, Math.PI * 2); g.fill();
      const gr = g.createLinearGradient(x - 4, 0, x + 4, 0); gr.addColorStop(0, '#4a3020'); gr.addColorStop(0.45, '#8a5c36'); gr.addColorStop(1, '#3b2617');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 4, y + 1); g.lineTo(x - 4, y - h); g.lineTo(x, y - h - 5); g.lineTo(x + 4, y - h); g.lineTo(x + 4, y + 1); g.fill();
      g.fillStyle = '#2a1a10'; g.fillRect(x - 4, y - h * 0.55, 8, 1.4);
    });
    [[-1, 1]].forEach(() => { [cx - 20, cx + 20].forEach(x => { g.fillStyle = '#5b3a24'; g.fillRect(x - 3, cy + 46, 6, 24); g.fillStyle = '#8a5c36'; g.fillRect(x - 3, cy + 46, 3, 24); }); });
  }
  function lampPost(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 1, y + 1, 5, 2, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b2233'; g.fillRect(x - 1.5, y - 24, 3, 25); g.fillRect(x - 1.5, y - 24, 7, 2);
    g.fillStyle = '#3a2a1a'; g.fillRect(x + 1, y - 31, 7, 8);
    g.fillStyle = '#fbbf24'; g.fillRect(x + 2.2, y - 29.5, 4.6, 5); g.fillStyle = '#fff3c4'; g.fillRect(x + 3.6, y - 28.5, 1.8, 2.5);
  }

  function buildForeground(SC = 1.5) {
    const c = document.createElement('canvas'); c.width = Math.round(W * SC); c.height = Math.round(H * SC);
    const g = c.getContext('2d'); g.scale(SC, SC);
    for (let i = 0; i < 34 * W / 1920; i++) {
      const x = rnd(-20, W + 20); if (Math.abs(x - W * 0.58) < 90) continue;
      const y = H + rnd(30, 60), h = rnd(70, 110);
      for (let k = 0; k < 3; k++) {
        const w = h * (0.7 - k * 0.15), top = y - h + k * h * 0.2;
        g.fillStyle = P === PAL.day ? ['#0f1a10', '#132014', '#182819'][k] : ['#0b0714', '#0e0919', '#120c20'][k];
        g.beginPath(); g.moveTo(x, top); g.lineTo(x - w / 2, top + h * 0.5); g.lineTo(x + w / 2, top + h * 0.5); g.fill();
      }
    }
    return c;
  }

  const ZPAL = {
    walker:  { skin: '#8fae7a', skinD: '#5c7650', shirt: '#5f3f74', shirtD: '#3a2549', pants: '#2c2a40', hair: '#3a2a22', eye: '#ff4646', blood: '#8e1b2c' },
    runner:  { skin: '#c4826c', skinD: '#8a4f43', shirt: '#6b6b7e', shirtD: '#43434f', pants: '#3a2f33', hair: '#5a2a1a', eye: '#ffe14a', blood: '#a3172a' },
    spitter: { skin: '#a8c955', skinD: '#6f8f2a', shirt: '#3f6b2a', shirtD: '#28451a', pants: '#24331b', hair: '#2e3d1a', eye: '#f4ff7a', blood: '#9bd04a' },
    brute:   { skin: '#b5596c', skinD: '#7a3345', shirt: '#3b1f2b', shirtD: '#22111a', pants: '#1f1720', hair: '#2a1212', eye: '#ffd23f', blood: '#c0123c' },
    exploder:{ skin: '#e0a06a', skinD: '#a8653a', shirt: '#7a3b12', shirtD: '#4a230b', pants: '#2c2438', hair: '#3a1a0a', eye: '#ffef5a', blood: '#ff7a2a' },
    shielder:{ skin: '#8aa3a0', skinD: '#5b706d', shirt: '#4b5563', shirtD: '#2f3640', pants: '#1f2430', hair: '#1c1c22', eye: '#7dd3fc', blood: '#8e1b2c' },
    titan:   { skin: '#7f9a72', skinD: '#4b6044', shirt: '#2b3326', shirtD: '#171d14', pants: '#14170f', hair: '#10140c', eye: '#b6ff3b', blood: '#7ec850' },
  };
  const SCALE = { walker: 1.2, runner: 1.08, spitter: 1.25, brute: 1.7, exploder: 1.2, shielder: 1.3, titan: 3.6 };
  const OUT = '#100810';
  function seg(ctx, pts, col, w) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = OUT; ctx.lineWidth = w + 2.6; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }
  function drawZombie(ctx, e, t) {
    const k = e.key, P = ZPAL[k], s = SCALE[k];
    const mv = e.moving ? 1 : 0.1, ph = e.phase * (k === 'runner' ? 1.5 : 1);
    const sw = Math.sin(ph) * mv, bob = -Math.abs(Math.sin(ph)) * 1.4 * mv;
    ctx.save(); ctx.translate(e.x, e.y); if (e.flip) ctx.scale(-1, 1); ctx.scale(s, s);
    if (e.flash > 0) ctx.filter = 'brightness(2.4) saturate(0.4)';
    const lean = k === 'runner' ? 0.28 : k === 'brute' ? 0.1 : 0.08;
    const leg = (dir, col) => { const a = dir * sw * 0.55; seg(ctx, [[dir * 1.8, -12], [dir * 1.8 + Math.sin(a) * 6, -6 + Math.abs(a) * 0.5], [dir * 1.8 + Math.sin(a) * 6 + (a > 0 ? 1.5 : 0), -0.5]], col, 4.6);
      ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(dir * 1.8 + Math.sin(a) * 6 + 1.6, -0.6, 3.2, 1.6, 0, 0, Math.PI * 2); ctx.fill(); };
    leg(-1, P.pants);
    ctx.save(); ctx.translate(0, bob - 12); ctx.rotate(lean); ctx.translate(0, 12);
    if (k === 'brute' || k === 'titan') for (let i = 0; i < 4; i++) {
      const a = -2.3 + i * 0.42, l = 15 + Math.sin(t * 3 + i) * 3.5;
      const ex = -4 + Math.cos(a + Math.sin(t * 2 + i) * 0.25) * l, ey = -24 + Math.sin(a) * l;
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(-7 + Math.cos(a) * l * 0.5, -25 + Math.sin(a) * l * 0.6, ex, ey);
      ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.stroke(); ctx.strokeStyle = '#b3263f'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,190,200,.45)'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    seg(ctx, [[-2, -21], [5 + Math.sin(ph + 1.4) * 1.2 * mv, -19.5], [11 + Math.sin(ph + 1.4) * 1.5 * mv, -20.5]], P.shirtD, 4);
    const tw = k === 'brute' ? 8.5 : k === 'runner' ? 5.6 : 6.6;
    if (k === 'exploder') {
      const pulse = 0.5 + 0.5 * Math.sin(t * (e.fuse ? 40 : 8));
      const g = ctx.createRadialGradient(2, -17, 1, 2, -16, 11); g.addColorStop(0, `rgba(255,${200 + pulse * 55},120,1)`); g.addColorStop(0.55, '#f97316'); g.addColorStop(1, '#7c2d12');
      ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(2, -16, 10.5, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3f1d0b'; ctx.lineWidth = 1; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-6, -16 + i * 4); ctx.lineTo(10, -16 + i * 4); ctx.stroke(); }
      ctx.strokeStyle = '#5b3a24'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, -25); ctx.quadraticCurveTo(-8, -32, -5, -36); ctx.stroke();
      ctx.fillStyle = pulse > 0.5 ? '#fff7c2' : '#fbbf24'; ctx.beginPath(); ctx.arc(-5, -36.5, 1.6 + pulse, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'spitter') {
      const g = ctx.createRadialGradient(1, -19, 1, 2, -16, 10); g.addColorStop(0, '#e6ff9a'); g.addColorStop(0.6, '#a8c955'); g.addColorStop(1, P.skinD);
      ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(2, -16, 9.5, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4ff9a'; [[5, -19, 1.7], [-2, -14, 1.3], [6, -12, 1.1], [0, -20, 1]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r + Math.sin(t * 5 + x) * 0.25, 0, Math.PI * 2); ctx.fill(); });
    } else {
      const g = ctx.createLinearGradient(-tw, -24, tw, -10); g.addColorStop(0, P.shirt); g.addColorStop(1, P.shirtD);
      ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-tw, -23); ctx.quadraticCurveTo(0, -26.5, tw, -23); ctx.lineTo(tw - 0.5, -11);
      ctx.lineTo(tw - 2.5, -9); ctx.lineTo(tw - 4.5, -11.5); ctx.lineTo(0.5, -9.5); ctx.lineTo(-2.5, -11.5); ctx.lineTo(-4.5, -9); ctx.lineTo(-tw + 0.5, -11);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-1, -22); ctx.lineTo(-2, -13); ctx.moveTo(3, -21); ctx.lineTo(4, -15); ctx.stroke();
      ctx.fillStyle = P.blood; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(2, -16, 2.8, 2, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(-3, -20, 1.1, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (k === 'brute' || k === 'titan') { ctx.fillStyle = '#e8dcc6'; ctx.strokeStyle = OUT; ctx.lineWidth = 1; [[-6, -24], [-2, -26], [3, -25.5]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 1.6, y + 1); ctx.lineTo(x, y - 4); ctx.lineTo(x + 1.6, y + 1); ctx.closePath(); ctx.fill(); ctx.stroke(); }); }
    const hx = 3, hy = -31, hr = k === 'brute' ? 8 : 8.6;
    const hg = ctx.createRadialGradient(hx - 3, hy - 3, 1, hx, hy, hr + 1); hg.addColorStop(0, P.skin); hg.addColorStop(1, P.skinD);
    ctx.fillStyle = hg; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx - hr, hy); ctx.arc(hx, hy, hr, Math.PI, Math.PI * 0.1); ctx.quadraticCurveTo(hx + hr - 1, hy + hr + 1, hx + 1, hy + hr); ctx.quadraticCurveTo(hx - hr + 1, hy + hr - 1, hx - hr, hy); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(hx - 4, hy + 2, 2.3, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,10,20,.7)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(hx - 3, hy - 5); ctx.lineTo(hx + 1, hy - 2); [-2, -0.5, 0.8].forEach(o => { ctx.moveTo(hx + o - 0.8, hy - 4.6 + o * 0.7); ctx.lineTo(hx + o + 0.4, hy - 3 + o * 0.7); }); ctx.stroke();
    ctx.fillStyle = P.hair; ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(hx - hr - 0.5, hy - 1);
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.02 + i * 0.13), r = hr + (i % 2 ? 3.2 : 0.6) + Math.sin(t * 3 + i) * 0.4; ctx.lineTo(hx + Math.cos(a) * r, hy - 1 + Math.sin(a) * r); }
    ctx.lineTo(hx + hr * 0.4, hy - hr * 0.35); ctx.lineTo(hx - 2, hy - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a0a12'; ctx.beginPath(); ctx.ellipse(hx + 1, hy + 0.5, 2.1, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 6, hy + 0.3, 2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.eye; ctx.beginPath(); ctx.arc(hx + 6.2, hy + 0.3, 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 1.2, hy + 0.6, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(hx + 5.7, hy - 0.6, 0.7, 0.7);
    const mo = k === 'spitter' ? 2.6 : 1.6 + Math.max(0, Math.sin(t * 4 + e.x)) * 0.8;
    ctx.fillStyle = '#2a0a14'; ctx.beginPath(); ctx.ellipse(hx + 4, hy + 5, 2.6, mo, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e0d0'; ctx.fillRect(hx + 2.4, hy + 5 - mo + 0.2, 0.9, 1); ctx.fillRect(hx + 4.3, hy + 5 - mo + 0.2, 0.9, 1.2);
    if (k === 'spitter') { ctx.fillStyle = '#c6f06a'; ctx.beginPath(); ctx.ellipse(hx + 4, hy + 8 + Math.sin(t * 3) * 0.8, 0.9, 1.6, 0, 0, Math.PI * 2); ctx.fill(); }
    const hy2 = -21 + Math.sin(ph + 2.6) * 1.3 * mv;
    if (k === 'shielder') {
      const sg = ctx.createLinearGradient(9, -34, 19, -8); sg.addColorStop(0, '#9a6a40'); sg.addColorStop(1, '#5b3a24');
      ctx.fillStyle = sg; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.roundRect(10, -33, 8.5, 26, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(10.5, -27); ctx.lineTo(18, -27); ctx.moveTo(10.5, -14); ctx.lineTo(18, -14); ctx.stroke();
      ctx.fillStyle = '#d1d5db'; ctx.beginPath(); ctx.arc(14.2, -20.5, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    seg(ctx, [[3, -21.5], [9, hy2 + 0.5], [15, hy2 - 0.5]], P.shirt, 4.3);
    ctx.fillStyle = P.skin; ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(16.3, hy2 - 0.5, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 0.7; [-1.2, 0, 1.2].forEach(o => { ctx.beginPath(); ctx.moveTo(18.2, hy2 - 0.5 + o); ctx.lineTo(19.6, hy2 - 0.2 + o * 1.3); ctx.stroke(); });
    ctx.restore();
    leg(1, P.pants);
    ctx.restore();
    ctx.filter = 'none';
  }
  function zombieHeight(k) { return k === 'bat' ? 34 : k === 'brood' ? 96 : 42 * (SCALE[k] || 1); }
  const isZombie = k => k in ZPAL;

  function drawBat(ctx, e, t) {
    const fly = -24 + Math.sin(e.phase * 0.7) * 3, flap = Math.sin(t * 22 + e.x) ;
    ctx.save(); ctx.translate(e.x, e.y + fly); if (e.flip) ctx.scale(-1, 1);
    if (e.flash > 0) ctx.filter = 'brightness(2.6)';
    ctx.fillStyle = '#2a1640'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -1);
      ctx.quadraticCurveTo(sd * 8, -8 - flap * 6, sd * 16, -3 - flap * 7);
      ctx.lineTo(sd * 12, 1 - flap * 3); ctx.lineTo(sd * 8, -1 - flap * 2); ctx.lineTo(sd * 5, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const g = ctx.createRadialGradient(-1, -2, 0, 0, 0, 6); g.addColorStop(0, '#5b3a7a'); g.addColorStop(1, '#2a1640');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-2, -8); ctx.lineTo(-0.5, -4.5); ctx.moveTo(3, -4); ctx.lineTo(2, -8); ctx.lineTo(0.5, -4.5); ctx.fill();
    ctx.fillStyle = '#ff4646'; ctx.fillRect(-2.4, -2, 1.5, 1.5); ctx.fillRect(1, -2, 1.5, 1.5);
    ctx.restore(); ctx.filter = 'none';
  }

  function drawBrood(ctx, e, t) {
    const rage = e.hp < e.max * 0.4, br = 1 + Math.sin(t * 3) * 0.04;
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.flash > 0) ctx.filter = 'brightness(2)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const sd = i < 4 ? -1 : 1, k = i % 4, a = (0.35 + k * 0.28) * sd, ph = Math.sin(t * 5 + i) * 4 * (e.moving ? 1 : 0.3);
      const kx = sd * (28 + k * 7), ky = -36 + k * 6 + ph, fx = sd * (44 + k * 6), fy = 2 + ph * 0.3;
      ctx.beginPath(); ctx.moveTo(sd * 10, -40); ctx.quadraticCurveTo(kx, ky - 22, fx, fy);
      ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = rage ? '#7f1d4d' : '#4c1d5e'; ctx.lineWidth = 4.5; ctx.stroke();
    }
    const g = ctx.createRadialGradient(-8, -62, 4, 0, -52, 42 * br);
    g.addColorStop(0, '#d9f99d'); g.addColorStop(0.35, '#84cc16'); g.addColorStop(0.75, '#4d2a63'); g.addColorStop(1, '#25103a');
    ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -54, 40 * br, 34 * br, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(217,249,157,.55)'; [[-18, -66, 5], [14, -72, 4], [20, -50, 6], [-22, -46, 4], [2, -80, 3]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r + Math.sin(t * 4 + x) * 0.8, 0, Math.PI * 2); ctx.fill(); });
    const hg = ctx.createRadialGradient(-3, -36, 2, 0, -32, 18); hg.addColorStop(0, '#7e4a8f'); hg.addColorStop(1, '#2d1240');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -30, 19, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = rage ? '#ff3b3b' : '#facc15';
    [[-9, -34, 2.6], [-2, -37, 3.2], [6, -35, 2.8], [12, -31, 2], [-13, -29, 2], [0, -29, 2.2]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#1a0a12'; ctx.beginPath(); ctx.ellipse(0, -21, 8, 3.5 + Math.max(0, Math.sin(t * 6)) * 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.filter = 'none';
  }

  const drops = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.7, 1.3) }));
  function drawRain(ctx, vw, vh, dt, amount, wind) {
    ctx.strokeStyle = 'rgba(180,190,230,.42)'; ctx.lineWidth = 1; ctx.beginPath();
    const n = Math.floor(drops.length * amount);
    for (let i = 0; i < n; i++) {
      const d = drops[i];
      d.y += dt * 1.6 * d.s; d.x += dt * wind * 0.25;
      if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
      if (d.x > 1) d.x -= 1;
      const x = d.x * vw, y = d.y * vh, l = 14 * d.s;
      ctx.moveTo(x, y); ctx.lineTo(x + wind * 4, y + l);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,210,245,.35)';
    for (let i = 0; i < n * 0.12; i++) { ctx.fillRect(Math.random() * vw, Math.random() * vh, 2, 1); }
  }

  function preview(kind, key, w, h) {
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    const g = c.getContext('2d'); g.scale(2, 2);
    const e = { key, x: w / 2, y: h - 4, flip: false, moving: true, phase: 1.2, flash: 0, hp: 1, max: 1 };
    if (kind === 'bat') { g.translate(w / 2, h / 2 + 18); g.scale(2.2, 2.2); g.translate(-w / 2, -(h / 2 + 18)); e.y = h / 2 + 18; drawBat(g, e, 0.3); }
    else if (kind === 'brood') { g.translate(w / 2, h - 6); g.scale(0.55, 0.55); g.translate(-w / 2, -(h - 6)); e.y = h - 6; drawBrood(g, e, 0.5); }
    else { const sc = SCALE[key] || 1, fit = Math.min(1.6, (h - 8) / (42 * sc)); g.translate(w / 2, h - 4); g.scale(fit, fit); g.translate(-w / 2, -(h - 4)); drawZombie(g, e, 0.5); }
    return c;
  }
  function eyePos(e) { const s = SCALE[e.key]; return { x: e.x + (e.flip ? -1 : 1) * 9 * s, y: e.y - 31 * s }; }

  function drawFire(ctx, x, y, t, intensity = 1) {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, rx = x + Math.cos(a) * 15, ry = y + Math.sin(a) * 6;
      const gr = ctx.createLinearGradient(rx - 3, ry - 3, rx + 3, ry + 3); gr.addColorStop(0, '#77708f'); gr.addColorStop(1, '#2d2740');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(rx, ry, 4, 3, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(x, y - 1);
    [[-0.35, '#5a3a22'], [0.35, '#6b4428'], [0, '#4a2f1b']].forEach(([a, c]) => {
      ctx.save(); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-13, -2.5, 26, 5, 2.5); ctx.fill();
      ctx.fillStyle = '#ff7a2a'; ctx.globalAlpha = 0.6 + Math.sin(t * 7 + a * 5) * 0.3; ctx.fillRect(-4, -1, 8, 2); ctx.globalAlpha = 1; ctx.restore();
    });
    ctx.restore();
    const tongues = [[-7, 24, 0], [6, 28, 1.7], [0, 38, 3.1], [-3, 20, 4.4], [9, 17, 5.2]];
    tongues.forEach(([ox, h, seed]) => {
      const hh = h * intensity * (0.85 + Math.sin(t * 9 + seed) * 0.12 + Math.sin(t * 15.3 + seed * 2) * 0.06);
      const sway = Math.sin(t * 6 + seed) * 3;
      const gr = ctx.createLinearGradient(0, y, 0, y - hh);
      gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.25, '#fcd34d'); gr.addColorStop(0.6, '#f97316'); gr.addColorStop(1, 'rgba(185,28,28,0)');
      ctx.fillStyle = gr; ctx.beginPath();
      ctx.moveTo(x + ox - 6, y);
      ctx.bezierCurveTo(x + ox - 7, y - hh * 0.45, x + ox + sway - 2, y - hh * 0.7, x + ox + sway, y - hh);
      ctx.bezierCurveTo(x + ox + sway + 2, y - hh * 0.7, x + ox + 7, y - hh * 0.45, x + ox + 6, y);
      ctx.fill();
    });
  }

  const fog = Array.from({ length: 22 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(120, 240), v: rnd(4, 10) }));
  function drawFog(ctx, dt, view) {
    for (const f of fog) {
      f.x += f.v * dt; if (f.x - f.r > W) { f.x = -f.r; f.y = rnd(0, H); }
      if (view && (f.x + f.r < view.x || f.x - f.r > view.x + view.w || f.y + f.r < view.y || f.y - f.r > view.y + view.h)) continue;
      drawGlow(ctx, f.x, f.y, f.r, 'rgba(150,130,190,1)', 0.07);
    }
  }

  const SPR = 2;
  function sprite(w, h, ox, oy, draw) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * SPR); c.height = Math.ceil(h * SPR);
    const g = c.getContext('2d'); g.scale(SPR, SPR); g.translate(ox, oy); draw(g);
    return { c, w, h, ox, oy };
  }
  const blit = (ctx, s, x, y, alpha = 1) => { if (alpha !== 1) ctx.globalAlpha = alpha; ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); if (alpha !== 1) ctx.globalAlpha = 1; };
  let TREE_SPR = null, ROCK_SPR = null, STUMP_SPR = null, RUBBLE_SPR = null;
  function makeResourceSprites() {
    const keep = P; P = PAL.day;
    TREE_SPR = [62, 74, 86, 98].map((h, i) => sprite(h * 0.7, h + 8, h * 0.35, h + 2, g => pine(g, 0, 0, h, i % 2 ? -1 : 1, false)));
    ROCK_SPR = [15, 19, 23].map(r => sprite(r * 2.6, r * 2.2, r * 1.3, r * 1.3, g => { bigRock(g, 0, 0, r); }));
    STUMP_SPR = sprite(26, 18, 13, 12, g => stump(g, 0, 0));
    RUBBLE_SPR = sprite(34, 16, 17, 9, g => { for (let k = 0; k < 5; k++) rock(g, -10 + k * 5, (k % 2) * 2, 3 + (k % 3)); });
    P = keep;
  }
  function bigRock(g, x, y, r) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 3, y + r * 0.45, r * 1.15, r * 0.36, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, '#b4b0b8'); gr.addColorStop(0.5, '#7d7884'); gr.addColorStop(1, '#3f3b46');
    g.fillStyle = gr; g.strokeStyle = '#2a2630'; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(x - r, y + r * 0.35); g.lineTo(x - r * 0.95, y - r * 0.25); g.lineTo(x - r * 0.45, y - r * 0.85); g.lineTo(x + r * 0.25, y - r * 0.95);
    g.lineTo(x + r * 0.85, y - r * 0.45); g.lineTo(x + r, y + r * 0.35); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(30,26,36,.55)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.6); g.lineTo(x - r * 0.05, y - r * 0.05); g.lineTo(x + r * 0.35, y + r * 0.2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x - r * 0.45, y - r * 0.8); g.lineTo(x + r * 0.2, y - r * 0.9); g.lineTo(x - r * 0.1, y - r * 0.5); g.closePath(); g.fill();
    g.fillStyle = 'rgba(96,138,80,.65)'; g.beginPath(); g.ellipse(x + r * 0.35, y - r * 0.55, r * 0.35, r * 0.14, 0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8d9a8'; [[-0.4, 0.05], [0.3, -0.2], [0.05, 0.25]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx * r, y + dy * r, 1.2, 0, Math.PI * 2); g.fill(); });
  }
  function drawResource(ctx, r, t) {
    if (r.gone) { blit(ctx, r.kind === 'tree' ? STUMP_SPR : RUBBLE_SPR, r.x, r.y); return; }
    const s = r.kind === 'tree' ? TREE_SPR[r.v % TREE_SPR.length] : ROCK_SPR[r.v % ROCK_SPR.length];
    if (r.shake > 0) { ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(Math.sin(t * 60) * r.shake * (r.kind === 'tree' ? 0.06 : 0.02)); ctx.translate(-r.x, -r.y); blit(ctx, s, r.x, r.y); ctx.restore(); }
    else blit(ctx, s, r.x, r.y);
  }
  const resourceHeight = r => r.kind === 'tree' ? TREE_SPR[r.v % TREE_SPR.length].h - 10 : 30;

  function drawPoi(g, p) {
    const x = p.x, y = p.y;
    if (p.kind === 'cabin') {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 6, y + 6, 62, 14, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 6; i++) { const gr = g.createLinearGradient(0, y - 46 + i * 8, 0, y - 38 + i * 8); gr.addColorStop(0, '#8a5c36'); gr.addColorStop(1, '#4a3020'); g.fillStyle = gr; g.beginPath(); g.roundRect(x - 48, y - 46 + i * 8, 96, 8, 4); g.fill(); }
      g.fillStyle = '#1a1008'; g.fillRect(x - 10, y - 30, 20, 30);
      g.fillStyle = '#5b3a24'; g.save(); g.translate(x + 10, y); g.rotate(0.5); g.fillRect(-2, -30, 6, 30); g.restore();
      g.fillStyle = '#2a1a10'; g.fillRect(x - 38, y - 36, 16, 12); g.fillRect(x + 22, y - 36, 16, 12);
      g.strokeStyle = '#5b3a24'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 38, y - 30); g.lineTo(x - 22, y - 30); g.moveTo(x + 30, y - 36); g.lineTo(x + 30, y - 24); g.stroke();
      const rg = g.createLinearGradient(0, y - 80, 0, y - 44); rg.addColorStop(0, '#6b3f2a'); rg.addColorStop(1, '#3d2417');
      g.fillStyle = rg; g.beginPath(); g.moveTo(x - 58, y - 44); g.lineTo(x - 6, y - 82); g.lineTo(x + 58, y - 44); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,10,4,.6)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x - 58 + i * 11, y - 44 - i * 6.3 + (i > 3 ? (i - 3) * 2 : 0)); g.lineTo(x - 58 + i * 11 + 30, y - 44); g.stroke(); }
      g.fillStyle = '#140a06'; g.beginPath(); g.moveTo(x + 8, y - 70); g.lineTo(x + 26, y - 58); g.lineTo(x + 12, y - 52); g.closePath(); g.fill();
      [[-30, 8], [36, 10], [-44, 4]].forEach(([dx, dy]) => { g.fillStyle = '#6b4a2a'; g.fillRect(x + dx, y + dy, 9, 3); });
    } else if (p.kind === 'car') {
      g.save(); g.translate(x, y); g.rotate(-0.08);
      g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(4, 4, 58, 13, 0, 0, Math.PI * 2); g.fill();
      [[-34, 0], [32, 0]].forEach(([dx]) => { g.fillStyle = '#111'; g.beginPath(); g.ellipse(dx, -4, 9, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#444'; g.beginPath(); g.arc(dx, -4, 3.5, 0, Math.PI * 2); g.fill(); });
      const bg = g.createLinearGradient(0, -34, 0, -6); bg.addColorStop(0, '#9a5a3a'); bg.addColorStop(1, '#5a2e1e');
      g.fillStyle = bg; g.beginPath(); g.roundRect(-54, -26, 108, 20, 6); g.fill();
      g.fillStyle = '#7a4630'; g.beginPath(); g.moveTo(-30, -26); g.lineTo(-18, -44); g.lineTo(22, -44); g.lineTo(34, -26); g.closePath(); g.fill();
      g.fillStyle = '#1d2a33'; g.beginPath(); g.moveTo(-24, -27); g.lineTo(-15, -40); g.lineTo(1, -40); g.lineTo(1, -27); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(5, -27); g.lineTo(5, -40); g.lineTo(19, -40); g.lineTo(28, -27); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(220,230,240,.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-14, -38); g.lineTo(-6, -30); g.moveTo(9, -37); g.lineTo(17, -31); g.stroke();
      g.fillStyle = 'rgba(60,30,20,.7)'; [[-40, -18, 7], [10, -14, 9], [38, -20, 5]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(dx, dy, r, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = '#fde68a'; g.fillRect(48, -22, 5, 5); g.fillStyle = '#7f1d1d'; g.fillRect(-54, -22, 4, 6);
      g.restore();
    } else if (p.kind === 'crates') {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 4, y + 4, 44, 11, 0, 0, Math.PI * 2); g.fill();
      [[-26, 0, 22], [0, 2, 24], [24, -2, 20], [-13, -22, 20], [12, -24, 18]].forEach(([dx, dy, s]) => {
        const cx2 = x + dx, cy2 = y + dy; g.fillStyle = '#7a5530'; g.fillRect(cx2 - s / 2, cy2 - s, s, s); g.strokeStyle = '#3d2817'; g.lineWidth = 1.4; g.strokeRect(cx2 - s / 2, cy2 - s, s, s);
        g.beginPath(); g.moveTo(cx2 - s / 2, cy2 - s); g.lineTo(cx2 + s / 2, cy2); g.moveTo(cx2 + s / 2, cy2 - s); g.lineTo(cx2 - s / 2, cy2); g.stroke();
      });
      g.fillStyle = '#3f6212'; g.fillRect(x - 40, y - 4, 10, 4);
    } else if (p.kind === 'camp') {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 4, 56, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a4a2e'; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x - 22, y - 34); g.lineTo(x + 4, y); g.fill();
      g.fillStyle = '#56683f'; g.beginPath(); g.moveTo(x - 22, y - 34); g.lineTo(x + 14, y - 30); g.lineTo(x + 26, y); g.lineTo(x + 4, y); g.fill();
      g.fillStyle = '#1a1408'; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x - 22, y - 18); g.lineTo(x - 13, y); g.fill();
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.fillStyle = '#5f5a66'; g.beginPath(); g.ellipse(x + 40 + Math.cos(a) * 11, y + 6 + Math.sin(a) * 4.5, 3.4, 2.4, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#231a14'; g.beginPath(); g.ellipse(x + 40, y + 6, 7, 3, 0, 0, Math.PI * 2); g.fill();
      logBench(g, x + 14, y + 18, 0.2);
    }
  }
  function drawChest(ctx, c, t) {
    const x = c.x, y = c.y, op = c.opened;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    const big = c.tier >= 2, w = big ? 24 : 20, h = big ? 14 : 12;
    const bg = ctx.createLinearGradient(0, y - h, 0, y); bg.addColorStop(0, '#9a6a3a'); bg.addColorStop(1, '#5a3a1e');
    ctx.fillStyle = bg; ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 2); ctx.fill(); ctx.stroke();
    const gold = big ? '#facc15' : '#d6a64a';
    ctx.fillStyle = gold; ctx.fillRect(x - w / 2, y - h + 2, w, 1.6); ctx.fillRect(x - w / 2 + 3, y - h, 1.6, h); ctx.fillRect(x + w / 2 - 4.6, y - h, 1.6, h);
    if (op) {
      ctx.fillStyle = '#4a2f18'; ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2 + 2, y - h - 9); ctx.lineTo(x + w / 2 - 2, y - h - 9); ctx.lineTo(x + w / 2, y - h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#140a04'; ctx.fillRect(x - w / 2 + 2, y - h - 1, w - 4, 3);
    } else {
      const lg = ctx.createLinearGradient(0, y - h - 7, 0, y - h); lg.addColorStop(0, '#b07a44'); lg.addColorStop(1, '#6b4422');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.quadraticCurveTo(x, y - h - 10, x + w / 2, y - h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = gold; ctx.beginPath(); ctx.roundRect(x - 2.5, y - h - 3, 5, 6, 1); ctx.fill();
      ctx.fillStyle = '#2a1708'; ctx.fillRect(x - 0.6, y - h - 1, 1.2, 2);
    }
  }
  function drawSupply(ctx, s, t) {
    const x = s.x, y = s.y, z = s.z || 0;
    ctx.fillStyle = `rgba(0,0,0,${0.4 * (1 - Math.min(1, z / 300))})`; ctx.beginPath(); ctx.ellipse(x, y + 1, 14 * (1 - z / 900), 4.5 * (1 - z / 900), 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y - z);
    if (z > 0) {
      const sw = Math.sin(t * 2 + x) * 0.12; ctx.rotate(sw);
      ctx.strokeStyle = 'rgba(230,230,240,.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); [-14, -5, 5, 14].forEach(dx => { ctx.moveTo(0, -12); ctx.lineTo(dx * 1.6, -44); }); ctx.stroke();
      const pg = ctx.createLinearGradient(-26, 0, 26, 0); pg.addColorStop(0, '#b91c1c'); pg.addColorStop(0.5, '#f8fafc'); pg.addColorStop(1, '#b91c1c');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(-26, -42); ctx.quadraticCurveTo(0, -70, 26, -42); ctx.quadraticCurveTo(0, -50, -26, -42); ctx.fill();
    }
    ctx.fillStyle = '#4d6b2e'; ctx.strokeStyle = '#1e2a12'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-11, -14, 22, 15, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(-2, -12, 4, 11); ctx.fillRect(-7, -8.5, 14, 4);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-1.2, -11, 2.4, 9); ctx.fillRect(-6, -7.6, 12, 2.2);
    ctx.restore();
  }

  function drawBuild(ctx, b, t) {
    const x = b.x, y = b.y, k = b.key;
    if (b.hurt > 0) ctx.filter = 'brightness(1.8)';
    if (k === 'wall' || k === 'stonewall') {
      const stone = k === 'stonewall';
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 16, y - 3, 32, 6);
      if (stone) {
        const g = ctx.createLinearGradient(0, y - 30, 0, y); g.addColorStop(0, '#a8a4ad'); g.addColorStop(1, '#5a5662');
        ctx.fillStyle = g; ctx.fillRect(x - 16, y - 28, 32, 28);
        ctx.strokeStyle = '#3a3640'; ctx.lineWidth = 1;
        for (let r = 0; r < 4; r++) { const yy = y - 28 + r * 7; ctx.beginPath(); ctx.moveTo(x - 16, yy); ctx.lineTo(x + 16, yy); ctx.stroke(); for (let c = 0; c < 3; c++) { const xx = x - 16 + c * 12 + (r % 2) * 6; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + 7); ctx.stroke(); } }
        ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x - 16, y - 28, 32, 2.5);
        ctx.strokeStyle = '#2a2630'; ctx.lineWidth = 1.3; ctx.strokeRect(x - 16, y - 28, 32, 28);
      } else {
        for (let i = 0; i < 4; i++) {
          const lx = x - 12 + i * 8, h = 30 + ((i * 7 + b.x) % 5);
          const g = ctx.createLinearGradient(lx - 4, 0, lx + 4, 0); g.addColorStop(0, '#4a3020'); g.addColorStop(0.45, '#9a6a40'); g.addColorStop(1, '#3b2617');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx - 4, y); ctx.lineTo(lx - 4, y - h); ctx.lineTo(lx, y - h - 6); ctx.lineTo(lx + 4, y - h); ctx.lineTo(lx + 4, y); ctx.fill();
        }
        ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 16, y - 20, 32, 2.4); ctx.fillRect(x - 16, y - 9, 32, 2.4);
      }
    } else if (k === 'spikes') {
      ctx.fillStyle = 'rgba(40,24,14,.6)'; ctx.beginPath(); ctx.ellipse(x, y - 4, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 7; i++) {
        const sx = x - 12 + (i % 4) * 8 + (i >= 4 ? 4 : 0), sy = y - (i >= 4 ? 8 : 1);
        ctx.fillStyle = '#7a5434'; ctx.beginPath(); ctx.moveTo(sx - 2.4, sy); ctx.lineTo(sx + 1.5, sy - 13); ctx.lineTo(sx + 2.4, sy); ctx.fill();
        ctx.fillStyle = '#d6d3d1'; ctx.beginPath(); ctx.moveTo(sx - 0.2, sy - 9); ctx.lineTo(sx + 1.5, sy - 13); ctx.lineTo(sx + 1.6, sy - 9); ctx.fill();
      }
    } else if (k === 'lantern') {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1.8, y - 34, 3.6, 34); ctx.fillRect(x - 1.8, y - 34, 9, 2.4);
      ctx.fillStyle = '#2b2233'; ctx.fillRect(x + 3, y - 42, 9, 10);
      const fl = 0.85 + Math.sin(t * 9 + x) * 0.1; ctx.fillStyle = `rgba(253,224,71,${fl})`; ctx.fillRect(x + 4.4, y - 40.5, 6.2, 7); ctx.fillStyle = '#fffbe0'; ctx.fillRect(x + 6.4, y - 39, 2.2, 3);
    } else if (k === 'barrel') {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0); g.addColorStop(0, '#7f1d1d'); g.addColorStop(0.5, '#dc2626'); g.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 8, y - 20, 16, 20, 3); ctx.fill();
      ctx.fillStyle = '#292524'; ctx.fillRect(x - 8, y - 16, 16, 1.8); ctx.fillRect(x - 8, y - 5, 16, 1.8);
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 4, y - 8); ctx.lineTo(x - 4, y - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.ellipse(x, y - 20, 8, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'totem') {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, '#4a3020'); g.addColorStop(0.5, '#8a5c36'); g.addColorStop(1, '#3b2617');
      ctx.fillStyle = g; ctx.fillRect(x - 6, y - 40, 12, 40);
      ctx.fillStyle = '#1a1008'; ctx.fillRect(x - 4, y - 33, 3, 3); ctx.fillRect(x + 1, y - 33, 3, 3); ctx.fillRect(x - 3, y - 25, 6, 2);
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 6, y - 16); ctx.lineTo(x + 6, y - 12); ctx.stroke();
      const bob = Math.sin(t * 2.5 + x) * 2;
      ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 56 + bob); ctx.lineTo(x + 5, y - 48 + bob); ctx.lineTo(x, y - 41 + bob); ctx.lineTo(x - 5, y - 48 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 1, y - 52 + bob, 2, 3);
    }
    ctx.filter = 'none';
  }
  function drawBoulder(ctx, b) {
    ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.rotate(b.spin || 0);
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 13); g.addColorStop(0, '#a8a29e'); g.addColorStop(1, '#44403c');
    ctx.fillStyle = g; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = 12 + (i % 3) * 1.6; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(132,204,22,.6)'; ctx.beginPath(); ctx.arc(3, -3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawTentacle(ctx, x, y, k, t, seed) {
    const h = 46 * Math.sin(Math.min(1, k) * Math.PI), sw = Math.sin(t * 9 + seed) * 6;
    ctx.fillStyle = 'rgba(40,10,20,.6)'; ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (h < 2) return;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x + sw, y - h * 0.5, x + sw * 0.6, y - h);
    ctx.strokeStyle = '#1a0810'; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#be123c'; ctx.lineWidth = 7.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,180,190,.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fda4af'; for (let i = 1; i < 4; i++) { const f = i / 4; ctx.beginPath(); ctx.arc(x - 4 + (sw * 0.6 + 4) * f + 3, y - h * f, 1.4, 0, Math.PI * 2); ctx.fill(); }
  }
  function makeMapImage(bg, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bg, 0, 0, w, h); return c;
  }

  const api = { WORLD_W: W, WORLD_H: H, setWorld, drawBat, drawBrood, drawRain, preview, isZombie, buildBackground, buildForeground, drawZombie, zombieHeight, eyePos, drawFire, drawFog, drawGlow, glow, ZPAL,
    makeResourceSprites, drawResource, resourceHeight, drawPoi, drawChest, drawSupply, drawBuild, drawBoulder, drawTentacle, makeMapImage, drawTower: null };
  return api;
})();
