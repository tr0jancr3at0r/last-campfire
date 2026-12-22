async function api(url, body) {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Ошибка сети'), { status: res.status });
  return data;
}

function toast(text, type = '') {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = text;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3100);
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
const waves = n => `${n} ${plural(n, 'волна', 'волны', 'волн')}`;
const nights = n => `${n} ${plural(n, 'ночь', 'ночи', 'ночей')}`;
const WHO = { kirill: 'Курящий. Разведчик и стрелок', andrey: 'Горничная. Медик и повар', maksim: 'Техник и инженер', deni: 'Оператор. Связист и маг', pes: 'Компаньон' };
const GEN = { kirill: 'Кирилла', andrey: 'Андрея', maksim: 'Максима', deni: 'Дени' };
const num = n => Number(n).toLocaleString('ru');

document.addEventListener('keydown', e => {
  const tab = e.target.closest?.('[role=tablist] [role=tab]'), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!tab || !d) return;
  const all = [...tab.closest('[role=tablist]').querySelectorAll('[role=tab]')], next = all[(all.indexOf(tab) + d + all.length) % all.length];
  e.preventDefault(); next.focus(); next.click();
});

let deferredInstall = null;
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  document.querySelectorAll('[data-install]').forEach(b => b.hidden = false);
});
addEventListener('appinstalled', () => {
  toast('Приложение установлено! Ищи «Последний костёр» на рабочем столе', 'ok');
  document.querySelectorAll('[data-install]').forEach(b => b.hidden = true);
});
async function installApp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
  } else if (matchMedia('(display-mode: standalone)').matches) {
    toast('Ты уже в приложении');
  } else {
    toast('Открой сайт в Chrome или Edge и нажми значок установки в адресной строке');
  }
}
