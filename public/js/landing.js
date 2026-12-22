hydratePix();
const el = id => document.getElementById(id);
const MANY = { walker: ['обычный', 'обычных', 'обычных'], runner: ['бегун', 'бегуна', 'бегунов'], bat: ['мышь', 'мыши', 'мышей'], spitter: ['плевун', 'плевуна', 'плевунов'], exploder: ['бомбер', 'бомбера', 'бомберов'], brute: ['громила', 'громилы', 'громил'], shielder: ['щитоносец', 'щитоносца', 'щитоносцев'] };
const canvasOf = id => el(id).querySelector('canvas');
let CHARS = [], FOES = [], scene;

(async function hero() {
  const spots = el('spots'), stoke = el('stoke');
  const line = el('heroDeck').querySelector('p'), about = line.innerHTML;
  let tag = null;
  scene = new Camp.Scene(canvasOf('heroScene'), { plan: Camp.plans.hero });
  scene.on('layout', s => {
    spots.innerHTML = '';
    for (const h of s.heroes) {
      const r = s.css(s.rects[h.key]), b = document.createElement('button'), c = CHARS.find(x => x.key === h.key);
      b.type = 'button'; b.className = 'spot'; b.dataset.key = h.key; b.setAttribute('aria-label', c ? c.name : h.key);
      Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      spots.append(b);
    }
    placeStoke(s);
  });
  function placeStoke(s) {
    const p = s.plan.pile, k = s.scale, w = stoke.offsetWidth, phone = s.H > s.W * .85;
    stoke.style.left = Math.max(14, Math.min(s.vw - w - 14, phone ? s.vw / 2 - w / 2 : s.vh < 330 ? 14 : p.x * k - w / 2)) + 'px';
    stoke.style.top = phone ? s.vh - 74 + 'px' : Math.min(s.vh - 84, p.y * k + 40) + 'px';
  }
  const show = key => {
    scene.hover = key; tag?.remove(); tag = null;
    const c = CHARS.find(x => x.key === key); if (!c) { line.innerHTML = about; return; }
    const r = scene.css(scene.rects[key]);
    tag = document.createElement('b'); tag.className = 'tag'; tag.textContent = c.name;
    tag.style.left = r.left + r.width / 2 + 'px'; tag.style.top = r.top - 9 + 'px';
    el('heroScene').append(tag);
    line.innerHTML = `<b>${c.name}.</b> ${WHO[key]}. ${c.playable ? c.hero_bonus + '.' : 'За него не поиграть, зато можно нанять в бою.'}`;
  };
  spots.addEventListener('pointerover', e => { const b = e.target.closest('.spot'); if (b && e.pointerType === 'mouse') show(b.dataset.key); });
  spots.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') show(null); });
  spots.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(e.target.dataset.key); });
  spots.addEventListener('focusout', () => show(null));
  spots.addEventListener('click', e => {
    const b = e.target.closest('.spot'); if (!b) return;
    const c = CHARS.find(x => x.key === b.dataset.key);
    if (c && !c.playable) { Sound.play('bark'); return show(c.key); }
    show(null); Auth.open('register', b.dataset.key);
  });
  stoke.addEventListener('click', () => { scene.stoke(); Sound.play('chop'); });
  scene.on('stoke', () => Sound.play('fireCast'));
  setInterval(() => {
    const low = scene.t > 6 && scene.fuel < .72;
    if (low === stoke.classList.contains('low')) return;
    stoke.classList.toggle('low', low); stoke.querySelector('span').textContent = low ? 'Костёр гаснет, подбрось дров' : 'Подбросить дров'; placeStoke(scene);
  }, 700);
  try { await scene.start(); } catch (e) { document.body.classList.add('plain'); }
})();

