hydratePix();
const $ = id => document.getElementById(id);
const PERK_ICON = { vitality: 'heart', mana: 'mana', supplies: 'coin', walls: 'wall', power: 'fire' };
let P, CFG, QUESTS = [], CHL = null, CHL_OFF = 0, LB = 'defense', pickKey, camp, podium;

(async function init() {
  try {
    const [me, cfg] = await Promise.all([api('/api/runs/close-open', {}), api('/api/config')]);
    P = me.profile; CFG = cfg;
  } catch (e) { if (e.status === 401) return location.replace('/'); return toast(e.message, 'error'); }
  const order = ['kirill', 'andrey', 'maksim', 'deni', 'pes']; CFG.characters.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  renderProfile(); renderPerks(); renderSquad(); renderPick(P.character); renderFoes(); startCamp();
  go(location.hash.slice(1), true);
  loadDaily(); loadChallenge(); loadHistory(); loadAchievements(); loadBoard();
})();

const PLACES = ['fire', 'hero', 'diary', 'records'];
function go(name, quiet) {
  if (!PLACES.includes(name)) name = 'fire';
  PLACES.forEach(p => { $('place-' + p).hidden = p !== name; });
  document.querySelectorAll('#places button').forEach(b => b.setAttribute('aria-selected', b.dataset.place === name));
  if (!quiet) { history.replaceState(null, '', name === 'fire' ? location.pathname : '#' + name); scrollTo(0, 0); }
  if (name === 'records') startPodium();
}
$('places').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.place); });
addEventListener('hashchange', () => go(location.hash.slice(1), true));

const campState = () => ({ hero: P.character, perks: Object.fromEntries(P.perks.map(k => [k.key, [k.level, k.max]])) });
const snug = (w, h) => (vw, vh) => { const d = devicePixelRatio || 1; return Math.max(1, Math.round((vw < 760 ? vw / 190 : vw <= 1000 ? Math.min(vw / (w * .77), vh / (h * .9)) : Math.min(vw / w, vh / h)) * d)) / d; };
function startCamp() {
  camp = new Camp.Scene($('campScene').querySelector('canvas'), { plan: Camp.plans.camp, seed: 9, state: campState(), low: .6, fit: snug(500, 158) });
  camp.on('layout', s => {
    const h = s.heroes[0], r = s.css(s.rects[h.key]), tag = $('meTag'), st = $('stoke'), p = s.plan.pile, k = s.scale;
    tag.style.left = Math.min(s.vw - tag.offsetWidth / 2 - 10, r.left + r.width / 2) + 'px'; tag.style.top = r.top - 10 + 'px';
    const phone = innerWidth <= 1000; st.style.left = phone ? '12px' : Math.max(14, p.x * k - st.offsetWidth / 2) + 'px'; st.style.top = phone ? '12px' : s.vh - 62 + 'px';
  });
  camp.on('stoke', () => Sound.play('fireCast'));
  camp.start();
}
$('stoke').onclick = () => { camp.stoke(); Sound.play('chop'); };
$('meTag').onclick = () => go('hero');

