const Camp = (() => {
  const ATLAS = { trunk0: [0, 0, 37, 392], trunk1: [38, 0, 38, 392], pine0: [77, 0, 76, 153], pine1: [154, 0, 67, 137], tower: [222, 0, 74, 125], pine2: [297, 0, 62, 120], pine3: [360, 0, 61, 107], far0: [422, 0, 43, 107], post: [466, 0, 10, 98], pine4: [477, 0, 51, 91], far1: [529, 0, 44, 91], hut: [574, 0, 112, 79], far2: [687, 0, 30, 72], lantern: [718, 0, 18, 69], tent: [0, 393, 129, 66], dummy2: [130, 393, 38, 66], dummy3: [169, 393, 42, 66], t2: [212, 393, 282, 63], dummy1: [495, 393, 38, 60], well2: [534, 393, 49, 60], well3: [584, 393, 49, 60], rune3: [634, 393, 27, 59], stump0: [662, 393, 54, 58], far3: [717, 393, 25, 55], m2: [0, 460, 242, 55], stake2: [243, 460, 10, 47], rune2: [254, 460, 26, 47], fence3: [281, 460, 73, 46], t1: [355, 460, 277, 45], stump1: [633, 460, 52, 44], stake1: [686, 460, 10, 44], bough0: [0, 516, 92, 41], stake0: [93, 516, 10, 41], bough1: [104, 516, 71, 40], crates3: [176, 516, 44, 40], m1: [221, 516, 240, 39], pile: [462, 516, 63, 39], s2: [526, 516, 167, 38], fence2: [694, 516, 73, 37], rune1: [0, 558, 26, 35], stump2: [27, 558, 52, 34], fence1: [80, 558, 73, 30], s1: [154, 558, 157, 27], log0: [312, 558, 26, 26], log1: [339, 558, 26, 26], log2: [366, 558, 26, 26], log3: [393, 558, 26, 26], firelogs: [420, 558, 38, 22], fern1: [459, 558, 34, 22], crates1: [494, 558, 23, 22], crates2: [518, 558, 44, 22], pile2: [563, 558, 52, 21], bush1: [616, 558, 45, 20], chest: [662, 558, 29, 20], fern0: [692, 558, 27, 18], bench0: [0, 594, 68, 17], bench1: [69, 594, 62, 17], stone4: [132, 594, 25, 15], fern2: [158, 594, 19, 15], bush0: [178, 594, 31, 14], bush2: [210, 594, 24, 13], tuft5: [235, 594, 12, 13], stumpS: [248, 594, 18, 13], stone3: [267, 594, 16, 11], tuft3: [284, 594, 9, 11], shroom0: [294, 594, 6, 10], shroom1: [301, 594, 10, 10], stone2: [312, 594, 12, 9], tuft4: [325, 594, 14, 9], well1: [340, 594, 41, 9], tuft7: [382, 594, 16, 8], stone1: [399, 594, 9, 7], stone0: [409, 594, 7, 6], tuft0: [417, 594, 7, 6], tuft1: [425, 594, 11, 6], tuft2: [437, 594, 11, 6], tuft6: [449, 594, 5, 4] };
  const CREW = { kirill: [0, 0, 53, 60], andrey: [54, 0, 42, 84], maksim: [97, 0, 44, 86], deni: [142, 0, 50, 68], pes: [193, 0, 53, 52] };
  const FOES = { titan: [0, 0, 167, 219, 69, 216, 8], brood: [0, 219, 172, 122, 86, 119, 8], monster: [0, 341, 107, 112, 53, 111, 1], brute: [107, 341, 79, 105, 32, 102, 8], shielder: [739, 341, 50, 80, 15, 77, 8], spitter: [0, 453, 48, 77, 14, 74, 8], walker: [384, 453, 46, 74, 13, 71, 8], exploder: [752, 453, 47, 74, 14, 71, 8], runner: [0, 530, 44, 65, 12, 62, 8], bat: [352, 530, 58, 27, 29, 61, 8] };
  const LEVELS = 10;
  const NIGHT = {
    1: '0c1b2a 10252f 16323a 1f4541 325a45 547148 81884b b19f50 d9b757 f6d072',
    2: '161628 201e33 302839 47343d 65463f 8b5c3f b27743 d6964a f0b75d ffdc86',
    3: '0e1d2c 122831 193737 24483d 3b5d41 5c7446 868448 b1984d d6b055 f3cd70',
    4: '161b2b 20232f 2f2d36 45393c 61493f 825f44 a67a4c c99654 e6b464 fcd788',
    5: '18223a 243049 344058 4c5264 6a6769 8c7f72 b09878 d1b182 ebce98 fdeabb',
    6: '2b2130 402d33 5e4237 80593f a27a4e c1965c dbb06c f0cb84 fde3a4 fff3cc',
    7: '1c1838 271f4a 382a5c 52386e 744a80 9a5f8c c17a90 df9a96 f5bd9e ffe0b4',
    8: '0c0e1c 11101f 171322 1f1626 2a1a2a 3a212d 532c30 743c34 9c553c c57646',
    9: '1a2230 262f3a 363c42 4f4e49 6f6750 938558 b9a265 d8bf7a f0d896 ffefbc',
    10: '1a2136 262f46 354055 4a5565 656d74 868784 a9a592 cbc2a2 e6dbb6 fbf2d2',
    11: '111b3a 15233f 1a2d46 21394c 2f4a52 465d58 677559 91905e bdae68 e2ce7e',
    12: '0c1f2c 122c32 1a3c39 285040 41663f 677f43 949849 bfaf50 e2c65c f9df7e',
    13: '2a1428 3d1a2c 5a2230 7f2c33 a83c36 cc533a e6733f f39a50 fbbd6a ffdc92',
    14: '2a3038 3a3e42 54524c 75694f 9a8558 bfa366 dcc07c f2da9a fff0c0 fff6d8',
    15: '7a2a1a a83c1c d0541c ee7424 fb9a34 ffbe4c ffd96c ffec94 fff7c0 fffce4',
    16: '1b1a2b 282436 3a303c 543f40 745342 996c46 bf8a4e dfaa5c f6ca78 ffe6a4'
  };
  const DAWN = {
    1: '1d3438 27443f 335547 436850 587c5a 739265 95a973 b8be86 d8d49f f2e9be',
    2: '33283a 443447 5a4350 73565a 8e6d63 a9866e c3a17d d9bb92 ecd4ac fbeacb',
    3: '274442 32534a 426652 567a5a 6f8f63 8ca46f abb980 c8cb96 e0dcb0 f4eccd',
    4: '46404c 574e57 6c6062 85756d 9e8b79 b7a287 cdb898 dfcdac eee0c3 faf1dc',
    5: '474e68 586079 6d758a 858c9b 9ea3aa b6b7b7 cbc8c1 ddd6cb ece5d9 f9f3e9',
    6: '6e5a5c 846f69 9b8576 b29c86 c7b298 d9c7ac e7d8be f2e6d0 faf1e0 fffaee',
    7: '3f3362 4d3f73 604e86 775f98 9073a8 aa8ab5 c1a2bf d5bac9 e6d1d5 f5e7e4',
    8: '231d35 2b233d 352a45 41334d 503f57 624d62 77606e 8f757c a98d8c c2a79e',
    9: '444c58 555c63 6a6e6e 82827a 9b9786 b2ab94 c7bfa5 d9d1b9 e9e2ce f7f1e2',
    10: '46536f 586581 6e7a92 8790a3 a0a7b2 b7bbc0 cbcccc dcdad6 ebe8e2 f8f6f0',
    11: '33476b 3b5173 455d7a 506a80 5d7786 6c858d 7f9596 96a7a1 b0bbae cdd1c0',
    12: '27463e 335747 446a50 597f5a 739466 90a975 aebe88 cace9f e2dfb9 f5eed5',
    13: '5a2636 742e3a 8f383e aa4643 c35a4b d87457 e98f68 f5ab80 fdc69c ffe0bf',
    14: '5f5a58 736c64 8a8172 a29682 b8ab94 ccbfa7 ddd1ba eae1cd f5eee0 fdf9f0',
    15: '7a2a1a a83c1c d0541c ee7424 fb9a34 ffbe4c ffd96c ffec94 fff7c0 fffce4',
    16: '3b2f3e 4e3e4a 665053 806660 9b7f6c b4987b cab18e dcc7a4 ecdcbd faefd8'
  };
  const DAY = {
    1: '1f4632 2a5638 37673f 477a46 5b8d4e 73a059 8fb367 abc47a c8d592 e4e8b4',
    2: '3e3128 503f31 65503c 7c6348 957856 ad8f68 c4a67e d8bd97 e8d3b3 f5e8d0',
    3: '2f5a34 3c6a3a 4b7b41 5c8c49 709e53 87af60 a0c072 bacf89 d3deA5 eaecc6',
    4: '5c4a3a 6f5a46 836c54 987f64 ad9476 c0a98a d1bd9f dfd0b6 ece1ce f7f0e4',
    5: '545d66 66707a 7a848c 8e979d a2aaae b5bcbe c8cdcd d9dcd9 e8eae5 f6f6f1',
    6: '7a6248 90765a a68b6d ba9f80 ccb394 dcc6a9 e8d6bd f2e4d1 f9f0e4 fffaf2',
    7: '5a3f72 6a4c84 7c5b95 8f6ca4 a27fb2 b494bf c6aacc d7c0d9 e6d6e6 f4ecf3',
    8: '2c2430 382e3a 463a46 564954 685a64 7c6e76 92858a a89c9f bfb5b6 d6cecd',
    9: '56563c 666848 787a56 8b8d66 9e9f78 b1b18c c3c2a1 d4d3b7 e4e3cf f3f2e7',
    10: '56687a 687a8b 7c8e9d 91a1ae a6b4be bac6cd cdd6db dee4e6 ecf0f0 f8faf9',
    11: '3f7560 4c846a 5b9376 6da184 82ae93 98bba4 aec8b5 c4d5c8 d9e2da ecefea',
    12: '2f6334 3c743b 4c8644 5f984f 75a95c 8dba6d a7ca82 c1d89c d9e5ba eef1da',
    13: '7a2a2e 933638 ac4543 c25751 d36d62 e08677 ea9f8f f2b8a9 f8d1c6 fde9e3',
    14: '7a6f5a 8d826b a0957e b3a992 c5bca7 d5cdbc e2dccf ede9df f6f3ed fdfcf9',
    15: 'b06a2c c67c34 da9140 e8a64f f2ba62 f8cc79 fcdc94 feeab2 fff4d1 fffbee',
    16: '5a452f 6e563b 836948 997d57 ae9268 c1a77d d2bb95 e0ceaf ecdfca f7f0e5'
  };
  const SKY_NIGHT = ['0c1230', '0f173a', '131e45', '182650', '1e305b', '263b66', '304871', '3d577b'];
  const SKY_DAWN = ['4a639a', '6a7bad', '8f91ba', 'b5a4bd', 'd8b2b4', 'f0bfa4', 'fbd0a0', 'ffe3ac'];
  const SKY_DAY = ['4f8fc9', '5f9cd0', '72a9d6', '87b7dc', '9ec5e1', 'b5d3e6', 'cbe0e9', 'dfebea'];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
  const EYES = {
    andrey: { skin: [20, 23], line: 23, rects: [[15, 21, 3, 4], [23, 21, 3, 4]] },
    maksim: { skin: [18, 22], line: 22, rects: [[13, 20, 3, 5], [21, 20, 4, 5]] },
    deni: { skin: [14, 29], line: -1, rects: [[12, 27, 4, 1], [25, 27, 4, 1]] },
    kirill: { skin: [35, 28], line: 27, rects: [[29, 26, 2, 3], [39, 26, 2, 3]] },
    pes: { skin: [28, 19], line: 18, rects: [[14, 15, 10, 5], [35, 15, 10, 5]] }
  };

  const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  const pack = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const knee = v => (v < 175 ? v : 175 + 80 * (1 - Math.exp(-(v - 175) / 90))) | 0;
  const soft = v => v / (1 + v * .3);
  const mix = (a, b, t) => a + (b - a) * t;
  function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const NOISE = new Float32Array(4096);
  { const r = rng(77); for (let i = 0; i < 4096; i++) NOISE[i] = r(); }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = NOISE[(yi & 63) << 6 | xi & 63], b = NOISE[(yi & 63) << 6 | xi + 1 & 63], c = NOISE[(yi + 1 & 63) << 6 | xi & 63], d = NOISE[(yi + 1 & 63) << 6 | xi + 1 & 63];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }

  const load = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
  function pixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return { w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data }; }

  let sheets = null;
  function assets() { return sheets ||= Promise.all(['/img/camp.png', '/img/crew.png', '/img/foes.png'].map(load)).then(a => { const [atlas, crew, foes] = a.map(pixels); return { atlas, crew, foes }; }); }

  function cut(sheet, x, y, w, h) {
    const n = w * h, r = new Uint8Array(n), g = new Uint8Array(n), b = new Uint8Array(n), a = new Uint8Array(n);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((y + j) * sheet.w + x + i) * 4, p = j * w + i; r[p] = sheet.d[s]; g[p] = sheet.d[s + 1]; b[p] = sheet.d[s + 2]; a[p] = sheet.d[s + 3] > 127 ? 1 : 0; }
    const nx = new Float32Array(n), ny = new Float32Array(n), hgt = new Float32Array(n), tmp = new Float32Array(n), R = 4;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let k = -R; k <= R; k++) if (i + k >= 0 && i + k < w) s += a[j * w + i + k]; tmp[j * w + i] = s; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let k = -R; k <= R; k++) if (j + k >= 0 && j + k < h) s += tmp[(j + k) * w + i]; hgt[j * w + i] = s / 81; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j * w + i; if (!a[p]) continue;
      const gx = (i + 1 < w ? hgt[p + 1] : 0) - (i > 0 ? hgt[p - 1] : 0), gy = (j + 1 < h ? hgt[p + w] : 0) - (j > 0 ? hgt[p - w] : 0);
      nx[p] = clamp(-gx * 4.2, -.95, .95); ny[p] = clamp(-gy * 4.2, -.95, .95);
    }
    return { w, h, r, g, b, a, nx, ny };
  }

  const BOSS = { monster: [.34, 5], brood: [.42, 4], titan: [.5, 3] };
  function waveMix(n) {
    const boss = n % 5 === 0, count = boss ? 4 + n * 2 : 6 + n * 3;
    const w = [['walker', 6], ['runner', n >= 2 ? 3 : 0], ['bat', n >= 2 ? 2.2 : 0], ['spitter', n >= 3 ? 2 : 0], ['exploder', n >= 3 ? 1.4 : 0], ['brute', n >= 4 ? 1 + n / 8 : 0], ['shielder', n >= 6 ? 1.3 + n / 14 : 0]].filter(x => x[1]), sum = w.reduce((s, x) => s + x[1], 0);
    const parts = w.map(([k, v]) => ({ k, n: Math.floor(v / sum * count), f: v / sum * count % 1 })); let left = count - parts.reduce((s, x) => s + x.n, 0);
    parts.slice().sort((a, b) => b.f - a.f).forEach(p => { if (left > 0) { p.n++; left--; } });
    return [...(boss ? [{ k: ['monster', 'brood', 'titan'][(n / 5 - 1) % 3], n: 1, boss: true }] : []), ...parts.filter(p => p.n)];
  }
  function waveList(n) { const out = [], parts = waveMix(n).map(p => ({ ...p })); parts.filter(p => p.boss).forEach(p => out.push(p.k)); const rest = parts.filter(p => !p.boss), total = rest.reduce((s, p) => s + p.n, 0); const acc = rest.map(p => 0); for (let i = 0; i < total; i++) { let best = 0; rest.forEach((p, j) => { acc[j] += p.n / total; if (acc[j] > acc[best]) best = j; }); acc[best] -= 1; out.push(rest[best].k); } return out; }

  class Scene {
    constructor(canvas, opts = {}) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.opts = opts;
      this.fuel = opts.calm || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : .22; this.target = 1; this.flare = 0; this.time = opts.time || 0; this.t = 0; this.hover = null; this.shown = {};
      this.sparks = []; this.logs = []; this.smoke = []; this.listeners = {}; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.visible = true; this.last = 0; this.acc = 0;
    }
    on(name, fn) { (this.listeners[name] ||= []).push(fn); return this; }
    emit(name, v) { (this.listeners[name] || []).forEach(f => f(v)); }

    async start() {
      this.res = await assets();
      this.crew = Object.fromEntries(Object.entries(CREW).map(([k, r]) => [k, cut(this.res.crew, ...r)]));
      this.foeArt = {};
      this.resize();
      new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement);
      new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; if (this.visible) this.kick(); }).observe(this.canvas);
      document.addEventListener('visibilitychange', () => { this.last = 0; this.kick(); });
      this.emit('ready'); this.kick();
      return this;
    }
    foe(key) {
      if (!this.foeArt[key]) { const [x, y, w, h, ax, ay, n] = FOES[key]; this.foeArt[key] = { ax, ay, n, w, h, f: Array.from({ length: n }, (_, i) => cut(this.res.foes, x + i * w, y, w, h)) }; }
      return this.foeArt[key];
    }

    resize() {
      const box = this.canvas.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, vw = box.width, vh = box.height;
      if (vw < 10 || vh < 10) return;
      const need = this.opts.need || [420, 245, 176, 276], fit = this.opts.fit ? this.opts.fit(vw, vh) : vh > vw * .9 ? Math.min(vw / need[2], vh / need[3]) : Math.min(vw / need[0], vh / need[1]);
      const dev = Math.max(1, Math.ceil(dpr), this.opts.fit ? Math.round(fit * dpr) : Math.floor(fit * dpr + .02)), scale = dev / dpr, W = Math.ceil(vw / scale), H = Math.ceil(vh / scale);
      if (W === this.W && H === this.H && scale === this.scale) return;
      Object.assign(this, { W, H, scale, vw, vh });
      this.canvas.width = W; this.canvas.height = H; this.canvas.style.width = W * scale + 'px'; this.canvas.style.height = H * scale + 'px';
      this.image = this.ctx.createImageData(W, H); this.out = new Uint32Array(this.image.data.buffer);
      this.compose(); this.bake(); this.palette(true);
      this.emit('layout', this); this.draw();
    }

    alloc() {
      const n = this.W * this.H;
      this.M = new Uint8Array(n); this.K = new Uint8Array(n); this.SH = new Float32Array(n); this.NX = new Float32Array(n); this.NY = new Float32Array(n); this.BY = new Float32Array(n); this.GN = new Float32Array(n); this.AM = new Float32Array(n);
      this.A0 = new Float32Array(n); this.A1 = new Float32Array(n); this.A = new Float32Array(n); this.L1 = new Float32Array(n); this.L2 = new Float32Array(n); this.sky = new Uint32Array(n);
    }
    put(name, x, by, o = {}) {
      const [ax, ay, w, h] = ATLAS[name], d = this.res.atlas.d, aw = this.res.atlas.w, x0 = Math.round(x - w / 2), y0 = Math.round(by - h + 1), { flip = false, gain = 1, amb = 0, kind = 3, sink = 0, base = by, mat = 0 } = o;
      for (let j = Math.max(0, -y0); j < h - sink && y0 + j < this.H; j++) for (let i = 0; i < w; i++) {
        const X = x0 + i; if (X < 0 || X >= this.W) continue;
        const s = ((ay + j) * aw + ax + (flip ? w - 1 - i : i)) * 4, m = d[s]; if (!m) continue;
        const p = (y0 + j) * this.W + X, b = d[s + 2], nx = ((b >> 4) - 8) / 7;
        this.M[p] = mat || m; this.SH[p] = (d[s + 1] - 128) / 24; this.NX[p] = flip ? -nx : nx; this.NY[p] = ((b & 15) - 8) / 7; this.BY[p] = base; this.GN[p] = gain; this.AM[p] = amb; this.K[p] = kind;
      }
      return { x: x0, y: y0, w, h };
    }

    compose() {
      this.alloc();
      const plan = (this.opts.plan || plans.hero)(this, rng(this.opts.seed || 5));
      this.plan = plan; const { W, H } = this, { fx, fy, gy } = plan, R = rng(91);
      this.occ = plan.occ || [];
      for (let y = gy; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x, e = Math.hypot((x - fx) / plan.clear[0], (y - fy) / plan.clear[1]) + (noise(x * .09, y * .16) - .5) * .55, n = noise(x * .31, y * .62), f = noise(x * .07 + 9, y * .14 + 3);
        const path = plan.path ? Math.abs(x - fx - plan.path * (y - fy) - Math.sin(y * .06) * 7) - 9 - (y - gy) * .16 + (noise(x * .2, y * .3) - .5) * 10 : 9;
        const dirt = e < 1 || path < 0;
        this.M[p] = dirt ? 4 : 3; this.SH[p] = (n - .5) * (dirt ? 1.1 : 1.5) + (f - .5) * 1.3; this.NX[p] = (noise(x * .4 + 20, y * .8) - .5) * .5; this.NY[p] = -.9; this.BY[p] = y; this.GN[p] = 1; this.K[p] = 2; this.AM[p] = 0;
        if (dirt && R() < .012) { this.M[p] = 5; this.SH[p] = .7; }
      }
      for (let x = 0; x < W; x++) { const top = gy - 9 - Math.round(noise(x * .13, 7) * 9 + noise(x * .5, 2) * 4); for (let y = Math.max(0, top); y < gy; y++) { const p = y * W + x; this.M[p] = 11; this.K[p] = 1; this.BY[p] = gy - 40; this.GN[p] = .2; this.AM[p] = .1 - (y - top) * .07; this.SH[p] = (noise(x * .7, y * .9) - .5) * .9; this.NY[p] = 0; } }
      plan.items.slice().sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y)).forEach(i => { const r = this.put(i.s, i.x, i.y, i); if (i.id) this.shown[i.id] = r; });
      if (plan.title) this.titleBox = plan.title(this);
      this.makeSky(); this.heroes = plan.heroes.map(h => ({ ...h, art: this.crew[h.key], seed: h.x * 3.7 })); this.foes = (plan.foes || []).map(f => ({ ...f, art: this.foe(f.key), px: f.far, phase: Math.abs(f.far) % 8 })); if (this.wave) { const w = this.wave; this.wave = 0; this.setWave(w, true); }
      this.rects = Object.fromEntries(this.heroes.map(h => [h.key, { x: Math.round(h.x - h.art.w / 2), y: h.y - (h.lift || 0) - h.art.h + 1, w: h.art.w, h: h.art.h }]));
      this.fire = { x: fx, y: fy };
      this.eyes = []; const er = rng(17);
      for (let i = 0; i < W * .16; i++) { const x = Math.round(er() * W), y = Math.round(gy - 34 + er() * 40); if (Math.abs(x - fx) < W * .2 || y < 2 || y > gy + 2) continue; this.eyes.push({ x, y, c: er() < .5 ? 0 : 1, s: er() * 20, on: 0, big: er() < .35 }); }
    }

    makeSky() {
      const { W, H } = this, gy = this.plan.gy, top = this.plan.skyTop ?? 0;
      this.skyBand = new Uint8Array(W * H); this.stars = []; const r = rng(3);
      for (let y = 0; y < Math.min(H, gy + 2); y++) for (let x = 0; x < W; x++) { const v = clamp((y - top) / (gy - 16 - top), 0, 1) * 7 + (BAYER[(y & 3) << 2 | x & 3] - .5) * .95 + (noise(x * .025, y * .05) - .5) * 1.1; this.skyBand[y * W + x] = clamp(Math.round(v), 0, 7); }
      const n = Math.round(W * gy / 620); for (let i = 0; i < n; i++) { const x = r() * W | 0, y = Math.pow(r(), 1.5) * gy * .8 | 0; this.stars.push({ p: y * W + x, x, y, m: r(), s: r() * 6 }); }
    }

    bake() {
      const { W, H, M, K, NX, NY, BY, GN, SH, AM } = this, { fx, fy, gy } = this.plan, DZ = 2.3, Df = (fy - gy) * DZ, zf = 17, RR = this.plan.reach || 104, G = this.plan.power || 9.4;
      const lamps = this.plan.lamps || [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x, m = M[p]; if (!m) continue;
        const nx = NX[p], ny = NY[p], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), by = BY[p], D = (by - gy) * DZ, Z = by - y, k = K[p], ground = k === 2 && by === y, dith = (BAYER[(y & 3) << 2 | x & 3] - .47) * (k === 5 ? .5 : .9);
        const vig = clamp((y - (H - 34)) / 34, 0, 1);
        let amb = (ground ? .75 : 1.15) + Math.max(0, -nx * .5 - ny * .72) * 1.35 + SH[p] * .8 + AM[p] + dith - vig * .5;
        this.A1[p] = (ground ? 4.6 : 3.5) + Math.max(0, -ny * .8 + nx * .35) * 2.1 + SH[p] * .85 + AM[p] * .35 + dith + (k === 4 ? .5 : k === 1 ? -1.7 : 0);
        for (const l of lamps) { const dx = l.x - x, dy = (l.y - 26) - y, d = Math.hypot(dx, dy, 14), nd = Math.max(0, (nx * dx + ny * dy + nz * 14) / d * .7 + .3); amb += (ground ? .8 : nd) * l.p / (1 + (d / l.r) ** 2.4); }
        this.A0[p] = amb;
        for (let q = 0; q < 2; q++) {
          const lx0 = fx + (q ? 5 : -5), lx = lx0 - x, lz = Df - D, ly = Z - zf, d = Math.hypot(lx, ly, lz) * (k === 4 ? this.plan.near || 1 : 1) + .01;
          let nd = ground ? .5 + .5 * clamp(1.4 - d / 190, 0, 1) : k === 4 ? .3 + .7 * Math.max(0, (nx * lx + ny * ly + nz * 34) / Math.hypot(lx, ly, 34)) : Math.max(0, (nx * lx + ny * ly + nz * lz) / d * .78 + .22);
          let f = GN[p] / (1 + Math.pow(d / RR, 2.15)), sh = 1;
          if (k !== 4) for (const o of this.occ) {
            const ox = o.x - lx0, od = (o.y - gy) * DZ - Df, vx = x - lx0, vd = D - Df, L2 = vx * vx + vd * vd; if (L2 < 60) continue;
            const t = (ox * vx + od * vd) / L2; if (t < .06 || t > .93) continue;
            const dist = Math.abs(ox * vd - od * vx) / Math.sqrt(L2); if (dist > o.r) continue;
            const zr = zf + (Z - zf) * t; if (zr > o.h || zr < -2) continue;
            const soft = clamp((o.r - dist) / (o.r * .5), 0, 1) * clamp((o.h - zr) / 6, 0, 1); sh = Math.min(sh, 1 - .78 * soft);
          }
          const v = G * .5 * nd * f * sh; (q ? this.L2 : this.L1)[p] = ground ? v / (1 + v * .13) : k === 4 ? v : v / (1 + v * .055);
        }
      }
      this.applyTime();
      for (const h of this.heroes) { const n = h.art.w * h.art.h; h.L = new Float32Array(n); for (let j = 0; j < h.art.h; j++) for (let i = 0; i < h.art.w; i++) { const p = j * h.art.w + i; if (!h.art.a[p]) continue; const nx = h.flip ? -h.art.nx[p] : h.art.nx[p]; h.L[p] = soft(this.lit(h.x - h.art.w / 2 + i, h.y - (h.lift || 0) - h.art.h + 1 + j, h.y, nx, h.art.ny[p])); } }
    }
    lit(x, y, by, nx, ny) {
      const { fx, fy, gy } = this.plan, lx = fx - x, lz = Math.max(-10, (fy - by) * 2.3) + 34, ly = by - y - 17, d = Math.hypot(lx, ly, lz) + .01, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      return Math.max(0, (nx * lx + ny * ly + nz * lz) / d * .72 + .28) / (1 + Math.pow(d / ((this.plan.reach || 104) * 1.22), 2.1));
    }

    get day() { return Math.min(1, this.time * 2); }
    applyTime() { const { A, A0, A1, day } = this; for (let p = 0; p < A.length; p++) A[p] = A0[p] + (A1[p] - A0[p]) * day; }
    setTime(v) { v = clamp(v, 0, 1); if (Math.abs(v - this.time) < .004 && v !== 0 && v !== 1 || v === this.time) return; this.time = v; this.applyTime(); this.palette(true); if (this.still) this.draw(); }
    palette() {
      const t = this.time, late = t > .5, u = late ? t * 2 - 1 : t * 2, P = this.pal = new Uint32Array(17 * LEVELS), from = late ? DAWN : NIGHT, to = late ? DAY : DAWN, blend = (a, b) => { const x = hex(a), y = hex(b); return pack(...x.map((v, i) => Math.round(mix(v, y[i], u)))); };
      for (let m = 1; m <= 16; m++) { const a = from[m].split(' '), b = to[m].split(' '); for (let l = 0; l < LEVELS; l++) P[m * LEVELS + l] = blend(a[l], b[l]); }
      this.skyPal = (late ? SKY_DAWN : SKY_NIGHT).map((h, i) => blend(h, (late ? SKY_DAY : SKY_DAWN)[i]));
      if (this.skyBand) for (let p = 0; p < this.sky.length; p++) this.sky[p] = this.skyPal[this.skyBand[p]];
    }

    restate(state) { this.opts.state = { ...this.opts.state, ...state }; if (!this.image) return; this.shown = {}; this.compose(); this.bake(); this.palette(); this.emit('layout', this); this.draw(); }
    stoke(n = 1) {
      if (this.still) { this.target = this.fuel = Math.min(1.35, this.fuel + .3); this.draw(); this.emit('stoke', this.fuel); return; }
      const from = this.plan.pile || { x: this.fire.x + 90, y: this.fire.y };
      for (let i = 0; i < n; i++) this.logs.push({ x0: from.x, y0: from.y - 14, t: -i * .16, a: Math.random() * 4 });
      this.emit('throw');
    }
    kick() { if (!this.raf && this.visible && !document.hidden && this.image) this.raf = requestAnimationFrame(n => this.tick(n)); }
    tick(now) {
      this.raf = 0; if (!this.visible || document.hidden) { this.last = 0; return; }
      const dt = this.last ? Math.min(.1, (now - this.last) / 1000) : .016; this.last = now; this.acc += dt;
      if (this.acc >= 1 / 25) { this.step(Math.min(.09, this.acc)); this.acc = 0; this.draw(); }
      if (!this.still) this.kick();
    }
    step(dt) {
      this.t += dt; const o = this.opts, low = o.low ?? .5;
      if (this.t > 2.2 && !o.calm) this.target = Math.max(low, this.target - dt / (o.burn || 95));
      this.fuel += (this.target - this.fuel) * Math.min(1, dt * (this.fuel < this.target ? 2.2 : 1.2)); this.flare *= Math.exp(-dt * 2.1);
      for (const l of this.logs) { l.t += dt / .62; if (l.t >= 1) { l.done = true; this.target = Math.min(1.4, this.target + .32); this.flare = Math.min(1.4, this.flare + 1); for (let i = 0; i < 26; i++) this.spark(true); this.emit('stoke', this.target); } }
      this.logs = this.logs.filter(l => !l.done);
      if (Math.random() < dt * 13 * this.fuel) this.spark(false);
      for (const s of this.sparks) { s.life -= dt; s.x += (s.vx + Math.sin(this.t * 3 + s.s) * 9) * dt; s.y += s.vy * dt; s.vy *= 1 - dt * .35; s.vx *= 1 - dt * .8; } this.sparks = this.sparks.filter(s => s.life > 0);
      if (this.smoke.length < 15 && Math.random() < dt * 2.6) this.smoke.push({ x: this.fire.x + (Math.random() - .5) * 8, y: this.fire.y - 40 * this.fuel, r: 4, a: 0, s: Math.random() * 9 });
      for (const s of this.smoke) { s.a += dt; s.y -= dt * (13 - s.a * .35); s.x += dt * (3.2 + Math.sin(this.t * .5 + s.s) * 4); s.r += dt * 1.5; } this.smoke = this.smoke.filter(s => s.a < 13 && s.y > -20);
      const near = this.near = clamp((1.02 - this.fuel - this.flare * .5) / (1.02 - low), 0, 1) * (1 - this.day);
      for (const f of this.foes) { const goal = f.goal ?? mix(f.far, f.near, f.night ? 1 - this.day : near) + (this.day > .5 ? (f.far - f.near) * 1.6 : 0), d = goal - f.px, sp = f.goal != null ? f.speed : d * (f.near - f.far) > 0 ? f.speed || 7 : 26; f.walk = Math.abs(d) > .6; if (f.walk) { f.px += Math.sign(d) * Math.min(Math.abs(d), sp * dt); f.phase += dt * sp * .62; } f.back = f.walk && (f.goal != null ? d > 0 : d * (f.near - f.far) < 0); if (!f.walk) f.phase += dt * (f.idle ?? 1.1); if (f.gone && !f.walk) f.dead = true; }
      if (this.foes.some(f => f.dead)) this.foes = this.foes.filter(f => !f.dead);
      const n = noise(this.t * 3.1, 1) * .6 + noise(this.t * 7.7, 5) * .4; this.fl = n; this.sway = noise(this.t * 2.3, 9);
      if (o.onlight) o.onlight(this.light());
    }
    light() { return (.42 + .58 * Math.min(1.2, this.fuel)) * (.92 + .16 * (this.fl ?? .5)) + this.flare * .28; }
    spark(burst) { this.sparks.push({ x: this.fire.x + (Math.random() - .5) * (burst ? 16 : 10), y: this.fire.y - 12 - Math.random() * 18, vx: (Math.random() - .5) * (burst ? 60 : 16), vy: -(burst ? 46 + Math.random() * 70 : 22 + Math.random() * 30), life: .8 + Math.random() * 1.9, s: Math.random() * 9 }); }

    draw() {
      if (!this.pal) return;
      if (this.still) for (const f of this.foes) f.px = f.goal ?? mix(f.far, f.near, f.night ? 1 - this.day : 0);
      const { W, H, M, A, L1, L2, pal, sky, out, K } = this, day = this.day, F = this.light() * (1 - day * .62), sw = (this.sway ?? .5), a = F * (.55 + .9 * sw), b = F * (1.45 - .9 * sw), n = W * H;
      for (let p = 0; p < n; p++) { const m = M[p]; if (m === 0) { out[p] = sky[p]; continue; } const v = A[p] + a * L1[p] + b * L2[p]; out[p] = pal[m * 10 + (v < 0 ? 0 : v > 9 ? 9 : v | 0)]; }
      this.drawStars(); if (day > .02) this.drawSun(); this.drawEyes(F); this.drawSmoke(F);
      for (const f of this.foes) this.drawFoe(f, F);
      const back = this.heroes.filter(h => h.y <= this.fire.y), front = this.heroes.filter(h => h.y > this.fire.y);
      for (const h of back) this.drawHero(h, F);
      this.drawFlame(); for (const h of front) this.drawHero(h, F);
      if (this.plan.cover) this.plan.cover.forEach(c => this.over(c, a, b));
      this.drawLogs(F); this.drawSparks();
      this.ctx.putImageData(this.image, 0, 0);
    }
    set(x, y, c) { if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.out[y * this.W + x] = c; }
    drawStars() {
      const v = 1 - this.day * 1.6; if (v <= 0) return; const { W, out, K } = this;
      for (const s of this.stars) { if (K[s.p]) continue; const tw = this.still ? .7 : .55 + .45 * Math.sin(this.t * (1 + s.m * 1.7) + s.s); if (tw * v < .25) continue; out[s.p] = s.m > .8 ? pack(255, 236, 196) : tw > .72 ? pack(190, 206, 236) : pack(116, 138, 184); if (s.m > .93 && tw > .7) { const c = pack(110, 130, 180); for (const d of [-1, 1, -W, W]) if (!K[s.p + d] && s.p + d > 0) out[s.p + d] = c; } }
    }
    drawSun() {
      const { W, out, K } = this, t = this.day, sx = this.plan.sun?.x ?? this.plan.fx, sy = Math.round(mix(this.plan.gy + 10, (this.plan.sun?.y ?? this.plan.gy - 62), t * t) - Math.max(0, this.time - .5) * 150), R = 17;
      for (let y = sy - 46; y <= sy + 46; y++) { if (y < 0 || y >= this.H) continue; for (let x = sx - 46; x <= sx + 46; x++) { if (x < 0 || x >= W) continue; const p = y * W + x; if (K[p] > 0) continue; const d = Math.hypot(x - sx, y - sy); if (d < R) out[p] = pack(255, 246, 214); else if (d < 45 && (45 - d) / 28 * t * .8 > BAYER[(y & 3) << 2 | x & 3]) out[p] = pack(255, 232, 178); } }
    }
    drawEyes(F) {
      const { W, A, L1, L2, M } = this; if (this.day > .3) return;
      for (const e of this.eyes) {
        const p = e.y * W + e.x, lv = M[p] ? A[p] + F * (L1[p] + L2[p]) : 9, want = lv < (e.on ? 2.1 : 1.8) && lv > .2 && noise(this.t * .16 + e.s, e.s) > .46 ? 1 : 0; e.on = this.still ? want : clamp(e.on + (want ? .06 : -.2), 0, 1);
        if (e.on < .5 || !this.still && (this.t * .8 + e.s) % 3.7 < .13) continue;
        const c = e.c ? pack(255, 190, 72) : pack(255, 96, 74), g = e.big ? 5 : 3; this.set(e.x, e.y, c); this.set(e.x + g, e.y, c); if (e.big) { this.set(e.x + 1, e.y, c); this.set(e.x + g - 1, e.y, c); this.set(e.x, e.y - 1, c); this.set(e.x + g, e.y - 1, c); }
      }
    }
    drawSmoke(F) {
      const { W, H, out, K } = this, day = this.day;
      for (const s of this.smoke) {
        const al = Math.min(1, s.a * .5) * clamp((13 - s.a) / 9, 0, 1) * .62, R = s.r, warm = clamp(1 - (this.fire.y - s.y) / 130, 0, 1) * F, cr = mix(74 + warm * 90, 214, day) | 0, cg = mix(84 + warm * 48, 206, day) | 0, cb = mix(122 + warm * 4, 214, day) | 0;
        for (let y = Math.max(0, s.y - R | 0); y < Math.min(H, s.y + R); y++) for (let x = Math.max(0, s.x - R | 0); x < Math.min(W, s.x + R); x++) {
          const p = y * W + x; if (K[p] > 1) continue; const dx = (x - s.x) / R, dy = (y - s.y) / R, q = 1 - dx * dx - dy * dy; if (q <= 0) continue;
          if (q * al * (.5 + noise(x * .12 + s.s, y * .12 - this.t * .5)) > BAYER[(y & 3) << 2 | x & 3] * .9 + .06) { const c = out[p]; out[p] = pack((c & 255) + cr >> 1, (c >> 8 & 255) + cg >> 1, (c >> 16 & 255) + cb >> 1); }
        }
      }
    }
    shade(r, g, b, L, day) {
      const nr = .34 + L * 1.5, ng = .38 + L * 1.12, nb = .56 + L * .66, dr = .84, dg = .8, db = .82;
      return pack(knee(r * mix(nr, dr + L * .25, day)), knee(g * mix(ng, dg + L * .18, day)), knee(b * mix(nb, db + L * .06, day)));
    }
    drawHero(h, F) {
      const { art, flip } = h, x0 = Math.round(h.x - art.w / 2), y0 = h.y - (h.lift || 0) - art.h + 1, hot = this.hover === h.key, breathe = this.still ? 0 : Math.sin(this.t * 1.9 + h.seed) > .25 ? 1 : 0, split = Math.round(art.h * (h.split || .66)), day = this.day, eyes = EYES[h.key], blink = !this.still && (this.t + h.seed) % 4.3 < .14;
      const at = (i, j) => i >= 0 && j >= 0 && i < art.w && j < art.h && art.a[j * art.w + i];
      for (let j = 0; j < art.h; j++) {
        const dy = j < split ? -breathe : 0, y = y0 + j + dy; if (y < 0 || y >= this.H) continue;
        for (let i = 0; i < art.w; i++) {
          const x = x0 + (flip ? art.w - 1 - i : i); if (x < 0 || x >= this.W) continue; const p = j * art.w + i;
          if (!art.a[p]) { if (hot && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) this.out[y * this.W + x] = pack(255, 214, 120); continue; }
          const L = Math.floor((h.L[p] * F * 1.32 + (hot ? .18 : 0)) * 13 + BAYER[(y & 3) << 2 | x & 3]) / 13; this.out[y * this.W + x] = this.shade(art.r[p], art.g[p], art.b[p], L, day);
          if (j === split && breathe) this.out[(y - 1) * this.W + x] = this.out[y * this.W + x];
        }
      }
      if (hot) for (let i = 1; i < art.w - 1; i++) if (at(i, 0)) this.set(x0 + (flip ? art.w - 1 - i : i), y0 - breathe - 1, pack(255, 214, 120));
      const px = i => x0 + (flip ? art.w - 1 - i : i);
      if (blink && eyes) {
        const s = this.out[(y0 + eyes.skin[1] - breathe) * this.W + px(eyes.skin[0])], lid = pack((s & 255) * .4 | 0, (s >> 8 & 255) * .34 | 0, (s >> 16 & 255) * .4 | 0);
        for (const [ex, ey, ew, eh] of eyes.rects) for (let j = ey; j < ey + eh; j++) for (let i = ex; i < ex + ew; i++) this.set(px(i), y0 + j - breathe, j === eyes.line ? lid : s);
      }
      if (h.key === 'kirill' && !this.still) { const ex = px(44), ey = y0 + 36 - breathe; this.set(ex, ey, noise(this.t * 1.3, 40) > .5 ? pack(255, 170, 80) : pack(214, 84, 44)); for (let i = 1; i < 9; i++) { const q = (this.t * .55 + i / 9) % 1; if (q > .1) { const sx = Math.round(ex + Math.sin(this.t * 1.4 + q * 6) * q * 3.5), sy = Math.round(ey - 1 - q * 21), p = sy * this.W + sx; if (sy > 0 && BAYER[(sy & 3) << 2 | sx & 3] > q * .9) { const c = this.out[p]; this.out[p] = pack((c & 255) + 190 >> 1, (c >> 8 & 255) + 190 >> 1, (c >> 16 & 255) + 205 >> 1); } } } }
    }
    drawFoe(f, F) {
      const A = f.art, fr = A.f[Math.floor(f.phase) % A.n & 7] || A.f[0], left = (f.far ?? f.goal) < this.fire.x, flip = left ? !!f.back : !f.back, day = this.day;
      const x0 = Math.round(f.px - (flip ? A.w - 1 - A.ax : A.ax)), y0 = f.y - A.ay, reach = (this.plan.reach || 104) * .95, side = Math.sign(this.fire.x - f.px), fall = F * 1.5 / (1 + Math.pow(Math.hypot(this.fire.x - f.px, (this.fire.y - f.y) * 2.3, 30) / (reach * 1.35), 2.2));
      for (let j = 0; j < A.h; j++) { const y = y0 + j; if (y < 0 || y >= this.H) continue; for (let i = 0; i < A.w; i++) { const p = j * A.w + i; if (!fr.a[p]) continue; const x = x0 + (flip ? A.w - 1 - i : i); if (x < 0 || x >= this.W) continue; const q = y * this.W + x; if (this.K[q] === 5) continue;
        const nx = flip ? -fr.nx[p] : fr.nx[p], nd = Math.max(0, nx * side * .85 + .3), L = nd * fall + Math.max(0, -fr.ny[p] - .25) * .2, eye = fr.r[p] > 190 && fr.g[p] > 90 && j < A.h * .5 && fr.r[p] + fr.g[p] + fr.b[p] > 380 && nx < .8;
        this.out[q] = eye && fr.b[p] < 150 && day < .5 ? pack(fr.r[p], fr.g[p], fr.b[p]) : this.shade(fr.r[p] * .95 + 8, fr.g[p] * .95 + 10, fr.b[p] + 16, Math.floor(L * 9 + BAYER[(y & 3) << 2 | x & 3] * .8) / 9, day); } }
    }
    setWave(n, now) {
      if (n === this.wave) return; this.wave = n; const list = waveList(n), { x0, y0, x1, rows, gap } = this.plan.field, r = rng(n * 7 + 1), pool = this.foes.filter(f => !f.gone), next = [];
      const small = list.filter(k => !BOSS[k]), per = Math.ceil(small.length / rows), step = Math.min(gap, (x1 - x0) / Math.max(1, per));
      const big = small.filter(k => k === 'brute' || k === 'shielder'), rest = small.filter(k => k !== 'brute' && k !== 'shielder'), order = [];
      rest.forEach((k, i) => order.push(k)); big.forEach((k, i) => order.splice(Math.floor((i + .5) / big.length * order.length), 0, k));
      list.filter(k => BOSS[k]).forEach(k => next.push({ key: k, goal: Math.round(x0 + (x1 - x0) * BOSS[k][0]), y: y0 + BOSS[k][1], idle: .7 }));
      order.forEach((k, i) => { const row = i % rows, col = Math.floor(i / rows); next.push({ key: k, goal: Math.round(x0 + col * step + row * 9 + (r() - .5) * 9), y: Math.round(y0 + 6 + row * this.plan.field.dy + (r() - .5) * 4) - (k === 'bat' ? 26 + (r() * 34 | 0) : 0), idle: k === 'bat' ? 11 : .8 + r() }); });
      const made = next.map(f => { const i = pool.findIndex(p => p.key === f.key); const old = i >= 0 ? pool.splice(i, 1)[0] : null; return { ...f, art: this.foe(f.key), px: now || this.still ? f.goal : old ? old.px : this.W + 20 + r() * 120, phase: old ? old.phase : r() * 8, speed: f.key === 'bat' ? 120 : 70 }; });
      this.foes = [...pool.map(f => ({ ...f, goal: this.W + 160, gone: true, speed: 150 })), ...made].sort((a, b) => a.y - b.y); if (this.still) { this.foes = this.foes.filter(f => !f.gone); this.draw(); }
    }
    drawFlame() {
      const { x: fx, y: fy } = this.fire, t = this.still ? 3.1 : Math.floor(this.t * 16) / 16, k = clamp(this.fuel * (1 - this.day * .74) + this.flare * .45, .1, 1.7), fs = this.plan.flame || 1, hF = Math.round((17 + 40 * k) * fs), wF = (9 + 9.5 * Math.min(1.35, k)) * (.4 + fs * .6), C = [pack(120, 26, 28), pack(206, 58, 28), pack(244, 118, 32), pack(255, 184, 62), pack(255, 236, 150), pack(255, 252, 226)];
      const tongues = [[0, 1, 1, 0], [-.5, .66, .62, 1.9], [.52, .72, .6, 4.1], [-.84, .36, .42, 6.3], [.86, .4, .42, 8.8]];
      for (let j = 0; j < hF + 8; j++) for (let i = -Math.ceil(wF + 6); i <= wF + 6; i++) {
        let best = 0; const nz = noise(i * .17 + 11, j * .1 - t * 4.6) * .62 + noise(i * .38 + 3, j * .2 - t * 8.1) * .38;
        for (const [ox, th, tw, s] of tongues) {
          const h = hF * th * (.86 + .28 * noise(t * 2.6 + s, s)), v = j / h; if (v > 1.15) continue;
          const sway = Math.sin(t * 2.9 + v * 2.3 + s) * v * v * 4.6 + (noise(t * 2.2 + s, 30) - .5) * v * 9, u = (i - ox * wF * (1 - v * .45) - sway) / (wF * tw * (1 - Math.pow(Math.min(1, v), 1.6) * .88) * (.66 + Math.min(1, v * 5) * .34));
          const q = (1 - Math.pow(Math.abs(u), 1.8)) * (1.16 - v * .84) * (.62 + tw * .4) + (nz - .5) * (.4 + v * 1.35); if (q > best) best = q;
        }
        if (best <= .1) continue; this.set(fx + i, fy - 8 - j, C[best > .97 ? 5 : best > .72 ? 4 : best > .5 ? 3 : best > .32 ? 2 : best > .19 ? 1 : 0]);
      }
      for (let i = -11; i <= 11; i++) if (noise(i * .7, t * 1.7) > .42) this.set(fx + i, fy - 5 - (noise(i, 3) * 4 | 0), C[2 + (noise(i * .5 + 4, t * 2) * 3 | 0)]);
    }
    over(c, a, b) {
      const [ax, ay, w, h] = ATLAS[c.s], d = this.res.atlas.d, aw = this.res.atlas.w, x0 = Math.round(c.x - w / 2), y0 = Math.round(c.y - h + 1);
      if (!c.L || c.W !== this.W) { c.W = this.W; c.L = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((ay + j) * aw + ax + (c.flip ? w - 1 - i : i)) * 4, q = d[s + 2]; let nx = ((q >> 4) - 8) / 7; if (c.flip) nx = -nx; c.L[j * w + i] = this.lit(x0 + i, y0 + j, c.y, nx, ((q & 15) - 8) / 7) * 9; } }
      for (let j = 0; j < h; j++) { const y = y0 + j; if (y < 0 || y >= this.H) continue; for (let i = 0; i < w; i++) { const x = x0 + i, s = ((ay + j) * aw + ax + (c.flip ? w - 1 - i : i)) * 4, m = d[s]; if (!m || x < 0 || x >= this.W) continue; const v = mix(1.1, 4, this.day) + (d[s + 1] - 128) / 24 * .8 + c.L[j * w + i] * (a + b) * .5 + (BAYER[(y & 3) << 2 | x & 3] - .47); this.out[y * this.W + x] = this.pal[m * 10 + (v < 0 ? 0 : v > 9 ? 9 : v | 0)]; } }
    }
    drawLogs(F) {
      for (const l of this.logs) { if (l.t < 0) continue; const t = l.t, x = mix(l.x0, this.fire.x, t), y = mix(l.y0, this.fire.y - 10, t) - Math.sin(t * Math.PI) * 46, k = Math.floor(t * 11 + l.a) & 3, [ax, ay, w, h] = ATLAS['log' + k], d = this.res.atlas.d, aw = this.res.atlas.w;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((ay + j) * aw + ax + i) * 4, m = d[s]; if (!m) continue; const v = 1.6 + (d[s + 1] - 128) / 24 * .8 + F * (2.5 + t * 3.4) * (.6 + .4 * ((d[s + 2] & 15) - 8) / 7); this.set(Math.round(x - w / 2 + i), Math.round(y - h / 2 + j), this.pal[m * 10 + (clamp(v, 0, 9) | 0)]); } }
    }
    drawSparks() { for (const s of this.sparks) { const x = s.x | 0, y = s.y | 0; this.set(x, y, s.life > 1 ? pack(255, 226, 138) : s.life > .45 ? pack(255, 150, 54) : pack(188, 58, 34)); } }
    css(r) { const s = this.scale; return { left: r.x * s, top: r.y * s, width: r.w * s, height: r.h * s }; }
  }

  const plans = {
    forest(s, r, gy, o = {}) {
      const { W } = s, items = [], open = o.open ?? .22, cx = o.cx ?? W / 2, half = W / 2;
      const row = (names, step, y, jit, opt) => { for (let x = -10 + r() * step; x < W + 14; x += step * (.72 + r() * .56)) { const e = Math.abs(x - cx) / half; if (opt.gap && e < opt.gap) continue; const k = names[Math.min(names.length - 1, Math.floor((1 - Math.min(1, Math.max(0, (e - open) / (1 - open)))) * names.length * .9 + r() * .7))]; items.push({ s: k, x, y: y + (r() - .5) * jit, flip: r() < .5, ...opt, z: y - 60 }); } };
      row(['far0', 'far1', 'far2', 'far3'], 19, gy - 14, 5, { kind: 1, gain: .1, amb: 2.1 });
      row(['far0', 'far1', 'far2', 'far3'], 23, gy - 6, 5, { kind: 1, gain: .34, amb: 1.05, gap: .03 });
      row(['pine1', 'pine2', 'pine3', 'pine4'], 34, gy + 2, 6, { kind: 2, gain: .92, gap: open + .02 });
      for (let x = r() * 20; x < W; x += 15 + r() * 22) items.push({ s: r() < .55 ? 'bush' + (r() * 3 | 0) : 'fern' + (r() * 3 | 0), x, y: gy + 4 + r() * 8, flip: r() < .5, kind: 2 });
      return items;
    },
    ground(s, r, items, p, keep = []) {
      const { W, H } = s, { fx, fy, gy } = p, n = W * (H - gy) / 170;
      for (let i = 0; i < n; i++) { const x = r() * W, y = gy + 6 + r() * (H - gy + 4), e = Math.hypot((x - fx) / p.clear[0], (y - fy) / p.clear[1]); if (e < 1.04 + r() * .25 || keep.some(k => Math.abs(x - k[0]) < k[2] && Math.abs(y - k[1]) < k[3])) continue; const q = r(); items.push({ s: q < .8 ? 'tuft' + (r() * 8 | 0) : q < .87 ? 'stone' + (r() * 3 | 0) : q < .95 ? 'fern' + (r() * 3 | 0) : 'shroom' + (r() * 2 | 0), x, y, flip: r() < .5, kind: 2 }); }
      for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .2; items.push({ s: 'stone' + (i % 3), x: fx + Math.cos(a) * 26, y: fy + 3 + Math.sin(a) * 8, flip: i % 2 === 1, amb: .5, gain: 1.2 }); }
      items.push({ s: 'firelogs', x: fx, y: fy + 1, gain: 1.2 });
    },
    hero(s, r) {
      const { W, H } = s, tall = H > W * .85, fx = Math.round(W / 2);
      if (tall) {
        const fy = Math.round(H - Math.max(74, H * .235)), gy = fy - 50, p = { fx, fy, gy, clear: [66, 22], reach: 92, power: 9.6, near: .46 };
        const items = plans.forest(s, r, gy, { open: .1 }); plans.ground(s, r, items, p);
        items.push({ s: 'tent', x: fx - 46, y: gy + 13, kind: 3, flip: false }, { s: 'pile2', x: fx + 72, y: gy + 26 });
        p.items = items; p.pile = { x: fx + 66, y: gy + 24 };
        p.heroes = [{ key: 'andrey', x: fx - 25, y: fy - 15 }, { key: 'maksim', x: fx + 25, y: fy - 15 }, { key: 'deni', x: fx + 60, y: fy - 3, flip: true }, { key: 'kirill', x: fx - 57, y: fy + 3 }, { key: 'pes', x: fx + 48, y: fy + 22, flip: true }];
        p.foes = [{ key: 'walker', far: -30, near: 4, y: gy + 12, speed: 4 }, { key: 'runner', far: W + 30, near: W - 6, y: gy + 9, speed: 5 }];
        p.cover = [{ s: 'bench1', x: fx - 58, y: fy + 10 }, { s: 'tuft4', x: fx + 40, y: fy + 25 }, { s: 'tuft7', x: fx + 58, y: fy + 26 }];
        p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 60 })); p.sun = { x: fx + 34, y: gy - 74 };
        const top = Math.round(Math.max(26, H * .115)); p.title = q => { const a = { kind: 4, gain: 1.75, amb: 1.3, base: fy }; const u = q.put('s1', fx, top + 27, a), v = q.put('s2', fx, top + 69, a); return { x: Math.min(u.x, v.x), y: u.y, w: Math.max(u.w, v.w), h: v.y + v.h - u.y }; };
        return p;
      }
      const fy = Math.round(H - (H > 292 ? 48 : 36)), gy = fy - 56, p = { fx, fy, gy, clear: [128, 33], reach: 112, power: 9.8, path: -.35 };
      const items = plans.forest(s, r, gy, { open: .3 }); plans.ground(s, r, items, p, [[fx - 150, fy + 14, 40, 12]]);
      items.push({ s: 'tent', x: fx - 122, y: gy + 19 }, { s: 'pile', x: fx - 166, y: fy + 8 }, { s: 'stone4', x: fx + 196, y: fy + 4 }, { s: 'stone3', x: fx + 190, y: fy - 14 }, { s: 'shroom1', x: fx - 122, y: fy + 27 }, { s: 'shroom0', x: fx - 113, y: fy + 29 });
      items.push({ s: 'trunk0', x: 5, y: H + 6, kind: 5, z: 9999, gain: 3.2 }, { s: 'trunk1', x: W - 6, y: H + 6, kind: 5, z: 9999, gain: 3.2 }, { s: 'bough0', x: 40, y: 58, kind: 5, z: 10001, gain: 1.6, base: H }, { s: 'bough1', x: W - 32, y: 74, kind: 5, z: 10001, gain: 1.6, flip: true, base: H }, { s: 'fern1', x: 30, y: H + 2, kind: 5, z: 10000 }, { s: 'fern0', x: W - 34, y: H + 3, kind: 5, z: 10000 }, { s: 'bush1', x: 62, y: H + 9, kind: 5, z: 10000 }, { s: 'bush0', x: W - 70, y: H + 8, kind: 5, z: 10000 });
      p.items = items; p.pile = { x: fx - 166, y: fy + 2 };
      p.heroes = [{ key: 'andrey', x: fx - 50, y: fy - 10 }, { key: 'maksim', x: fx + 50, y: fy - 11 }, { key: 'deni', x: fx + 100, y: fy - 2, flip: true }, { key: 'kirill', x: fx - 101, y: fy - 1 }, { key: 'pes', x: fx + 155, y: fy + 9, flip: true }];
      p.foes = [{ key: 'walker', far: -34, near: fx - 178, y: gy + 15, speed: 7 }, { key: 'brute', far: W + 60, near: fx + 214, y: gy + 17, speed: 7 }, { key: 'runner', far: W + 34, near: fx + 178, y: gy + 11, speed: 9 }];
      p.cover = [{ s: 'bench0', x: fx - 100, y: fy + 8 }, { s: 'tuft7', x: fx + 92, y: fy + 1 }, { s: 'tuft4', x: fx + 106, y: fy + 2 }, { s: 'tuft1', x: fx + 116, y: fy + 1 }, { s: 'tuft7', x: fx + 142, y: fy + 12 }, { s: 'fern2', x: fx + 160, y: fy + 14 }, { s: 'tuft4', x: fx + 174, y: fy + 12 }];
      p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 66 })); p.sun = { x: fx + 58, y: gy - 66 };
      const big = H > 292, room = fy - 100, [n1, n2, d1, d2] = big ? ['t1', 't2', 45, 107] : ['m1', 'm2', 40, 94], top = Math.max(18, Math.round((room - d2) * .5 + 6));
      p.title = q => { const a = { kind: 4, gain: 1.9, amb: 1.25, base: fy }, u = q.put(n1, fx, top + d1, a), v = q.put(n2, fx, top + d2, a); return { x: Math.min(u.x, v.x), y: u.y, w: Math.max(u.w, v.w), h: v.y + v.h - u.y }; };
      return p;
    },
    palisade(items, x, y0, dx, y1) { const n = Math.round((y1 - y0) / 4.6); for (let i = 0; i <= n; i++) { const t = i / n; items.push({ s: 'stake' + (i * 7 % 3), x: x + dx * t, y: y0 + (y1 - y0) * t, gain: 1.15 }); } },
    camp(s, r) {
      const { W, H } = s, st = s.opts.state || {}, small = W < 300, fx = Math.round(small ? W * .5 : Math.min(W * .36, 178)), fy = H - (small ? 24 : 27), gy = fy - 48, p = { fx, fy, gy, clear: [small ? 70 : 112, 26], reach: small ? 112 : 132, power: 9.8, skyTop: -30 };
      const items = plans.forest(s, r, gy, { open: .16, cx: small ? W / 2 : W * .42 }); plans.ground(s, r, items, p, [[fx, fy + 12, 70, 16]]);
      const stage = k => { const [l, m] = st.perks?.[k] || [0, 5]; return l ? Math.max(1, Math.ceil(l / m * 3)) : 0; }, at = (id, name, x, y, o) => { const n = stage(id); if (n) items.push({ s: name + n, x, y, id, gain: 1.35, ...o }); }, wall = stage('walls');
      if (wall) for (let x = fx - (small ? 72 : 150), i = 0; x < (small ? W + 30 : fx + 200); x += 74, i++) items.push({ s: 'fence' + wall, x, y: gy + 3 + (i % 2), id: i === 2 ? 'walls' : '', gain: 1.25 });
      items.push({ s: 'tent', x: fx - (small ? 62 : 112), y: gy + 17 });
      at('mana', 'well', fx + (small ? 70 : 88), gy + (small ? 18 : 20)); at('power', 'rune', fx + (small ? 14 : 4), gy + 11, { gain: .8 }); at('supplies', 'crates', fx - (small ? 76 : 98), gy + (small ? 40 : 34)); at('vitality', 'dummy', fx + (small ? 82 : 122), fy - (small ? 2 : 6));
      if (!small) items.push({ s: 'pile', x: fx - 136, y: fy + 4 }, { s: 'lantern', x: W - 14, y: gy + 24 }, { s: 'stone4', x: fx + 178, y: fy + 6 }); p.lamps = small ? [] : [{ x: W - 8, y: gy + 18, r: 46, p: 4 }];
      p.items = items; p.pile = { x: fx - (small ? 90 : 136), y: fy - 4 };
      const me = st.hero || 'maksim'; p.heroes = [{ key: me, x: fx + (small ? 40 : 50), y: fy - 4, flip: me === 'deni' }, { key: 'pes', x: fx - (small ? 48 : 56), y: fy + 5 }];
      p.cover = [{ s: 'tuft7', x: fx - (small ? 56 : 64), y: fy + 8 }, { s: 'tuft4', x: fx - (small ? 40 : 48), y: fy + 9 }]; if (me === 'kirill') p.cover.push({ s: 'bench1', x: fx + (small ? 42 : 52), y: fy + 5, flip: true }); if (me === 'deni') p.cover.push({ s: 'tuft7', x: fx + (small ? 32 : 42), y: fy - 1 }, { s: 'tuft4', x: fx + (small ? 48 : 58), y: fy });
      p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 62 })); p.sun = { x: Math.round(W * .7), y: gy - 40 };
      return p;
    },
    podium(s, r) {
      const { W, H } = s, fx = Math.round(W / 2), fy = H - 13, gy = H - 58, top = s.opts.state?.top || [], p = { fx, fy, gy, clear: [104, 34], reach: 104, power: 10, skyTop: -30, flame: .5 };
      const items = plans.forest(s, r, gy, { open: .12 }); plans.ground(s, r, items, p, [[fx, gy + 18, 100, 16]]); const seats = [[0, 25, 'stump0', 40], [-58, 29, 'stump1', 27], [58, 29, 'stump2', 17]];
      seats.forEach(([x, y, n]) => items.push({ s: n, x: fx + x, y: gy + y, gain: 1.2 })); items.push({ s: 'lantern', x: fx + 112, y: gy + 22 }, { s: 'pile2', x: fx - 118, y: gy + 24 }); p.lamps = [{ x: fx + 118, y: gy + 16, r: 40, p: 4 }];
      p.items = items; p.heroes = top.slice(0, 3).map((k, i) => ({ key: k, id: i, x: fx + seats[i][0], y: gy + seats[i][1] - 9, lift: seats[i][3] - 1, flip: i === 2 })); p.occ = seats.map(([x, y]) => ({ x: fx + x, y: gy + y - 8, r: 20, h: 30 })); p.pile = { x: fx - 118, y: gy + 20 };
      return p;
    },
    march(s, r) {
      const { W, H } = s, small = W < 420, fx = small ? 44 : Math.round(W * .2), fy = H - (small ? 40 : H < 285 ? 34 : 46), gy = fy - 44, p = { fx, fy, gy, clear: [small ? 60 : 110, 26], reach: small ? 120 : 176, power: 10.5, skyTop: -40 };
      const items = plans.forest(s, r, gy, { open: .5, cx: W * .62 }); plans.ground(s, r, items, p); const wall = small ? fx + 52 : fx + 112;
      plans.palisade(items, wall, gy + 4, small ? 24 : 34, H + 4);
      items.push({ s: 'lantern', x: wall - 24, y: gy + 26 }); if (!small) items.push({ s: 'tent', x: fx - 96, y: gy + 17 }, { s: 'tower', x: wall - 44, y: gy + 12 });
      p.items = items; p.lamps = [{ x: wall - 16, y: gy + 26 - 30, r: 34, p: 5 }];
      p.heroes = small ? [{ key: 'maksim', x: fx + 28, y: fy - 7 }, { key: 'deni', x: fx - 24, y: fy + 2 }] : [{ key: 'maksim', x: fx + 40, y: fy - 9 }, { key: 'andrey', x: fx - 38, y: fy - 8 }, { key: 'deni', x: fx + 78, y: fy + 5 }, { key: 'kirill', x: fx - 84, y: fy + 1 }];
      p.cover = small ? [] : [{ s: 'bench0', x: fx - 83, y: fy + 10 }, { s: 'tuft7', x: fx + 72, y: fy + 8 }, { s: 'tuft4', x: fx + 86, y: fy + 9 }];
      p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 66 })); p.field = { x0: wall + (small ? 40 : 58), x1: W - (small ? 14 : 24), y0: gy + 10, rows: small ? 5 : 4, gap: small ? 26 : 38, dy: small ? 12 : 13 };
      return p;
    },
    survival(s, r) {
      const { W, H } = s, small = W < 300, fx = Math.round(W * (small ? .3 : .3)), fy = H - (small ? 52 : 50), gy = fy - 52, p = { fx, fy, gy, clear: [small ? 58 : 104, 27], reach: 112, power: 9.8 };
      const items = plans.forest(s, r, gy, { open: small ? .16 : .3, cx: W * .5 }); plans.ground(s, r, items, p);
      const wall = small ? fx + 62 : fx + 176;
      plans.palisade(items, wall, gy + 4, small ? 26 : 40, H + 4);
      if (!small) items.push({ s: 'hut', x: W - 92, y: gy + 13 }, { s: 'tower', x: wall - 52, y: gy + 13 }, { s: 'chest', x: W - 48, y: gy + 34 }, { s: 'pile2', x: fx - 92, y: fy + 4 }, { s: 'stumpS', x: fx - 128, y: fy + 18 }, { s: 'stumpS', x: fx + 116, y: fy + 24 }, { s: 'stone4', x: W - 130, y: fy + 20 }, { s: 'stone3', x: W - 108, y: fy + 26 }, { s: 'crates2', x: fx - 60, y: gy + 18 });
      else items.push({ s: 'stumpS', x: fx - 34, y: fy + 24 }, { s: 'chest', x: W - 24, y: fy + 22 }, { s: 'tower', x: fx - 2, y: gy + 8 });
      p.items = items; p.pile = { x: fx - 92, y: fy };
      p.heroes = small ? [{ key: 'kirill', x: fx - 34, y: fy + 1 }, { key: 'maksim', x: fx + 30, y: fy - 8 }] : [{ key: 'maksim', x: fx + 48, y: fy - 9 }, { key: 'kirill', x: fx - 48, y: fy + 1 }, { key: 'pes', x: fx + 96, y: fy + 8, flip: true }];
      p.cover = small ? [{ s: 'tuft7', x: fx - 38, y: fy + 4 }] : [{ s: 'bench1', x: fx - 46, y: fy + 9 }, { s: 'tuft7', x: fx + 88, y: fy + 11 }, { s: 'tuft4', x: fx + 104, y: fy + 12 }];
      const e = wall + (small ? 46 : 74); p.foes = small ? [{ key: 'walker', far: W + 40, near: e, y: gy + 16 }, { key: 'spitter', far: W + 80, near: e + 26, y: gy + 28 }, { key: 'runner', far: W + 60, near: e + 8, y: gy + 44 }] : [{ key: 'walker', far: W + 40, near: e, y: gy + 16 }, { key: 'brute', far: W + 130, near: e + 66, y: gy + 22 }, { key: 'spitter', far: W + 80, near: e + 24, y: gy + 34 }, { key: 'exploder', far: W + 170, near: e + 104, y: gy + 40 }, { key: 'runner', far: W + 60, near: e + 6, y: gy + 50 }, { key: 'walker', far: W + 200, near: e + 142, y: gy + 30 }, { key: 'walker', far: W + 110, near: e + 48, y: gy + 56 }];
      p.foes.forEach(f => { f.night = true; f.speed = 90; }); p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 66 })); p.sun = { x: Math.round(W * .62), y: gy - 70 };
      return p;
    },
    badge(s, r) {
      const { W, H } = s, fx = Math.round(W / 2), fy = H - 11, gy = H - 30, p = { fx, fy, gy, clear: [34, 16], reach: 74, power: 10.4, skyTop: -6, flame: .82 }, items = plans.forest(s, r, gy, { open: .9 }).filter(i => i.kind === 1); plans.ground(s, r, items, p); p.items = items; p.heroes = []; p.occ = []; return p;
    },
    dawn(s, r) {
      const { W, H } = s, small = W < 380, fx = Math.round(W / 2), fy = H - (small ? 64 : 44), gy = fy - 54, p = { fx, fy, gy, clear: [small ? 60 : 120, 30], reach: 104, power: 9, path: small ? 0 : .3 };
      const items = plans.forest(s, r, gy, { open: small ? .3 : .42 }); plans.ground(s, r, items, p);
      items.push({ s: 'tent', x: fx + (small ? 50 : 128), y: gy + 18, flip: true }, { s: 'pile2', x: fx - (small ? 78 : 176), y: fy + 2 }, { s: 'stumpS', x: fx - (small ? 30 : 148), y: fy + (small ? 30 : 20) });
      if (!small) items.push({ s: 'trunk1', x: 8, y: H + 6, kind: 5, z: 9999 }, { s: 'trunk0', x: W - 4, y: H + 6, kind: 5, z: 9999 }, { s: 'bough1', x: 44, y: 66, kind: 5, z: 10001, base: H }, { s: 'fern1', x: 34, y: H + 2, kind: 5, z: 10000 }, { s: 'bush1', x: W - 40, y: H + 8, kind: 5, z: 10000 });
      p.items = items; p.pile = { x: fx - 176, y: fy };
      p.heroes = small ? [{ key: 'maksim', x: fx + 30, y: fy - 12 }, { key: 'andrey', x: fx - 24, y: fy - 13 }, { key: 'kirill', x: fx - 58, y: fy + 3 }, { key: 'deni', x: fx + 64, y: fy - 2, flip: true }, { key: 'pes', x: fx + 50, y: fy + 23, flip: true }] : [{ key: 'kirill', x: fx + 92, y: fy + 1, flip: true }, { key: 'andrey', x: fx - 48, y: fy - 10 }, { key: 'maksim', x: fx + 46, y: fy - 10 }, { key: 'deni', x: fx - 98, y: fy - 1 }, { key: 'pes', x: fx - 52, y: fy + 24 }];
      p.cover = small ? [{ s: 'bench1', x: fx - 58, y: fy + 10 }, { s: 'tuft4', x: fx + 42, y: fy + 26 }, { s: 'tuft7', x: fx + 60, y: fy + 27 }] : [{ s: 'bench1', x: fx + 92, y: fy + 9 }, { s: 'tuft7', x: fx - 104, y: fy + 2 }, { s: 'tuft4', x: fx - 90, y: fy + 3 }, { s: 'tuft1', x: fx - 66, y: fy + 27 }, { s: 'tuft4', x: fx - 40, y: fy + 28 }];
      p.occ = p.heroes.map(h => ({ x: h.x, y: h.y, r: 13, h: 60 })); p.sun = { x: fx, y: gy - (small ? 62 : 54) };
      return p;
    }
  };

  return { Scene, plans, waveMix, ATLAS, CREW, FOES };
})();