Auth.onEnter((p, fresh) => {
  scrollTo({ top: 0, behavior: 'instant' });
  el('welcome').innerHTML = `<b>${fresh ? 'Место у костра твоё' : 'С возвращением'}, ${esc(p.username)}</b><span>${fresh ? `Играешь за ${GEN[p.character]}` : p.best_wave ? `Твой рекорд: ${waves(p.best_wave)}` : 'Костёр ещё горит'}</span>`;
  document.body.classList.add('entered'); scene.hover = p.character; scene.stoke(3);
  try { const st = JSON.parse(localStorage.getItem('koster-settings') || '{}'); Sound.setVolume({ master: st.master ?? .8, sfx: st.sfx ?? .8, music: st.music ?? .55 }); } catch (e) {}
  Sound.play('success');
  setTimeout(() => document.body.classList.add('leaving'), 2300);
  setTimeout(() => location.href = '/game', 2750);
});

{
  const video = el('trailerVideo'), play = el('playTrailer');
  const ready = on => { video.controls = !on; play.hidden = !on; };
  play.addEventListener('click', () => { ready(false); video.focus({ preventScroll: true }); video.play().catch(e => { if (e.name !== 'AbortError') { ready(true); toast('Трейлер не запустился. Обнови страницу и попробуй ещё раз', 'error'); } }); });
  video.addEventListener('ended', () => { video.load(); ready(true); });
  ready(true);
}

const onScroll = () => el('bar').classList.toggle('solid', scrollY > el('heroScene').offsetHeight - 80);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

function when(id, fn) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '500px' }); io.observe(el(id)); }
const wide = (need, w) => (vw, vh) => { const d = devicePixelRatio || 1, phone = vw < 760; return Math.max(phone ? 1 : Math.ceil(1.5 * d) / d, Math.min(vh / need, phone ? vw / w : 3)); };
const paint = r => r.style.setProperty('--fill', (r.value - r.min) / (r.max - r.min) * 100 + '%');

let march;
function setWave(n) {
  const mix = Camp.waveMix(n), total = mix.reduce((s, x) => s + x.n, 0), name = k => FOES.find(f => f.key === k)?.name || k, fresh = FOES.filter(f => f.from_wave === n);
  el('waveTitle').textContent = 'Волна ' + n; paint(el('wave')); el('wave').setAttribute('aria-valuetext', 'Волна ' + n);
  march?.setWave(n);
  if (!FOES.length) return;
  el('hordeSum').textContent = `${total} ${plural(total, 'заражённый', 'заражённых', 'заражённых')}`;
  el('hordeList').innerHTML = mix.map(x => `<li${x.boss ? ' class="boss"' : ''}>${x.boss ? 'босс ' + name(x.k) : `<b>${x.n}</b> ${plural(x.n, ...MANY[x.k])}`}</li>`).join('');
  el('hordeNew').innerHTML = fresh.length ? fresh.slice(0, 2).map(f => `<b>${f.name}.</b> ${f.description.replace(/^Босс \d+-й волны: /, '').replace(/^./, c => c.toUpperCase())}.`).join(' ') : 'Новых врагов нет, зато старых больше, и они крепче.';
}
el('waveTicks').innerHTML = Array.from({ length: 15 }, (_, i) => `<span>${(i + 1) % 5 ? (i ? '' : 1) : pix('skull', 1) + (i + 1)}</span>`).join('');
el('wave').addEventListener('input', e => setWave(+e.target.value));
when('defense', async () => {
  march = new Camp.Scene(canvasOf('marchScene'), { plan: Camp.plans.march, calm: true, seed: 8, fit: wide(292, 293) });
  march.wave = +el('wave').value; await march.start();
});

let surv;
function setHour(v) {
  const min = 14 * 60 + v / 100 * 720, h = Math.floor(min / 60) % 24, m = Math.floor(min % 60 / 10) * 10, x = v / 100;
  const t = x < .35 ? 1 - x * .5 : x < .62 ? .825 - (x - .35) / .27 * .5 : Math.max(0, .325 - (x - .62) / .22 * .325);
  el('hourTitle').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; paint(el('hour'));
  el('survScene').querySelector('.mode-head').classList.toggle('day', t > .42);
  el('hourText').textContent = t > .72 ? 'День. Рубишь лес, добываешь камень, ищешь сундуки в хижинах. Заражённых почти нет.' : t > .2 ? 'Темнеет. Самое время достроить стену и зажечь фонари: ночью будет не до того.' : 'Ночь. Заражённые идут на свет костра. Стены их задерживают, башни стреляют сами, а ты держишься до рассвета.';
  surv?.setTime(t);
}
el('hour').addEventListener('input', e => setHour(+e.target.value));
when('survival', async () => { surv = new Camp.Scene(canvasOf('survScene'), { plan: Camp.plans.survival, calm: true, seed: 12, time: 1, fit: wide(270, 234) }); await surv.start(); setHour(+el('hour').value); });