function renderProfile() {
  $('tTrophies').textContent = num(P.trophies);
  $('meName').textContent = P.username; $('meHero').textContent = P.char_name;
  $('pArt').src = `/img/portrait-${P.character}.png`; $('pArt').alt = P.char_name;
  $('pName').textContent = P.char_name; $('pRole').textContent = WHO[P.character]; $('pBonus').textContent = P.hero_bonus;
  const nightsBest = P.best_nights || 0;
  $('stats').innerHTML = [['Рекорд волн', P.best_wave], ['Рекорд ночей', nightsBest], ['Убито', num(P.total_kills)], ['Боссов', P.boss_kills], ['Сундуков', P.total_chests || 0], ['Сыграно', P.runs]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  if (P.best_wave) $('recDef').textContent = 'Твой рекорд: ' + waves(P.best_wave);
  if (nightsBest) $('recSurv').textContent = 'Твой рекорд: ' + nights(nightsBest);
}

function renderPerks() {
  $('perks').innerHTML = P.perks.map(k => {
    const can = k.cost != null && P.trophies >= k.cost;
    return `<div class="perk">
      ${pix(PERK_ICON[k.key], 3)}
      <div><h3>${k.title}</h3><p>${k.desc} за уровень</p></div>
      <div class="pips" role="img" aria-label="Уровень ${k.level} из ${k.max}">${Array.from({ length: k.max }, (_, i) => `<i${i < k.level ? ' class="on"' : ''}></i>`).join('')}</div>
      ${k.cost == null ? '<span class="maxed">Максимум</span>' : `<button class="btn ${can ? 'fire' : ''}" type="button" data-perk="${k.key}" ${can ? '' : 'disabled'} aria-label="${k.title}: улучшить за ${k.cost}">${pix('trophy', 1.5)}${k.cost}</button>`}
    </div>`;
  }).join('');
}
$('perks').addEventListener('click', async e => {
  const b = e.target.closest('[data-perk]'); if (!b) return;
  try { const d = await api('/api/perks/buy', { perk: b.dataset.perk }); P = d.profile; renderProfile(); renderPerks(); camp.restate(campState()); toast(d.message, 'ok'); Sound.play('upgrade'); }
  catch (err) { toast(err.message, 'error'); Sound.play('buyFail'); }
});

function renderSquad() {
  $('squad').innerHTML = CFG.characters.map(c => `
    <div class="mate">
      <img src="/img/face-${c.key}.png" alt="" width="72" height="72">
      <div><h3>${c.name}</h3>${c.key === P.character ? '<p class="self">Это ты, поэтому в отряд его не нанять</p>' : `<p>${c.helper_attack}</p>`}</div>
      <p class="trick">${c.helper_skill}</p>
      <span class="price">${pix('coin', 1.5)}${c.price}</span>
    </div>`).join('');
}

function renderPick(key) {
  pickKey = key; const c = CFG.characters.find(x => x.key === key), same = key === P.character;
  $('heroPick').innerHTML = CFG.characters.filter(x => x.playable).map(x => `<button type="button" class="pick" data-key="${x.key}" aria-label="${x.name}" aria-pressed="${x.key === key}"><img src="/img/face-${x.key}.png" alt=""></button>`).join('');
  $('heroPickDesc').innerHTML = `<b>${c.name}</b><br>${WHO[key]}. ${c.hero_bonus}.`;
  $('heroSave').disabled = same; $('heroSave').textContent = same ? 'Уже выбран' : 'Играть за ' + GEN[key];
}
$('heroPick').addEventListener('click', e => { const b = e.target.closest('.pick'); if (b) { renderPick(b.dataset.key); $('heroPick').querySelector(`[data-key=${b.dataset.key}]`).focus(); } });
$('heroSave').onclick = async () => {
  try { const d = await api('/api/profile/character', { character: pickKey }); P = d.profile; renderProfile(); renderSquad(); renderPick(P.character); camp.restate(campState()); toast(`Теперь ты играешь за ${GEN[P.character]}`, 'ok'); }
  catch (e) { toast(e.message, 'error'); }
};

let foeKey = 'monster';
function renderFoes() {
  const F = Camp.FOES;
  $('bestiary').innerHTML = `<div class="march-row">${CFG.enemies.map(e => { const [x, y, w, h, , , n] = F[e.key]; return `<button type="button" role="tab" class="foe" data-foe="${e.key}" aria-label="${e.name}"><i style="--x:${x};--y:${y};--w:${w};--h:${h}" ${n > 1 ? 'class="walk"' : ''}></i><span>${e.name}</span></button>`; }).join('')}</div>`;
  showFoe(foeKey);
}
function showFoe(key) {
  foeKey = key; const e = CFG.enemies.find(x => x.key === key);
  document.querySelectorAll('.foe').forEach(b => b.setAttribute('aria-selected', b.dataset.foe === key));
  $('foeInfo').innerHTML = `<div><h3>${e.name}</h3><p>${e.is_boss ? `Босс. Впервые на ${e.from_wave}-й волне, потом по кругу` : `С ${e.from_wave}-й волны`}</p></div><p>${e.description.replace(/^Босс \d+-й волны: /, '').replace(/^./, c => c.toUpperCase())}.</p><dl><div><dt>${pix('heart')}<span class="sr">Здоровье</span></dt><dd>${num(e.hp)}</dd></div><div><dt>${pix('sword')}<span class="sr">Урон</span></dt><dd>${e.damage}</dd></div><div><dt>${pix('coin')}<span class="sr">Монеты</span></dt><dd>${e.coins}</dd></div></dl>`;
}
{
  const strip = $('bestiary'); let from = null, moved = 0;
  strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { from = { x: e.clientX, s: strip.scrollLeft }; moved = 0; } });
  addEventListener('pointermove', e => { if (from) { moved = Math.abs(e.clientX - from.x); strip.scrollLeft = from.s - (e.clientX - from.x); } });
  addEventListener('pointerup', () => { from = null; });
  strip.addEventListener('click', e => { const b = e.target.closest('.foe'); if (b && moved < 6) showFoe(b.dataset.foe); });
}

