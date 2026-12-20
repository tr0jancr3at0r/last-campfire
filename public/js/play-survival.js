'use strict';
const QS = new URLSearchParams(location.search);
const MODE = ['survival', 'challenge'].includes(QS.get('mode')) ? QS.get('mode') : 'defense';
if (MODE === 'survival') GFX.setWorld(3200, 1800);

const Surv = (() => {
  const CELL = 32;
  const DAY_LEN = 115, FIRST_DAY = 150;
  const B = {
    wall:      { name: 'Деревянная стена', icon: 'wall',   cost: { wood: 10 },             hp: 240, block: true,  desc: 'Задерживает заражённых' },
    spikes:    { name: 'Шипы',             icon: 'sword',  cost: { wood: 8, stone: 4 },    hp: 150, block: false, desc: 'Ранят и замедляют всех, кто наступит' },
    tower:     { name: 'Башня лучника',    icon: 'tower',  cost: { wood: 35, stone: 15 },  hp: 300, block: true,  desc: 'Сама стреляет по врагам' },
    lantern:   { name: 'Фонарь',           icon: 'star',   cost: { wood: 6, stone: 4 },    hp: 80,  block: true,  desc: 'Светит ночью, враги в свете получают +15% урона' },
    stonewall: { name: 'Каменная стена',   icon: 'shield', cost: { stone: 14, wood: 4 },   hp: 620, block: true,  bp: true, desc: 'Очень прочная стена' },
    turret:    { name: 'Турель',           icon: 'turret', cost: { stone: 25, coins: 40 }, hp: 260, block: true,  bp: true, desc: 'Быстро стреляет очередями' },
    barrel:    { name: 'Взрывная бочка',   icon: 'fire',   cost: { wood: 10, stone: 6 },   hp: 40,  block: true,  bp: true, desc: 'Взрывается, когда заражённые рядом' },
    totem:     { name: 'Тотем лечения',    icon: 'heal',   cost: { wood: 20, stone: 20 },  hp: 200, block: true,  bp: true, desc: 'Лечит героя, отряд и лагерь рядом' },
  };
  const ORDER = ['wall', 'spikes', 'tower', 'lantern', 'stonewall', 'turret', 'barrel', 'totem'];
  const RES_WORD = { wood: 'дерева', stone: 'камня', coins: 'монет' };
  const POI_NAME = { cabin: 'Заброшенная хижина', car: 'Разбитая машина', crates: 'Ящики с припасами', camp: 'Брошенный лагерь' };
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let GW = 0, GH = 0, world = null, grid = [], field = null;
  let actHeld = false;
  const on = () => MODE === 'survival' && S && S.sv;

  function mkRes(kind, x, y) { const max = kind === 'tree' ? 5 : 4; return { kind, x: Math.round(x), y: Math.round(y), v: Math.random() * 4 | 0, hp: max, max, shake: 0, gone: false, regrow: 0 }; }
  function genWorld() {
    const W2 = GFX.WORLD_W, H2 = GFX.WORLD_H, bx = W2 / 2, by = H2 / 2 + 10;
    GW = Math.ceil(W2 / CELL); GH = Math.ceil(H2 / CELL);
    const pois = [], res = [];
    for (const kind of ['cabin', 'cabin', 'cabin', 'car', 'car', 'car', 'crates', 'crates', 'crates', 'crates', 'camp', 'camp']) {
      for (let t = 0; t < 300; t++) {
        const a = Math.random() * Math.PI * 2, d = 560 + Math.random() * 900;
        const x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * 0.62;
        if (x < 170 || x > W2 - 170 || y < 190 || y > H2 - 130) continue;
        if (pois.some(p => Math.hypot(p.x - x, p.y - y) < 400)) continue;
        pois.push({ kind, x: Math.round(x), y: Math.round(y), name: POI_NAME[kind], tier: kind === 'cabin' || kind === 'camp' ? 2 : 1 }); break;
      }
    }
    pois.forEach(p => { const o = { cabin: [0, 18], car: [-74, 6], crates: [46, 12], camp: [-14, 24] }[p.kind]; p.cx = p.x + o[0]; p.cy = p.y + o[1]; });
    const ok = (x, y, minBase) => x > 50 && x < W2 - 50 && y > 100 && y < H2 - 40 && Math.hypot(x - bx, (y - by) * 1.25) > minBase
      && !pois.some(p => Math.hypot(p.x - x, (p.y - y) * 1.3) < 118) && !res.some(r => Math.hypot(r.x - x, r.y - y) < 30);
    for (let g = 0; g < 32; g++) {
      const gx = 120 + Math.random() * (W2 - 240), gy = 150 + Math.random() * (H2 - 270);
      if (Math.hypot(gx - bx, (gy - by) * 1.25) < 430) continue;
      const n = 5 + (Math.random() * 6 | 0);
      for (let i = 0; i < n; i++) { const x = gx + rand(-110, 110), y = gy + rand(-70, 70); if (ok(x, y, 330)) res.push(mkRes('tree', x, y)); }
    }
    for (let i = 0; i < 55; i++) { const x = rand(60, W2 - 60), y = rand(110, H2 - 50); if (ok(x, y, 360)) res.push(mkRes('tree', x, y)); }
    for (let c = 0; c < 17; c++) {
      const gx = rand(120, W2 - 120), gy = rand(160, H2 - 120), n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) { const x = gx + rand(-60, 60), y = gy + rand(-40, 40); if (ok(x, y, 320)) res.push(mkRes('rock', x, y)); }
    }
    for (let i = 0; i < 18; i++) { const x = rand(60, W2 - 60), y = rand(110, H2 - 50); if (ok(x, y, 340)) res.push(mkRes('rock', x, y)); }
    const near = (kind, n, d0, d1) => { let k = 0; for (let t = 0; t < 500 && k < n; t++) { const a = Math.random() * Math.PI * 2, d = rand(d0, d1), x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * 0.66; if (ok(x, y, 240)) { res.push(mkRes(kind, x, y)); k++; } } };
    near('tree', 8, 290, 420); near('rock', 5, 280, 410);
    world = { pois, res };
    return { pois, avoid: [...pois.map(p => ({ x: p.x, y: p.y - 20, r: 100 })), ...res.map(r => ({ x: r.x, y: r.y, r: r.kind === 'tree' ? 22 : 28 }))] };
  }

  function init() {
    S.sv = {
      day: 1, phase: 'day', t: FIRST_DAY, len: FIRST_DAY, nights: 0, duskWarned: false, bossWarn: false,
      res: world.res, pois: world.pois, chests: [], builds: [], packs: [], packT: 0, bossT: -1, bossKey: null,
      unlocked: new Set(['wall', 'spikes', 'tower', 'lantern']),
      build: { on: false, sel: 'wall', tool: null, lastCell: -1 },
      gatherT: 0, openT: 0, opening: null, hint: null, roamT: 1, dirty: true,
    };
    grid = new Array(GW * GH).fill(null); field = new Float32Array(GW * GH);
    S.wood = 20; S.stone = 6; S.phase = 'break'; S.wave = 0;
    S.sv.pois.forEach(p => addChest(p, 1));
  }
  function addChest(p, day) {
    const c = { x: p.cx, y: p.cy, tier: p.tier, opened: false, poi: p, t: 0 };
    S.sv.chests = S.sv.chests.filter(o => o.poi !== p); S.sv.chests.push(c); p.chest = c;
    spawnGuards(p, day);
  }
  function spawnGuards(p, day) {
    const n = Math.min(6, 2 + Math.floor(day / 2) + (p.tier - 1));
    for (let i = 0; i < n; i++) spawnEnemy(pickKey(day, true), { x: p.x + rand(-95, 95), y: p.y + rand(-45, 65) }, { guard: p, wave: day });
  }
  function pickKey(n, ground) {
    const open = k => n >= Math.ceil((enemyCfg(k)?.from_wave ?? 99) * 0.6);
    const pool = [['walker', 6], ['runner', open('runner') ? 3 : 0], ['bat', !ground && open('bat') ? 1.6 : 0], ['spitter', open('spitter') ? 2 : 0],
                  ['exploder', open('exploder') ? 1.5 : 0], ['brute', open('brute') ? 1 + n / 6 : 0], ['shielder', open('shielder') ? 1.2 + n / 10 : 0]];
    let r = Math.random() * pool.reduce((s, p) => s + p[1], 0);
    for (const [k, w] of pool) { r -= w; if (r <= 0) return k; }
    return 'walker';
  }

  function update(dt) {
    const v = S.sv, hold = typeof Tut !== 'undefined' && Tut.hold;
    if (!hold) v.t -= dt;
    if (v.phase === 'day') {
      maintainRoamers(dt);
      if (v.t <= 20 && !v.duskWarned) { v.duskWarned = true; announce('Скоро ночь', 'Достраивай оборону: стены, башни, фонари'); Sound.play('dusk'); }
      if (v.t <= 0) startNight();
    } else {
      v.packT -= dt;
      if (v.packs.length && v.packT <= 0) { spawnPack(v.packs.shift()); v.packT = rand(3, 5.5) * Math.max(0.55, 1 - v.day * 0.03); }
      if (v.bossT > 0) { v.bossT -= dt; if (v.bossT <= 0) { const p = farPoint(800, 1000); spawnEnemy(v.bossKey, p, { wave: v.day }); } }
      const bossAlive = S.boss && !S.boss.dead;
      if (v.t <= 0 && !v.packs.length && !bossAlive && v.bossT <= 0) dawn();
      else if (v.t <= 0 && bossAlive && !v.bossWarn) { v.bossWarn = true; announce('Ночь не кончится', `пока жив ${enemyCfg(S.boss.key).name}`, true); }
    }
    for (const e of S.enemies) {
      if (e.burn === undefined) continue;
      if (e.burn > 0) { e.burn -= dt; continue; }
      e.hp -= e.max * 0.75 * dt; e.flash = Math.max(e.flash, 0.03);
      if (Math.random() < dt * 30) S.parts.push({ x: e.x + rand(-7, 7), y: e.y - rand(4, 30), vx: rand(-15, 15), vy: rand(-70, -30), life: .5, max: .5, color: Math.random() < .5 ? '#fb923c' : '#fde047', size: rand(2, 3.5), glow: 'rgba(251,146,60,1)' });
    }
    for (const c of v.chests) if (c.fall > 0) { c.fall = Math.max(0, c.fall - 170 * dt); if (!c.fall) { burst(c.x, c.y, '#a8a29e', 14, 90); Sound.play('place'); } }
    heroAction(dt, keys.KeyE || actHeld);
    updateBuilds(dt);
    if (v.dirty) computeField();
    for (const r of v.res) if (r.shake > 0) r.shake -= dt;
    v.hint = findAction();
  }
  function startNight() {
    const v = S.sv, n = v.day, boss = n % 5 === 0;
    v.phase = 'night'; S.phase = 'wave'; S.wave = n; v.bossWarn = false;
    v.t = v.len = 80 + Math.min(70, n * 6);
    const count = 10 + n * 5, keys2 = [];
    for (let i = 0; i < count; i++) keys2.push(pickKey(n));
    v.packs = []; while (keys2.length) v.packs.push(keys2.splice(0, Math.min(keys2.length, 3 + (Math.random() * 4 | 0))));
    v.packT = 2; v.bossKey = boss ? bossForWave(n) : null; v.bossT = boss ? 10 : -1;
    S.enemies.forEach(e => { if ((e.roam || e.guard) && Math.hypot(e.x - S.base.x, e.y - S.base.y) < 1100) { e.roam = false; e.guard = null; } });
    changeWeather(n, boss);
    Sound.play('waveStart'); Sound.play('dusk');
    announce(boss ? `Ночь ${n} — БОСС` : `Ночь ${n}`, boss ? `Из чащи выходит ${enemyCfg(v.bossKey).name}` : `${count} заражённых идут к костру со всех сторон`, boss);
  }
  function farPoint(d0, d1) {
    const a = Math.random() * Math.PI * 2, d = rand(d0, d1);
    return { x: clamp(S.base.x + Math.cos(a) * d, 60, WW - 60), y: clamp(S.base.y + Math.sin(a) * d * 0.62, 100, WH - 40) };
  }
  function spawnPack(list) {
    const p = farPoint(720, 1000);
    list.forEach(k => spawnEnemy(k, { x: p.x + rand(-45, 45), y: p.y + rand(-30, 30) }, { wave: S.sv.day, pack: true }));
  }
  function dawn() {
    const v = S.sv;
    v.nights = v.day; v.day++; v.phase = 'day'; S.phase = 'break'; v.t = v.len = DAY_LEN; v.duskWarned = false;
    S.enemies.forEach(e => { if (!e.boss) e.burn = rand(0.3, 2.4); });
    const bonus = 15 + v.nights * 6; S.money += bonus; S.coinsEarned += bonus;
    S.weather.type = 'clear'; Sound.weather('clear'); $('weatherLbl').innerHTML = icon('sun', 14) + ' Ясный день';
    announce(`Рассвет · день ${v.day}`, `Ночь ${v.nights} пережита! +${bonus} монет. Заражённые горят на солнце`);
    Sound.play('dawn'); saveProgress();
    const opened = v.pois.filter(p => p.chest && p.chest.opened).sort(() => Math.random() - 0.5);
    opened.slice(0, 3).forEach(p => addChest(p, v.day));
    v.res.forEach(r => { if (r.gone && --r.regrow <= 0) { r.gone = false; r.hp = r.max; } });
    if (v.day >= 2) {
      const p = farPoint(420, 850);
      v.chests.push({ x: p.x, y: p.y, tier: 1, opened: false, t: 0, fall: 420, drop: true });
      setTimeout(() => toast('Сброс снабжения! Ящик отмечен на карте (M)'), 2500);
    }
    setTimeout(() => offerUpgrades(false, 'Ночь пережита! Выбери улучшение'), 1300);
  }
  function maintainRoamers(dt) {
    const v = S.sv; v.roamT -= dt; if (v.roamT > 0) return; v.roamT = 2.5;
    const have = S.enemies.filter(e => e.roam).length, want = Math.min(30, 10 + v.day * 2);
    if (have >= want || S.enemies.length > 130) return;
    for (let t = 0; t < 30; t++) {
      const x = rand(80, WW - 80), y = rand(130, WH - 60);
      if (Math.hypot(x - S.hero.x, y - S.hero.y) < 680 || Math.hypot(x - S.base.x, (y - S.base.y) * 1.3) < 720) continue;
      const n = 1 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) spawnEnemy(pickKey(v.day, true), { x: x + rand(-40, 40), y: y + rand(-30, 30) }, { roam: true, wave: v.day });
      return;
    }
  }
  function darkness() {
    const v = S.sv;
    if (v.phase === 'night') return { a: 0.6, dusk: 0 };
    const dawnK = v.day === 1 ? 1 : clamp((v.len - v.t) / 8, 0, 1), duskK = clamp((20 - v.t) / 20, 0, 1);
    const a = Math.max(0.6 + (0.05 - 0.6) * dawnK, 0.05 + 0.55 * duskK * duskK);
    return { a, dusk: Math.sin(duskK * Math.PI) * 0.6 + (1 - dawnK) * 0.3 };
  }

  function cellCost(i) { const b = grid[i]; if (!b) return 1; return B[b.key].block ? 1 + b.hp / 12 : 2.5; }
  const isBlock = i => { const b = grid[i]; return !!b && B[b.key].block; };
  function computeField() {
    S.sv.dirty = false;
    field.fill(1e9);
    const hv = [], hi = [];
    const push = (d, i) => { let k = hv.length; hv.push(d); hi.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hv[p] <= hv[k]) break; [hv[p], hv[k]] = [hv[k], hv[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; } };
    const pop = () => { const d = hv[0], i = hi[0], ld = hv.pop(), li = hi.pop(); if (hv.length) { hv[0] = ld; hi[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hv.length && hv[l] < hv[m]) m = l; if (r < hv.length && hv[r] < hv[m]) m = r; if (m === k) break; [hv[m], hv[k]] = [hv[k], hv[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m; } } return [d, i]; };
    const bcx = S.base.x / CELL, bcy = S.base.y / CELL;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (Math.hypot(x + 0.5 - bcx, (y + 0.5 - bcy) * 1.25) < 2.3) { field[y * GW + x] = 0; push(0, y * GW + x); }
    while (hv.length) {
      const [d, i] = pop(); if (d > field[i]) continue;
      const x = i % GW, y = (i / GW) | 0;
      for (const [dx, dy, w] of NB) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        if (dx && dy && (isBlock(y * GW + nx) || isBlock(ny * GW + x))) continue;
        const j = ny * GW + nx, nd = d + w * cellCost(j);
        if (nd < field[j]) { field[j] = nd; push(nd, j); }
      }
    }
  }
  const cellOf = (x, y) => clamp(Math.floor(y / CELL), 0, GH - 1) * GW + clamp(Math.floor(x / CELL), 0, GW - 1);
  const cellCenter = i => ({ x: (i % GW) * CELL + CELL / 2, y: ((i / GW) | 0) * CELL + CELL / 2 });
  function flowNext(e) {
    const i = cellOf(e.x, e.y), x = i % GW, y = (i / GW) | 0;
    let best = field[i], bi = -1;
    for (const [dx, dy] of NB) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      if (dx && dy && (isBlock(y * GW + nx) || isBlock(ny * GW + x))) continue;
      const j = ny * GW + nx; if (field[j] < best - 0.01) { best = field[j]; bi = j; }
    }
    return bi;
  }
  function enemyStep(e, dt, tgt, isBase, sp) {
    if (e.fly) return false;
    if (isBase && (e.roam || e.guard)) { wander(e, dt, sp); return true; }
    let dir, ahead;
    if (isBase) {
      const j = flowNext(e);
      if (j < 0) return false;
      if (isBlock(j)) return attackBuild(e, grid[j], dt);
      const c = cellCenter(j); dir = { x: c.x - e.x, y: c.y - e.y };
    } else dir = { x: tgt.x - e.x, y: tgt.y - e.y };
    const l = Math.hypot(dir.x, dir.y) || 1; dir.x /= l; dir.y /= l;
    ahead = cellOf(e.x + dir.x * (e.r + 9), e.y + dir.y * (e.r + 6));
    if (ahead !== cellOf(e.x, e.y) && isBlock(ahead)) return attackBuild(e, grid[ahead], dt);
    e.x = clamp(e.x + dir.x * sp * dt, 10, WW - 10); e.y = clamp(e.y + dir.y * sp * dt, 25, WH - 8);
    e.flip = dir.x < 0; e.moving = true;
    return true;
  }
  function wander(e, dt, sp) {
    const v = S.sv;
    if (e.guard && Math.hypot(e.x - e.guard.x, e.y - e.guard.y) > 420) e.wp = { x: e.guard.x + rand(-60, 60), y: e.guard.y + rand(-30, 40) };
    if (!e.wp || Math.hypot(e.wp.x - e.x, e.wp.y - e.y) < 12 || (e.wpT = (e.wpT || 0) - dt) <= 0) {
      const c = e.guard || e, R0 = e.guard ? 110 : 300;
      for (let t = 0; t < 12; t++) {
        const x = clamp(c.x + rand(-R0, R0), 60, WW - 60), y = clamp(c.y + rand(-R0 * 0.6, R0 * 0.6), 100, WH - 40);
        if (!e.guard && v.phase === 'day' && Math.hypot(x - S.base.x, y - S.base.y) < 620) continue;
        e.wp = { x, y }; break;
      }
      e.wpT = rand(4, 9); e.idle = rand(0.4, 2.5);
    }
    if (e.idle > 0) { e.idle -= dt; e.moving = false; return; }
    if (!e.wp) return;
    const dx = e.wp.x - e.x, dy = e.wp.y - e.y, l = Math.hypot(dx, dy) || 1;
    const nc = cellOf(e.x + dx / l * (e.r + 8), e.y + dy / l * (e.r + 6));
    if (isBlock(nc)) { e.wp = null; return; }
    e.x += dx / l * sp * 0.45 * dt; e.y += dy / l * sp * 0.45 * dt; e.flip = dx < 0; e.moving = true;
  }
  function attackBuild(e, b, dt) {
    e.moving = false; if (!b) return true;
    e.flip = b.x < e.x;
    if (e.key === 'exploder') { if (!e.fuse) { e.fuse = 0.6; Sound.play('slamWarn'); floatText(e.x, e.y - 50, 'Ш-ш-ш!', '#fb923c', 14); } return true; }
    if (e.cd > 0) return true;
    e.cd = e.key === 'brute' ? 1.5 : e.boss ? 1.4 : 1.0;
    const d = e.dmg * (e.key === 'brute' ? 3 : e.boss ? 2.2 : 1);
    damageBuild(b, d);
    if (e.elite === 'vampire') e.hp = Math.min(e.max, e.hp + d * 0.3);
    burst(b.x + (e.x - b.x) * 0.4, b.y - 14, b.key === 'stonewall' ? '#a8a4ad' : '#8a5c36', 4, 80);
    return true;
  }
  function collide() {
    for (const e of S.enemies) {
      if (e.fly || e.hp <= 0) continue;
      const i = cellOf(e.x, e.y); if (!isBlock(i)) continue;
      const c = cellCenter(i); let dx = e.x - c.x, dy = e.y - c.y;
      if (Math.abs(dx) > Math.abs(dy)) e.x = c.x + Math.sign(dx || 1) * (CELL / 2 + 1); else e.y = c.y + Math.sign(dy || 1) * (CELL / 2 + 1);
    }
  }

  function damageBuild(b, d) {
    if (!b || b.dead) return;
    b.hp -= d; b.hurt = 0.12;
    if (b.hp <= 0) destroyBuild(b);
    else if (b.key === 'barrel') barrelBlast(b);
  }
  function damageArea(x, y, r, d) { if (!on()) return; for (const b of S.sv.builds) if (!b.dead && Math.hypot(b.x - x, (b.y - 12 - y) * 1.2) < r + 14) damageBuild(b, d); }
  function destroyBuild(b, silent) {
    if (b.dead) return; b.dead = true;
    if (grid[b.ci] === b) grid[b.ci] = null; S.sv.dirty = true;
    S.sv.builds = S.sv.builds.filter(o => o !== b);
    burst(b.x, b.y - 14, b.key === 'stonewall' ? '#a8a4ad' : '#8a5c36', 18, 150);
    if (!silent) { Sound.play('crack'); if (b.key === 'barrel') barrelBlast(b, true); }
  }
  function barrelBlast(b, already) {
    if (b.blown) return; b.blown = true;
    explode(b.x, b.y - 8, 88, 110, true);
    if (!already) destroyBuild(b, true);
  }
  function updateBuilds(dt) {
    for (const b of [...S.sv.builds]) {
      if (b.dead) continue;
      b.hurt = Math.max(0, b.hurt - dt);
      if (b.key === 'tower' || b.key === 'turret') {
        b.cd -= dt * (S.buff ? 1.3 : 1); b.muzzle = Math.max(0, (b.muzzle || 0) - dt);
        if (b.cd > 0) continue;
        const tower = b.key === 'tower', t = nearestEnemy({ x: b.x, y: b.y - 20 }, tower ? 255 : 215);
        if (!t) continue;
        const bonus = (S.hero.key === 'maksim' ? 1.25 : 1) * (S.helpers.some(h => h.key === 'maksim') ? 1.2 : 1) * (1 + 0.35 * mod('towerDmg'));
        if (tower) { shoot('arrow', { x: b.x, y: b.y - 40 }, t, 12 * bonus, 560); Sound.play('arrow'); b.cd = 0.9; }
        else { b.flip = t.x < b.x; shoot('bullet', { x: b.flip ? b.x - 16 : b.x + 16, y: b.y - 12 }, t, 6.5 * bonus, 640); Sound.play('gun'); b.cd = 0.3; b.muzzle = 0.06; }
      } else if (b.key === 'spikes') {
        b.cd -= dt; if (b.cd > 0) continue; b.cd = 0.5;
        for (const e of S.enemies) if (!e.fly && e.hp > 0 && Math.abs(e.x - b.x) < 19 && Math.abs(e.y - (b.y - 10)) < 17) { hit(e, 11, '#e7e5e4'); e.slow = Math.max(e.slow, 0.7); b.hp -= 5; }
        if (b.hp <= 0) destroyBuild(b);
      } else if (b.key === 'barrel') {
        if (S.enemies.some(e => !e.fly && e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < 32)) barrelBlast(b);
      } else if (b.key === 'totem') {
        b.cd -= dt; if (b.cd > 0) continue; b.cd = 1;
        let healed = false;
        [S.hero.dead <= 0 ? S.hero : null, ...S.helpers.filter(h => h.down <= 0)].forEach(u => { if (u && u.hp < u.max && Math.hypot(u.x - b.x, u.y - b.y) < 140) { u.hp = Math.min(u.max, u.hp + 6); healed = true; } });
        if (Math.hypot(S.base.x - b.x, S.base.y - b.y) < 190 && S.base.hp < S.base.max) { healBase(4, true); healed = true; }
        if (healed) for (let k = 0; k < 3; k++) S.parts.push({ x: b.x + rand(-10, 10), y: b.y - rand(30, 50), vx: rand(-10, 10), vy: rand(-40, -20), life: .9, max: .9, color: '#86efac', size: 2.6, heart: true });
      }
    }
  }
  function canPlace(cx, cy) {
    if (cx < 1 || cy < 3 || cx >= GW - 1 || cy >= GH - 1) return 'Здесь нельзя строить';
    if (grid[cy * GW + cx]) return 'Место занято';
    const x = cx * CELL + CELL / 2, y = cy * CELL + CELL / 2;
    if (Math.hypot(x - S.base.x, (y - S.base.y) * 1.2) < 74) return 'Слишком близко к костру';
    if (Math.hypot(x - S.hero.x, y - S.hero.y) > 330) return 'Слишком далеко от героя';
    if (S.sv.res.some(r => !r.gone && Math.abs(r.x - x) < 22 && Math.abs(r.y - y) < 24)) return 'Мешает дерево или камень';
    if (S.sv.chests.some(c => !c.opened && Math.abs(c.x - x) < 26 && Math.abs(c.y - y) < 26)) return 'Мешает сундук';
    return null;
  }
  const have = k => k === 'coins' ? S.money : S[k];
  const afford = cost => Object.entries(cost).every(([k, v]) => have(k) >= v);
  function pay(cost, sign = -1) { for (const [k, v] of Object.entries(cost)) { if (k === 'coins') S.money += sign * v; else S[k] += sign * v; } }
  const lacking = cost => Object.entries(cost).filter(([k, v]) => have(k) < v).map(([k]) => RES_WORD[k]).join(' и ');
  function place(wx, wy, quiet) {
    const v = S.sv, key = v.build.sel, def = B[key];
    const cx = Math.floor(wx / CELL), cy = Math.floor(wy / CELL), err = canPlace(cx, cy);
    if (err) { if (!quiet) { floatText(wx, wy - 12, err, '#fca5a5', 12); Sound.play('buyFail'); } return false; }
    if (!afford(def.cost)) { if (!quiet) { floatText(wx, wy - 12, `Не хватает ${lacking(def.cost)}`, '#fca5a5', 12); Sound.play('buyFail'); } return false; }
    pay(def.cost);
    const b = { key, cx, cy, ci: cy * GW + cx, x: cx * CELL + CELL / 2, y: cy * CELL + CELL - 3, hp: def.hp, max: def.hp, cd: 0.4, hurt: 0 };
    v.builds.push(b); grid[b.ci] = b; v.dirty = true; S.built++;
    burst(b.x, b.y - 10, '#e8b04b', 10, 90); Sound.play('place');
    if (typeof Tut !== 'undefined') Tut.ev('build');
    return true;
  }
  function useTool(wx, wy) {
    const v = S.sv, b = grid[cellOf(wx, wy)];
    if (!b) { floatText(wx, wy - 12, 'Здесь нет постройки', '#cbd5e1', 12); return; }
    const base = B[b.key].cost;
    if (v.build.tool === 'repair') {
      if (b.hp >= b.max) { floatText(b.x, b.y - 40, 'Целая', '#cbd5e1', 12); return; }
      const k = (b.max - b.hp) / b.max * 0.6, cost = {};
      for (const [r, n] of Object.entries(base)) cost[r] = Math.max(1, Math.ceil(n * k));
      if (!afford(cost)) { floatText(b.x, b.y - 40, `Не хватает ${lacking(cost)}`, '#fca5a5', 12); Sound.play('buyFail'); return; }
      pay(cost); b.hp = b.max; ringFx(b.x, b.y - 10, 26, '#fde68a'); Sound.play('build'); floatText(b.x, b.y - 44, 'Починено', '#fde68a', 12);
    } else {
      const k = 0.5 * b.hp / b.max, back = [];
      for (const [r, n] of Object.entries(base)) { const a = Math.floor(n * k); if (a) { pay({ [r]: a }, 1); back.push(`+${a} ${RES_WORD[r]}`); } }
      destroyBuild(b, true); Sound.play('place'); if (back.length) floatText(b.x, b.y - 40, back.join(' '), '#e2b07a', 12);
    }
  }
  function buildClick(wx, wy, drag) {
    const v = S.sv; if (!v.build.on) return false;
    const ci = cellOf(wx, wy);
    if (drag && ci === v.build.lastCell) return true;
    v.build.lastCell = ci;
    if (v.build.tool) { if (!drag) useTool(wx, wy); }
    else if (!drag || v.build.sel === 'wall' || v.build.sel === 'stonewall' || v.build.sel === 'spikes') place(wx, wy, drag);
    renderBar();
    return true;
  }
  function toggleBuild(state) {
    if (!on()) return;
    const v = S.sv; v.build.on = state === undefined ? !v.build.on : state; v.build.lastCell = -1;
    document.body.classList.toggle('building', v.build.on); $('buildBar').hidden = !v.build.on;
    mouse.down = false; if (v.build.on) renderBar(); Sound.play('click');
  }
  function select(i) {
    const v = S.sv, k = ORDER[i];
    if (!k) return;
    if (!v.unlocked.has(k)) { toast(`«${B[k].name}» — нужен чертёж. Ищи его в сундуках`); Sound.play('buyFail'); return; }
    v.build.sel = k; v.build.tool = null; renderBar(); Sound.play('click');
  }
  function setTool(t) { const v = S.sv; v.build.tool = v.build.tool === t ? null : t; renderBar(); Sound.play('click'); }
  const costHtml = cost => Object.entries(cost).map(([k, n]) => `<span class="${have(k) >= n ? '' : 'no'}">${icon(k === 'coins' ? 'coin' : k, 12)}${n}</span>`).join('');
  function renderBar() {
    if (!on() || !S.sv.build.on) return;
    const v = S.sv;
    $('buildItems').innerHTML = ORDER.map((k, i) => {
      const d = B[k], locked = !v.unlocked.has(k);
      return `<button class="bitem ${v.build.sel === k && !v.build.tool ? 'sel' : ''} ${locked ? 'locked' : ''} ${!locked && !afford(d.cost) ? 'poor' : ''}" data-bsel="${i}" title="${d.name}: ${d.desc}">
        <span class="bk">${i + 1}</span>${icon(locked ? 'lock' : d.icon, 22)}<span class="bn">${locked ? 'Чертёж' : d.name}</span><span class="bc">${locked ? 'в сундуках' : costHtml(d.cost)}</span></button>`;
    }).join('') + `<button class="bitem tool ${v.build.tool === 'repair' ? 'sel' : ''}" data-btool="repair" title="Починить постройку">${icon('wrench', 22)}<span class="bn">Чинить</span><span class="bc">R</span></button>
      <button class="bitem tool ${v.build.tool === 'remove' ? 'sel' : ''}" data-btool="remove" title="Снести и вернуть часть ресурсов">${icon('hammer', 22)}<span class="bn">Снести</span><span class="bc">X</span></button>`;
  }

  function findAction() {
    const h = S.hero; if (h.dead > 0) return null;
    let best = null, bd = 1e9;
    for (const c of S.sv.chests) { if (c.opened || c.fall > 0) continue; const d = Math.hypot(c.x - h.x, (c.y - h.y) * 1.3); if (d < 44 && d < bd) { bd = d; best = { kind: 'chest', o: c }; } }
    if (best) return best;
    for (const r of S.sv.res) { if (r.gone) continue; const d = Math.hypot(r.x - h.x, (r.y - h.y) * 1.4); if (d < (r.kind === 'tree' ? 42 : 46) && d < bd) { bd = d; best = { kind: r.kind, o: r }; } }
    return best;
  }
  function heroAction(dt, held) {
    const v = S.sv, a = v.hint;
    if (!held || !a || S.hero.dead > 0) { v.opening = null; v.openT = 0; return; }
    S.hero.flip = a.o.x < S.hero.x;
    if (a.kind === 'chest') {
      if (v.opening !== a.o) { v.opening = a.o; v.openT = 0; }
      v.openT += dt;
      if (v.openT >= 1) { openChest(a.o); v.opening = null; v.openT = 0; }
      return;
    }
    v.gatherT -= dt; if (v.gatherT > 0) return; v.gatherT = 0.4;
    chop(a.o, false);
  }
  function chop(r, helper) {
    if (r.gone) return;
    r.hp--; r.shake = 0.22;
    const tree = r.kind === 'tree', amt = helper ? 2 : tree ? 3 + (Math.random() * 3 | 0) : 2 + (Math.random() * 3 | 0);
    if (tree) S.wood += amt; else S.stone += amt;
    if (!helper || Math.random() < 0.5) floatText(r.x + rand(-6, 6), r.y - (tree ? 62 : 32), `+${amt} ${tree ? 'дерево' : 'камень'}`, tree ? '#e2b07a' : '#e7e5e4', 12);
    for (let k = 0; k < 6; k++) S.parts.push({ x: r.x + rand(-6, 6), y: r.y - (tree ? 22 : 12), vx: rand(-80, 80), vy: rand(-120, -40), life: .5, max: .5, color: tree ? (k % 2 ? '#c08a52' : '#6b8a3a') : (k % 2 ? '#a8a4ad' : '#e8d9a8'), size: rand(2, 3.4), grav: 380 });
    Sound.play(tree ? 'chop' : 'mine');
    if (r.hp <= 0) { r.gone = true; r.regrow = 2; Sound.play(tree ? 'treeFall' : 'crack'); burst(r.x, r.y - (tree ? 30 : 10), tree ? '#4f7a3c' : '#a8a4ad', 16, 120); }
    if (!helper && typeof Tut !== 'undefined') Tut.ev('gather', r.kind);
    if (S.sv.build.on) renderBar();
  }
  function openChest(c) {
    const v = S.sv, tier = c.tier || 1, k = 1 + 0.12 * (v.day - 1);
    c.opened = true; c.t = 0; S.chestsOpened++;
    if (c.drop) setTimeout(() => { v.chests = v.chests.filter(o => o !== c); }, 3000);
    const coins = Math.round(rand(18, 34) * tier * k), wood = Math.round(rand(8, 16) * tier), stone = Math.round(rand(5, 12) * tier);
    S.money += coins; S.coinsEarned += coins; S.wood += wood; S.stone += stone;
    const lines = [`+${coins} монет`, `+${wood} дерева`, `+${stone} камня`];
    const locked = ORDER.filter(x => !v.unlocked.has(x));
    if (locked.length && Math.random() < (tier >= 2 ? 0.7 : 0.35)) {
      const bp = locked[Math.random() * locked.length | 0]; v.unlocked.add(bp); lines.push(`чертёж «${B[bp].name}»`);
      setTimeout(() => announce('Найден чертёж!', `${B[bp].name}: ${B[bp].desc.toLowerCase()}`), 500);
    }
    if (Math.random() < 0.3) { healUnit(S.hero, S.hero.max); S.helpers.forEach(h => { if (h.down <= 0) healUnit(h, h.max); }); lines.push('аптечка'); }
    lines.slice(0, 3).forEach((l, i) => setTimeout(() => floatText(c.x + rand(-8, 8), c.y - 34, l, '#fcd34d', 13), i * 260));
    toast(`${c.drop ? 'Ящик снабжения' : c.poi ? c.poi.name : 'Сундук'}: ${lines.join(', ')}`, 'ok');
    burst(c.x, c.y - 12, '#fde047', 26, 160, 'rgba(253,224,71,1)'); ringFx(c.x, c.y, 34, '#fde68a'); Sound.play('chest');
    if (tier >= 2 && Math.random() < 0.25) setTimeout(() => offerUpgrades(true, 'Реликвия в сундуке! Выбери улучшение'), 1100);
    renderBar();
    if (typeof Tut !== 'undefined') Tut.ev('chest');
  }
  function helperGoal(h, dt) {
    if (!on() || S.sv.phase !== 'day' || h.key === 'pes' || h.key === 'andrey') return null;
    if (S.enemies.some(e => Math.hypot(e.x - S.base.x, e.y - S.base.y) < 520)) return null;
    if (!h.res || h.res.gone) {
      h.res = null; let bd = 1e9;
      for (const r of S.sv.res) { if (r.gone || Math.hypot(r.x - S.base.x, r.y - S.base.y) > LEASH - 20) continue; const d = dist(r, h); if (d < bd && !S.helpers.some(o => o !== h && o.res === r)) { bd = d; h.res = r; } }
    }
    const r = h.res; if (!r) return null;
    const spot = { x: r.x + (h.x < r.x ? -17 : 17), y: r.y + 3 };
    if (Math.hypot(spot.x - h.x, spot.y - h.y) < 9) { h.flip = r.x < h.x; h.gT = (h.gT || 0) - dt; if (h.gT <= 0) { h.gT = 1.5; chop(r, true); } }
    return spot;
  }

  function addEnts(ents, inView) {
    const v = S.sv, h = S.hero;
    for (const r of v.res) {
      if (!inView(r.x, r.y, 70)) continue;
      const behind = !r.gone && r.kind === 'tree' && h.dead <= 0 && Math.abs(h.x - r.x) < 26 && h.y < r.y - 4 && h.y > r.y - 95;
      ents.push({ y: r.y, draw: () => { if (behind) ctx.globalAlpha = 0.45; GFX.drawResource(ctx, r, S.t); ctx.globalAlpha = 1; if (!r.gone && r.hp < r.max) hpBar(r.x, r.y + 6, 22, r.hp / r.max, r.kind === 'tree' ? '#c08a52' : '#cbd5e1'); } });
    }
    for (const c of v.chests) if (inView(c.x, c.y)) ents.push({ y: c.y, draw: () => drawChestEnt(c) });
    for (const b of v.builds) if (inView(b.x, b.y, 60)) ents.push({ y: b.y, draw: () => drawBuildEnt(b) });
  }
  function drawChestEnt(c) {
    if (c.fall > 0) { GFX.drawSupply(ctx, { x: c.x, y: c.y, z: c.fall }, S.t); return; }
    if (!c.opened) GFX.drawGlow(ctx, c.x, c.y - 8, 26 + Math.sin(S.t * 3 + c.x) * 3, 'rgba(253,224,71,1)', 0.22);
    GFX.drawChest(ctx, c, S.t);
    if (!c.opened && Math.random() < 0.04) S.parts.push({ x: c.x + rand(-10, 10), y: c.y - rand(8, 20), vx: 0, vy: -20, life: .7, max: .7, color: '#fef08a', size: 2, glow: 'rgba(253,224,71,1)' });
    if (S.sv.opening === c) {
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y - 34, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y - 34, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * S.sv.openT); ctx.stroke();
    }
  }
  function drawBuildEnt(b) {
    if (b.key === 'tower') drawTower({ x: b.x, y: b.y, lvl: 1 });
    else if (b.key === 'turret') drawTurret({ x: b.x, y: b.y, life: 99, flip: b.flip, muzzle: b.muzzle || 0 });
    else GFX.drawBuild(ctx, b, S.t);
    if (b.hp < b.max) hpBar(b.x, b.y + 4, 26, b.hp / b.max, b.hp / b.max > 0.5 ? '#facc15' : '#ef4444');
  }
  function drawOverlay() {
    const v = S.sv, h = S.hero;
    if (v.hint && !v.build.on && !IS_TOUCH) {
      const a = v.hint, txt = a.kind === 'chest' ? 'открыть' : a.kind === 'tree' ? 'рубить' : 'добыть камень';
      const x = a.o.x, y = a.o.y - (a.kind === 'tree' ? GFX.resourceHeight(a.o) + 6 : a.kind === 'chest' ? 48 : 40);
      ctx.font = '700 12px "Russo One", sans-serif'; ctx.textAlign = 'center';
      const w = ctx.measureText('E  ' + txt).width + 16;
      ctx.fillStyle = 'rgba(10,6,20,.78)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 20, 6); ctx.fill();
      ctx.fillStyle = '#fde68a'; ctx.fillText('E', x - w / 2 + 12, y + 0.5); ctx.fillStyle = '#efe9fb'; ctx.fillText(txt, x + 8, y + 0.5);
    }
    if (!v.build.on || S.over) return;
    ctx.strokeStyle = 'rgba(253,230,138,.22)'; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 330, 330, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    const cx = Math.floor(mouse.x / CELL), cy = Math.floor(mouse.y / CELL);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    for (let gx = cx - 4; gx <= cx + 5; gx++) { ctx.beginPath(); ctx.moveTo(gx * CELL, (cy - 3) * CELL); ctx.lineTo(gx * CELL, (cy + 4) * CELL); ctx.stroke(); }
    for (let gy = cy - 3; gy <= cy + 4; gy++) { ctx.beginPath(); ctx.moveTo((cx - 4) * CELL, gy * CELL); ctx.lineTo((cx + 5) * CELL, gy * CELL); ctx.stroke(); }
    const x0 = cx * CELL, y0 = cy * CELL;
    if (v.build.tool) {
      const b = grid[cellOf(mouse.x, mouse.y)];
      ctx.strokeStyle = v.build.tool === 'repair' ? '#fde047' : '#f87171'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, CELL - 2, CELL - 2);
      if (b) { ctx.fillStyle = v.build.tool === 'repair' ? 'rgba(253,224,71,.18)' : 'rgba(239,68,68,.25)'; ctx.fillRect(x0 + 1, y0 + 1, CELL - 2, CELL - 2); }
      return;
    }
    const err = canPlace(cx, cy), ok = !err && afford(B[v.build.sel].cost);
    const ghost = { key: v.build.sel, x: x0 + CELL / 2, y: y0 + CELL - 3, hp: 1, max: 1, hurt: 0 };
    ctx.globalAlpha = 0.55;
    if (ghost.key === 'tower') drawTower({ x: ghost.x, y: ghost.y, lvl: 1 }); else if (ghost.key === 'turret') drawTurret({ x: ghost.x, y: ghost.y, life: 99 }); else GFX.drawBuild(ctx, ghost, S.t);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ok ? 'rgba(74,222,128,.22)' : 'rgba(239,68,68,.26)'; ctx.fillRect(x0 + 1, y0 + 1, CELL - 2, CELL - 2);
    ctx.strokeStyle = ok ? '#4ade80' : '#f87171'; ctx.lineWidth = 1.6; ctx.strokeRect(x0 + 1, y0 + 1, CELL - 2, CELL - 2);
  }
  function lightHoles(hole) {
    for (const b of S.sv.builds) {
      if (b.key === 'lantern') hole(b.x + 7, b.y - 36, 165, 0.95);
      else if (b.key === 'tower') hole(b.x, b.y - 30, 60, 0.5);
      else if (b.key === 'totem') hole(b.x, b.y - 40, 70, 0.55);
      else if (b.key === 'turret') hole(b.x, b.y - 12, 44, 0.45);
    }
    for (const c of S.sv.chests) if (!c.opened) hole(c.x, c.y - 8, 34, 0.45);
  }
  function lightGlows() {
    for (const b of S.sv.builds) {
      if (b.key === 'lantern') GFX.drawGlow(ctx, b.x + 7, b.y - 37, 22, 'rgba(253,224,71,1)', 0.55 + Math.sin(S.t * 4 + b.x) * 0.08);
      else if (b.key === 'totem') GFX.drawGlow(ctx, b.x, b.y - 48, 18, 'rgba(74,222,128,1)', 0.5);
    }
  }
  const inLight = e => on() && S.sv.phase === 'night' && S.sv.builds.some(b => b.key === 'lantern' && Math.hypot(b.x - e.x, b.y - 20 - e.y) < 150);

  function mapMarks() { return on() ? { res: S.sv.res, builds: S.sv.builds, chests: S.sv.chests, pois: S.sv.pois } : null; }
  function setAct(v) { actHeld = v; }

  return {
    B, ORDER, CELL, get on() { return !!on(); }, genWorld, init, update, enemyStep, collide, damageBuild, damageArea, buildClick, toggleBuild, select, setTool, renderBar,
    helperGoal, addEnts, drawOverlay, lightHoles, lightGlows, darkness, inLight, mapMarks, setAct, cellOf, isBlock, canPlace,
    get building() { return !!(on() && S.sv.build.on); }, skipDay() { if (on() && S.sv.phase === 'day') { const b = Math.round(S.sv.t * 0.4); S.money += b; S.coinsEarned += b; if (b) floatText(S.hero.x, S.hero.y - 60, `+${b} за смелость`, '#fcd34d'); S.sv.t = 0; } },
  };
})();
