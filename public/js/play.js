'use strict';
const W = 960, H = 540;
const WW = GFX.WORLD_W, WH = GFX.WORLD_H;
const LEASH = 430;
const cam = { x: (WW - W) / 2, y: (WH - H) / 2 };
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let RS = 1;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const SPEED = Number(new URLSearchParams(location.search).get('speed')) || 1;
let CH = null, R = {};
const TUT_FORCE = QS.get('tutorial') === '1';
let MAPIMG = null;
const spellCost = sp => Math.round(sp.cost * (R.spellCost || 1));
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;

hydrateIcons();

const CHAR_KEYS = ['kirill', 'deni', 'andrey', 'maksim', 'pes', 'monster'];
const IMG = {};
const SPRITE_H = { kirill: 46, deni: 46, andrey: 54, maksim: 54, pes: 30, monster: 118 };
function loadImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
function makeFlash(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c;
}
function makeTint(img, color, a = 0.45) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = a; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c;
}

let CFG, PROFILE, S;
const keys = {};
const mouse = { x: WW / 2, y: WH / 2, sx: W / 2, sy: H / 2, down: false };

const SPELLS = [
  { key: 'fire',  name: 'Огненный шар',  icon: 'fire',  cost: 25, cd: 1.2, hot: '1', desc: 'Взрыв в точке курсора' },
  { key: 'frost', name: 'Ледяная нова',  icon: 'frost', cost: 35, cd: 6,   hot: '2', desc: 'Урон и замедление вокруг' },
  { key: 'chain', name: 'Цепная молния', icon: 'bolt',  cost: 30, cd: 3,   hot: '3', desc: 'Бьёт 5 врагов подряд' },
  { key: 'heal',  name: 'Исцеление',     icon: 'heal',  cost: 45, cd: 10,  hot: '4', desc: 'Лечит героя, отряд и лагерь' },
];
const TOWER_SLOTS = [[-150, -70], [150, -70], [-150, 95], [150, 95]];
const HOME_SPOTS = { kirill: [-70, -55], deni: [70, -55], andrey: [-30, 42], maksim: [55, 60], pes: [-55, 60] };

async function init() {
  try {
    const [me, cfg, ch] = await Promise.all([api('/api/me'), api('/api/config'), MODE === 'challenge' ? api('/api/challenge') : null]);
    PROFILE = me.profile; CFG = cfg;
    if (ch) { CH = ch.challenge; R = CH.rules || {}; }
  } catch (e) { if (e.status === 401) return location.replace('/'); toast(e.message, 'error'); return; }
  const imgs = await Promise.all(CHAR_KEYS.map(k => loadImg(`/img/sprite-${k}.png`)));
  CHAR_KEYS.forEach((k, i) => { const im = imgs[i]; IMG[k] = { img: im, flash: makeFlash(im), rage: makeTint(im, '#ff2040', 0.35) }; });
  const lowMem = IS_TOUCH || Settings.get().quality === 'low';
  let bg;
  if (MODE === 'survival') {
    const wd = Surv.genWorld();
    bg = GFX.buildBackground(WW / 2, WH / 2 + 10, lowMem ? 1 : 1.25, { day: true, groves: false, pois: wd.pois, avoid: wd.avoid });
    GFX.makeResourceSprites();
  } else bg = GFX.buildBackground(WW / 2, WH / 2 + 10, lowMem ? 1.25 : 2);
  BG = bg.canvas; LAMPS = bg.lamps; SHROOMS = bg.shrooms;
  FG = GFX.buildForeground(MODE === 'survival' ? 0.7 : lowMem ? 1 : 1.5);
  BG_SC = BG.width / WW; FG_SC = FG.width / WW;
  MAPIMG = GFX.makeMapImage(BG, 640, 360);
  Settings.sync();
  newGame();
  buildSpellBar(); buildShop(); setupModeHud();
  S.paused = true;
  const name = charCfg(PROFILE.character).name;
  const head = { defense: ['Ночь у костра', `Играешь за ${name}. Продержись как можно дольше.`],
                 survival: ['Выживание', `Играешь за ${name}. Днём добывай и строй, ночью защищай костёр. Сколько ночей продержишься?`],
                 challenge: ['Испытание недели', CH ? `«${CH.title}». ${CH.descr} Трофеи ×1,5.` : ''] }[MODE];
  const keysPc = '<span><kbd>WASD</kbd> бег</span><span><kbd>ЛКМ</kbd> огонь</span><span><kbd>ПКМ</kbd>/<kbd>1</kbd> огненный шар</span><span><kbd>2–4</kbd> магия</span>'
    + (MODE === 'survival' ? '<span><kbd>E</kbd> добыть / открыть</span><span><kbd>B</kbd> стройка</span>' : '') + '<span><kbd>M</kbd> карта</span><span><kbd>Esc</kbd> пауза</span>';
  const keysTouch = '<span>Левый палец — бег</span><span>Тап по экрану — огонь туда</span><span>Кнопки внизу — магия</span>'
    + (MODE === 'survival' ? '<span>«Добыть» — рубить и открывать</span><span>Молоток — стройка</span>' : '<span>Магазин — кнопка сверху</span>') + '<span>Карта — кнопка сверху</span>';
  $('loading').innerHTML = `<div class="start-box"><img src="/img/face-${PROFILE.character}.png" alt=""><div class="st-title">${head[0]}</div>
    <div class="st-sub">${head[1]}</div>
    <button class="btn gold" id="startBtn">${MODE === 'survival' ? 'Начать выживание' : MODE === 'challenge' ? 'Принять испытание' : 'В бой'}</button>
    <div class="st-keys">${IS_TOUCH ? keysTouch : keysPc}</div></div>`;
  $('startBtn').onclick = beginGame;
  last = performance.now(); requestAnimationFrame(loop);
}
let gameStarted = false;
async function beginGame() {
  if (gameStarted) return; gameStarted = true;
  if (IS_TOUCH) goFullscreen();
  Sound.ensure(); Sound.play('click'); Sound.startAmbience();
  $('loading').classList.add('hide'); $('loading').id = 'loadingGone'; setTimeout(() => document.getElementById('loadingGone')?.remove(), 500);
  S.paused = false; S.startedAt = Date.now();
  const tut = MODE !== 'challenge' && (TUT_FORCE || !(PROFILE.tutorial || '').split(',').includes(MODE));
  if (tut) Tut.start(MODE);
  else if (MODE === 'survival') announce('День 1', 'Добывай дерево и камень, строй оборону и ищи сундуки до темноты');
  else if (MODE === 'challenge') announce(CH ? CH.title : 'Испытание', CH ? CH.descr : '', true);
  else announce('Защити костёр', 'Враги выходят из леса…');
  startRun();
}
function setupModeHud() {
  const sv = MODE === 'survival';
  $('resBox').hidden = !sv; $('buildBtn').hidden = !sv; $('cycle').hidden = !sv; $('actBtn').hidden = !(sv && IS_TOUCH);
  if (sv) { $('nextWaveBtn').innerHTML = 'Ночь сейчас <kbd>Пробел</kbd>'; $('weatherLbl').innerHTML = icon('sun', 14) + ' Ясный день'; }
  if (CH) { $('chalBadge').hidden = false; $('chalBadge').innerHTML = `${icon(CH.icon, 13)} ${CH.title}`; $('chalBadge').title = CH.descr; }
  document.body.classList.add('mode-' + MODE);
}

let RUN_ID = null, runFinished = false;
const runStats = () => ({
  wave: MODE === 'survival' ? (S.sv ? S.sv.nights : 0) : Math.max(0, S.phase === 'wave' ? S.wave - 1 : S.wave), kills: S.kills, bossKills: S.bossKills,
  coins: S.coinsEarned, helpers: S.helpers.length, duration: Math.round((Date.now() - S.startedAt) / 1000), upgrades: S.upgradesTaken,
  built: S.built || 0, chests: S.chestsOpened || 0,
});
function estTrophies(st) {
  const base = Math.floor(st.kills / 2) + st.bossKills * 50 + st.chests * 5;
  return MODE === 'survival' ? st.wave * 35 + base + Math.floor(st.built / 4) : Math.round((st.wave * 10 + base) * (MODE === 'challenge' ? 1.5 : 1));
}
async function startRun() {
  try { RUN_ID = (await api('/api/runs/start', { mode: MODE })).runId; }
  catch (e) { toast('Сохранение недоступно: ' + e.message, 'error'); }
}
function saveProgress() {
  if (!RUN_ID || runFinished || !S || S.over) return;
  api(`/api/runs/${RUN_ID}/progress`, runStats()).then(r => { flashSaved(); handleRewards(r); }).catch(() => {});
}
async function finishRun() {
  if (!RUN_ID || runFinished) return null;
  runFinished = true;
  return api(`/api/runs/${RUN_ID}/finish`, runStats());
}
function flashSaved() { const el = $('saved'); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
setInterval(saveProgress, 20000);
addEventListener('pagehide', () => {
  if (!RUN_ID || runFinished) return;
  runFinished = true;
  navigator.sendBeacon(`/api/runs/${RUN_ID}/finish`, new Blob([JSON.stringify(runStats())], { type: 'text/plain' }));
});

const perk = k => PROFILE.perks.find(p => p.key === k)?.level || 0;
const charCfg = k => CFG.characters.find(c => c.key === k);
const enemyCfg = k => CFG.enemies.find(e => e.key === k);

function newGame() {
  const hk = PROFILE.character;
  const baseMax = Math.round((400 + perk('walls') * 40 + (hk === 'maksim' ? 80 : 0)) * (R.baseHp || 1));
  const heroMax = Math.round((120 + perk('vitality') * 15) * (R.heroHp || 1));
  S = {
    t: 0, wave: 0, phase: 'prep', breakT: 6, spawnQ: [], spawnT: 0, startedAt: Date.now(),
    money: 60 + perk('supplies') * 25, coinsEarned: 0, kills: 0, bossKills: 0,
    base: { x: WW / 2, y: WH / 2 + 10, r: 46, hp: baseMax, max: baseMax, hurt: 0, wallLvl: 0, wellLvl: 0, repairs: 0 },
    hero: {
      key: hk, x: WW / 2, y: WH / 2 + 70, r: 12, hp: heroMax, max: heroMax,
      mana: 100 + perk('mana') * 15, maxMana: 100 + perk('mana') * 15,
      speed: 125 * (hk === 'kirill' ? 1.2 : 1), atkCd: 0, flip: false, flash: 0, dead: 0, moving: false,
      cds: SPELLS.map(() => 0), crit: hk === 'kirill' ? 0.15 : 0.05,
    },
    power: 1 + perk('power') * 0.08,
    enemies: [], helpers: [], towers: MODE === 'survival' ? [] : TOWER_SLOTS.map(([dx, dy]) => ({ x: WW / 2 + dx, y: WH / 2 + 10 + dy, lvl: 0, cd: 0, r: 14 })),
    turrets: [], proj: [], lights: [], corpses: [], beams: [], parts: [], rings: [], bolts: [], texts: [], clouds: [], tele: [], coins: [], decals: [],
    buff: 0, shake: 0, over: false, paused: false, boss: null,
    mods: {}, upgradesTaken: 0, seen: new Set(), weather: { type: R.weather || 'clear', flash: 0, strikeT: 8, wind: 0.6 }, puddles: [],
    supplies: [], boulders: [], tentacles: [], built: 0, chestsOpened: 0, wood: 0, stone: 0,
  };
  if (MODE === 'survival') Surv.init();
  $('heroPortrait').src = `/img/face-${hk}.png`;
  $('heroName').textContent = charCfg(hk).name;
  updateCamera(0, true);
}

let BG, FG, BG_SC = 2, FG_SC = 1.5, LAMPS = [], SHROOMS = [];

function startWave() {
  S.wave++; S.phase = 'wave';
  const n = S.wave, boss = n % (R.bossEvery || 5) === 0;
  const count = Math.round((boss ? 4 + n * 2 : 6 + n * 3) * (R.enemyCount || 1));
  const unlocked = k => n >= (enemyCfg(k)?.from_wave ?? 99);
  const pool = [['walker', 6], ['runner', unlocked('runner') ? 3 : 0], ['bat', unlocked('bat') ? 2.2 : 0], ['spitter', unlocked('spitter') ? 2 : 0],
                ['exploder', unlocked('exploder') ? 1.4 : 0], ['brute', unlocked('brute') ? 1 + n / 8 : 0], ['shielder', unlocked('shielder') ? 1.3 + n / 14 : 0]];
  const total = pool.reduce((s, p) => s + p[1], 0);
  S.spawnQ = [];
  const bossKey = boss ? bossForWave(n) : null;
  if (boss) S.spawnQ.push(bossKey);
  for (let i = 0; i < count; i++) {
    let r = Math.random() * total;
    for (const [k, w] of pool) { r -= w; if (r <= 0) { S.spawnQ.push(k); break; } }
  }
  S.spawnT = 0.5;
  Sound.play('waveStart');
  changeWeather(n, boss);
  const W8 = WEATHER[S.weather.type];
  announce(boss ? `Волна ${n} — БОСС` : `Волна ${n}`, boss ? `Из чащи выходит ${enemyCfg(bossKey).name}` : `${S.spawnQ.length} заражённых · ${W8.name.toLowerCase()}`, boss);
}
function bossForWave(n) {
  const bosses = CFG.enemies.filter(e => e.is_boss).sort((a, b) => a.from_wave - b.from_wave);
  return bosses[Math.max(0, Math.round(n / (R.bossEvery || 5)) - 1) % bosses.length].key;
}
function spawnEnemy(key, at, o = {}) {
  const c = enemyCfg(key), n = o.wave || S.wave || 1;
  const hpMul = 1 + 0.16 * (n - 1) + 0.012 * (n - 1) ** 2;
  let x, y;
  if (at) { x = at.x; y = at.y; } else {
    const a = rand(0, Math.PI * 2), d = rand(560, 720);
    x = clamp(S.base.x + Math.cos(a) * d, 25, WW - 25); y = clamp(S.base.y + Math.sin(a) * d * 0.62, 35, WH - 15);
  }
  const isBoss = !!c.is_boss;
  const cycle = Math.floor((Math.floor(n / 5) - 1) / 3);
  const hp = Math.round(c.hp * (isBoss ? 1 + 0.7 * Math.max(0, cycle) : hpMul * (R.enemyHp || 1)));
  const e = {
    key, x, y, hp, max: hp, speed: c.speed * rand(0.9, 1.1) * (R.enemySpeed || 1) * (MODE === 'survival' ? 1.3 : 1), dmg: c.damage * (1 + 0.07 * (n - 1)) * (R.enemyDmg || 1), range: c.range,
    coins: c.coins, boss: isBoss, r: key === 'titan' ? 40 : key === 'brood' ? 38 : isBoss ? 34 : key === 'brute' ? 18 : key === 'bat' ? 8 : 11, fly: key === 'bat', cd: rand(0.3, 1), flash: 0, slow: 0, stun: 0,
    flip: false, phase: rand(0, 6), target: null, retarget: 0, slamT: 5, summonT: 8, dot: 0,
    roam: !!o.roam, guard: o.guard || null,
  };
  if (!isBoss && key !== 'bat' && !o.noElite && Math.random() < eliteChance(n)) makeElite(e);
  S.enemies.push(e);
  if (isBoss) { S.boss = e; S.shake = 8; Sound.play('roar'); bossUI(e); }
  else if ((!at || o.pack) && !S.seen.has(key)) {
    S.seen.add(key);
    if (S.wave > 1 && c.from_wave > 1) toast(`Новый враг: ${c.name} — ${c.description.toLowerCase()}`);
  }
  return e;
}

function hireHelper(key) {
  const c = charCfg(key);
  if (R.noHelpers) { Sound.play('buyFail'); return toast('В этом испытании отряд нанять нельзя'); }
  const h = S.helpers.find(x => x.key === key);
  if (h) {
    if (h.lvl >= 3) return;
    const cost = upgradeCost(c, h.lvl); if (S.money < cost) { Sound.play('buyFail'); return toast('Не хватает монет', 'error'); }
    S.money -= cost; h.lvl++; Sound.play('upgrade'); h.max = Math.round(c.hp * (1 + 0.3 * (h.lvl - 1))); h.hp = h.max;
    floatText(h.x, h.y - 40, `Уровень ${h.lvl}!`, '#fde68a'); ringFx(h.x, h.y, 40, '#fde68a');
  } else {
    if (S.money < c.price) { Sound.play('buyFail'); return toast('Не хватает монет', 'error'); }
    S.money -= c.price; Sound.play('hire'); if (key === 'pes') setTimeout(() => Sound.play('bark'), 350);
    const [dx, dy] = HOME_SPOTS[key];
    const nh = { key, lvl: 1, x: S.base.x + dx, y: S.base.y + dy + 120, r: 12, hp: c.hp, max: c.hp, cd: 0.5, skillT: c.skill_cd * 0.5,
                 flip: false, flash: 0, down: 0, moving: false, target: null };
    S.helpers.push(nh);
    ringFx(nh.x, nh.y, 50, '#c4b5fd'); burst(nh.x, nh.y - 20, '#c4b5fd', 18);
    floatText(nh.x, nh.y - 50, `${c.name} в отряде!`, '#e9d5ff');
    Tut.ev('hire');
  }
  buildShop();
}
const upgradeCost = (c, lvl) => Math.round(c.price * (lvl === 1 ? 1.2 : 2));
const hMul = h => (1 + 0.35 * (h.lvl - 1)) * (1 + 0.25 * mod('squadDmg'));
const mod = k => (S && S.mods[k]) || 0;

let last = 0, radarTick = 0, dtLast = 0.016;
function loop(now) {
  let dt = Math.min(0.05, (now - last) / 1000) * SPEED; last = now; dtLast = dt;
  if (!S.paused && !S.over) { update(dt); }
  else if (S.over) { S.t += dt; updateEffects(dt); }
  mouse.x = mouse.sx + cam.x; mouse.y = mouse.sy + cam.y;
  render(dt);
  if ((radarTick = (radarTick + 1) % 2) === 0) drawRadar();
  updateMusic();
  requestAnimationFrame(loop);
}

function updateCamera(dt, snap) {
  const t = S.hero.dead > 0 ? S.base : S.hero;
  const tx = clamp(t.x - W / 2, 0, WW - W), ty = clamp(t.y - 20 - H / 2, 0, WH - H);
  const k = snap ? 1 : Math.min(1, dt * 6);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}
function update(dt) {
  if (S.base.hp <= 0) { if (!S.over) gameOver(); return; }
  updateCamera(dt);
  S.t += dt;
  S.buff = Math.max(0, S.buff - dt);
  S.shake = Math.max(0, S.shake - dt * 20);
  if (MODE === 'survival') Surv.update(dt);
  else if (S.phase === 'prep' || S.phase === 'break') {
    if (!Tut.hold) S.breakT -= dt;
    if (S.breakT <= 0) startWave();
  } else {
    if (S.spawnQ.length) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) { spawnEnemy(S.spawnQ.shift()); S.spawnT = Math.max(0.3, 1.25 - S.wave * 0.05) * rand(0.6, 1.3); }
    } else if (!S.enemies.length) {
      S.phase = 'break'; S.breakT = 12;
      const bonus = 10 + S.wave * 4; S.money += bonus; S.coinsEarned += bonus;
      announce(`Волна ${S.wave} отбита`, `+${bonus} монет · следующая через 12 с`);
      Sound.play('waveClear'); saveProgress();
      setTimeout(offerUpgrades, 900);
      if (S.wave % 3 === 0 || Math.random() < 0.12) setTimeout(dropSupply, 2600);
    }
  }
  updateHero(dt);
  S.helpers.forEach(h => updateHelper(h, dt));
  S.towers.forEach(t => updateTower(t, dt));
  S.turrets = S.turrets.filter(t => (t.life -= dt) > 0); S.turrets.forEach(t => updateTurret(t, dt));
  S.enemies.forEach(e => updateEnemy(e, dt));
  separate();
  if (MODE === 'survival') Surv.collide();
  updateProjectiles(dt);
  updateEffects(dt);
  updateSupplies(dt);
  updateBossFx(dt);
  Tut.update(dt);
  updatePuddles(dt);
  updateWeather(dt);
  if (mod('baseRegen')) healBase(2 * mod('baseRegen') * dt, true);
  updateCoins(dt);
  for (const e of S.enemies) if (e.hp <= 0 && !e.dead) killEnemy(e);
  S.enemies = S.enemies.filter(e => !e.dead);
  const b = S.base; b.hurt = Math.max(0, b.hurt - dt);
  if (b.hp <= 0 && !S.over) gameOver();
  updateHud();
}