const meter = (v, max, n = 10) => { const on = v <= 0 ? 0 : Math.max(1, Math.floor(v / max * n + 1e-6)); return `<span class="meter" role="img" aria-label="${v} из ${max}">${Array.from({ length: n }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('')}</span>`; };
async function loadDaily() { try { QUESTS = (await api('/api/daily')).quests; renderDaily(); } catch (e) { $('quests').innerHTML = '<p class="empty">Задания не загрузились. Обнови страницу.</p>'; } }
function renderDaily() {
  $('quests').innerHTML = QUESTS.map(q => {
    const v = Math.min(q.progress, q.goal), done = v >= q.goal;
    return `<div class="quest${q.claimed ? ' claimed' : done ? ' done' : ''}">
      ${pix(q.icon, 3)}
      <div><h3>${q.title}</h3>${meter(v, q.goal, Math.min(12, Math.max(5, q.goal > 12 ? 10 : q.goal)))}<small>${num(v)} из ${num(q.goal)}</small></div>
      ${q.claimed ? `<span class="got">${pix('check')}Забрал</span>` : done ? `<button class="btn fire" type="button" data-claim="${q.key}">Забрать ${pix('trophy', 1.5)}${q.reward}</button>` : `<span class="price">${pix('trophy', 1.5)}${q.reward}</span>`}
    </div>`;
  }).join('');
}
$('quests').addEventListener('click', async e => {
  const b = e.target.closest('[data-claim]'); if (!b) return;
  try { const d = await api('/api/daily/claim', { key: b.dataset.claim }); P = d.profile; QUESTS = d.quests; renderProfile(); renderDaily(); renderPerks(); toast(d.message, 'ok'); Sound.play('success'); }
  catch (err) { toast(err.message, 'error'); }
});
function dailyTimer() {
  const now = new Date(), msk = new Date(now.getTime() + (now.getTimezoneOffset() + 180) * 60000), left = 86400 - (msk.getHours() * 3600 + msk.getMinutes() * 60 + msk.getSeconds());
  $('dailyTimer').textContent = `Новые через ${Math.floor(left / 3600)} ч ${Math.floor(left % 3600 / 60)} мин`;
}
dailyTimer(); setInterval(dailyTimer, 30000);

async function loadChallenge() {
  try {
    const d = await api('/api/challenge'), c = d.challenge; CHL = d; CHL_OFF = d.now - Date.now();
    $('chalSign').textContent = c.title; $('chalIco').innerHTML = pix(c.icon, 4); $('chalTitle').textContent = c.title; $('chalDescr').textContent = c.descr + ' Трофеев дают в полтора раза больше.';
    $('chalMy').textContent = d.myRuns ? `Твой лучший результат: ${waves(d.myBest)}` : 'Ты ещё не пробовал. Чтобы засчитали, продержись 5 волн.';
    $('chalTop').innerHTML = d.top.length ? d.top.slice(0, 3).map((p, i) => `<div${p.username === P.username ? ' class="me-row"' : ''}><i>${i + 1}</i><img src="/img/face-${p.character}.png" alt=""><span>${esc(p.username)}</span><b>${waves(p.score)}</b></div>`).join('') : '<p class="empty">На этой неделе ещё никто не проходил.</p>';
    chalTimer();
  } catch (e) { $('chalTitle').textContent = 'Не удалось загрузить'; $('chalSign').textContent = 'Новые правила каждую неделю'; }
}
function chalTimer() {
  if (!CHL) return;
  const left = Math.max(0, CHL.challenge.endsAt - (Date.now() + CHL_OFF)) / 1000, d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60);
  $('chalTimer').textContent = left <= 0 ? 'Обновляется' : `Ещё ${d ? `${d} д ${h} ч` : h ? `${h} ч ${m} мин` : `${m} мин`}`;
  if (left <= 0) setTimeout(loadChallenge, 5000);
}
setInterval(chalTimer, 30000);

async function loadAchievements() {
  try {
    const { achievements: list } = await api('/api/achievements'), got = list.filter(a => a.unlocked), rest = list.filter(a => !a.unlocked).sort((a, b) => b.value / b.goal - a.value / a.goal);
    $('achCount').textContent = `Открыто ${got.length} из ${list.length}`;
    $('achs').innerHTML = [...rest, ...got].map(a => `
      <div class="ach${a.unlocked ? ' on' : ''}">
        ${pix(a.unlocked ? a.icon : 'lock', 3)}
        <div><h3>${a.title}</h3><p>${a.descr}</p>${a.unlocked ? `<small>${new Date(a.unlocked_at + 'Z').toLocaleDateString('ru')}, +${a.reward} трофеев</small>` : `${meter(a.value, a.goal)}<small>${num(a.value)} из ${num(a.goal)}, награда ${a.reward}</small>`}</div>
      </div>`).join('');
  } catch (e) {}
}