when('finale', async () => {
  const dawn = new Camp.Scene(canvasOf('dawnScene'), { plan: Camp.plans.dawn, calm: true, seed: 21, time: .12, need: [420, 200, 176, 226] }), box = el('dawnScene');
  await dawn.start();
  const rise = () => { const r = box.getBoundingClientRect(), k = (innerHeight - r.top) / (innerHeight * .35 + r.height * .8); dawn.setTime(.08 + Math.max(0, Math.min(1, k)) * .42); };
  addEventListener('scroll', rise, { passive: true }); rise();
});

function choose(key) {
  const c = CHARS.find(x => x.key === key);
  document.querySelectorAll('.face').forEach(f => { const on = f.dataset.key === key; f.setAttribute('aria-selected', on); });
  el('dossier').innerHTML = `
    <div><h3>${c.name}</h3><p class="role">${WHO[c.key]}</p></div>
    <dl>
      ${c.playable ? `<div><dt>Когда играешь за него</dt><dd>${c.hero_bonus}</dd></div>` : ''}
      <div><dt>В отряде, наём за ${c.price} монет</dt><dd>${c.helper_attack}</dd></div>
      <div><dt>Приём</dt><dd>${c.helper_skill}</dd></div>
    </dl>
    ${c.playable ? `<button class="btn fire" type="button" data-open="register" data-hero="${c.key}">Играть за ${GEN[c.key]}</button>` : ''}`;
}
el('lineup').addEventListener('click', e => { const f = e.target.closest('.face'); if (f) choose(f.dataset.key); });
api('/api/config').then(cfg => {
  CHARS = cfg.characters; FOES = cfg.enemies;
  const order = ['kirill', 'andrey', 'maksim', 'deni', 'pes']; CHARS.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  Auth.setChars(CHARS);
  el('lineup').innerHTML = CHARS.map(c => `<button class="face" type="button" role="tab" data-key="${c.key}" aria-label="${c.name}"><img src="/img/portrait-${c.key}.png" alt="" loading="lazy"><span>${c.name}</span></button>`).join('');
  choose('maksim'); setWave(+el('wave').value);
  document.querySelectorAll('.spot').forEach(b => { const c = CHARS.find(x => x.key === b.dataset.key); if (c) b.setAttribute('aria-label', c.name); });
}).catch(() => {});

function table(title, rule, rows, unit) {
  return `<section class="top"><h3>${title}</h3><p class="rule">${rule}</p>${rows.length ? `<ol>${rows.slice(0, 5).map((p, i) => `<li><i>${i + 1}</i><img src="/img/face-${p.character}.png" alt=""><span>${esc(p.username)}</span><b>${unit(p.score)}</b></li>`).join('')}</ol>` : '<p class="none">Пока пусто. Первым можешь стать ты.</p>'}</section>`;
}
Promise.all([api('/api/leaderboard?mode=defense'), api('/api/leaderboard?mode=survival'), api('/api/challenge'), api('/api/stats')]).then(([d, s, c, st]) => {
  el('tops').innerHTML = table('Оборона', 'Сколько волн выдержал лагерь за одну игру.', d.players, waves) + table('Выживание', 'Сколько ночей подряд пережил на большой карте.', s.players, nights) + table(esc(c.challenge.title), `Испытание этой недели. ${esc(c.challenge.descr)}`, c.top, waves);
  if (st.players) el('statLine').textContent = `В лагере ${num(st.players)} ${plural(st.players, 'игрок', 'игрока', 'игроков')}, вместе они уложили ${num(st.kills)} ${plural(st.kills, 'заражённого', 'заражённых', 'заражённых')}. Таблицы обновляются после каждой игры.`;
}).catch(() => { el('tops').innerHTML = '<p class="none">Рекорды не загрузились. Обнови страницу.</p>'; });
paint(el('wave')); setHour(0);