function updateHero(dt) {
  const h = S.hero;
  h.flash = Math.max(0, h.flash - dt);
  h.cds = h.cds.map(c => Math.max(0, c - dt));
  const regen = (5 * (h.key === 'deni' ? 1.4 : 1) + S.base.wellLvl * 2) * (1 + 0.4 * mod('manaRegen')) * (R.manaRegen || 1);
  h.mana = Math.min(h.maxMana, h.mana + regen * dt);
  if (h.dead > 0) {
    h.dead -= dt;
    if (h.dead <= 0) { h.hp = h.max; h.x = S.base.x; h.y = S.base.y + 60; ringFx(h.x, h.y, 50, '#fde68a'); $('respawn').hidden = true; }
    else $('respawnT').textContent = Math.ceil(h.dead) + ' с';
    return;
  }
  if (h.key === 'andrey') h.hp = Math.min(h.max, h.hp + 2 * dt);
  let mx = 0, my = 0;
  if (joy.id !== null) { mx += joy.dx; my += joy.dy; }
  if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
  h.moving = Math.hypot(mx, my) > 0.12;
  if (h.moving) {
    const l = Math.hypot(mx, my), k = Math.min(1, l) / l;
    h.x = clamp(h.x + mx * k * h.speed * dt, 20, WW - 20); h.y = clamp(h.y + my * k * h.speed * dt, 40, WH - 12);
    if (mx) h.flip = mx < 0;
    if (Math.random() < dt * 10) S.parts.push({ x: h.x + rand(-4, 4), y: h.y, vx: rand(-10, 10), vy: rand(-15, -5), life: .4, max: .4, color: '#5a4a5e', size: 2 });
  }
  h.atkCd -= dt * (S.buff ? 1.3 : 1);
  if (h.atkCd <= 0 && !R.noBasic) {
    let target = null, aim = null;
    if (mouse.down && !Surv.building) aim = { x: mouse.x, y: mouse.y };
    else target = nearestEnemy(h, 180);
    if (aim || target) {
      const crit = Math.random() < h.crit;
      const dmg = 11 * S.power * (1 + 0.25 * mod('boltDmg')) * (crit ? 2 : 1) * (R.heroDmg || 1);
      const tx = aim ? aim.x : target.x, ty = aim ? aim.y : target.y - 14;
      const a = Math.atan2(ty - (h.y - 22), tx - h.x), shots = 1 + mod('boltMulti');
      for (let k = 0; k < shots; k++) {
        const aa = a + (k - (shots - 1) / 2) * 0.16;
        S.proj.push({ type: 'bolt', x: h.x, y: h.y - 22, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, dmg, crit, target: k === Math.floor(shots / 2) ? target : null, life: 0.9, from: 'hero', trail: [] });
      }
      Sound.play('bolt');
      h.atkCd = (mouse.down ? 0.28 : 0.42) / (1 + 0.15 * mod('atkSpeed')); h.flip = tx < h.x;
    }
  }
}
function castSpell(i) {
  const h = S.hero, sp = SPELLS[i];
  if (S.over || S.paused || h.dead > 0) return;
  if (h.cds[i] > 0) return;
  const cost = spellCost(sp);
  if (h.mana < cost) { floatText(h.x, h.y - 50, 'Мало маны', '#93c5fd'); Sound.play('noMana'); return; }
  h.mana -= cost; h.cds[i] = sp.cd * (sp.key === 'frost' ? Math.pow(0.7, mod('frostCd')) : 1);
  const wx = WEATHER[S.weather.type];
  const p = S.power * (R.heroDmg || 1);
  Tut.ev('cast', i);
  if (sp.key === 'fire' && IS_TOUCH && aimId === null) {
    const t = densest(420, h) || nearestEnemy(h, 420);
    if (t) { mouse.x = t.x; mouse.y = t.y - 14; } else { mouse.x = h.x + (h.flip ? -150 : 150); mouse.y = h.y - 22; }
  }
  if (sp.key === 'fire') {
    const a = Math.atan2(mouse.y - (h.y - 22), mouse.x - h.x);
    const d = Math.min(380, Math.hypot(mouse.x - h.x, mouse.y - h.y + 22));
    S.proj.push({ type: 'fireball', x: h.x, y: h.y - 22, tx: h.x + Math.cos(a) * d, ty: h.y - 22 + Math.sin(a) * d, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, dmg: 60 * p * (1 + 0.35 * mod('fireDmg')) * wx.fire, rad: 58 * (1 + 0.3 * mod('fireRad')), life: 2, trail: [] });
    Sound.play('fireCast');
  } else if (sp.key === 'frost') {
    ringFx(h.x, h.y - 10, 110, '#a5f3fc', 0.5, 6); burst(h.x, h.y - 10, '#cffafe', 40, 220, 'rgba(165,243,252,1)'); Sound.play('frost');
    S.enemies.forEach(e => { if (dist(e, h) < 110 + e.r) { hit(e, 24 * p, '#a5f3fc'); e.slow = 3.5 * (1 + 0.3 * mod('frostCd')); } });
  } else if (sp.key === 'chain') {
    let cur = h, hitSet = new Set(), dmg = 42 * p * wx.bolt, pts = [{ x: h.x, y: h.y - 22 }];
    for (let j = 0; j < 5 + 2 * mod('chainJumps'); j++) {
      const nx = S.enemies.filter(e => !hitSet.has(e) && e.hp > 0 && dist(e, cur) < (j ? 130 : 280)).sort((a, b) => dist(a, cur) - dist(b, cur))[0];
      if (!nx) break; hitSet.add(nx); hit(nx, dmg, '#fde047'); nx.stun = Math.max(nx.stun, 0.4);
      pts.push({ x: nx.x, y: nx.y - 14 }); cur = nx; dmg *= 0.85;
    }
    if (pts.length > 1) { addBolt(pts, 0.3, '#fde047'); Sound.play('chain'); } else { h.mana += cost; h.cds[i] = 0; floatText(h.x, h.y - 50, 'Нет целей', '#fde047'); }
  } else if (sp.key === 'heal') {
    healUnit(h, h.max * 0.45 * (1 + 0.4 * mod('healPow'))); healBase(S.base.max * 0.12 * (1 + 0.4 * mod('healPow')));
    S.helpers.forEach(x => { if (!x.down) healUnit(x, x.max * 0.5); });
    ringFx(h.x, h.y, 70, '#86efac', 0.6, 5); burst(h.x, h.y - 20, '#86efac', 24, 120, 'rgba(134,239,172,1)'); Sound.play('heal');
  }
}
function heroHurt(d) {
  const h = S.hero; if (h.dead > 0) return;
  h.hp -= d; h.flash = 0.12; floatText(h.x, h.y - 46, '-' + Math.round(d), '#fca5a5'); Sound.play('hurt');
  if (h.hp <= 0) { h.hp = 0; h.dead = 7; $('respawn').hidden = false; burst(h.x, h.y - 20, '#ef4444', 30); S.shake = 6; Sound.play('heroDown'); }
}

function updateHelper(h, dt) {
  const c = charCfg(h.key), m = hMul(h);
  h.flash = Math.max(0, h.flash - dt);
  if (h.down > 0) { h.down -= dt; if (h.down <= 0) { h.hp = h.max; h.x = S.base.x; h.y = S.base.y + 50; ringFx(h.x, h.y, 40, '#c4b5fd'); } return; }
  h.cd -= dt * (S.buff ? 1.3 : 1);
  h.skillT -= dt;
  let home = { x: S.base.x + HOME_SPOTS[h.key][0], y: S.base.y + HOME_SPOTS[h.key][1] };
  if (h.key === 'andrey') {
    const p = findPatient(h);
    h.patient = p;
    if (p) {
      const ang = Math.atan2(h.y - p.y, h.x - p.x);
      home = p === S.base ? { x: S.base.x - 30, y: S.base.y + 42 } : { x: p.x + Math.cos(ang) * 30, y: p.y + Math.sin(ang) * 14 };
      h.healT = (h.healT ?? 0) - dt;
      const reach = p === S.base ? 130 : 95;
      if (h.healT <= 0 && dist(h, p) < reach) {
        h.healT = 1.3;
        const amt = (p === S.base ? 10 : 9) * m;
        if (p === S.base) healBase(amt); else healUnit(p, amt);
        S.beams.push({ a: h, b: p, life: 0.45, max: 0.45 });
        for (let k = 0; k < 4; k++) S.parts.push({ x: (p.x || S.base.x) + rand(-8, 8), y: (p.y || S.base.y) - rand(10, 30), vx: rand(-10, 10), vy: rand(-40, -20), life: .9, max: .9, color: '#86efac', size: 2.6, heart: k % 2 === 0, glow: 'rgba(134,239,172,1)' });
        Sound.play('healTick');
      }
    }
  }
  let goal = home;

  if (h.key === 'pes') {
    const t = S.enemies.filter(e => dist(e, S.base) < LEASH - 40).sort((a, b) => dist(a, h) - dist(b, h))[0];
    if (t) {
      goal = t;
      if (dist(h, t) < t.r + 14 && h.cd <= 0) { hit(t, c.damage * m, '#fbbf24'); h.cd = c.attack_rate; burst(t.x, t.y - 10, '#9b1e2e', 5); if (Math.random() < 0.15) Sound.play('bark'); }
    } else {
      const coin = S.coins.filter(c => dist(c, S.base) < LEASH).sort((a, b) => dist(a, h) - dist(b, h))[0];
      if (coin) { goal = coin; if (dist(h, coin) < 12) collectCoin(coin); }
    }
    if (h.skillT <= 0 && t && dist(h, t) < 160) {
      h.skillT = c.skill_cd * (1 - 0.12 * (h.lvl - 1));
      h.x = t.x - 10; h.y = t.y + 4;
      ringFx(t.x, t.y, 60, '#fbbf24', 0.4, 4); S.shake = 3;
      S.enemies.forEach(e => { if (dist(e, t) < 60) { e.stun = 1.5; hit(e, 18 * m, '#fbbf24'); } });
      floatText(h.x, h.y - 40, 'Рывок!', '#fde68a'); Sound.play('bark'); Sound.play('hit');
    }
  } else {
    const range = c.range;
    let t;
    if (h.key === 'kirill') t = S.enemies.filter(e => dist(e, h) < range).sort((a, b) => dist(b, h) - dist(a, h))[0];
    else t = nearestEnemy(h, range);
    if (!t && MODE === 'survival') { const g = Surv.helperGoal(h, dt); if (g) goal = g; }
    if (t && h.cd <= 0) {
      h.cd = c.attack_rate; h.flip = t.x < h.x;
      if (h.key === 'kirill') { shoot('arrow', h, t, c.damage * m, 520); Sound.play('arrow'); }
      else if (h.key === 'maksim') { shoot('bullet', h, t, c.damage * m, 600); Sound.play('gun'); }
      else if (h.key === 'andrey') shoot('pan', h, t, c.damage * m, 300);
      else if (h.key === 'deni') { hit(t, c.damage * m, '#7dd3fc'); addBolt([{ x: h.x, y: h.y - 30 }, { x: t.x, y: t.y - 14 }], 0.15, '#7dd3fc'); Sound.play('bolt'); }
    }
    if (h.skillT <= 0) {
      const cd = c.skill_cd * (1 - 0.12 * (h.lvl - 1));
      if (h.key === 'kirill') {
        const spot = densest(240, h);
        if (spot) { h.skillT = cd; S.clouds.push({ x: spot.x, y: spot.y, r: 70, life: 5, max: 5, dot: 9 * m }); floatText(h.x, h.y - 50, 'Дым!', '#d4d4d8'); Sound.play('smoke'); }
      } else if (h.key === 'deni') {
        const spot = densest(2000, h);
        if (spot) {
          h.skillT = cd; floatText(h.x, h.y - 50, 'Авиаудар!', '#fca5a5'); Sound.play('whistle');
          for (let k = 0; k < 3; k++) {
            const px = spot.x + rand(-35, 35), py = spot.y + rand(-25, 25);
            S.tele.push({ x: px, y: py, r: 55, t: 0, delay: 1 + k * 0.25, color: '#f87171', fire: () => explode(px, py, 55, 45 * m, true) });
          }
        }
      } else if (h.key === 'andrey') {
        if (S.hero.hp < S.hero.max * 0.85 || S.base.hp < S.base.max * 0.9 || S.helpers.some(x => x.down <= 0 && x.hp < x.max * 0.7) || S.enemies.length > 4) {
          h.skillT = cd; S.buff = 6;
          healUnit(S.hero, S.hero.max * 0.3 * m); healBase(S.base.max * 0.08 * m);
          S.helpers.forEach(x => { if (!x.down) healUnit(x, x.max * 0.4); });
          ringFx(h.x, h.y, 90, '#86efac', 0.7, 5); floatText(h.x, h.y - 52, 'Обед у костра!', '#bbf7d0'); Sound.play('feast');
          for (let k = 0; k < 10; k++) S.parts.push({ x: h.x + rand(-30, 30), y: h.y - rand(0, 30), vx: rand(-15, 15), vy: rand(-50, -20), life: 1.2, max: 1.2, color: '#f472b6', size: 3, heart: true });
        }
      } else if (h.key === 'maksim') {
        const t2 = nearestEnemy(S.base, 260);
        if (t2) {
          h.skillT = cd;
          const a = Math.atan2(t2.y - S.base.y, t2.x - S.base.x);
          S.turrets.push({ x: S.base.x + Math.cos(a) * 115, y: S.base.y + Math.sin(a) * 85, life: 15, cd: 0, dmg: 8 * m, flip: false });
          ringFx(S.base.x + Math.cos(a) * 115, S.base.y + Math.sin(a) * 85, 30, '#38bdf8'); floatText(h.x, h.y - 50, 'Турель!', '#7dd3fc'); Sound.play('turret');
        }
      }
    }
    if (h.key === 'maksim' && S.base.hp < S.base.max) {
      healBase(4 * m * dt, true);
      if (Math.random() < dt * 6) S.parts.push({ x: S.base.x + rand(-60, 60), y: S.base.y + rand(-40, 30), vx: rand(-30, 30), vy: rand(-60, -20), life: .4, max: .4, color: '#fde047', size: 2 });
    }
  }
  const gd = Math.hypot(goal.x - S.base.x, goal.y - S.base.y);
  if (gd > LEASH) goal = { x: S.base.x + (goal.x - S.base.x) / gd * LEASH, y: S.base.y + (goal.y - S.base.y) / gd * LEASH };
  goal = { x: clamp(goal.x, 25, WW - 25), y: clamp(goal.y, 40, WH - 15) };
  const d = dist(h, goal), stopAt = h.key === 'pes' && goal !== home ? 10 : 6;
  h.moving = d > stopAt;
  if (h.moving) {
    const sp = c.speed * (h.key === 'pes' ? 1.6 : 1.2);
    h.x += (goal.x - h.x) / d * Math.min(d, sp * dt); h.y += (goal.y - h.y) / d * Math.min(d, sp * dt);
    if (Math.abs(goal.x - h.x) > 2) h.flip = goal.x < h.x;
  }
}
function findPatient(self) {
  const cands = [];
  if (S.hero.dead <= 0) cands.push({ u: S.hero, k: S.hero.hp / S.hero.max });
  S.helpers.forEach(x => { if (x.down <= 0) cands.push({ u: x, k: x.hp / x.max - (x === self ? 0.1 : 0) }); });
  cands.push({ u: S.base, k: S.base.hp / S.base.max + 0.05 });
  cands.sort((a, b) => a.k - b.k);
  return cands[0] && cands[0].k < 0.97 ? cands[0].u : null;
}
function helperHurt(h, d) {
  if (h.down > 0) return;
  h.hp -= d; h.flash = 0.12;
  if (h.hp <= 0) { h.hp = 0; h.down = 10; burst(h.x, h.y - 15, '#a78bfa', 16); floatText(h.x, h.y - 40, 'Ранен!', '#c4b5fd'); Sound.play('hurt'); }
}

