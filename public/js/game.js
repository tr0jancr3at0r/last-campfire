hydrateIcons();
startEmbers(document.getElementById('embers'), 40);
const $ = id => document.getElementById(id);
const SKILL_ICON = { kirill: 'smoke', deni: 'strike', andrey: 'pan', maksim: 'turret', pes: 'paw' };
const PERK_ICON = { vitality: 'heart', mana: 'mana', supplies: 'coin', walls: 'wall', power: 'fire' };
let P, CFG, pickKey, LB = 'defense', CHL = null, CHL_OFF = 0;
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;

(async function init() {
  try {
    const [me, cfg] = await Promise.all([api('/api/runs/close-open', {}), api('/api/config')]);
    P = me.profile; CFG = cfg;
  } catch (e) { if (e.status === 401) return location.replace('/'); return toast(e.message, 'error'); }
  renderProfile(); renderPerks(); renderSquad(); renderBestiary(); loadBoard(); loadHistory(); loadDaily(); loadAchievements(); loadChallenge(); drawSurvArt();
})();

$('logoutBtn').onclick = async () => { if (!confirm('Выйти из аккаунта?')) return; await api('/api/logout', {}); location.replace('/'); };

function renderProfile() {
  $('pArt').src = `/img/portrait-${P.character}.png`;
  $('pName').textContent = P.char_name; $('pNick').textContent = `«${P.char_nickname}»`;
  $('pUser').textContent = '@' + P.username; $('pRole').textContent = P.char_role;
  $('pBonus').textContent = 'Бонус героя: ' + P.hero_bonus;
  $('sBest').textContent = P.best_wave; $('sKills').textContent = P.total_kills.toLocaleString('ru');
  $('sBoss').textContent = P.boss_kills; $('sRuns').textContent = P.runs;
  $('sNights').textContent = P.best_nights || 0; $('sChests').textContent = P.total_chests || 0;
  $('recDef').textContent = `${P.best_wave} ${plural(P.best_wave, 'волна', 'волны', 'волн')}`;
  $('recSurv').textContent = `${P.best_nights || 0} ${plural(P.best_nights || 0, 'ночь', 'ночи', 'ночей')}`;
  $('tTrophies').textContent = P.trophies.toLocaleString('ru'); $('tBest').textContent = P.best_wave;
}

function renderPerks() {
  $('perks').innerHTML = P.perks.map(k => `
    <div class="perk glass">
      <div class="pi">${icon(PERK_ICON[k.key], 26)}</div>
      <h4>${k.title}</h4>
      <p>${k.desc} за уровень</p>
      <div class="pips">${Array.from({ length: k.max }, (_, i) => `<i class="${i < k.level ? 'on' : ''}"></i>`).join('')}</div>
      ${k.cost == null ? '<button class="btn btn-ghost btn-sm" disabled>Максимум</button>'
        : `<button class="btn ${P.trophies >= k.cost ? 'btn-gold' : 'btn-ghost'} btn-sm" data-perk="${k.key}" ${P.trophies >= k.cost ? '' : 'disabled'}>${icon('trophy', 15)} ${k.cost}</button>`}
    </div>`).join('');
}
$('perks').addEventListener('click', async e => {
  const b = e.target.closest('[data-perk]'); if (!b) return;
  try { const d = await api('/api/perks/buy', { perk: b.dataset.perk }); P = d.profile; renderProfile(); renderPerks(); toast(d.message, 'ok'); Sound.play('upgrade'); }
  catch (err) { toast(err.message, 'error'); Sound.play('buyFail'); }
});

function renderSquad() {
  $('squad').innerHTML = CFG.characters.map(c => `
    <div class="rcard">
      ${c.key === P.character ? '<span class="you">Ты</span>' : ''}
      <div class="art"><img src="/img/portrait-${c.key}.png" alt="${c.name}"></div>
      <div class="body">
        <div class="rname">${c.name}</div><div class="rnick">«${c.nickname}»</div>
        <div class="rrole">${c.role}</div>
        <div class="rskill">${icon(SKILL_ICON[c.key], 16)}<span>${c.helper_skill}</span></div>
        <div class="rprice">${icon('coin', 16)} ${c.price}</div>
      </div>
    </div>`).join('');
}

