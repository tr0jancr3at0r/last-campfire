const Settings = (() => {
  const DEFAULTS = { master: 0.8, music: 0.55, sfx: 0.8, quality: 'high', shake: true, numbers: true, fps: false, aimLine: true };
  let s = { ...DEFAULTS };
  try { Object.assign(s, JSON.parse(localStorage.getItem('koster-settings') || '{}')); } catch (e) {}
  const listeners = [];
  let saveTimer;

  function apply() { if (typeof Sound !== 'undefined') Sound.setVolume({ master: s.master, music: s.music, sfx: s.sfx }); listeners.forEach(f => f(s)); }
  function set(k, v) {
    s[k] = v;
    try { localStorage.setItem('koster-settings', JSON.stringify(s)); } catch (e) {}
    apply();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => api('/api/settings', { settings: s }).catch(() => {}), 600);
  }
  async function sync() {
    try { const r = await api('/api/settings'); if (r.settings) { s = { ...DEFAULTS, ...r.settings }; try { localStorage.setItem('koster-settings', JSON.stringify(s)); } catch (e) {} apply(); } } catch (e) {}
  }

  function open() {
    let m = document.getElementById('settingsModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'settingsModal'; m.className = 'set-modal';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) close(); });
    }
    const slider = (k, label, ic) => `
      <label class="set-row"><span class="set-l">${icon(ic, 18)}${label}</span>
        <input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-k="${k}"><b data-v="${k}">${Math.round(s[k] * 100)}%</b></label>`;
    const toggle = (k, label, hint) => `
      <label class="set-row"><span class="set-l">${label}${hint ? `<small>${hint}</small>` : ''}</span>
        <span class="switch"><input type="checkbox" data-t="${k}" ${s[k] ? 'checked' : ''}><i></i></span></label>`;
    m.innerHTML = `<div class="set-box">
      <div class="set-head"><h3>Настройки</h3><button class="set-x" aria-label="Закрыть">✕</button></div>
      <div class="set-group">Звук</div>
      ${slider('master', 'Общая громкость', 'campfire')}
      ${slider('music', 'Музыка', 'star')}
      ${slider('sfx', 'Эффекты', 'bolt')}
      <div class="set-group">Графика</div>
      <div class="set-row"><span class="set-l">Качество<small>Низкое, если игра тормозит</small></span>
        <div class="seg">${[['low', 'Низкое'], ['medium', 'Среднее'], ['high', 'Высокое']].map(([v, l]) => `<button data-q="${v}" class="${s.quality === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      ${toggle('shake', 'Тряска экрана')}
      ${toggle('numbers', 'Цифры урона')}
      ${toggle('aimLine', 'Линия прицела', 'Показывает, куда полетит огненный шар')}
      ${toggle('fps', 'Показывать FPS')}
      <div class="set-foot">Сохраняется в аккаунте, на другом устройстве будет так же</div>
    </div>`;
    m.querySelector('.set-x').onclick = close;
    m.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => {
      set(r.dataset.k, r.value / 100); m.querySelector(`[data-v="${r.dataset.k}"]`).textContent = r.value + '%';
    }));
    m.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('change', () => Sound.play('click')));
    m.querySelectorAll('[data-t]').forEach(c => c.addEventListener('change', () => { set(c.dataset.t, c.checked); Sound.play('click'); }));
    m.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
      set('quality', b.dataset.q); m.querySelectorAll('[data-q]').forEach(x => x.classList.toggle('on', x === b)); Sound.play('click');
    }));
    requestAnimationFrame(() => m.classList.add('show'));
  }
  function close() { const m = document.getElementById('settingsModal'); if (m) m.classList.remove('show'); listeners.forEach(f => f(s, 'close')); }
  function onChange(f) { listeners.push(f); }
  return { get: () => s, set, open, close, sync, onChange, apply, isOpen: () => document.getElementById('settingsModal')?.classList.contains('show') };
})();
