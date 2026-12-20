hydrateIcons();
startEmbers(document.getElementById('embers'));

let CHARS = [], selected = 'kirill';
const SKILL_ICON = { kirill: 'smoke', deni: 'strike', andrey: 'pan', maksim: 'turret', pes: 'paw' };

api('/api/me').then(() => location.replace('/game')).catch(() => {});

api('/api/stats').then(s => { countUp('st-players', s.players); countUp('st-kills', s.kills); countUp('st-wave', s.bestWave); }).catch(() => {});
function countUp(id, to) {
  const el = document.getElementById(id), start = performance.now();
  (function step(t) {
    const k = Math.min(1, (t - start) / 1200);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ru');
    if (k < 1) requestAnimationFrame(step);
  })(start);
}

api('/api/config').then(cfg => {
  CHARS = cfg.characters;
  const playable = CHARS.filter(c => c.playable);
  document.getElementById('pickGrid').innerHTML = playable.map(c =>
    `<button type="button" class="pick ${c.key === selected ? 'selected' : ''}" data-key="${c.key}">
       <img src="/img/face-${c.key}.png" alt="${c.name}"><span>${c.name}</span></button>`).join('');
  showPick(selected);
  document.getElementById('roster').innerHTML = CHARS.map(c => `
    <div class="rcard">
      <div class="art"><img src="/img/portrait-${c.key}.png" alt="${c.name}"></div>
      <div class="body">
        <div class="rname">${c.name}</div><div class="rnick">«${c.nickname}»</div>
        <div class="rrole">${c.role}</div>
        <div class="rskill">${icon(SKILL_ICON[c.key], 16)}<span>${c.helper_skill}</span></div>
        <div class="rprice">${icon('coin', 16)} ${c.price} <span class="muted" style="font-family:var(--font);font-size:12px">наём в бою</span></div>
      </div>
    </div>`).join('');
  const boss = cfg.enemies.find(e => e.is_boss);
  if (boss) document.getElementById('bossStats').innerHTML =
    `<span>${icon('heart', 18)} ${boss.hp}+</span><span>${icon('sword', 18)} ${boss.damage}</span><span>${icon('coin', 18)} ${boss.coins}</span>`;
}).catch(() => {});

document.getElementById('pickGrid').addEventListener('click', e => {
  const b = e.target.closest('.pick'); if (!b) return;
  selected = b.dataset.key;
  document.querySelectorAll('.pick').forEach(p => p.classList.toggle('selected', p === b));
  showPick(selected);
});
function showPick(key) {
  const c = CHARS.find(x => x.key === key); if (!c) return;
  document.getElementById('pickDesc').innerHTML = `<b>${c.name} «${c.nickname}»</b> — ${c.role}. Бонус героя: ${c.hero_bonus}.`;
}

const tabs = document.getElementById('tabs');
tabs.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
function switchTab(name) {
  tabs.dataset.active = name;
  tabs.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.getElementById('loginForm').classList.toggle('active', name === 'login');
  document.getElementById('registerForm').classList.toggle('active', name === 'register');
}

document.querySelectorAll('.toggle-pass').forEach(b => b.addEventListener('click', () => {
  const inp = b.parentElement.querySelector('input');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  b.style.color = inp.type === 'text' ? 'var(--gold)' : '';
}));

document.querySelector('#registerForm [name=password]').addEventListener('input', e => {
  const v = e.target.value; let s = 0;
  if (v.length >= 6) s++; if (v.length >= 10) s++; if (/[A-ZА-Я]/.test(v) && /[a-zа-я]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^\w]/.test(v)) s++;
  const bar = document.getElementById('strengthBar');
  bar.style.width = (v ? Math.max(15, s * 20) : 0) + '%';
  bar.style.background = ['#ef4444', '#ef4444', '#f59e0b', '#eab308', '#4ade80', '#22c55e'][s];
});

async function submitForm(form, url, payload, onOk) {
  const btn = form.querySelector('button[type=submit]'), errBox = form.querySelector('.form-error'), label = btn.innerHTML;
  errBox.textContent = ''; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
  try { onOk(await api(url, payload)); }
  catch (e) {
    errBox.textContent = e.message; Sound.play('buyFail');
    const card = document.getElementById('auth'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    btn.disabled = false; btn.innerHTML = label;
  }
}
document.getElementById('loginForm').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  submitForm(e.target, '/api/login', { username: f.get('username'), password: f.get('password') }, d => celebrate(d.profile, false));
});
document.getElementById('registerForm').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  submitForm(e.target, '/api/register', { username: f.get('username'), password: f.get('password'), character: selected }, d => celebrate(d.profile, true));
});

function celebrate(p, isNew) {
  document.getElementById('sealImg').src = `/img/face-${p.character}.png`;
  document.getElementById('successTitle').textContent = isNew ? 'Отряд собран' : 'С возвращением';
  document.getElementById('successSub').textContent = isNew
    ? `${p.username} · играешь за ${p.char_name} «${p.char_nickname}»`
    : `${p.username} · рекорд: ${p.best_wave} волн`;
  document.getElementById('success').classList.add('show');
  try { const st = JSON.parse(localStorage.getItem('koster-settings') || '{}'); Sound.setVolume({ master: st.master ?? 0.8, sfx: st.sfx ?? 0.8, music: st.music ?? 0.55 }); } catch (e) {}
  Sound.play('success'); setTimeout(() => Sound.play('explode'), 1100);
  setTimeout(() => burst(document.getElementById('burst')), 1100);
  setTimeout(() => { document.body.style.transition = 'opacity .5s'; document.body.style.opacity = 0; }, 3500);
  setTimeout(() => location.href = '/game', 3950);
}
function burst(canvas) {
  const ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.width = innerWidth * dpr, h = canvas.height = innerHeight * dpr, cx = w / 2, cy = h / 2 - 90 * dpr;
  const ps = Array.from({ length: 170 }, () => {
    const a = Math.random() * Math.PI * 2, sp = (Math.random() * 9 + 2) * dpr;
    return { x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: Math.ceil(Math.random() * 3 + 1) * dpr, life: 1, decay: Math.random() * .012 + .008, c: Math.random() < .75 ? [255, 190, 80] : [196, 150, 255] };
  });
  (function loop() {
    ctx.clearRect(0, 0, w, h); let alive = 0;
    for (const p of ps) {
      if (p.life <= 0) continue; alive++;
      p.x += p.vx; p.y += p.vy; p.vx *= .965; p.vy = p.vy * .965 + .05 * dpr; p.life -= p.decay;
      ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${p.life})`; ctx.fillRect(p.x | 0, p.y | 0, p.s, p.s);
    }
    if (alive) requestAnimationFrame(loop);
  })();
}

document.addEventListener('click', e => { if (e.target.closest('.btn, .tab, .pick')) Sound.play('click'); });