function renderBestiary() {
  $('bestiary').innerHTML = CFG.enemies.map(e => `
    <div class="beast glass ${e.is_boss ? 'boss' : ''}">
      ${e.key === 'monster' ? '<img src="/img/sprite-monster.png" alt="">' : `<span class="beast-pic" data-enemy="${e.key}"></span>`}
      <h5>${e.name}</h5>
      <div class="bs"><span>${icon('heart', 14)}${e.hp}</span><span>${icon('sword', 14)}${e.damage}</span><span>${icon('coin', 14)}${e.coins}</span></div>
      <p>${e.description}. ${e.is_boss ? `Волна ${e.from_wave}, потом по кругу.` : `С ${e.from_wave} волны.`}</p>
    </div>`).join('');
  document.querySelectorAll('[data-enemy]').forEach(el => {
    const k = el.dataset.enemy, kind = k === 'bat' ? 'bat' : k === 'brood' ? 'brood' : 'zombie';
    const c = GFX.preview(kind, k, 72, 90); c.style.width = '72px'; c.style.height = '90px'; el.appendChild(c);
  });
}

let QUESTS = [];
async function loadDaily() {
  try { QUESTS = (await api('/api/daily')).quests; renderDaily(); } catch (e) {}
}
function renderDaily() {
  $('quests').innerHTML = QUESTS.map(q => {
    const pr = Math.min(q.progress, q.goal), done = q.progress >= q.goal;
    return `<div class="quest glass ${q.claimed ? 'claimed' : done ? 'done' : ''}">
      <div class="q-ico">${icon(q.icon, 26)}</div>
      <div class="q-body">
        <div class="q-title">${q.title}</div>
        <div class="q-bar"><i style="width:${pr / q.goal * 100}%"></i></div>
        <div class="q-meta"><span>${pr} / ${q.goal}</span><span>${icon('trophy', 13)} ${q.reward}</span></div>
      </div>
      ${q.claimed ? '<span class="q-ok">Получено</span>'
        : done ? `<button class="btn btn-gold btn-sm" data-claim="${q.key}">Забрать</button>`
        : '<span class="q-wait">В процессе</span>'}
    </div>`;
  }).join('');
}
$('quests').addEventListener('click', async e => {
  const b = e.target.closest('[data-claim]'); if (!b) return;
  try { const d = await api('/api/daily/claim', { key: b.dataset.claim }); P = d.profile; QUESTS = d.quests; renderProfile(); renderDaily(); renderPerks(); toast(d.message, 'ok'); Sound.play('success'); }
  catch (err) { toast(err.message, 'error'); }
});
function dailyTimer() {
  const now = new Date(), msk = new Date(now.getTime() + (now.getTimezoneOffset() + 180) * 60000);
  const left = 86400 - (msk.getHours() * 3600 + msk.getMinutes() * 60 + msk.getSeconds());
  $('dailyTimer').textContent = `Обновятся через ${Math.floor(left / 3600)} ч ${Math.floor(left % 3600 / 60)} мин`;
}
dailyTimer(); setInterval(dailyTimer, 30000);

async function loadAchievements() {
  try {
    const { achievements } = await api('/api/achievements');
    $('achCount').textContent = `${achievements.filter(a => a.unlocked).length} / ${achievements.length}`;
    $('achs').innerHTML = achievements.map(a => `
      <div class="ach glass ${a.unlocked ? 'on' : ''}" title="${a.descr}">
        <div class="ach-ic">${icon(a.unlocked ? a.icon : 'lock', 26)}</div>
        <div class="ach-b">
          <div class="ach-n">${a.title}</div>
          <div class="ach-dsc">${a.descr}</div>
          ${a.unlocked ? `<div class="ach-date">${icon('trophy', 12)} +${a.reward} · ${new Date(a.unlocked_at + 'Z').toLocaleDateString('ru')}</div>`
            : `<div class="q-bar small"><i style="width:${a.value / a.goal * 100}%"></i></div><div class="ach-date">${a.value} / ${a.goal} · ${icon('trophy', 12)} ${a.reward}</div>`}
        </div>
      </div>`).join('');
  } catch (e) {}
}