function updateTower(t, dt) {
  if (!t.lvl) return;
  t.cd -= dt * (S.buff ? 1.3 : 1);
  if (t.cd > 0) return;
  const target = nearestEnemy(t, 200 + t.lvl * 15);
  if (!target) return;
  const bonus = (S.hero.key === 'maksim' ? 1.25 : 1) * (S.helpers.some(h => h.key === 'maksim') ? 1.2 : 1) * (1 + 0.35 * mod('towerDmg'));
  shoot('arrow', { x: t.x, y: t.y - 38 }, target, 9 * (1 + 0.55 * (t.lvl - 1)) * bonus, 560); Sound.play('arrow');
  t.cd = 0.85 / (1 + 0.25 * (t.lvl - 1));
}
function updateTurret(t, dt) {
  t.cd -= dt; t.muzzle = Math.max(0, (t.muzzle || 0) - dt); if (t.cd > 0) return;
  const target = nearestEnemy(t, 190); if (!target) return;
  t.flip = target.x < t.x; shoot('bullet', { x: t.flip ? t.x - 16 : t.x + 16, y: t.y - 12 }, target, t.dmg, 640); t.cd = 0.32; t.muzzle = 0.06; Sound.play('gun');
}

function updateEnemy(e, dt) {
  e.flash = Math.max(0, e.flash - dt); e.phase += dt * 8;
  if (e.slow > 0) e.slow -= dt;
  if (e.stun > 0) { e.stun -= dt; return; }
  e.cd -= dt;
  if (e.fuse) { e.fuse -= dt; e.moving = false; if (e.fuse <= 0) { bomberBlast(e, true); } return; }
  e.retarget -= dt;
  if (e.retarget <= 0) {
    e.retarget = 0.3;
    const aggro = (e.key === 'spitter' ? 130 : e.key === 'bat' ? 240 : e.key === 'brood' ? 260 : e.boss ? 90 : 55) + (e.roam || e.guard ? 120 : 0);
    let t = null;
    if (S.hero.dead <= 0 && dist(e, S.hero) < aggro) t = S.hero;
    else t = S.helpers.find(h => h.down <= 0 && dist(h, e) < aggro * 0.8) || null;
    e.target = t;
  }
  const tgt = e.target && (e.target === S.hero ? S.hero.dead <= 0 : e.target.down <= 0) ? e.target : S.base;
  const isBase = tgt === S.base;
  const tr = isBase ? S.base.r + 30 : 10;
  const d = dist(e, tgt);
  const reach = tr + e.range;
  if (d > reach) {
    const sp = e.speed * (e.slow > 0 ? 0.5 : 1) * (e.boss && e.hp < e.max * 0.4 ? 1.5 : 1);
    if (!(MODE === 'survival' && Surv.enemyStep(e, dt, tgt, isBase, sp))) {
      let ax = (tgt.x - e.x) / d, ay = (tgt.y - e.y) / d;
      if (e.fly) { const wob = Math.sin(e.phase * 0.9) * 0.9; const px = -ay, py = ax; ax += px * wob; ay += py * wob; }
      e.x += ax * sp * dt; e.y += ay * sp * dt; e.flip = ax < 0; e.moving = true;
      e.x = clamp(e.x, 10, WW - 10); e.y = clamp(e.y, 25, WH - 8);
    }
  } else {
    e.moving = false;
    if (e.key === 'exploder') { if (!e.fuse) { e.fuse = 0.6; Sound.play('slamWarn'); floatText(e.x, e.y - 50, 'Ш-ш-ш!', '#fb923c', 14); } return; }
    if (e.cd <= 0) {
      e.cd = e.key === 'brute' ? 1.5 : e.boss ? 1.4 : e.key === 'bat' ? 0.7 : 1.0;
      if (e.key === 'brood') {
        const base = Math.atan2(tgt.y - 10 - (e.y - 40), tgt.x - e.x);
        for (let k = -3; k <= 3; k++) { const a = base + k * 0.13; S.proj.push({ type: 'acid', x: e.x, y: e.y - 40, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, dmg: e.dmg, life: 2, hostile: true, trail: [] }); }
        e.cd = 2.6; Sound.play('spit');
      } else if (e.key === 'spitter') {
        const a = Math.atan2(tgt.y - 10 - (e.y - 24), tgt.x - e.x);
        S.proj.push({ type: 'acid', x: e.x, y: e.y - 24, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, dmg: e.dmg, life: 1.5, hostile: true, trail: [] });
        Sound.play('spit');
      } else {
        damageTarget(tgt, e.dmg);
        if (e.elite === 'vampire') { e.hp = Math.min(e.max, e.hp + e.dmg * 0.6); floatText(e.x, e.y - 50, '+' + Math.round(e.dmg * 0.6), '#f87171', 11); }
        if (isBase) burst(e.x + (tgt.x - e.x) * 0.3, e.y - 10, '#8a5a32', 4);
      }
    }
  }
  if (e.boss) bossAbilities(e, dt);
  for (const cl of S.clouds) if (dist(cl, e) < cl.r) { e.slow = Math.max(e.slow, 0.3); e.hp -= cl.dot * dt; e.flash = Math.max(e.flash, 0.02); }
}
function bossAbilities(e, dt) {
  e.slamT -= dt; e.summonT -= dt;
  const rage = e.hp < e.max * 0.4;
  if (e.key === 'brood') {
    if (e.summonT <= 0) {
      e.summonT = rage ? 5 : 7.5;
      for (let k = 0; k < (rage ? 6 : 4); k++) { const a = rand(0, 6.28); spawnEnemy('bat', { x: e.x + Math.cos(a) * 40, y: e.y - 20 + Math.sin(a) * 30 }); }
      ringFx(e.x, e.y, 70, '#a3e635'); floatText(e.x, e.y - 110, 'Рой!', '#d9f99d'); Sound.play('roar');
    }
    e.rainT = (e.rainT ?? 8) - dt;
    if (e.rainT <= 0) {
      e.rainT = rage ? 7 : 10;
      const spots = [S.base]; if (S.hero.dead <= 0 && dist(S.hero, e) < 700) spots.push(S.hero);
      for (let k = 0; k < 5 + (rage ? 3 : 0); k++) { const a = rand(0, 6.28), d = rand(60, 360); spots.push({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.6 }); }
      floatText(e.x, e.y - 110, 'Кислотный дождь!', '#d9f99d'); Sound.play('spit');
      spots.forEach((p, k) => {
        const x = clamp(p.x + rand(-30, 30), 20, WW - 20), y = clamp(p.y + rand(-20, 20), 40, WH - 10), at = { x, y };
        S.tele.push({ x, y, r: 40, t: 0, delay: 1.2 + k * 0.12, color: '#84cc16', fall: true, fire: () => {
          S.puddles.push({ x, y, r: 40, life: 5, max: 5 }); burst(x, y, '#a3e635', 14, 140); Sound.play('acid');
          if (S.hero.dead <= 0 && dist(S.hero, at) < 42) heroHurt(e.dmg * 1.1);
          S.helpers.forEach(h => { if (dist(h, at) < 42) helperHurt(h, e.dmg); });
          if (dist(S.base, at) < 40 + S.base.r) damageBase(e.dmg);
          Surv.damageArea(x, y, 40, e.dmg * 1.5);
        } });
      });
    }
    return;
  }
  if (e.key === 'titan') {
    if (e.slamT <= 0) {
      e.slamT = rage ? 3.2 : 4.6;
      Sound.play('slamWarn');
      S.tele.push({ x: e.x, y: e.y, r: 140, t: 0, delay: 1.1, color: '#84cc16', fire: () => {
        S.shake = 14; Sound.play('slam'); ringFx(e.x, e.y, 150, '#84cc16', 0.6, 9); ringFx(e.x, e.y, 90, '#d9f99d', 0.4, 5); burst(e.x, e.y, '#65a30d', 50, 240);
        S.puddles.push({ x: e.x, y: e.y, r: 70, life: 7, max: 7 });
        if (S.hero.dead <= 0 && dist(S.hero, e) < 145) heroHurt(e.dmg * 1.2);
        S.helpers.forEach(h => { if (dist(h, e) < 145) helperHurt(h, e.dmg); });
        if (dist(S.base, e) < 145 + S.base.r) damageBase(e.dmg * 1.6);
        Surv.damageArea(e.x, e.y, 145, e.dmg * 2);
      } });
    }
    e.rockT = (e.rockT ?? 4) - dt;
    if (e.rockT <= 0) {
      e.rockT = rage ? 4 : 6;
      let t = S.hero.dead <= 0 && dist(S.hero, e) < 750 ? S.hero : S.base;
      const mk = Surv.mapMarks();
      if (mk && Math.random() < 0.5) { const tw = mk.builds.filter(b => dist(b, e) < 650).sort((a, b) => (b.key === 'tower' || b.key === 'turret') - (a.key === 'tower' || a.key === 'turret') || dist(a, e) - dist(b, e))[0]; if (tw) t = tw; }
      const tx = clamp(t.x + rand(-14, 14), 20, WW - 20), ty = clamp(t.y + rand(-8, 8), 40, WH - 10);
      S.tele.push({ x: tx, y: ty, r: 66, t: 0, delay: 1.15, color: '#a8a29e', fire: () => {} });
      S.boulders.push({ x0: e.x, y0: e.y - 70, x1: tx, y1: ty, x: e.x, y: e.y, z: 60, t: 0, dur: 1.15, spin: 0, dmg: e.dmg * 1.3 });
      Sound.play('boulder'); floatText(e.x, e.y - 160, 'Валун!', '#d6d3d1');
    }
    return;
  }
  {
    if (e.slamT <= 0) {
      e.slamT = e.hp < e.max * 0.4 ? 3 : 4.5;
      Sound.play('slamWarn');
      S.tele.push({ x: e.x, y: e.y, r: 95, t: 0, delay: 0.9, color: '#ef4444', fire: () => {
        S.shake = 10; Sound.play('slam'); ringFx(e.x, e.y, 100, '#ef4444', 0.5, 7); burst(e.x, e.y, '#9b1e2e', 40, 200);
        S.decals.push({ x: e.x, y: e.y, r: 60, life: 8, color: 'rgba(120,20,40,' });
        if (S.hero.dead <= 0 && dist(S.hero, e) < 100) heroHurt(e.dmg * 1.3);
        S.helpers.forEach(h => { if (dist(h, e) < 100) helperHurt(h, e.dmg); });
        if (dist(S.base, e) < 100 + S.base.r) damageBase(e.dmg * 1.5);
        Surv.damageArea(e.x, e.y, 100, e.dmg * 2);
      } });
    }
    if (e.summonT <= 0) {
      e.summonT = 9;
      for (let k = 0; k < 3; k++) { const a = rand(0, 6.28); spawnEnemy('walker', { x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 40 }); }
      ringFx(e.x, e.y, 60, '#be123c'); floatText(e.x, e.y - 130, 'Призыв!', '#fda4af'); Sound.play('roar');
    }
    e.tentT = (e.tentT ?? 6) - dt;
    if (e.tentT <= 0) {
      e.tentT = rage ? 5 : 7.5;
      const tg = [S.hero.dead <= 0 && dist(S.hero, e) < 650 ? S.hero : null, ...S.helpers.filter(h => h.down <= 0 && dist(h, e) < 600).slice(0, 2)].filter(Boolean);
      const mk = Surv.mapMarks(); if (mk) mk.builds.filter(b => dist(b, e) < 420).slice(0, 2).forEach(b => tg.push(b));
      if (!tg.length) tg.push({ x: e.x + rand(-120, 120), y: e.y + rand(-60, 60) });
      Sound.play('slamWarn'); floatText(e.x, e.y - 130, 'Щупальца!', '#fda4af');
      tg.forEach((u, k) => {
        const x = clamp(u.x + rand(-10, 10), 20, WW - 20), y = clamp(u.y + rand(-6, 6), 40, WH - 10), at = { x, y };
        S.tele.push({ x, y, r: 46, t: 0, delay: 1 + k * 0.15, color: '#e11d48', fire: () => {
          S.tentacles.push({ x, y, t: 0, life: 1.1, seed: rand(0, 6) }); Sound.play('slam'); S.shake = Math.max(S.shake, 4); burst(x, y, '#9f1239', 14, 140);
          if (S.hero.dead <= 0 && dist(S.hero, at) < 48) heroHurt(e.dmg * 0.9);
          S.helpers.forEach(h => { if (dist(h, at) < 48) helperHurt(h, e.dmg * 0.8); });
          Surv.damageArea(x, y, 46, e.dmg * 2);
        } });
      });
    }
  }
}
function bomberBlast(e, self) {
  if (e.blown) return; e.blown = true;
  const r = 70;
  S.shake = Math.max(S.shake, 6); Sound.play('explode');
  ringFx(e.x, e.y, r, '#fb923c', 0.4, 6); burst(e.x, e.y - 12, '#fb923c', 30, 220, 'rgba(251,146,60,1)'); S.lights.push({ x: e.x, y: e.y, r: 160, life: 0.35, max: 0.35 });
  S.decals.push({ x: e.x, y: e.y, r: 30, life: 7, color: 'rgba(20,12,20,' });
  if (self) {
    if (S.hero.dead <= 0 && dist(S.hero, e) < r) heroHurt(e.dmg);
    S.helpers.forEach(h => { if (dist(h, e) < r) helperHurt(h, e.dmg * 0.8); });
    if (dist(S.base, e) < r + S.base.r + 20) damageBase(e.dmg);
    Surv.damageArea(e.x, e.y, r, e.dmg * 3);
    e.hp = 0;
  } else {
    S.enemies.forEach(o => { if (o !== e && o.hp > 0 && dist(o, e) < r) hit(o, 35, '#fdba74'); });
  }
}
function damageTarget(t, d) {
  if (t === S.base) damageBase(d); else if (t === S.hero) heroHurt(d); else helperHurt(t, d);
}
function damageBase(d) {
  S.base.hp = Math.max(0, S.base.hp - d); S.base.hurt = 0.15; Sound.play('baseHit');
  if (Math.random() < 0.5) floatText(S.base.x + rand(-40, 40), S.base.y - 60, '-' + Math.round(d), '#fb923c');
}
function healBase(v, silent) {
  const b = S.base, before = b.hp; b.hp = Math.min(b.max, b.hp + v);
  if (!silent && b.hp > before) floatText(b.x, b.y - 70, '+' + Math.round(b.hp - before), '#86efac');
}
function healUnit(u, v) {
  const before = u.hp; u.hp = Math.min(u.max, u.hp + v);
  if (u.hp > before) floatText(u.x, u.y - 48, '+' + Math.round(u.hp - before), '#86efac');
}
function separate() {
  const es = S.enemies;
  for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
    if (es[i].fly || es[j].fly) continue;
    const a = es[i], b = es[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
    if (d > 0 && d < m) { const p = (m - d) / 2 / d; const wa = a.boss ? 0.1 : 1, wb = b.boss ? 0.1 : 1; a.x -= dx * p * wa; a.y -= dy * p * wa; b.x += dx * p * wb; b.y += dy * p * wb; }
  }
}
function hit(e, dmg, color = '#fff', crit = false) {
  if (e.hp <= 0) return;
  if (e.elite === 'armored') dmg *= 0.55;
  if (MODE === 'survival' && Surv.inLight(e)) dmg *= 1.15;
  e.hp -= dmg; e.flash = e.boss ? 0.05 : 0.1; Sound.play(crit ? 'crit' : 'hit');
  if (Math.random() < 0.02) Sound.play('growl');
  floatText(e.x + rand(-8, 8), e.y - (e.boss ? 120 : e.fly ? 44 : 44), (crit ? '' : '') + Math.round(dmg) + (crit ? '!' : ''), crit ? '#fde047' : color, crit ? 18 : 13);
  for (let k = 0; k < 4; k++) S.parts.push({ x: e.x, y: e.y - (e.boss ? 50 : 22), vx: rand(-70, 70), vy: rand(-90, -10), life: .45, max: .45, color: e.key === 'spitter' ? '#a3e635' : '#9b1e2e', size: rand(2, 3.5), grav: 320 });
}
function killEnemy(e) {
  e.dead = true; S.kills++;
  Tut.ev('kill', e);
  if (e.key === 'exploder' && !e.blown) bomberBlast(e, false);
  if (e.elite === 'volatile') volatileBlast(e);
  if (e.elite && MODE === 'survival') { S.wood += 6; S.stone += 4; floatText(e.x, e.y - 58, '+6 дерева +4 камня', '#e2b07a', 11); }
  if (e.boss) { S.bossKills++; S.boss = null; S.shake = 12; announce(`${enemyCfg(e.key).name} повержен!`, `+${e.coins} монет и слава отряду`, true); burst(e.x, e.y - 50, '#fde047', 80, 260, 'rgba(253,224,71,1)'); Sound.play('bossDie'); saveProgress(); }
  else { Sound.play('death'); if (GFX.isZombie(e.key) && e.key !== 'exploder') { S.corpses.push({ key: e.key, x: e.x, y: e.y, flip: e.flip, t: 0 }); if (S.corpses.length > 40) S.corpses.shift(); } }
  burst(e.x, e.y - 14, e.key === 'spitter' ? '#a3e635' : '#9b1e2e', e.boss ? 60 : 14, 150);
  S.decals.push({ x: e.x, y: e.y, r: e.boss ? 40 : e.key === 'brute' ? 16 : 10, life: 6, color: e.key === 'spitter' ? 'rgba(100,140,40,' : 'rgba(110,20,35,' });
  const n = e.boss ? 10 : e.coins > 8 ? 3 : 1;
  const val = e.coins * (1 + 0.25 * mod('greed')) * (S.weather.type === 'fog' ? 1.2 : 1) * (R.coinMul || 1);
  for (let k = 0; k < n; k++) S.coins.push({ x: e.x + rand(-10, 10), y: e.y + rand(-6, 6), v: Math.ceil(val / n), t: 0, vy: -rand(60, 120), z: 0 });
}
function nearestEnemy(p, range) {
  let best = null, bd = range;
  for (const e of S.enemies) { if (e.hp <= 0) continue; const d = dist(e, p); if (d < bd) { bd = d; best = e; } }
  return best;
}
function densest(range, from) {
  let best = null, bc = 0;
  for (const e of S.enemies) {
    if (dist(e, from) > range) continue;
    const c = S.enemies.reduce((s, o) => s + (dist(o, e) < 70 ? 1 : 0), 0) + (e.boss ? 4 : 0);
    if (c > bc) { bc = c; best = e; }
  }
  return best && { x: best.x, y: best.y };
}