async function loadHistory() {
  const MODE = { defense: 'Оборона', survival: 'Выживание', challenge: 'Испытание' };
  try {
    const { runs } = await api('/api/history');
    $('history').innerHTML = runs.map(r => {
      const sv = r.mode === 'survival', got = [`${num(r.kills)} убито`, r.boss_kills ? `${r.boss_kills} ${plural(r.boss_kills, 'босс', 'босса', 'боссов')}` : '', r.chests ? `${r.chests} ${plural(r.chests, 'сундук', 'сундука', 'сундуков')}` : '', r.built ? `${r.built} ${plural(r.built, 'постройка', 'постройки', 'построек')}` : ''].filter(Boolean).join(', ');
      return `<div class="run"><img src="/img/face-${r.character || P.character}.png" alt="${r.char_name}" width="48" height="48"><b>${sv ? nights(r.wave) : waves(r.wave)}</b><div><h3>${MODE[r.mode] || MODE.defense}</h3><p>${got}</p></div><small>${Math.floor(r.duration / 60)} мин ${r.duration % 60} с <br>${new Date(r.created_at + 'Z').toLocaleDateString('ru')}</small><span class="price">${pix('trophy', 1.5)}+${r.trophies}</span></div>`;
    }).join('') || '<p class="empty">Здесь появятся твои игры. Начни с обороны, первая волна самая лёгкая.</p>';
  } catch (e) {}
}

function startPodium() {
  if (podium) return;
  podium = new Camp.Scene($('podiumScene').querySelector('canvas'), { plan: Camp.plans.podium, seed: 31, calm: true, state: { top: [] }, fit: snug(330, 166) });
  podium.on('layout', tagPodium); podium.start().then(() => showPodium());
}
let TOP = [];
function showPodium() { podium?.restate({ top: TOP.slice(0, 3).map(p => p.character) }); }
function tagPodium(s) {
  $('podiumTags').innerHTML = s.heroes.map((h, i) => { const r = { left: (h.x - h.art.w / 2) * s.scale, top: (h.y - h.lift - h.art.h) * s.scale, w: h.art.w * s.scale }, p = TOP[i]; return p ? `<div class="tag" style="left:${r.left + r.w / 2}px;top:${Math.max(38, r.top - 6)}px">${esc(p.username)}</div>` : ''; }).join('');
}
async function loadBoard() {
  try {
    const { players } = await api('/api/leaderboard?mode=' + LB), unit = LB === 'survival' ? nights : waves;
    TOP = players; showPodium();
    $('board').innerHTML = players.map((p, i) => `<div class="row${p.username === P.username ? ' me-row' : ''}"><i>${i + 1}</i><img src="/img/face-${p.character}.png" alt="" width="42" height="42"><span>${esc(p.username)}</span><small>${num(p.total_kills)} убито</small><b>${unit(p.score)}</b></div>`).join('')
      || `<p class="empty">${{ defense: 'Оборону ещё никто не держал.', survival: 'Ни одной ночи пока никто не пережил.', challenge: 'На этой неделе испытание ещё никто не проходил.' }[LB]} Первое место свободно.</p>`;
  } catch (e) { $('board').innerHTML = '<p class="empty">Таблица не загрузилась. Обнови страницу.</p>'; }
}
$('lbTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-lb]'); if (!b || b.dataset.lb === LB) return;
  LB = b.dataset.lb; document.querySelectorAll('#lbTabs button').forEach(x => x.setAttribute('aria-selected', x === b)); loadBoard();
});

$('logoutBtn').onclick = async () => {
  const b = $('logoutBtn');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.dataset.html = b.innerHTML; b.textContent = 'Выйти?'; setTimeout(() => { if (b.dataset.html) { b.classList.remove('sure'); b.innerHTML = b.dataset.html; } }, 3500); return; }
  b.dataset.html = ''; await api('/api/logout', {}); location.replace('/');
};

Settings.apply(); Settings.sync();
let musicOn = true;
try { musicOn = localStorage.getItem('koster-lobby-music') !== 'off'; } catch (e) {}
function syncMusic() { $('musicBtn').innerHTML = pix(musicOn ? 'note' : 'mute'); $('musicBtn').title = musicOn ? 'Выключить музыку' : 'Включить музыку'; $('musicBtn').setAttribute('aria-pressed', musicOn); }
syncMusic();
Sound.unlockOnGesture(() => { if (musicOn) Sound.music('menu'); Sound.startAmbience(); });
$('musicBtn').onclick = () => { musicOn = !musicOn; try { localStorage.setItem('koster-lobby-music', musicOn ? 'on' : 'off'); } catch (e) {} Sound.music(musicOn ? 'menu' : null); syncMusic(); };
$('settingsBtn').onclick = () => Settings.open();
addEventListener('keydown', e => { if (e.code === 'Escape' && Settings.isOpen()) Settings.close(); });
document.addEventListener('click', e => { if (e.target.closest('button, .btn, .plank')) Sound.play('click'); });