async function loadBoard() {
  const { players } = await api('/api/leaderboard?mode=' + LB);
  const unit = LB === 'survival' ? 'н.' : 'в.';
  const empty = { defense: 'Пока никто не держал оборону. Будь первым!', survival: 'Пока никто не пережил ни одной ночи. Будь первым!', challenge: 'На этой неделе испытание ещё никто не проходил' }[LB];
  $('board').innerHTML = players.map((p, i) => `
    <div class="board-row ${p.username === P.username ? 'me' : ''}">
      <div class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</div>
      <img src="/img/face-${p.character}.png" alt="">
      <div class="board-name">${esc(p.username)}<small>${p.char_name}</small></div>
      <div class="board-k">${p.total_kills} убито</div>
      <div class="board-wave">${p.score} ${unit}</div>
    </div>`).join('') || `<div class="empty">${empty}</div>`;
}
$('lbTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-lb]'); if (!b || b.dataset.lb === LB) return;
  LB = b.dataset.lb; document.querySelectorAll('#lbTabs button').forEach(x => x.classList.toggle('on', x === b)); loadBoard().catch(() => {});
});
const MODE_TAG = { defense: '<span class="mode-tag">Оборона</span>', survival: '<span class="mode-tag survival">Выживание</span>', challenge: '<span class="mode-tag challenge">Испытание</span>' };
async function loadHistory() {
  const { runs } = await api('/api/history');
  $('history').innerHTML = runs.map(r => {
    const m = Math.floor(r.duration / 60), s = String(r.duration % 60).padStart(2, '0'), sv = r.mode === 'survival';
    const extra = [r.boss_kills ? `${r.boss_kills} босс` : '', r.chests ? `${r.chests} сунд.` : '', r.built ? `${r.built} постр.` : ''].filter(Boolean).join(' · ');
    return `<div class="hist-row">
      <div class="hw">${r.wave}<small style="font-size:11px;color:var(--muted)"> ${sv ? 'н.' : 'в.'}</small></div>
      <div>${MODE_TAG[r.mode] || MODE_TAG.defense}<b>${r.char_name}</b> · ${r.kills} убито${extra ? ' · ' + extra : ''}<div class="muted" style="font-size:12px">${m}:${s} · отряд ${r.helpers} · ${new Date(r.created_at + 'Z').toLocaleDateString('ru')}</div></div>
      <div class="ht">${icon('trophy', 16)}+${r.trophies}</div>
    </div>`;
  }).join('') || '<div class="empty">Ещё не было игр</div>';
}

async function loadChallenge() {
  try {
    const d = await api('/api/challenge'); CHL = d; CHL_OFF = d.now - Date.now();
    const c = d.challenge;
    $('chalIco').innerHTML = icon(c.icon, 34); $('chalTitle').textContent = c.title; $('chalDescr').textContent = c.descr;
    $('chalMy').innerHTML = d.myRuns ? `${icon('wave', 13)} Твой лучший результат: ${d.myBest} ${plural(d.myBest, 'волна', 'волны', 'волн')}` : 'Ты ещё не пробовал — продержись 5 волн, чтобы засчитать';
    $('chalTop').innerHTML = d.top.length ? d.top.map((p, i) => `<div class="ct-row ${p.username === P.username ? 'me' : ''}"><span class="n">${i + 1}</span><img src="/img/face-${p.character}.png" alt=""><span>${esc(p.username)}</span><b>${p.score} в.</b></div>`).join('')
      : '<div class="ct-empty">Пока никто не проходил. Стань первым!</div>';
    chalTimer();
  } catch (e) { $('chalTitle').textContent = 'Не удалось загрузить'; }
}
function chalTimer() {
  if (!CHL) return;
  const left = Math.max(0, CHL.challenge.endsAt - (Date.now() + CHL_OFF)) / 1000;
  const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60);
  $('chalTimer').textContent = left <= 0 ? 'обновляется…' : `сменится через ${d ? `${d} д ${h} ч` : h ? `${h} ч ${m} мин` : `${m} мин`}`;
  if (left <= 0) setTimeout(loadChallenge, 5000);
}
setInterval(chalTimer, 30000);