function shoot(type, from, target, dmg, speed) {
  const a = Math.atan2(target.y - 14 - from.y, target.x - from.x);
  S.proj.push({ type, x: from.x, y: from.y - (from.r ? 26 : 0), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg, target, life: 1.2, spin: 0 });
}
function updateProjectiles(dt) {
  for (const p of S.proj) {
    p.life -= dt;
    if (p.target && p.target.hp > 0 && !p.target.dead && p.type !== 'fireball') {
      const a = Math.atan2(p.target.y - 14 - p.y, p.target.x - p.x), sp = Math.hypot(p.vx, p.vy);
      p.vx += (Math.cos(a) * sp - p.vx) * Math.min(1, dt * 10); p.vy += (Math.sin(a) * sp - p.vy) * Math.min(1, dt * 10);
    }
    if (p.trail) { p.trail.push({ x: p.x, y: p.y }); if (p.trail.length > (p.type === 'fireball' ? 10 : 7)) p.trail.shift(); }
    p.x += p.vx * dt; p.y += p.vy * dt; p.spin = (p.spin || 0) + dt * 18;
    if (p.type === 'fireball') {
      if (Math.random() < 0.8) S.parts.push({ x: p.x, y: p.y, vx: rand(-20, 20), vy: rand(-30, 10), life: .4, max: .4, color: Math.random() < .5 ? '#fb923c' : '#fde047', size: 3, glow: 'rgba(251,146,60,1)' });
      if (Math.hypot(p.tx - p.x, p.ty - p.y) < 12 || p.life <= 0 || S.enemies.some(e => Math.hypot(e.x - p.x, e.y - 14 - p.y) < e.r + 6)) {
        explode(p.x, p.y + 10, p.rad || 58, p.dmg, false); p.life = -1;
      }
      continue;
    }
    if (p.hostile) {
      const tgts = [S.hero.dead <= 0 ? S.hero : null, ...S.helpers.filter(h => h.down <= 0)].filter(Boolean);
      for (const t of tgts) if (Math.hypot(t.x - p.x, t.y - 20 - p.y) < 14) { damageTarget(t, p.dmg); p.life = -1; burst(p.x, p.y, '#a3e635', 8); Sound.play('acid'); break; }
      if (p.life > 0 && Math.hypot(S.base.x - p.x, (S.base.y - p.y) * 1.3) < S.base.r + 20) { damageBase(p.dmg); p.life = -1; burst(p.x, p.y, '#a3e635', 8); }
      continue;
    }
    for (const e of S.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - (e.boss ? 50 : e.fly ? 26 : 16) - p.y) < e.r + 6) {
        let dmg = p.dmg;
        if (e.key === 'shielder' && p.vx * (e.flip ? -1 : 1) < 0) { dmg *= 0.3; if (Math.random() < 0.4) floatText(e.x, e.y - 60, 'Блок', '#cbd5e1', 12); burst(p.x, p.y, '#e5e7eb', 4); }
        hit(e, dmg, p.type === 'bolt' ? '#d8b4fe' : '#fff', p.crit);
        if (p.from === 'hero' && mod('vamp')) healUnit(S.hero, dmg * 0.04 * mod('vamp'));
        if (p.type === 'pan') { e.stun = Math.max(e.stun, 0.3); Sound.play('pan'); }
        burst(p.x, p.y, p.type === 'bolt' ? '#c084fc' : '#fde68a', 4); p.life = -1; break;
      }
    }
  }
  S.proj = S.proj.filter(p => p.life > 0 && p.x > -50 && p.x < WW + 50 && p.y > -50 && p.y < WH + 50);
}
function explode(x, y, r, dmg, big) {
  S.shake = Math.max(S.shake, big ? 7 : 4);
  ringFx(x, y, r, '#fb923c', 0.35, 6); burst(x, y, '#fb923c', 26, 220, 'rgba(251,146,60,1)'); burst(x, y, '#fde047', 14, 160, 'rgba(253,224,71,1)');
  for (let k = 0; k < 8; k++) S.parts.push({ x: x + rand(-r / 2, r / 2), y: y - rand(0, 20), vx: rand(-15, 15), vy: rand(-40, -15), life: rand(.8, 1.4), max: 1.4, size: rand(10, 18), smoke: true });
  Sound.play('explode');
  S.lights.push({ x, y, r: r * 2.4, life: 0.35, max: 0.35 });
  S.decals.push({ x, y, r: r * 0.5, life: 7, color: 'rgba(20,12,20,' });
  S.enemies.forEach(e => { if (Math.hypot(e.x - x, e.y - y) < r + e.r) hit(e, dmg, '#fdba74'); });
}

function burst(x, y, color, n = 10, sp = 120, glow) {
  if (Settings.get().quality === 'low') n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(0.3, 1) * sp; S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.3, .7), max: .7, color, size: rand(2, 4), grav: 160, glow }); }
}
function addBolt(pts, life, color) { S.bolts.push({ pts, life, color, jit: Array.from({ length: pts.length * 6 + 6 }, () => rand(-6, 6)) }); }
function ringFx(x, y, r, color, life = 0.45, w = 3) { S.rings.push({ x, y, r, color, life, max: life, w }); }
function floatText(x, y, text, color = '#fff', size = 13) { S.texts.push({ x, y, text, color, size, life: 0.9, max: 0.9 }); }
function updateEffects(dt) {
  for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.vx *= 0.96; }
  S.parts = S.parts.filter(p => p.life > 0);
  S.rings.forEach(r => r.life -= dt); S.rings = S.rings.filter(r => r.life > 0);
  S.bolts.forEach(b => b.life -= dt); S.bolts = S.bolts.filter(b => b.life > 0);
  S.texts.forEach(t => { t.life -= dt; t.y -= 32 * dt; }); S.texts = S.texts.filter(t => t.life > 0);
  S.clouds.forEach(c => c.life -= dt); S.clouds = S.clouds.filter(c => c.life > 0);
  S.decals.forEach(d => d.life -= dt); S.decals = S.decals.filter(d => d.life > 0);
  S.beams.forEach(b => b.life -= dt); S.beams = S.beams.filter(b => b.life > 0);
  S.corpses.forEach(c => c.t += dt); S.corpses = S.corpses.filter(c => c.t < 4);
  if (Math.random() < dt * 14) S.parts.push({ x: S.base.x + rand(-7, 7), y: S.base.y + 2, vx: rand(-12, 12), vy: rand(-70, -35), life: rand(.7, 1.3), max: 1.3, color: Math.random() < .5 ? '#fbbf24' : '#fb923c', size: rand(1.2, 2.4), glow: 'rgba(251,146,60,1)' });
  if (Settings.get().quality !== 'low' && Math.random() < dt * 3) S.parts.push({ x: S.base.x + rand(-4, 4), y: S.base.y - 14, vx: rand(-6, 10), vy: rand(-25, -15), life: 2.2, max: 2.2, size: rand(8, 12), smoke: true });
  S.lights.forEach(l => l.life -= dt); S.lights = S.lights.filter(l => l.life > 0);
  for (const t of S.tele) { t.t += dt; if (t.t >= t.delay && !t.done) { t.done = true; t.fire(); } }
  S.tele = S.tele.filter(t => !t.done);
}
function updateCoins(dt) {
  for (const c of S.coins) {
    c.t += dt;
    if (c.z < 0 || c.vy < 0) { c.vy += 400 * dt; c.z = Math.min(0, c.z + c.vy * dt); if (c.z >= 0) { c.z = 0; c.vy = 0; } }
    const h = S.hero;
    const magnet = (h.dead <= 0 && dist(c, h) < 80) || c.t > 7;
    if (magnet) {
      const tgt = c.t > 7 ? S.base : h, d = dist(c, tgt) || 1, sp = 380;
      c.x += (tgt.x - c.x) / d * sp * dt; c.y += (tgt.y - c.y) / d * sp * dt;
      if (d < 14) collectCoin(c);
    }
  }
  S.coins = S.coins.filter(c => !c.taken);
}
function collectCoin(c) {
  if (c.taken) return; c.taken = true; S.money += c.v; S.coinsEarned += c.v; Sound.play('coin'); Tut.ev('coin');
  floatText(c.x, c.y - 16, '+' + c.v, '#fcd34d', 11);
}

function drawSprite(key, x, y, h, flip, flash, alpha = 1, rot = 0, squash = 1) {
  const s = IMG[key]; if (!s || !s.img) return;
  const img = s.img, sc = h / img.height, w = img.width * sc;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  if (rot) ctx.rotate(rot);
  ctx.scale(1 / squash, squash);
  ctx.drawImage(img, -w / 2, -h, w, h);
  if (flash > 0) { ctx.globalAlpha = alpha * 0.8 * Math.min(1, flash / 0.1); ctx.drawImage(s.flash, -w / 2, -h, w, h); }
  ctx.restore();
}
function shadow(x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, Math.PI * 2); ctx.fill();
}
function hpBar(x, y, w, v, color = '#ef4444') {
  ctx.fillStyle = 'rgba(8,4,16,.75)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 1, y - 1, w + 2, 5, 2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(0.1, w * clamp(v, 0, 1)), 3, 1.5); ctx.fill();
}

const LIGHT = document.createElement('canvas'); LIGHT.width = W / 2; LIGHT.height = H / 2;
const lctx = LIGHT.getContext('2d');
let fpsT = 0, fpsN = 0, fpsV = 0;

