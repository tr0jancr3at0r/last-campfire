api('/api/me').then(() => location.replace('/game')).catch(() => {});

const Auth = (() => {
  const sheet = document.getElementById('auth'), page = document.getElementById('page'), bar = document.getElementById('bar');
  const forms = { login: document.getElementById('loginForm'), register: document.getElementById('registerForm') };
  const grid = document.getElementById('pickGrid'), desc = document.getElementById('pickDesc');
  let chars = [], hero = 'maksim', opener = null, leave = null;

  function tab(name) {
    sheet.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
    Object.entries(forms).forEach(([k, f]) => f.classList.toggle('active', k === name));
  }
  function open(name = 'register', key) {
    opener = document.activeElement;
    if (key) pick(key);
    tab(name); sheet.inert = false; page.inert = bar.inert = true;
    sheet.classList.add('open'); document.body.classList.add('sheet-open', 'locked');
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => forms[name].querySelector('input').focus({ preventScroll: true }), 60);
    else sheet.scrollTop = 0;
  }
  function close() {
    if (!sheet.classList.contains('open')) return;
    sheet.classList.remove('open'); document.body.classList.remove('sheet-open', 'locked');
    sheet.inert = true; page.inert = bar.inert = false;
    opener?.focus?.({ preventScroll: true });
  }
  function pick(key) {
    const c = chars.find(x => x.key === key && x.playable);
    if (chars.length && !c) return;
    hero = key;
    grid.querySelectorAll('.pick').forEach(p => p.setAttribute('aria-pressed', p.dataset.key === hero));
    if (c) desc.innerHTML = `<b>${c.name}</b><br>${WHO[c.key]}. ${c.hero_bonus}.`;
  }
  function setChars(list) {
    chars = list;
    grid.innerHTML = list.filter(c => c.playable).map(c => `<button type="button" class="pick" data-key="${c.key}" aria-label="${c.name}"><img src="/img/face-${c.key}.png" alt="" width="96" height="96"></button>`).join('');
    pick(hero);
  }

  async function send(form, url, data, fresh) {
    const btn = form.querySelector('[type=submit]'), err = form.querySelector('.form-error');
    err.textContent = ''; btn.disabled = true; btn.classList.add('busy');
    try {
      const { profile } = await api(url, data);
      close(); leave ? leave(profile, fresh) : location.href = '/game';
    } catch (e) {
      err.textContent = e.message; Sound.play('buyFail');
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      btn.disabled = false; btn.classList.remove('busy');
    }
  }
  forms.login.addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    send(e.target, '/api/login', { username: f.get('username').trim(), password: f.get('password') }, false);
  });
  forms.register.addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    send(e.target, '/api/register', { username: f.get('username').trim(), password: f.get('password'), character: hero }, true);
  });
  forms.register.password.addEventListener('input', e => {
    const v = e.target.value;
    const score = (v.length >= 6) + (v.length >= 10) + (/[A-ZА-Я]/.test(v) && /[a-zа-я]/.test(v)) + /\d/.test(v) + /[^\wа-яё]/i.test(v);
    document.getElementById('strengthBar').dataset.s = v ? Math.max(1, score) : 0;
  });
  sheet.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'), p = e.target.closest('.pick'), eye = e.target.closest('.peek');
    if (t) tab(t.dataset.tab);
    if (p) pick(p.dataset.key);
    if (eye) { const i = eye.parentElement.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; eye.textContent = show ? 'Скрыть' : 'Показать'; }
  });
  sheet.addEventListener('keydown', e => {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    const list = [...sheet.querySelectorAll('button, input')].filter(x => x.offsetParent), first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.getElementById('sheetClose').addEventListener('click', close);
  document.getElementById('veil').addEventListener('click', close);
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open, b.dataset.hero); });
  document.addEventListener('click', e => { if (e.target.closest('.btn, .plank-tab, .pick, .face, .spot, .way')) Sound.play('click'); });
  tab('register');
  return { open, close, setChars, onEnter: f => leave = f };
})();