function drawSurvArt() {
  const c = $('survArt'); if (!c || !GFX.makeResourceSprites) return;
  const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
  const W = 180, H = 280, t = 0.7;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0d1a1a'); bg.addColorStop(0.45, '#16281c'); bg.addColorStop(1, '#22361f');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  GFX.drawGlow(g, 140, 30, 34, 'rgba(199,210,254,1)', 0.35); g.fillStyle = '#e0e7ff'; g.beginPath(); g.arc(140, 30, 9, 0, Math.PI * 2); g.fill();
  const cl = g.createRadialGradient(100, 180, 5, 100, 180, 110); cl.addColorStop(0, 'rgba(120,90,50,.55)'); cl.addColorStop(1, 'rgba(60,90,40,0)');
  g.fillStyle = cl; g.fillRect(0, 0, W, H);
  GFX.makeResourceSprites();
  [[40, 96, 2], [92, 84, 0], [158, 104, 3], [20, 150, 1], [168, 150, 1]].forEach(([x, y, v]) => GFX.drawResource(g, { kind: 'tree', x, y, v, gone: false }, t));
  GFX.drawResource(g, { kind: 'rock', x: 140, y: 160, v: 0, gone: false }, t);
  GFX.drawGlow(g, 100, 176, 56, 'rgba(255,140,40,1)', 0.45);
  GFX.drawFire(g, 100, 182, 0.6, 0.85);
  GFX.drawChest(g, { x: 54, y: 196, tier: 2, opened: false }, t); GFX.drawGlow(g, 54, 188, 18, 'rgba(253,224,71,1)', 0.3);
  GFX.drawBuild(g, { key: 'lantern', x: 150, y: 206, hp: 1, max: 1 }, t); GFX.drawGlow(g, 157, 170, 26, 'rgba(253,224,71,1)', 0.5);
  [36, 68, 100, 132].forEach(x => GFX.drawBuild(g, { key: 'wall', x, y: 238, hp: 1, max: 1 }, t));
  GFX.drawZombie(g, { key: 'walker', x: 150, y: 272, flip: true, moving: true, phase: 1.1, flash: 0 }, t);
  GFX.drawZombie(g, { key: 'brute', x: 62, y: 278, flip: false, moving: true, phase: 0.4, flash: 0 }, t);
}
$('changeHero').onclick = () => {
  pickKey = P.character;
  $('heroPick').innerHTML = CFG.characters.filter(c => c.playable).map(c =>
    `<button type="button" class="pick ${c.key === pickKey ? 'selected' : ''}" data-key="${c.key}"><img src="/img/face-${c.key}.png" alt=""><span>${c.name}</span></button>`).join('');
  showPickDesc(); $('heroModal').classList.add('show');
};
$('heroPick').addEventListener('click', e => {
  const b = e.target.closest('.pick'); if (!b) return;
  pickKey = b.dataset.key; document.querySelectorAll('#heroPick .pick').forEach(x => x.classList.toggle('selected', x === b)); showPickDesc();
});
function showPickDesc() { const c = CFG.characters.find(x => x.key === pickKey); $('heroPickDesc').innerHTML = `<b>${c.name} «${c.nickname}»</b> — ${c.role}. Бонус героя: ${c.hero_bonus}.`; }
$('heroCancel').onclick = () => $('heroModal').classList.remove('show');
$('heroSave').onclick = async () => {
  try { const d = await api('/api/profile/character', { character: pickKey }); P = d.profile; renderProfile(); renderSquad(); $('heroModal').classList.remove('show'); toast(`Теперь ты играешь за: ${P.char_name}`, 'ok'); }
  catch (e) { toast(e.message, 'error'); }
};

Settings.apply(); Settings.sync();
let musicOn = true;
try { musicOn = localStorage.getItem('koster-lobby-music') !== 'off'; } catch (e) {}
function syncMusicBtn() { $('musicLbl').textContent = musicOn ? 'Музыка вкл' : 'Музыка выкл'; $('musicBtn').style.opacity = musicOn ? 1 : 0.6; }
syncMusicBtn();
Sound.unlockOnGesture(() => { if (musicOn) Sound.music('menu'); Sound.startAmbience(); });
$('musicBtn').onclick = () => {
  musicOn = !musicOn; try { localStorage.setItem('koster-lobby-music', musicOn ? 'on' : 'off'); } catch (e) {}
  Sound.music(musicOn ? 'menu' : null); syncMusicBtn();
};
$('settingsBtn').onclick = () => Settings.open();
addEventListener('keydown', e => { if (e.code === 'Escape' && Settings.isOpen()) Settings.close(); });
document.addEventListener('click', e => { if (e.target.closest('.btn, .pick, button')) Sound.play('click'); });
document.addEventListener('mouseover', e => { const b = e.target.closest('.btn-gold, .rcard, .perk .btn'); if (b && b !== window.__lastHover) { window.__lastHover = b; Sound.play('hover'); } });