function render(dt = 0.016) {
  if (!S) return;
  const set = Settings.get();
  ctx.setTransform(RS, 0, 0, RS, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.save();
  if (S.shake > 0 && set.shake) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake));
  ctx.translate(-cam.x, -cam.y);
  const view = { x: cam.x, y: cam.y, w: W, h: H };
  const inView = (x, y, m = 80) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m * 1.6;
  ctx.drawImage(BG, cam.x * BG_SC, cam.y * BG_SC, W * BG_SC, H * BG_SC, cam.x, cam.y, W, H);
  for (const m of SHROOMS) GFX.drawGlow(ctx, m.x, m.y - 3, 10, m.col === '#67e8f9' ? 'rgba(103,232,249,1)' : 'rgba(240,171,252,1)', 0.25 + Math.sin(S.t * 2 + m.x) * 0.1);
  for (const d of S.decals) { ctx.fillStyle = d.color + (Math.min(1, d.life / 2) * 0.55) + ')'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.42, 0, 0, Math.PI * 2); ctx.fill(); }
  for (const c of S.corpses) drawCorpse(c);
  for (const pd of S.puddles) {
    const a = Math.min(1, pd.life / 1.5, (pd.max - pd.life) * 3);
    GFX.drawGlow(ctx, pd.x, pd.y, pd.r * 1.15, 'rgba(132,204,22,1)', 0.45 * a);
    ctx.fillStyle = `rgba(60,90,20,${0.35 * a})`; ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.r, pd.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 4; k++) { const bx = pd.x + Math.cos(S.t * 1.3 + k * 1.7) * pd.r * 0.55, by = pd.y + Math.sin(S.t * 1.7 + k) * pd.r * 0.2; ctx.fillStyle = `rgba(190,242,100,${0.5 * a})`; ctx.beginPath(); ctx.arc(bx, by, 2 + (S.t * 3 + k) % 2, 0, Math.PI * 2); ctx.fill(); }
  }
  for (const c of S.clouds) {
    const a = Math.min(1, c.life, (c.max - c.life) * 3) * 0.55;
    for (let k = 0; k < 7; k++) { const ang = S.t * 0.5 + k * 0.9; GFX.drawGlow(ctx, c.x + Math.cos(ang) * c.r * 0.45, c.y - 10 + Math.sin(ang * 1.3) * c.r * 0.22, c.r * 0.62, 'rgba(170,170,185,1)', a); }
  }
  for (const t of S.tele) {
    const k = t.t / t.delay;
    ctx.strokeStyle = t.color; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(S.t * 30); ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.28; ctx.fillStyle = t.color; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r * k, t.r * 0.5 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (t.fall) { const fy = t.y - (1 - k) * 280; GFX.drawGlow(ctx, t.x, fy, 12, 'rgba(163,230,53,1)', 0.8); ctx.fillStyle = '#d9f99d'; ctx.beginPath(); ctx.ellipse(t.x, fy, 3.5, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  GFX.drawFire(ctx, S.base.x, S.base.y + 18, S.t, 0.7 + 0.3 * (S.base.hp / S.base.max));
  for (const c of S.coins) {
    const bob = Math.sin(S.t * 6 + c.x) * 1.5, y = c.y - 6 + c.z + bob, spin = Math.abs(Math.cos(S.t * 4 + c.x));
    shadow(c.x, c.y + 1, 3.5);
    GFX.drawGlow(ctx, c.x, y, 9, 'rgba(252,211,77,1)', 0.35);
    ctx.fillStyle = '#a16207'; ctx.beginPath(); ctx.ellipse(c.x, y, 4 * spin + 0.6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.ellipse(c.x, y, 3 * spin + 0.3, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7d6'; ctx.fillRect(c.x - 1 * spin, y - 2, 1.2, 1.2);
  }
  for (const t of S.towers) if (!t.lvl) { ctx.strokeStyle = 'rgba(232,176,75,.28)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(t.x, t.y, 15, 6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
  if (set.aimLine && S.hero.dead <= 0 && !S.over) {
    const h = S.hero, a = Math.atan2(mouse.y - (h.y - 22), mouse.x - h.x), d = Math.min(380, Math.hypot(mouse.x - h.x, mouse.y - h.y + 22));
    const ready = h.cds[0] <= 0 && h.mana >= SPELLS[0].cost;
    ctx.strokeStyle = ready ? 'rgba(251,146,60,.35)' : 'rgba(160,150,180,.15)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.moveTo(h.x, h.y - 22); ctx.lineTo(h.x + Math.cos(a) * d, h.y - 22 + Math.sin(a) * d); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const bm of S.beams) {
    const a = bm.life / bm.max, x1 = bm.a.x, y1 = bm.a.y - 24, x2 = bm.b.x, y2 = bm.b.y - (bm.b === S.base ? 20 : 22);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(134,239,172,${a * 0.35})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 20, x2, y2); ctx.stroke();
    ctx.strokeStyle = `rgba(220,255,230,${a})`; ctx.lineWidth = 1.6; ctx.stroke();
  }
  const ents = [];
  S.towers.forEach(t => t.lvl && ents.push({ y: t.y, draw: () => drawTower(t) }));
  S.turrets.forEach(t => ents.push({ y: t.y, draw: () => drawTurret(t) }));
  S.enemies.forEach(e => inView(e.x, e.y, e.boss ? 160 : 60) && ents.push({ y: e.y, draw: () => drawEnemy(e) }));
  S.helpers.forEach(h => ents.push({ y: h.y, draw: () => drawHelper(h) }));
  if (S.hero.dead <= 0) ents.push({ y: S.hero.y, draw: drawHero });
  if (MODE === 'survival') Surv.addEnts(ents, inView);
  S.supplies.forEach(sp => ents.push({ y: sp.y, draw: () => GFX.drawSupply(ctx, sp, S.t) }));
  S.tentacles.forEach(tn => ents.push({ y: tn.y, draw: () => GFX.drawTentacle(ctx, tn.x, tn.y, tn.t / tn.life, S.t, tn.seed) }));
  ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
  for (const b of S.boulders) { shadow(b.x, b.y, 12 * (1 - b.z / 400)); GFX.drawBoulder(ctx, b); }
  for (const p of S.proj) drawProj(p);
  for (const p of S.parts) {
    const a = clamp(p.life / p.max, 0, 1);
    if (p.heart) { ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(p.x, p.y + 2.5); ctx.bezierCurveTo(p.x - 4, p.y - 1, p.x - 1.5, p.y - 3.5, p.x, p.y - 1); ctx.bezierCurveTo(p.x + 1.5, p.y - 3.5, p.x + 4, p.y - 1, p.x, p.y + 2.5); ctx.fill(); continue; }
    if (p.smoke) { GFX.drawGlow(ctx, p.x, p.y, p.size * (2 - a), 'rgba(90,80,100,1)', a * 0.5); continue; }
    ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.5 * (0.5 + a * 0.5), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const b of S.bolts) {
    const a = clamp(b.life / 0.2, 0, 1);
    for (const [w, col, al] of [[5, b.color, 0.25], [1.6, '#ffffff', 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = a * al; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.pts[0].x, b.pts[0].y);
      for (let i = 1; i < b.pts.length; i++) {
        const p0 = b.pts[i - 1], p1 = b.pts[i];
        for (let k = 1; k <= 5; k++) { const f = k / 5; ctx.lineTo(p0.x + (p1.x - p0.x) * f + (k < 5 ? b.jit[i * 6 + k] : 0), p0.y + (p1.y - p0.y) * f + (k < 5 ? b.jit[i * 6 + k + 3] : 0)); }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (const r of S.rings) {
    const k = 1 - r.life / r.max; ctx.strokeStyle = r.color; ctx.globalAlpha = (1 - k) * 0.9; ctx.lineWidth = r.w * (1 - k * 0.6);
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * (0.3 + k * 0.7), r.r * (0.3 + k * 0.7) * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (set.quality !== 'low') { GFX.drawFog(ctx, S.paused ? 0 : dt, view); if (S.weather.type === 'fog') { GFX.drawFog(ctx, 0, view); GFX.drawFog(ctx, 0, view); } }
  ctx.drawImage(FG, cam.x * FG_SC, cam.y * FG_SC, W * FG_SC, H * FG_SC, cam.x, cam.y, W, H);
  drawLighting(set);
  ctx.globalCompositeOperation = 'lighter';
  const fl = 1 + Math.sin(S.t * 13) * 0.04 + Math.sin(S.t * 7.3) * 0.04;
  GFX.drawGlow(ctx, S.base.x, S.base.y + 5, 70 * fl, 'rgba(255,140,40,1)', 0.45);
  GFX.drawGlow(ctx, S.base.x, S.base.y + 8, 26 * fl, 'rgba(255,220,120,1)', 0.55);
  for (const [x, y] of LAMPS) GFX.drawGlow(ctx, x, y, 16, 'rgba(251,191,36,1)', 0.5 + Math.sin(S.t * 3 + x) * 0.1);
  for (const p of S.proj) {
    if (p.type === 'fireball') GFX.drawGlow(ctx, p.x, p.y, 34, 'rgba(255,130,40,1)', 0.8);
    else if (p.type === 'bolt') GFX.drawGlow(ctx, p.x, p.y, 14, p.crit ? 'rgba(253,224,71,1)' : 'rgba(192,132,252,1)', 0.8);
    else if (p.type === 'acid') GFX.drawGlow(ctx, p.x, p.y, 12, 'rgba(163,230,53,1)', 0.7);
    else if (p.type === 'bullet') GFX.drawGlow(ctx, p.x, p.y, 7, 'rgba(253,224,71,1)', 0.7);
  }
  for (const p of S.parts) if (p.glow) GFX.drawGlow(ctx, p.x, p.y, p.size * 2.2, p.glow, clamp(p.life / p.max, 0, 1) * 0.8);
  for (const e of S.enemies) { if (e.boss || !GFX.isZombie(e.key) || !inView(e.x, e.y)) continue; const ep = GFX.eyePos(e); GFX.drawGlow(ctx, ep.x, ep.y, 4, 'rgba(255,70,70,1)', 0.6); }
  for (const l of S.lights) GFX.drawGlow(ctx, l.x, l.y, l.r * 0.6, 'rgba(255,170,80,1)', l.life / l.max);
  for (const b of S.bolts) for (const p of b.pts) GFX.drawGlow(ctx, p.x, p.y, 18, 'rgba(200,220,255,1)', clamp(b.life / 0.2, 0, 1) * 0.6);
  if (MODE === 'survival') Surv.lightGlows();
  for (const e of S.enemies) if (e.elite && inView(e.x, e.y)) GFX.drawGlow(ctx, e.x, e.y - 20, 22, e.eliteC.glow, 0.25);
  ctx.globalCompositeOperation = 'source-over';
  if (MODE === 'survival') Surv.drawOverlay();
  Tut.draw(ctx);
  if (set.numbers) {
    ctx.textAlign = 'center';
    for (const t of S.texts) {
      const k = 1 - t.life / t.max, sc = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15));
      ctx.globalAlpha = clamp(t.life / t.max * 1.6, 0, 1);
      ctx.font = `700 ${t.size * sc}px "Russo One", "Manrope", sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,5,20,.9)'; ctx.lineJoin = 'round'; ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
  if (!S.over) {
    const r = 7 + (mouse.down ? -1.5 : 0);
    ctx.strokeStyle = 'rgba(253,230,138,.9)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { ctx.moveTo(mouse.x + dx * (r + 2), mouse.y + dy * (r + 2)); ctx.lineTo(mouse.x + dx * (r + 6), mouse.y + dy * (r + 6)); }); ctx.stroke();
  }
  ctx.restore();
  fpsT += dt / SPEED; fpsN++; if (fpsT >= 0.5) { fpsV = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; autoQuality(); }
  const fe = $('fps'); fe.hidden = !set.fps; if (set.fps) fe.textContent = fpsV + ' FPS';
}
let lowFps = 0;
function autoQuality() {
  if (S.paused || S.over || document.hidden) return;
  lowFps = fpsV < 32 ? lowFps + 1 : 0;
  const q = Settings.get().quality;
  if (lowFps >= 8 && q !== 'low') {
    lowFps = 0; const nq = q === 'high' ? 'medium' : 'low';
    Settings.set('quality', nq); toast(`Игра подтормаживала — качество снижено до «${nq === 'medium' ? 'Среднее' : 'Низкое'}». Вернуть можно в настройках`);
  }
}
function drawLighting(set) {
  lctx.setTransform(0.5, 0, 0, 0.5, -cam.x * 0.5, -cam.y * 0.5);
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(cam.x, cam.y, W, H);
  const baseA = S.weather.type === 'fog' ? 0.62 : S.weather.type === 'storm' ? 0.56 : 0.5;
  const dk = MODE === 'survival' ? Surv.darkness() : null;
  const A = dk ? (S.sv.phase === 'night' ? Math.max(dk.a, baseA + 0.06) : dk.a) : baseA;
  lctx.fillStyle = `rgba(8,4,24,${A})`; lctx.fillRect(cam.x, cam.y, W, H);
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => {
    const g = lctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g; lctx.beginPath(); lctx.arc(x, y, r, 0, Math.PI * 2); lctx.fill();
  };
  const fl = 1 + Math.sin(S.t * 13) * 0.03 + Math.sin(S.t * 7.3) * 0.03;
  hole(S.base.x, S.base.y, 300 * fl * (0.75 + 0.25 * S.base.hp / S.base.max), 0.95);
  if (S.hero.dead <= 0) hole(S.hero.x, S.hero.y - 20, dk ? 175 : 140, 0.85);
  if (dk && A > 0.12) Surv.lightHoles(hole);
  LAMPS.forEach(([x, y]) => hole(x, y, 75, 0.7));
  SHROOMS.forEach(m => hole(m.x, m.y, 34, 0.35));
  S.helpers.forEach(h => h.down <= 0 && hole(h.x, h.y - 15, 55, 0.5));
  S.proj.forEach(p => (p.type === 'fireball' || p.type === 'bolt') && hole(p.x, p.y, p.type === 'fireball' ? 90 : 40, 0.8));
  S.lights.forEach(l => hole(l.x, l.y, l.r, l.life / l.max));
  S.towers.forEach(t => t.lvl && hole(t.x, t.y - 30, 55, 0.5));
  ctx.drawImage(LIGHT, cam.x, cam.y, W, H);
  ctx.globalCompositeOperation = 'lighter';
  GFX.drawGlow(ctx, S.base.x, S.base.y + 10, 240 * fl, 'rgba(255,120,40,1)', 0.16);
  ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(cam.x, cam.y);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.66);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(5,2,14,${dk ? 0.12 + A * 0.75 : 0.6})`); ctx.fillStyle = v; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (dk && dk.dusk > 0.02) { ctx.fillStyle = `rgba(255,110,40,${dk.dusk * 0.13})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  if (S.base.hurt > 0) { ctx.fillStyle = `rgba(220,40,40,${S.base.hurt * 0.8})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  if (S.hero.flash > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6); g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${S.hero.flash * 2})`); ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40); }
  const wt = S.weather.type;
  if (wt === 'rain' || wt === 'storm') {
    ctx.fillStyle = 'rgba(20,24,50,.18)'; ctx.fillRect(-20, -20, W + 40, H + 40);
    GFX.drawRain(ctx, W, H, S.paused ? 0 : dtLast, (wt === 'storm' ? 1 : 0.6) * (set.quality === 'low' ? 0.45 : 1), S.weather.wind * (wt === 'storm' ? 1.8 : 1));
  }
  if (wt === 'fog') { ctx.fillStyle = 'rgba(70,60,95,.16)'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  if (S.weather.flash > 0) { ctx.fillStyle = `rgba(225,232,255,${S.weather.flash * 0.55})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.restore();
}
function walk(moving, phase) { return moving ? { y: -Math.abs(Math.sin(phase)) * 2.6, r: Math.sin(phase) * 0.07, sq: 1 } : { y: 0, r: 0, sq: 1 + Math.sin(phase * 0.35) * 0.015 }; }
function drawHero() {
  const h = S.hero, k = h.key, w = walk(h.moving, S.t * 12);
  shadow(h.x, h.y, 13);
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(1, 0.38); ctx.rotate(S.t * 0.8);
  ctx.strokeStyle = 'rgba(192,132,252,.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  drawSprite(k, h.x, h.y + w.y, SPRITE_H[k], h.flip, h.flash, 1, w.r, w.sq);
  hpBar(h.x, h.y - SPRITE_H[k] - 9, 32, h.hp / h.max, '#4ade80');
  ctx.fillStyle = '#60a5fa'; ctx.beginPath(); ctx.roundRect(h.x - 16, h.y - SPRITE_H[k] - 3.5, 32 * h.mana / h.maxMana, 2, 1); ctx.fill();
}
function drawHelper(h) {
  if (h.down > 0) {
    drawSprite(h.key, h.x, h.y, SPRITE_H[h.key] * 0.9, h.flip, 0, 0.4, Math.PI / 2 * 0.55);
    ctx.font = '700 11px "Russo One", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c4b5fd'; ctx.fillText(Math.ceil(h.down) + ' с', h.x, h.y - 30);
    return;
  }
  const sh = SPRITE_H[h.key], w = walk(h.moving, S.t * (h.key === 'pes' ? 16 : 11) + h.x);
  shadow(h.x, h.y, h.key === 'pes' ? 14 : 11);
  drawSprite(h.key, h.x, h.y + w.y, sh, h.flip, h.flash, 1, w.r, w.sq);
  if (h.hp < h.max) hpBar(h.x, h.y - sh - 6, 24, h.hp / h.max, '#a78bfa');
  for (let i = 0; i < h.lvl; i++) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(h.x - 4 + i * 4, h.y + 6, 1.4, 0, Math.PI * 2); ctx.fill(); }
}
function drawEnemy(e) {
  if (e.key === 'bat') {
    shadow(e.x, e.y, 6);
    GFX.drawBat(ctx, e, S.t);
    if (e.hp < e.max) hpBar(e.x, e.y - 40, 16, e.hp / e.max);
    return;
  }
  if (e.key === 'brood') {
    shadow(e.x, e.y, 48);
    GFX.drawBrood(ctx, e, S.t);
    return;
  }
  if (e.key === 'titan') {
    shadow(e.x, e.y, 46);
    GFX.drawGlow(ctx, e.x, e.y - 70, 90, e.hp < e.max * 0.4 ? 'rgba(220,38,38,1)' : 'rgba(132,204,22,1)', 0.18 + Math.sin(S.t * 3) * 0.05);
    GFX.drawZombie(ctx, e, S.t);
    return;
  }
  if (e.boss) {
    shadow(e.x, e.y, 44);
    const rage = e.hp < e.max * 0.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + S.t * 0.5, l = 58 + Math.sin(S.t * 3 + i) * 14;
      const ex = e.x + Math.cos(a) * l, ey = e.y - 18 + Math.sin(a) * l * 0.45;
      ctx.beginPath(); ctx.moveTo(e.x, e.y - 34);
      ctx.quadraticCurveTo(e.x + Math.cos(a + 0.7) * l * 0.6, e.y - 34 + Math.sin(a + 0.7) * l * 0.4, ex, ey);
      ctx.strokeStyle = '#4a0a1c'; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = rage ? '#e11d48' : '#9f1239'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,180,190,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    const w = walk(e.moving, e.phase * 0.5);
    drawSprite('monster', e.x, e.y + w.y, SPRITE_H.monster, e.flip, e.flash, 1, w.r * 0.5, 1 + Math.sin(S.t * 2) * 0.02);
    if (rage) { ctx.globalAlpha = 0.25 + Math.sin(S.t * 10) * 0.12; const s = IMG.monster.rage, sc = SPRITE_H.monster / s.height; ctx.save(); ctx.translate(e.x, e.y + w.y); if (e.flip) ctx.scale(-1, 1); ctx.drawImage(s, -s.width * sc / 2, -SPRITE_H.monster, s.width * sc, SPRITE_H.monster); ctx.restore(); ctx.globalAlpha = 1; }
    return;
  }
  const k = e.key, hgt = GFX.zombieHeight(k);
  shadow(e.x, e.y, k === 'brute' ? 19 : 10);
  if (e.elite) { ctx.strokeStyle = e.eliteC.color; ctx.lineWidth = 1.8; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(e.x, e.y, 15 * (k === 'brute' ? 1.5 : 1), 5.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  if (e.burn !== undefined && e.burn <= 0) GFX.drawGlow(ctx, e.x, e.y - hgt * 0.5, 22, 'rgba(251,146,60,1)', 0.5);
  GFX.drawZombie(ctx, e, S.t);
  if (e.elite) {
    const y0 = e.y - hgt - 13; ctx.fillStyle = e.eliteC.color; ctx.strokeStyle = 'rgba(10,5,20,.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(e.x - 6, y0); ctx.lineTo(e.x - 6, y0 - 6); ctx.lineTo(e.x - 3, y0 - 3); ctx.lineTo(e.x, y0 - 8); ctx.lineTo(e.x + 3, y0 - 3); ctx.lineTo(e.x + 6, y0 - 6); ctx.lineTo(e.x + 6, y0); ctx.closePath(); ctx.stroke(); ctx.fill();
  }
  if (e.slow > 0) { ctx.fillStyle = 'rgba(165,243,252,.45)'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill(); }
  if (e.stun > 0) { ctx.fillStyle = '#fde047'; for (let i = 0; i < 3; i++) { const a = S.t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 9, e.y - hgt - 4 + Math.sin(a) * 3, 1.6, 0, Math.PI * 2); ctx.fill(); } }
  if (e.hp < e.max) hpBar(e.x, e.y - hgt - 7, k === 'brute' ? 34 : 20, e.hp / e.max);
}
function drawCorpse(c) {
  const k = Math.min(1, c.t / 0.3), a = c.t < 2.5 ? 1 : Math.max(0, 1 - (c.t - 2.5) / 1.5);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x, c.y);
  ctx.rotate((c.flip ? -1 : 1) * k * Math.PI / 2 * 0.95); ctx.translate(-c.x, -c.y);
  GFX.drawZombie(ctx, { ...c, moving: false, flash: 0, phase: 0 }, 0);
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawTower(t) {
  const x = t.x, y = t.y;
  shadow(x + 2, y + 2, 18);
  const leg = ctx.createLinearGradient(x - 13, 0, x + 13, 0); leg.addColorStop(0, '#3d2817'); leg.addColorStop(0.5, '#7a5032'); leg.addColorStop(1, '#3d2817');
  ctx.fillStyle = leg; ctx.fillRect(x - 13, y - 32, 4.5, 34); ctx.fillRect(x + 8.5, y - 32, 4.5, 34);
  ctx.strokeStyle = '#5b3a24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, y - 2); ctx.lineTo(x + 11, y - 26); ctx.moveTo(x + 11, y - 2); ctx.lineTo(x - 11, y - 26); ctx.stroke();
  const pl = ctx.createLinearGradient(0, y - 42, 0, y - 30); pl.addColorStop(0, '#9a6a40'); pl.addColorStop(1, '#5b3a24');
  ctx.fillStyle = pl; ctx.beginPath(); ctx.roundRect(x - 16, y - 41, 32, 11, 2); ctx.fill();
  ctx.fillStyle = '#3d2817'; for (let i = -14; i < 16; i += 5) ctx.fillRect(x + i, y - 41, 1, 11);
  const roof = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
  const rc = t.lvl >= 3 ? ['#b8862f', '#f4c25b'] : t.lvl === 2 ? ['#5a6478', '#9aa4b8'] : ['#6b4428', '#a06a3e'];
  roof.addColorStop(0, rc[0]); roof.addColorStop(1, rc[1]);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 19, y - 41); ctx.lineTo(x, y - 57); ctx.lineTo(x + 19, y - 41); ctx.fill();
  ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(x, y - 36, 2, 0, Math.PI * 2); ctx.fill();
  if (t.lvl >= 2) { ctx.fillStyle = '#b91c1c'; ctx.fillRect(x - 0.5, y - 66, 1, 9); ctx.beginPath(); ctx.moveTo(x + 0.5, y - 66); ctx.lineTo(x + 8 + Math.sin(S.t * 5) * 1.5, y - 63); ctx.lineTo(x + 0.5, y - 60); ctx.fill(); }
  for (let i = 0; i < t.lvl; i++) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(x - 5 + i * 5, y + 7, 1.5, 0, Math.PI * 2); ctx.fill(); }
}
function drawTurret(t) {
  const x = t.x, y = t.y, a = clamp(t.life / 2, 0, 1);
  ctx.globalAlpha = a; shadow(x, y, 11);
  ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x - 5, y - 7); ctx.lineTo(x + 5, y - 7); ctx.lineTo(x + 9, y); ctx.fill();
  const g = ctx.createLinearGradient(0, y - 16, 0, y - 6); g.addColorStop(0, '#94a3b8'); g.addColorStop(1, '#475569');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 7, y - 16, 14, 10, 3); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(t.flip ? x - 16 : x + 5, y - 13, 11, 3);
  ctx.fillStyle = Math.sin(S.t * 10) > 0 ? '#38bdf8' : '#0ea5e9'; ctx.beginPath(); ctx.arc(x - 1, y - 11, 1.8, 0, Math.PI * 2); ctx.fill();
  if (t.muzzle > 0) GFX.drawGlow(ctx, t.flip ? x - 17 : x + 17, y - 11.5, 8, 'rgba(253,224,71,1)', t.muzzle * 6);
  ctx.globalAlpha = 1;
}
function drawProj(p) {
  const a = Math.atan2(p.vy, p.vx);
  if (p.trail && p.trail.length > 1) {
    const col = p.type === 'fireball' ? '251,146,60' : p.type === 'bolt' ? (p.crit ? '253,224,71' : '192,132,252') : p.type === 'acid' ? '163,230,53' : '230,230,240';
    for (let i = 1; i < p.trail.length; i++) {
      const q0 = p.trail[i - 1], q1 = p.trail[i], f = i / p.trail.length;
      ctx.strokeStyle = `rgba(${col},${f * 0.5})`; ctx.lineWidth = (p.type === 'fireball' ? 9 : p.type === 'bolt' ? 3.5 : 1.5) * f; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.type === 'bolt') {
    ctx.fillStyle = p.crit ? '#fde047' : '#e9d5ff'; ctx.beginPath(); ctx.arc(0, 0, p.crit ? 3.4 : 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (p.type === 'fireball') {
    const g = ctx.createRadialGradient(-1, -1, 0, 0, 0, 7.5); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.4, '#fdba74'); g.addColorStop(1, '#ea580c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  } else if (p.type === 'arrow') {
    ctx.rotate(a); ctx.strokeStyle = '#a08060'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(3, 0); ctx.stroke();
    ctx.fillStyle = '#e7e5e4'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(2, -2.2); ctx.lineTo(2, 2.2); ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-14, -2.5); ctx.lineTo(-9, 0); ctx.lineTo(-14, 2.5); ctx.fill();
  } else if (p.type === 'bullet') {
    ctx.rotate(a); ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.roundRect(-4, -1, 7, 2, 1); ctx.fill();
  } else if (p.type === 'pan') {
    ctx.rotate(p.spin); ctx.fillStyle = '#292524'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57534e'; ctx.beginPath(); ctx.arc(-1, -1, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#78350f'; ctx.fillRect(4, -1.2, 7, 2.4);
  } else if (p.type === 'acid') {
    ctx.fillStyle = '#bef264'; ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const WEATHER = {
  clear: { name: 'Ясная ночь', icon: 'star',  fire: 1,   bolt: 1,   desc: 'Тихо. Слишком тихо…' },
  rain:  { name: 'Дождь',      icon: 'mana',  fire: 0.8, bolt: 1.3, desc: 'Огонь слабее на 20%, молния сильнее на 30%' },
  storm: { name: 'Гроза',      icon: 'bolt',  fire: 0.8, bolt: 1.5, desc: 'Молнии бьют по врагам сами' },
  fog:   { name: 'Туман',      icon: 'smoke', fire: 1,   bolt: 1,   desc: 'Видно хуже, зато монет на 20% больше' },
};
function changeWeather(n, boss) {
  let t = S.weather.type;
  if (boss) t = 'storm';
  else if (n === 1) t = 'clear';
  else if (n % 2 === 0 || Math.random() < 0.35) { const opts = ['clear', 'rain', 'fog', 'rain', 'storm'].filter(x => x !== t); t = opts[Math.random() * opts.length | 0]; }
  if (t !== S.weather.type) { S.weather.type = t; setTimeout(() => toast(`${WEATHER[t].name}: ${WEATHER[t].desc}`), 1400); }
  S.weather.wind = rand(0.3, 1.4);
  Sound.weather(t);
  $('weatherLbl').innerHTML = icon(WEATHER[t].icon, 14) + ' ' + WEATHER[t].name;
}
function updateWeather(dt) {
  const w = S.weather;
  w.flash = Math.max(0, w.flash - dt * 2.5);
  if (w.type !== 'storm') return;
  w.strikeT -= dt;
  if (w.strikeT <= 0) {
    w.strikeT = rand(5, 10);
    w.flash = 1; setTimeout(() => Sound.play('thunder'), rand(150, 600));
    const vis = S.enemies.filter(e => e.hp > 0 && e.x > cam.x - 50 && e.x < cam.x + W + 50 && e.y > cam.y && e.y < cam.y + H + 50);
    const t = vis[Math.random() * vis.length | 0];
    if (t) {
      const pts = [{ x: t.x + rand(-60, 60), y: cam.y - 10 }];
      for (let k = 1; k < 6; k++) pts.push({ x: t.x + rand(-25, 25) * (1 - k / 6), y: cam.y + (t.y - 20 - cam.y) * k / 6 });
      pts.push({ x: t.x, y: t.y - 14 });
      addBolt(pts, 0.35, '#e0e7ff');
      S.enemies.forEach(o => { if (o.hp > 0 && dist(o, t) < 50) { hit(o, 70, '#e0e7ff'); o.stun = Math.max(o.stun, 1); } });
      S.lights.push({ x: t.x, y: t.y, r: 260, life: 0.5, max: 0.5 });
      S.decals.push({ x: t.x, y: t.y, r: 22, life: 6, color: 'rgba(20,12,20,' });
    }
  }
}
function updatePuddles(dt) {
  for (const pd of S.puddles) {
    pd.life -= dt;
    if (S.hero.dead <= 0 && dist(S.hero, pd) < pd.r) { S.hero.hp -= 10 * dt; S.hero.flash = Math.max(S.hero.flash, 0.03); if (S.hero.hp <= 0) heroHurt(1); }
    S.helpers.forEach(h => { if (h.down <= 0 && dist(h, pd) < pd.r) { h.hp -= 8 * dt; if (h.hp <= 0) helperHurt(h, 1); } });
  }
  S.puddles = S.puddles.filter(p => p.life > 0);
}

const UPGRADES = [
  { key: 'fireDmg',   name: 'Жаркое пламя',     desc: 'Огненный шар +35% урона',                 icon: 'fire',     max: 4, r: 'common' },
  { key: 'fireRad',   name: 'Большой взрыв',     desc: 'Радиус огненного шара +30%',              icon: 'fire',     max: 3, r: 'rare' },
  { key: 'boltDmg',   name: 'Острая магия',      desc: 'Магический снаряд +25% урона',            icon: 'bolt',     max: 5, r: 'common' },
  { key: 'boltMulti', name: 'Двойной залп',      desc: 'Снаряд разделяется: +1 снаряд',           icon: 'bolt',     max: 3, r: 'epic' },
  { key: 'atkSpeed',  name: 'Быстрые руки',      desc: 'Герой стреляет на 15% быстрее',           icon: 'sword',    max: 4, r: 'common' },
  { key: 'manaRegen', name: 'Поток маны',        desc: '+40% к восстановлению маны',              icon: 'mana',     max: 4, r: 'common' },
  { key: 'maxHp',     name: 'Крепкое тело',      desc: '+30 к здоровью героя и полное лечение',   icon: 'heart',    max: 5, r: 'common' },
  { key: 'speed',     name: 'Лёгкий шаг',        desc: '+12% к скорости бега',                    icon: 'star',     max: 3, r: 'common' },
  { key: 'frostCd',   name: 'Вечная мерзлота',   desc: 'Нова на 30% чаще и морозит дольше',       icon: 'frost',    max: 3, r: 'rare' },
  { key: 'chainJumps',name: 'Шаровая молния',    desc: 'Цепная молния бьёт ещё 2 цели',           icon: 'bolt',     max: 3, r: 'rare' },
  { key: 'healPow',   name: 'Тёплые руки',       desc: 'Исцеление на 40% сильнее',                icon: 'heal',     max: 3, r: 'common' },
  { key: 'crit',      name: 'Меткий глаз',       desc: '+10% к шансу крита',                      icon: 'star',     max: 3, r: 'rare' },
  { key: 'squadDmg',  name: 'Боевой дух',        desc: 'Урон отряда +25%',                        icon: 'users',    max: 4, r: 'rare' },
  { key: 'towerDmg',  name: 'Острые стрелы',     desc: 'Урон башен +35%',                         icon: 'tower',    max: 4, r: 'common' },
  { key: 'baseRegen', name: 'Тёплый очаг',       desc: 'Лагерь сам чинится на 2 HP в секунду',    icon: 'campfire', max: 3, r: 'common' },
  { key: 'greed',     name: 'Мародёр',           desc: '+25% монет с врагов',                     icon: 'coin',     max: 3, r: 'common' },
  { key: 'vamp',      name: 'Вампиризм',         desc: '4% урона снарядов лечит героя',           icon: 'heart',    max: 3, r: 'epic' },
];
const RARITY_W = { common: 1, rare: 0.6, epic: 0.32 };
const RARITY_NAME = { common: 'Обычное', rare: 'Редкое', epic: 'Эпическое' };
let upgradeChoices = null;
function offerUpgrades(force, title) {
  if (!S || S.over || (!force && S.phase !== 'break') || upgradeChoices) return;
  $('upgTitle').textContent = typeof title === 'string' ? title : 'Волна отбита! Выбери улучшение';
  const avail = UPGRADES.filter(u => mod(u.key) < u.max), picks = [];
  while (picks.length < 3 && avail.length) {
    const total = avail.reduce((t, u) => t + RARITY_W[u.r], 0); let r = Math.random() * total;
    const i = avail.findIndex(u => (r -= RARITY_W[u.r]) <= 0); picks.push(avail.splice(i < 0 ? 0 : i, 1)[0]);
  }
  if (!picks.length) return;
  upgradeChoices = picks; S.paused = true;
  $('upgCards').innerHTML = picks.map((u, i) => `
    <button class="upg ${u.r}" data-upg="${i}">
      <span class="upg-key">${i + 1}</span>
      <span class="upg-ico">${icon(u.icon, 34)}</span>
      <span class="upg-rar">${RARITY_NAME[u.r]}</span>
      <span class="upg-name">${u.name}</span>
      <span class="upg-desc">${u.desc}</span>
      <span class="upg-lvl">${mod(u.key) ? `Уровень ${mod(u.key)} → ${mod(u.key) + 1}` : 'Новое'}</span>
    </button>`).join('');
  $('upgradeModal').classList.add('show'); Sound.play('upgrade');
}
function pickUpgrade(i) {
  const u = upgradeChoices && upgradeChoices[i]; if (!u) return;
  S.mods[u.key] = mod(u.key) + 1; S.upgradesTaken++;
  const h = S.hero;
  if (u.key === 'maxHp') { h.max += 30; h.hp = h.max; }
  if (u.key === 'speed') h.speed *= 1.12;
  if (u.key === 'crit') h.crit += 0.1;
  upgradeChoices = null; $('upgradeModal').classList.remove('show'); S.paused = false;
  ringFx(h.x, h.y, 60, '#fde68a'); floatText(h.x, h.y - 60, u.name + '!', '#fde68a', 15); Sound.play('hire');
  renderMods();
}
function renderMods() {
  $('mods').innerHTML = UPGRADES.filter(u => mod(u.key)).map(u => `<span class="modchip ${u.r}" title="${u.name}: ${u.desc}">${icon(u.icon, 13)}<b>${mod(u.key)}</b></span>`).join('');
}
$('upgCards').addEventListener('click', e => { const b = e.target.closest('[data-upg]'); if (b) pickUpgrade(Number(b.dataset.upg)); });

function bossUI(e) {
  const c = enemyCfg(e.key);
  $('bossName').textContent = c.name;
  $('bossImg').hidden = e.key !== 'monster';
  $('bossIco').hidden = e.key === 'monster';
}

function handleRewards(r) {
  if (!r) return;
  (r.unlocked || []).forEach((a, i) => setTimeout(() => achievementPopup(a), i * 2200));
  (r.questsDone || []).forEach((q, i) => setTimeout(() => { toast(`Задание дня выполнено: ${q.title}. Награда ждёт в лагере`, 'ok'); Sound.play('waveClear'); }, 600 + i * 1500));
}
function achievementPopup(a) {
  const el = document.createElement('div'); el.className = 'ach-pop';
  el.innerHTML = `<div class="ach-ico">${icon(a.icon, 30)}</div><div><div class="ach-k">Достижение получено</div><div class="ach-t">${a.title}</div><div class="ach-d">${a.descr} · +${a.reward} трофеев</div></div>`;
  document.body.appendChild(el); Sound.play('success');
  setTimeout(() => el.classList.add('hide'), 3600); setTimeout(() => el.remove(), 4200);
}

const radarCv = $('radar'), rctx = radarCv.getContext('2d');
function drawRadar() {
  if (!S || !MAPIMG || radarBoxHidden()) return;
  const rw = radarCv.width, rh = radarCv.height;
  const local = MODE === 'survival', vw = local ? 1700 : WW, vh = local ? 956 : WH;
  const vx = local ? clamp(S.hero.x - vw / 2, 0, WW - vw) : 0, vy = local ? clamp(S.hero.y - vh / 2, 0, WH - vh) : 0;
  const kx = rw / vw, ky = rh / vh;
  rctx.clearRect(0, 0, rw, rh);
  rctx.globalAlpha = 0.6; rctx.drawImage(MAPIMG, vx / WW * MAPIMG.width, vy / WH * MAPIMG.height, vw / WW * MAPIMG.width, vh / WH * MAPIMG.height, 0, 0, rw, rh); rctx.globalAlpha = 1;
  rctx.fillStyle = 'rgba(8,4,20,.42)'; rctx.fillRect(0, 0, rw, rh);
  const dot = (x, y, r, c) => { rctx.fillStyle = c; rctx.beginPath(); rctx.arc((x - vx) * kx, (y - vy) * ky, r, 0, Math.PI * 2); rctx.fill(); };
  rctx.strokeStyle = 'rgba(196,181,253,.25)'; rctx.setLineDash([4, 4]); rctx.lineWidth = 1.5;
  rctx.beginPath(); rctx.ellipse((S.base.x - vx) * kx, (S.base.y - vy) * ky, LEASH * kx, LEASH * ky, 0, 0, Math.PI * 2); rctx.stroke(); rctx.setLineDash([]);
  const mk = Surv.mapMarks();
  if (mk) {
    for (const b of mk.builds) { rctx.fillStyle = b.key === 'lantern' ? '#fde047' : b.key === 'stonewall' ? '#cbd5e1' : '#c08a52'; rctx.fillRect((b.x - vx) * kx - 2, (b.y - 14 - vy) * ky - 2, 4, 4); }
    for (const c of mk.chests) if (!c.opened) { dot(c.x, c.y, 5, 'rgba(253,224,71,.3)'); dot(c.x, c.y, 3, '#fde047'); }
  }
  S.supplies.forEach(sp => { dot(sp.x, sp.y, 5, 'rgba(253,224,71,.3)'); dot(sp.x, sp.y, 3, '#fde047'); });
  const pulse = 1 + Math.sin(S.t * 4) * 0.15;
  dot(S.base.x, S.base.y, 9 * pulse, 'rgba(251,146,60,.35)'); dot(S.base.x, S.base.y, 5, '#fb923c');
  S.towers.forEach(t => t.lvl && dot(t.x, t.y, 2.6, '#fde68a'));
  S.coins.forEach(c => dot(c.x, c.y, 1.6, '#fcd34d'));
  for (const e of S.enemies) {
    if (e.boss) { const b = 7 + Math.sin(S.t * 8) * 1.5; dot(e.x, e.y, b + 3, 'rgba(239,68,68,.35)'); dot(e.x, e.y, b, '#ef4444'); }
    else dot(e.x, e.y, e.key === 'brute' || e.key === 'shielder' ? 3.6 : e.key === 'bat' ? 1.8 : 2.4, e.key === 'spitter' ? '#a3e635' : e.key === 'exploder' ? '#fb923c' : e.key === 'bat' ? '#c084fc' : '#f87171');
  }
  S.helpers.forEach(h => dot(h.x, h.y, 3.4, h.down > 0 ? '#6b5b8a' : '#a78bfa'));
  if (S.hero.dead <= 0) { dot(S.hero.x, S.hero.y, 5, '#0b0716'); dot(S.hero.x, S.hero.y, 3.8, '#ffffff'); }
  rctx.strokeStyle = 'rgba(255,255,255,.7)'; rctx.lineWidth = 2;
  rctx.strokeRect((cam.x - vx) * kx + 1, (cam.y - vy) * ky + 1, W * kx - 2, H * ky - 2);
}
let radarHiddenCache = null, radarCheckT = 0;
function radarBoxHidden() {
  if (radarHiddenCache === null || ++radarCheckT % 60 === 0) radarHiddenCache = getComputedStyle($('radarBox')).display === 'none';
  return radarHiddenCache;
}

let mapOpen = false;
function toggleMap(open = !mapOpen) {
  if (!S || S.over || $('loading')) return;
  if (open && (upgradeChoices || mapOpen)) return;
  mapOpen = open; $('mapModal').classList.toggle('show', open);
  if (open) { if (!S.paused) { S.paused = true; S.pausedByMap = true; } mouse.down = false; drawBigMap(); Tut.ev('map'); }
  else if (S.pausedByMap) { S.pausedByMap = false; if (!upgradeChoices && !$('pauseModal').classList.contains('show')) S.paused = false; }
  Sound.play('click');
}
function drawBigMap() {
  const c = $('bigmap'), g = c.getContext('2d'), mw = c.width, mh = c.height, kx = mw / WW, ky = mh / WH;
  g.clearRect(0, 0, mw, mh);
  g.imageSmoothingQuality = 'high'; g.drawImage(MAPIMG, 0, 0, mw, mh);
  const night = MODE !== 'survival' || S.sv.phase === 'night';
  g.fillStyle = night ? 'rgba(8,4,24,.42)' : 'rgba(8,4,24,.18)'; g.fillRect(0, 0, mw, mh);
  const X = x => x * kx, Y = y => y * ky;
  const dot = (x, y, r, col, ring) => { g.beginPath(); g.arc(X(x), Y(y), r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); if (ring) { g.strokeStyle = ring; g.lineWidth = 2; g.stroke(); } };
  const label = (x, y, text, col = '#efe9fb', size = 15) => { g.font = `${size}px "Russo One", sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(8,4,16,.9)'; g.strokeText(text, X(x), Y(y)); g.fillStyle = col; g.fillText(text, X(x), Y(y)); };
  const diamond = (x, y, r, col) => { g.beginPath(); g.moveTo(X(x), Y(y) - r); g.lineTo(X(x) + r, Y(y)); g.lineTo(X(x), Y(y) + r); g.lineTo(X(x) - r, Y(y)); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(20,10,4,.9)'; g.lineWidth = 1.5; g.stroke(); };
  const mk = Surv.mapMarks();
  if (mk) {
    for (const r of mk.res) { if (r.gone) continue; g.fillStyle = r.kind === 'tree' ? 'rgba(90,160,70,.9)' : 'rgba(200,196,206,.9)'; g.beginPath(); if (r.kind === 'tree') g.arc(X(r.x), Y(r.y), 2.6, 0, Math.PI * 2); else g.rect(X(r.x) - 2.4, Y(r.y) - 2.4, 4.8, 4.8); g.fill(); }
    for (const b of mk.builds) { g.fillStyle = b.key === 'lantern' ? '#fde047' : b.key === 'stonewall' ? '#e2e8f0' : b.key === 'tower' || b.key === 'turret' ? '#f59e0b' : '#c08a52'; g.fillRect(X(b.x) - 3, Y(b.y - 14) - 3, 6, 6); }
    for (const p of mk.pois) label(p.x, p.y - 58, p.name, p.chest && !p.chest.opened ? '#fde68a' : '#9d93b8', 13);
    for (const ch of mk.chests) if (!ch.opened) { GFX.drawGlow(g, X(ch.x), Y(ch.y), 16, 'rgba(253,224,71,1)', 0.5); diamond(ch.x, ch.y, 7, '#fde047'); }
  }
  S.supplies.forEach(sp => { GFX.drawGlow(g, X(sp.x), Y(sp.y), 16, 'rgba(253,224,71,1)', 0.5); diamond(sp.x, sp.y, 7, '#fde047'); });
  S.towers.forEach(t => t.lvl && dot(t.x, t.y, 4, '#f59e0b'));
  dot(S.base.x, S.base.y, 14, 'rgba(251,146,60,.35)'); dot(S.base.x, S.base.y, 8, '#fb923c', '#7c2d12'); label(S.base.x, S.base.y - 22, 'Лагерь', '#fed7aa');
  for (const e of S.enemies) { if (e.boss) { dot(e.x, e.y, 11, 'rgba(239,68,68,.35)'); dot(e.x, e.y, 7, '#ef4444', '#450a0a'); label(e.x, e.y - 16, enemyCfg(e.key).name, '#fca5a5', 13); } else dot(e.x, e.y, e.elite ? 4 : 2.8, e.elite ? e.eliteC.color : '#f87171'); }
  S.helpers.forEach(h => dot(h.x, h.y, 4.5, h.down > 0 ? '#6b5b8a' : '#a78bfa', '#1e1033'));
  if (S.hero.dead <= 0) { dot(S.hero.x, S.hero.y, 7, '#ffffff', '#0b0716'); label(S.hero.x, S.hero.y - 14, 'Ты', '#ffffff', 13); }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(X(cam.x), Y(cam.y), W * kx, H * ky);
  const info = MODE === 'survival' ? `${S.sv.phase === 'day' ? 'День' : 'Ночь'} ${S.sv.day} · дерево ${S.wood} · камень ${S.stone} · сундуков открыто ${S.chestsOpened}`
    : `Волна ${S.wave} · врагов ${S.enemies.length + S.spawnQ.length}`;
  $('mapInfo').textContent = info;
}

const ELITES = [
  { key: 'armored',  name: 'Бронированный', color: '#93c5fd', glow: 'rgba(147,197,253,1)' },
  { key: 'swift',    name: 'Стремительный', color: '#fde047', glow: 'rgba(253,224,71,1)' },
  { key: 'vampire',  name: 'Вампир',        color: '#f87171', glow: 'rgba(248,113,113,1)' },
  { key: 'volatile', name: 'Взрывной',      color: '#fb923c', glow: 'rgba(251,146,60,1)' },
];
function eliteChance(n) {
  const base = MODE === 'survival' ? (n >= 3 ? 0.05 + (n - 3) * 0.008 : 0) : (n >= 6 ? 0.05 + (n - 6) * 0.007 : 0);
  return Math.min(0.22, base) + (R.eliteChance || 0);
}
function makeElite(e) {
  const t = ELITES[Math.random() * ELITES.length | 0];
  e.elite = t.key; e.eliteC = t; e.hp = e.max = Math.round(e.max * 2.2); e.dmg *= 1.3; e.coins *= 3; e.r *= 1.15;
  if (t.key === 'swift') e.speed *= 1.6;
}
function volatileBlast(e) {
  S.tele.push({ x: e.x, y: e.y, r: 64, t: 0, delay: 0.45, color: '#fb923c', fire: () => {
    ringFx(e.x, e.y, 64, '#fb923c', 0.4, 6); burst(e.x, e.y - 10, '#fb923c', 26, 200, 'rgba(251,146,60,1)'); Sound.play('explode'); S.shake = Math.max(S.shake, 5);
    S.lights.push({ x: e.x, y: e.y, r: 150, life: 0.3, max: 0.3 });
    if (S.hero.dead <= 0 && dist(S.hero, e) < 64) heroHurt(e.dmg * 1.2);
    S.helpers.forEach(h => { if (dist(h, e) < 64) helperHurt(h, e.dmg); });
    if (dist(S.base, e) < 64 + S.base.r) damageBase(e.dmg);
    Surv.damageArea(e.x, e.y, 64, e.dmg * 2);
  } });
}

function dropSupply() {
  if (!S || S.over || MODE === 'survival') return;
  const a = rand(0, Math.PI * 2), d = rand(170, 340);
  S.supplies.push({ x: clamp(S.base.x + Math.cos(a) * d, 60, WW - 60), y: clamp(S.base.y + Math.sin(a) * d * 0.62, 90, WH - 40), z: 460, t: 0 });
  Sound.play('whistle'); toast('Сброс снабжения! Подбери ящик, пока не исчез');
}
function updateSupplies(dt) {
  for (const sp of S.supplies) {
    sp.t += dt;
    if (sp.z > 0) { sp.z = Math.max(0, sp.z - 170 * dt); if (!sp.z) { burst(sp.x, sp.y, '#a8a29e', 14, 90); Sound.play('place'); } continue; }
    if (S.hero.dead <= 0 && dist(S.hero, sp) < 32) openSupply(sp);
    if (sp.t > 60) sp.gone = true;
  }
  S.supplies = S.supplies.filter(sp => !sp.gone);
}
function openSupply(sp) {
  sp.gone = true; S.chestsOpened++;
  const coins = 25 + S.wave * 3; S.money += coins; S.coinsEarned += coins; S.hero.mana = S.hero.maxMana;
  burst(sp.x, sp.y - 10, '#fde047', 24, 160, 'rgba(253,224,71,1)'); ringFx(sp.x, sp.y, 36, '#fde68a'); Sound.play('chest');
  floatText(sp.x, sp.y - 30, `+${coins} монет · мана`, '#fcd34d', 14);
  if (Math.random() < 0.45) setTimeout(() => offerUpgrades(true, 'Снабжение! Выбери улучшение'), 600);
  else { healUnit(S.hero, S.hero.max * 0.5); healBase(S.base.max * 0.1); toast('Ящик снабжения: монеты, мана и аптечка', 'ok'); }
}

function updateBossFx(dt) {
  for (const t of S.tentacles) t.t += dt;
  S.tentacles = S.tentacles.filter(t => t.t < t.life);
  for (const b of S.boulders) {
    b.t += dt; const k = Math.min(1, b.t / b.dur);
    b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k; b.z = Math.sin(k * Math.PI) * 170 + (1 - k) * 60; b.spin += dt * 8;
    if (k >= 1 && !b.done) { b.done = true; boulderLand(b); }
  }
  S.boulders = S.boulders.filter(b => !b.done);
}
function boulderLand(b) {
  S.shake = Math.max(S.shake, 9); Sound.play('slam');
  ringFx(b.x, b.y, 70, '#a8a29e', 0.5, 7); burst(b.x, b.y - 6, '#78716c', 30, 220); burst(b.x, b.y - 6, '#84cc16', 10, 120);
  S.decals.push({ x: b.x, y: b.y, r: 34, life: 8, color: 'rgba(30,24,20,' });
  if (S.hero.dead <= 0 && dist(S.hero, b) < 70) heroHurt(b.dmg);
  S.helpers.forEach(h => { if (dist(h, b) < 70) helperHurt(h, b.dmg * 0.8); });
  if (dist(S.base, b) < 70 + S.base.r) damageBase(b.dmg * 1.2);
  Surv.damageArea(b.x, b.y, 70, b.dmg * 2);
}

let hudTick = 0;
function updateHud() {
  const h = S.hero, b = S.base;
  $('baseBar').style.width = (b.hp / b.max * 100) + '%';
  $('baseText').textContent = `${Math.ceil(b.hp)} / ${b.max}`;
  $('heroHpBar').style.width = (h.hp / h.max * 100) + '%';
  $('heroHpText').textContent = `${Math.ceil(h.hp)} / ${h.max}`;
  $('heroManaBar').style.width = (h.mana / h.maxMana * 100) + '%';
  $('heroManaText').textContent = `${Math.floor(h.mana)} / ${h.maxMana}`;
  $('money').textContent = S.money; $('money2').textContent = S.money; $('kills').textContent = S.kills;
  if (MODE === 'survival') {
    const v = S.sv, left = Math.max(0, Math.ceil(v.t)), tt = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('wood').textContent = S.wood; $('stone').textContent = S.stone;
    $('cycleBar').style.width = clamp(v.t / v.len, 0, 1) * 100 + '%'; $('cycle').className = 'cycle ' + v.phase;
    if (v.phase === 'day') {
      $('waveText').textContent = `День ${v.day}`;
      $('waveSub').textContent = Tut.hold ? 'Обучение: время стоит' : `До ночи ${tt}`;
      $('nextWaveBtn').hidden = Tut.hold;
    } else {
      $('waveText').textContent = `Ночь ${v.day}`;
      $('waveSub').textContent = v.t > 0 ? `До рассвета ${tt} · врагов ${S.enemies.length}` : S.boss && !S.boss.dead ? 'Убей босса — и придёт рассвет' : 'Рассвет близко…';
      $('nextWaveBtn').hidden = true;
    }
    const a = v.hint; $('actLbl').textContent = a ? (a.kind === 'chest' ? 'Открыть' : a.kind === 'tree' ? 'Рубить' : 'Добыть') : 'Добыть';
    $('actBtn').classList.toggle('ready', !!a);
    if (v.build.on && hudTick % 20 === 0) Surv.renderBar();
  } else if (S.phase === 'wave') {
    $('waveText').textContent = `Волна ${S.wave}`;
    $('waveSub').textContent = `Врагов: ${S.enemies.length + S.spawnQ.length}`;
    $('nextWaveBtn').hidden = true;
  } else {
    $('waveText').textContent = S.wave ? `Передышка` : 'Подготовка';
    $('waveSub').textContent = Tut.hold ? 'Обучение: волна подождёт' : `Волна ${S.wave + 1} через ${Math.ceil(S.breakT)} с`;
    $('nextWaveBtn').hidden = Tut.hold;
  }
  const boss = S.boss && !S.boss.dead ? S.boss : null;
  $('bossBox').hidden = !boss;
  if (boss) { $('bossBar').style.width = (boss.hp / boss.max * 100) + '%'; $('bossText').textContent = `${Math.ceil(boss.hp)} / ${boss.max}`; }
  document.querySelectorAll('.spell').forEach((el, i) => {
    const sp = SPELLS[i], cd = h.cds[i];
    el.classList.toggle('nomana', h.mana < spellCost(sp));
    el.querySelector('.cd').style.height = (cd / sp.cd * 100) + '%';
    el.querySelector('.cdt').textContent = cd > 0.05 ? cd.toFixed(cd < 1 ? 1 : 0) : '';
  });
  if (++hudTick % 10 === 0) refreshShopState();
}
function buildSpellBar() {
  $('spells').innerHTML = SPELLS.map((s, i) => `
    <button class="spell" data-spell="${i}" title="${s.name}: ${s.desc}">
      ${icon(s.icon, 28)}<span class="key">${s.hot}</span><span class="cost">${spellCost(s)}</span>
      <span class="cd"></span><span class="cdt"></span>
      <span class="tip"><b>${s.name}</b>${s.desc}<br><span class="muted">${s.cost} маны · перезарядка ${s.cd} с</span></span>
    </button>`).join('');
  $('spells').addEventListener('click', e => { const b = e.target.closest('[data-spell]'); if (b) castSpell(Number(b.dataset.spell)); });
}
const SKILL_ICON = { kirill: 'smoke', deni: 'strike', andrey: 'pan', maksim: 'turret', pes: 'paw' };
function buildShop() {
  const helpers = CFG.characters.filter(c => c.key !== S.hero.key);
  $('tab-squad').innerHTML = helpers.map(c => {
    const h = S.helpers.find(x => x.key === c.key);
    const lvl = h ? h.lvl : 0;
    const cost = h ? (lvl >= 3 ? null : upgradeCost(c, lvl)) : c.price;
    return `<div class="hcard ${h ? 'hired' : ''}" data-key="${c.key}">
      <div class="hc-top">
        <img src="/img/face-${c.key}.png" alt="">
        <div class="hc-info">
          <div class="hc-name">${c.name} <span>«${c.nickname}»</span></div>
          <div class="hc-role">${c.role}</div>
          <div class="pips">${[1, 2, 3].map(i => `<i class="${i <= lvl ? 'on' : ''}"></i>`).join('')}</div>
        </div>
      </div>
      <div class="hc-skill">${icon(SKILL_ICON[c.key], 16)}<span>${c.helper_skill}</span></div>
      <div class="hc-attack">${c.helper_attack}</div>
      <div class="hc-status"><span class="hc-state"></span><span class="hc-cd"><i></i></span></div>
      ${R.noHelpers ? '<button class="buy" disabled>Нельзя в испытании</button>' : cost == null ? '<button class="buy" disabled>Максимум</button>'
        : `<button class="buy" data-hire="${c.key}" data-cost="${cost}">${h ? 'Улучшить' : 'Нанять'} · ${icon('coin', 14)} ${cost}</button>`}
    </div>`;
  }).join('');
  const b = S.base;
  const towerBuilt = S.towers.filter(t => t.lvl).length;
  const nextSlot = S.towers.findIndex(t => !t.lvl);
  const items = [
    { id: 'repair', icon: 'wrench', name: 'Ремонт лагеря', desc: 'Восстанавливает 30% прочности', cost: 35 + S.wave * 4, ok: b.hp < b.max },
    { id: 'walls', icon: 'wall', name: `Частокол · ур. ${b.wallLvl}`, desc: '+100 к прочности лагеря', cost: b.wallLvl >= 5 ? null : 70 * (b.wallLvl + 1) },
    ...(MODE === 'survival' ? [] : [
      { id: 'tower', icon: 'tower', name: `Сторожевая башня · ${towerBuilt}/4`, desc: 'Стреляет по врагам сама', cost: nextSlot < 0 ? null : Math.round((80 + towerBuilt * 45) * (R.towerCost || 1)) },
      ...S.towers.map((t, i) => t.lvl ? { id: 'tup' + i, icon: 'bow', name: `Башня ${i + 1} · ур. ${t.lvl}`, desc: '+55% урона, быстрее стрельба', cost: t.lvl >= 3 ? null : Math.round(90 * t.lvl * (R.towerCost || 1)) } : null).filter(Boolean)]),
    { id: 'well', icon: 'generator', name: `Колодец маны · ур. ${b.wellLvl}`, desc: '+20 маны и +2 маны/с', cost: b.wellLvl >= 4 ? null : 80 * (b.wellLvl + 1) },
  ];
  $('tab-base').innerHTML = items.map(it => `
    <div class="brow">
      <div class="b-ico">${icon(it.icon, 26)}</div>
      <div class="b-info"><div class="b-name">${it.name}</div><div class="b-desc">${it.desc}</div></div>
      ${it.cost == null ? '<button class="buy small" disabled>Макс.</button>'
        : `<button class="buy small" data-base="${it.id}" data-cost="${it.cost}" ${it.ok === false ? 'data-blocked="1"' : ''}>${icon('coin', 13)} ${it.cost}</button>`}
    </div>`).join('');
  refreshShopState();
}
function refreshShopState() {
  document.querySelectorAll('.shop [data-cost]').forEach(b => { b.disabled = S.money < Number(b.dataset.cost) || b.dataset.blocked === '1' && S.base.hp >= S.base.max; });
  document.querySelectorAll('.hcard.hired').forEach(card => {
    const h = S.helpers.find(x => x.key === card.dataset.key); if (!h) return;
    const c = charCfg(h.key), cd = c.skill_cd * (1 - 0.12 * (h.lvl - 1));
    card.querySelector('.hc-state').textContent = h.down > 0 ? `Ранен · ${Math.ceil(h.down)} с` : `HP ${Math.ceil(h.hp)}/${h.max}`;
    card.classList.toggle('down', h.down > 0);
    card.querySelector('.hc-cd i').style.width = (100 - clamp(h.skillT / cd, 0, 1) * 100) + '%';
  });
}
document.querySelector('.shop').addEventListener('click', e => {
  const hire = e.target.closest('[data-hire]'); if (hire) return hireHelper(hire.dataset.hire);
  const bb = e.target.closest('[data-base]'); if (!bb) return;
  const cost = Number(bb.dataset.cost); if (S.money < cost) { Sound.play('buyFail'); return; }
  const id = bb.dataset.base, b = S.base;
  if (id === 'repair') { if (b.hp >= b.max) return; S.money -= cost; healBase(b.max * 0.3); burst(b.x, b.y - 20, '#fde047', 20); Sound.play('build'); }
  else if (id === 'walls') { S.money -= cost; b.wallLvl++; b.max += 100; b.hp += 100; ringFx(b.x, b.y, 110, '#e8b04b'); Sound.play('build'); floatText(b.x, b.y - 80, 'Частокол крепче!', '#fde68a'); }
  else if (id === 'tower') { const t = S.towers.find(t => !t.lvl); if (!t) return; S.money -= cost; t.lvl = 1; burst(t.x, t.y - 20, '#e8b04b', 20); ringFx(t.x, t.y, 40, '#e8b04b'); Sound.play('build'); }
  else if (id.startsWith('tup')) { const t = S.towers[Number(id.slice(3))]; S.money -= cost; t.lvl++; ringFx(t.x, t.y, 40, '#fde68a'); Sound.play('upgrade'); floatText(t.x, t.y - 60, `Ур. ${t.lvl}`, '#fde68a'); }
  else if (id === 'well') { S.money -= cost; b.wellLvl++; S.hero.maxMana += 20; S.hero.mana += 20; ringFx(S.hero.x, S.hero.y, 50, '#60a5fa'); Sound.play('upgrade'); }
  buildShop();
});
document.querySelectorAll('.stab').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.stab').forEach(x => x.classList.toggle('active', x === t));
  $('tab-squad').hidden = t.dataset.tab !== 'squad'; $('tab-base').hidden = t.dataset.tab !== 'base';
}));

let announceTimer;
function announce(title, sub, danger) {
  const el = $('announce');
  el.className = 'announce' + (danger ? ' danger' : '');
  el.innerHTML = `<div class="an-title">${title}</div><div class="an-sub">${sub || ''}</div>`;
  void el.offsetWidth; el.classList.add('show');
  clearTimeout(announceTimer); announceTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

async function gameOver() {
  S.over = true;
  burst(S.base.x, S.base.y, '#fb923c', 80, 300, 'rgba(251,146,60,1)'); S.shake = 14;
  Sound.play('explode'); setTimeout(() => Sound.play('gameOver'), 500);
  const st = runStats(), wave = st.wave;
  $('overTitle').textContent = MODE === 'survival' ? `Продержались ${wave} ${plural(wave, 'ночь', 'ночи', 'ночей')}` : `Продержались ${wave} ${plural(wave, 'волну', 'волны', 'волн')}`;
  $('overKicker').textContent = MODE === 'challenge' ? 'Испытание окончено' : 'Лагерь пал';
  const mm = Math.floor(st.duration / 60), ss = String(st.duration % 60).padStart(2, '0');
  $('overStats').innerHTML = [
    ['skull', S.kills, 'убито'], ['star', S.bossKills, 'боссов'], ['coin', S.coinsEarned, 'монет собрано'],
    ...(MODE === 'survival' ? [['wall', S.built, 'построено'], ['chest', S.chestsOpened, 'сундуков']] : [['users', S.helpers.length, 'в отряде']]),
    ['clock', `${mm}:${ss}`, 'время'],
  ].map(([i, v, l]) => `<div class="ostat">${icon(i, 22)}<b>${v}</b><span>${l}</span></div>`).join('');
  $('overTrophies').innerHTML = '<span class="saving"></span> Сохраняем результат…';
  document.querySelectorAll('#overModal .btn').forEach(b => b.classList.add('wait'));
  setTimeout(() => $('overModal').classList.add('show'), 900);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      if (!RUN_ID) await startRun();
      const r = runFinished && attempt === 1 ? null : await (attempt === 1 ? finishRun() : api(`/api/runs/${RUN_ID}/finish`, st));
      if (r) {
        $('overTrophies').innerHTML = `${icon('trophy', 24)} <b>+${r.trophies}</b> трофеев сохранено${r.newRecord ? ' · <span class="rec">новый рекорд!</span>' : ''}`;
        if (r.unlocked && r.unlocked.length) $('overAch').innerHTML = r.unlocked.map(a => `<span class="ach-chip">${icon(a.icon, 16)} ${a.title} <b>+${a.reward}</b></span>`).join('');
        handleRewards({ questsDone: r.questsDone });
      }
      break;
    } catch (e) {
      if (attempt === 3) $('overTrophies').textContent = 'Нет связи с сервером — результат засчитается при следующем входе';
      else await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }
  document.querySelectorAll('#overModal .btn').forEach(b => b.classList.remove('wait'));
}
function exitToCamp() {
  if (!S.over && S.wave > 0) { S.paused = false; $('pauseModal').classList.remove('show'); S.base.hp = 0; return; }
  finishRun()?.catch(() => {}).finally(() => location.href = '/game');
  if (!RUN_ID) location.href = '/game';
}
function updateMusic() {
  if (!S || !Sound.ready) return;
  Sound.music(S.over ? null : S.boss && !S.boss.dead ? 'boss' : S.phase === 'wave' ? 'battle' : 'calm');
}

addEventListener('keydown', e => {
  keys[e.code] = true;
  if ($('startBtn') && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); beginGame(); return; }
  if (mapOpen) { if (e.code === 'KeyM' || e.code === 'Escape') toggleMap(false); return; }
  if (upgradeChoices && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) { pickUpgrade(Number(e.code.slice(5)) - 1); return; }
  if (e.code === 'KeyM' && !e.repeat && !Settings.isOpen()) { toggleMap(true); return; }
  if (Surv.on && S && !S.paused && !S.over) {
    if (e.code === 'KeyB' && !e.repeat) { Surv.toggleBuild(); return; }
    if (Surv.building) {
      if (/^Digit[1-8]$/.test(e.code)) { Surv.select(Number(e.code.slice(5)) - 1); return; }
      if (e.code === 'KeyR') { Surv.setTool('repair'); return; }
      if (e.code === 'KeyX') { Surv.setTool('remove'); return; }
      if (e.code === 'Escape') { Surv.toggleBuild(false); return; }
    }
  }
  if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) castSpell(Number(e.code.slice(5)) - 1);
  if (e.code === 'Space') {
    e.preventDefault();
    if (S && !S.paused && !Tut.hold) {
      if (MODE === 'survival') Surv.skipDay();
      else if (S.phase === 'break' || S.phase === 'prep') { const bonus = Math.round(S.breakT * 2); S.money += bonus; S.breakT = 0; if (bonus) floatText(S.hero.x, S.hero.y - 60, `+${bonus} за смелость`, '#fcd34d'); }
    }
  }
  if (e.code === 'Escape' && Settings.isOpen()) { Settings.close(); return; }
  if (e.code === 'Escape' && $('confirmModal').classList.contains('show')) { $('confirmModal').classList.remove('show'); return; }
  if ((e.code === 'Enter' || e.code === 'Space') && $('startBtn')) { e.preventDefault(); beginGame(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false); mouse.down = false; if (S && !S.over && !S.paused) togglePause(); });
function toCanvas(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function setAim(p) { mouse.sx = p.x; mouse.sy = p.y; mouse.x = p.x + cam.x; mouse.y = p.y + cam.y; }
let buildDrag = false;
cv.addEventListener('mousemove', e => { setAim(toCanvas(e)); if (buildDrag && Surv.building && !S.paused) Surv.buildClick(mouse.x, mouse.y, true); });
cv.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  setAim(toCanvas(e));
  if (Surv.building) { if (!S.paused) { Surv.buildClick(mouse.x, mouse.y, false); buildDrag = true; } return; }
  mouse.down = true;
});
addEventListener('mouseup', () => { mouse.down = false; buildDrag = false; });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (Surv.building) { Surv.toggleBuild(false); return; } castSpell(0); });
$('mapBtn').onclick = () => toggleMap(true);
$('mapClose').onclick = () => toggleMap(false);
$('mapModal').addEventListener('click', e => { if (e.target.id === 'mapModal') toggleMap(false); });
$('radarBox').onclick = () => toggleMap(true);
$('buildBtn').onclick = () => { if (S && !S.paused) Surv.toggleBuild(); };
$('buildClose').onclick = () => Surv.toggleBuild(false);
$('buildItems').addEventListener('click', e => {
  const b = e.target.closest('[data-bsel]'); if (b) return Surv.select(Number(b.dataset.bsel));
  const t = e.target.closest('[data-btool]'); if (t) Surv.setTool(t.dataset.btool);
});
{
  const act = $('actBtn'), down = e => { e.preventDefault(); Surv.setAct(true); act.classList.add('down'); }, up = () => { Surv.setAct(false); act.classList.remove('down'); };
  act.addEventListener('touchstart', down, { passive: false }); act.addEventListener('mousedown', down);
  ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => act.addEventListener(ev, up));
}
$('nextWaveBtn').onclick = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
$('pauseBtn').onclick = togglePause;
$('resumeBtn').onclick = togglePause;
function togglePause() {
  if (!S || S.over || $('loading') || upgradeChoices || mapOpen) return;
  S.paused = !S.paused; $('pauseModal').classList.toggle('show', S.paused);
  Sound.play('click');
  if (S.paused) saveProgress();
}
$('settingsBtn').onclick = () => {
  if (!S.paused && !S.over && !$('loading')) { S.paused = true; S.pausedBySettings = true; }
  Settings.open();
};
Settings.onChange((st, ev) => { if (ev === 'close' && S && S.pausedBySettings) { S.pausedBySettings = false; if (!upgradeChoices && !mapOpen) S.paused = false; } });
$('pauseSettings').onclick = () => Settings.open();
$('exitBtn').onclick = () => {
  const st = runStats(), tr = estTrophies(st);
  $('confirmText').innerHTML = MODE === 'survival'
    ? `Выживание завершится. Засчитаем то, что есть: <b>${st.wave}</b> ${plural(st.wave, 'ночь', 'ночи', 'ночей')}, <b>${st.kills}</b> убито — примерно <b>${tr}</b> трофеев.`
    : `${MODE === 'challenge' ? 'Испытание' : 'Оборона'} завершится. Засчитаем то, что есть: <b>${st.wave}</b> ${plural(st.wave, 'волна', 'волны', 'волн')}, <b>${st.kills}</b> убито — примерно <b>${tr}</b> трофеев.`;
  $('confirmModal').classList.add('show'); Sound.play('click');
};
$('confirmNo').onclick = () => { $('confirmModal').classList.remove('show'); Sound.play('click'); };
$('confirmYes').onclick = () => { $('confirmModal').classList.remove('show'); exitToCamp(); };
Settings.onChange(() => fit());
Settings.apply();

const IS_TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('touch');
const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
let aimId = null;
const JOY_R = 48;
const vp = $('viewport');
function inUI(el) { return el.closest('button, .hud-box, .spells, .spell, .modal, .shop, .build-bar, .tut'); }
vp.addEventListener('touchstart', e => {
  if (inUI(e.target)) return;
  e.preventDefault();
  for (const t of e.changedTouches) {
    const p = toCanvas(t);
    if (p.x < W * 0.45 && joy.id === null) {
      joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.dx = joy.dy = 0;
      const r = vp.getBoundingClientRect(), el = $('joy');
      el.style.left = (t.clientX - r.left) + 'px'; el.style.top = (t.clientY - r.top) + 'px'; el.classList.add('on');
      $('joyKnob').style.transform = 'translate(-50%,-50%)';
    } else if (aimId === null) {
      aimId = t.identifier; setAim(p);
      if (Surv.building) { if (!S.paused) Surv.buildClick(mouse.x, mouse.y, false); } else mouse.down = true;
    }
  }
}, { passive: false });
vp.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) {
      let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const d = Math.hypot(dx, dy);
      if (d > JOY_R) { dx = dx / d * JOY_R; dy = dy / d * JOY_R; }
      joy.dx = dx / JOY_R; joy.dy = dy / JOY_R;
      $('joyKnob').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    } else if (t.identifier === aimId) { setAim(toCanvas(t)); if (Surv.building && !S.paused) Surv.buildClick(mouse.x, mouse.y, true); }
  }
}, { passive: false });
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.dx = joy.dy = 0; $('joy').classList.remove('on'); }
    if (t.identifier === aimId) { aimId = null; mouse.down = false; }
  }
}
vp.addEventListener('touchend', touchEnd); vp.addEventListener('touchcancel', touchEnd);
function toggleShop(open) { document.body.classList.toggle('shop-open', open); if (open) refreshShopState(); Sound.play('click'); }
$('shopToggle').onclick = () => toggleShop(!document.body.classList.contains('shop-open'));
$('shopClose').onclick = () => toggleShop(false);
$('shopBackdrop').onclick = () => toggleShop(false);
async function goFullscreen() {
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
  try { await screen.orientation.lock('landscape'); } catch (e) {}
  setTimeout(fit, 300);
}
$('rotateBtn').onclick = goFullscreen;

function fit() {
  const st = $('stage').getBoundingClientRect();
  const pad = st.height < 520 ? 0 : 24;
  const w = Math.max(280, Math.min(st.width - pad, (st.height - pad) * 16 / 9));
  $('viewport').style.width = w + 'px'; $('viewport').style.height = w * 9 / 16 + 'px';
  const q = Settings.get().quality, cap = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
  const dpr = Math.min(window.devicePixelRatio || 1, cap);
  const bw = Math.round(Math.min(w * dpr, W * 2.4));
  if (cv.width !== bw) { cv.width = bw; cv.height = Math.round(bw * 9 / 16); }
  RS = cv.width / W;
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); fit();

init();
