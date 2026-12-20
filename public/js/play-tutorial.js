'use strict';
const Tut = (() => {
  let steps = [], i = -1, active = false, mode = 'defense', prog = 0, last = null, doneT = 0, step = null;
  const box = () => document.getElementById('tut');

  function build() {
    const T = IS_TOUCH;
    const move = { key: 'move', title: 'Движение', need: 260,
      text: T ? 'Веди левым пальцем по экрану — герой побежит туда.' : 'Бегай на <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> или стрелках.' };
    if (mode === 'survival') return [
      { ...move, text: move.text + ' Это выживание: огромная карта. Днём добывай и строй, ночью защищай костёр.' },
      { key: 'wood', title: 'Дерево', need: 15, text: T ? 'Подойди к дереву и держи кнопку «Добыть» справа внизу.' : 'Подойди к дереву и зажми <kbd>E</kbd>. Дерево нужно для стен и башен.',
        enter: s => { s.base = S.wood; }, target: () => nearestRes('tree') },
      { key: 'stone', title: 'Камень', need: 8, text: T ? 'Найди серый камень и добудь его так же.' : 'Найди серый камень и зажми <kbd>E</kbd>.',
        enter: s => { s.base = S.stone; }, target: () => nearestRes('rock') },
      { key: 'build', title: 'Стройка', need: 1, text: T ? 'Нажми «Стройка», выбери стену и нажми на землю рядом с костром.' : 'Нажми <kbd>B</kbd>, выбери стену и кликни по земле у костра. Если вести мышью — получится целый ряд.',
        enter: () => { if (S.wood < 12) S.wood = 12; }, target: () => S.base },
      { key: 'map', title: 'Карта', need: 1, text: T ? 'Нажми «Карта». Сундуки отмечены жёлтым: в них монеты, ресурсы и чертежи.' : 'Нажми <kbd>M</kbd> — откроется карта. Сундуки отмечены жёлтым: в них монеты, ресурсы и чертежи новых построек.' },
      { key: 'night', title: 'Ночь', button: 'Понятно', text: 'Когда стемнеет, заражённые пойдут к костру со всех сторон. Стены задержат их, башни и фонари помогут. Продержись до рассвета!' },
    ];
    return [
      move,
      { key: 'kill', title: 'Стрельба', need: 3, text: T ? 'Нажми и держи правую часть экрана — герой стреляет туда. Убей трёх заражённых.' : 'Зажми левую кнопку мыши — герой стреляет в курсор. Убей трёх заражённых.',
        enter: () => spawnDummies(3, false), target: () => nearestTut() },
      { key: 'cast', title: 'Магия', need: 1, text: T ? 'Нажми кнопку с огнём внизу — шар сам полетит в толпу.' : 'Нажми <kbd>1</kbd> или правую кнопку мыши — огненный шар взорвётся у курсора. На <kbd>2</kbd>–<kbd>4</kbd> другая магия.',
        enter: () => { S.hero.mana = S.hero.maxMana; spawnDummies(4, true); }, target: () => nearestTut() },
      { key: 'coin', title: 'Монеты', need: 3, text: 'Убитые роняют монеты. Подбеги к ним — они сами прилетят.', enter: () => ensureCoins(), target: () => S.coins[0] },
      { key: 'hire', title: 'Отряд', need: 1, text: T ? 'Нажми «Магазин» вверху и найми любого помощника — он будет драться рядом.' : 'Справа магазин «Снабжение». Найми любого помощника — он будет драться рядом.',
        enter: () => { S.money = Math.max(S.money, 100); document.body.classList.add('tut-shop'); }, leave: () => document.body.classList.remove('tut-shop') },
      { key: 'base', title: 'Лагерь', button: 'Дальше', target: () => S.base,
        text: 'Это костёр. Если его прочность упадёт до нуля, оборона закончится. Чинить и укреплять лагерь можно во вкладке «База» магазина.' },
      { key: 'go', title: 'Готов!', button: 'В бой!', text: 'Каждая пятая волна — босс. После волны выбираешь улучшение, а иногда с неба падает ящик снабжения. Карта всей местности — на <kbd>M</kbd>. Удачи!' },
    ];
  }
  function nearestRes(kind) {
    if (!S.sv) return null; let best = null, bd = 1e9;
    for (const r of S.sv.res) { if (r.gone || r.kind !== kind) continue; const d = dist(r, S.hero); if (d < bd) { bd = d; best = r; } }
    return best;
  }
  function nearestTut() { let best = null, bd = 1e9; for (const e of S.enemies) if (e.tut && e.hp > 0) { const d = dist(e, S.hero); if (d < bd) { bd = d; best = e; } } return best; }
  function spawnDummies(n, pack) {
    const a = Math.random() * Math.PI * 2, cx = clamp(S.hero.x + Math.cos(a) * 260, 60, WW - 60), cy = clamp(S.hero.y + Math.sin(a) * 160, 90, WH - 40);
    for (let k = 0; k < n; k++) {
      const e = spawnEnemy('walker', { x: cx + rand(-1, 1) * (pack ? 26 : 90), y: cy + rand(-1, 1) * (pack ? 16 : 50) }, { wave: 1, noElite: true });
      e.hp = e.max = 18; e.speed *= 0.55; e.tut = true; e.coins = 4;
    }
  }
  function ensureCoins() {
    if (S.coins.length >= 3) return;
    for (let k = 0; k < 3; k++) S.coins.push({ x: S.hero.x + rand(-120, 120), y: S.hero.y + rand(40, 90), v: 3, t: 0, vy: -rand(60, 120), z: 0 });
  }

  function start(m) {
    mode = m === 'survival' ? 'survival' : 'defense';
    steps = build(); i = -1; active = true; last = { x: S.hero.x, y: S.hero.y };
    box().hidden = false;
    next();
  }
  function next() {
    if (step && step.leave) step.leave(step);
    i++; prog = 0; doneT = 0;
    if (i >= steps.length) return finish(false);
    step = steps[i];
    if (step.enter) step.enter(step);
    render();
    Sound.play('click');
  }
  function render() {
    $('tutStep').textContent = `Обучение · ${i + 1} из ${steps.length}`;
    $('tutTitle').textContent = step.title;
    $('tutText').innerHTML = step.text;
    $('tutNext').hidden = !step.button; $('tutNext').textContent = step.button || '';
    $('tutBarWrap').hidden = !!step.button;
    box().classList.remove('ok');
    updateBar();
  }
  function updateBar() { if (step && step.need) $('tutBar').style.width = Math.min(100, prog / step.need * 100) + '%'; }
  function complete() {
    if (doneT) return;
    doneT = 0.8; box().classList.add('ok'); Sound.play('upgrade');
  }
  function ev(type, val) {
    if (!active || !step || doneT) return;
    const k = step.key;
    if ((k === 'kill' && type === 'kill' && val && val.tut) || (k === 'coin' && type === 'coin') || (k === 'hire' && type === 'hire') ||
        (k === 'build' && type === 'build') || (k === 'map' && type === 'map') || (k === 'cast' && type === 'cast' && val === 0)) prog++;
    updateBar();
    if (step.need && prog >= step.need) complete();
  }
  function update(dt) {
    if (!active || !step) return;
    if (doneT) { doneT -= dt; if (doneT <= 0) next(); return; }
    const h = S.hero;
    if (step.key === 'move' && h.dead <= 0) { prog += Math.hypot(h.x - last.x, h.y - last.y); }
    if (step.key === 'wood') prog = S.wood - step.base;
    if (step.key === 'stone') prog = S.stone - step.base;
    if (step.key === 'kill' || step.key === 'cast') { if (!S.enemies.some(e => e.tut && e.hp > 0) && prog < step.need) { if (step.key === 'cast') spawnDummies(4, true); else spawnDummies(step.need - prog, false); } }
    if (step.key === 'coin' && !S.coins.length && prog < step.need) ensureCoins();
    last = { x: h.x, y: h.y };
    updateBar();
    if (step.need && prog >= step.need) complete();
  }
  function draw(ctx) {
    if (!active || !step || !step.target || doneT) return;
    const t = step.target(); if (!t) return;
    const ty = t === S.base ? t.y - 70 : t.kind === 'tree' ? t.y - GFX.resourceHeight(t) - 14 : t.kind === 'rock' ? t.y - 44 : t.key ? t.y - GFX.zombieHeight(t.key) - 18 : t.y - 26;
    const onScreen = t.x > cam.x + 20 && t.x < cam.x + W - 20 && ty > cam.y + 30 && ty < cam.y + H - 20;
    if (onScreen) {
      const b = Math.sin(S.t * 6) * 4;
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = 'rgba(20,10,4,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(t.x, ty + b); ctx.lineTo(t.x - 9, ty - 12 + b); ctx.lineTo(t.x - 3.5, ty - 12 + b); ctx.lineTo(t.x - 3.5, ty - 24 + b); ctx.lineTo(t.x + 3.5, ty - 24 + b); ctx.lineTo(t.x + 3.5, ty - 12 + b); ctx.lineTo(t.x + 9, ty - 12 + b); ctx.closePath(); ctx.stroke(); ctx.fill();
    } else {
      const cx = cam.x + W / 2, cy = cam.y + H / 2, a = Math.atan2(ty - cy, t.x - cx);
      const ex = clamp(cx + Math.cos(a) * 400, cam.x + 30, cam.x + W - 30), ey = clamp(cy + Math.sin(a) * 230, cam.y + 70, cam.y + H - 60);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = 'rgba(20,10,4,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
  }
  function finish(skipped) {
    if (step && step.leave) step.leave(step);
    active = false; step = null; box().hidden = true;
    api('/api/tutorial', { mode }).catch(() => {});
    if (PROFILE) PROFILE.tutorial = [...new Set([...(PROFILE.tutorial || '').split(','), mode])].filter(Boolean).join(',');
    if (mode === 'defense') { S.breakT = 5; announce(skipped ? 'Защити костёр' : 'Обучение пройдено!', 'Первая волна через 5 секунд'); }
    else { S.sv.t = Math.max(S.sv.t, 100); announce(skipped ? 'Выживание' : 'Обучение пройдено!', 'Добывай, строй и ищи сундуки, пока светло'); }
    if (!skipped) Sound.play('success');
  }
  document.getElementById('tutNext').onclick = () => { if (active && step && step.button) next(); };
  document.getElementById('tutSkip').onclick = () => { if (active) finish(true); };
  return { start, ev, update, draw, get active() { return active; }, get hold() { return active; } };
})();
