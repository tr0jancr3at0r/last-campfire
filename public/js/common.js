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

function startEmbers(canvas, count = 70) {
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
  };
  resize(); addEventListener('resize', resize);
  const make = (initial) => ({
    x: Math.random() * w, y: initial ? Math.random() * h : h + 20,
    r: (Math.random() * 1.8 + 0.4) * dpr, vy: (Math.random() * 0.5 + 0.2) * dpr,
    vx: (Math.random() - 0.5) * 0.3 * dpr, life: Math.random() * Math.PI * 2,
    hue: Math.random() < 0.75 ? 35 + Math.random() * 15 : 270,
  });
  const ps = Array.from({ length: count }, () => make(true));
  (function loop() {
    ctx.clearRect(0, 0, w, h);
    for (const p of ps) {
      p.y -= p.vy; p.life += 0.02; p.x += p.vx + Math.sin(p.life) * 0.25 * dpr;
      if (p.y < -20) Object.assign(p, make(false));
      const a = 0.35 + Math.sin(p.life * 2) * 0.25;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `hsla(${p.hue}, 95%, 70%, ${a})`);
      g.addColorStop(1, `hsla(${p.hue}, 95%, 60%, 0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(loop);
  })();
}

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
