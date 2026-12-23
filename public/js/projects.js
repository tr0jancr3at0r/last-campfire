const Projects = (() => {
  const host = location.hostname, home = host === 'localhost' || /^[\d.]+$|^\[/.test(host);
  const LIST = [{
    name: 'Четыре стены',
    about: 'Хоррор в браузере. Три часа ночи, ты сидишь в своей комнате, и с каждой мыслью стены становятся ближе.',
    note: 'На десять минут, лучше в наушниках. Внутри резкие звуки и мерцание света.',
    art: '/img/steny.jpg', dark: '/img/steny-dark.jpg',
    url: home ? 'https://github.com/tr0jancr3at0r/four-walls' : `https://steny.${host}`,
  }];
  let box;

  function build() {
    box = document.createElement('dialog');
    box.className = 'sheet projects'; box.setAttribute('aria-labelledby', 'projectsTitle');
    box.innerHTML = `
      <button class="sheet-x" type="button" aria-label="Закрыть">${pix('close')}</button>
      <h2 id="projectsTitle">Наши проекты</h2>
      ${LIST.map(p => `<article class="project">
        <a class="project-art" href="${p.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${p.art}" alt="" width="936" height="526"><img src="${p.dark}" alt="" width="936" height="526"></a>
        <h3>${p.name}</h3>
        <p>${p.about}</p>
        <p class="project-note">${p.note}</p>
        <a class="btn fire big wide" href="${p.url}" target="_blank" rel="noopener">${home ? 'Открыть на GitHub' : 'Открыть сайт'}</a>
      </article>`).join('')}`;
    document.body.append(box);
    box.querySelector('.sheet-x').addEventListener('click', close);
    box.addEventListener('click', e => { if (e.target === box && e.clientX < box.getBoundingClientRect().left) close(); });
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('close', () => { box.classList.remove('leave'); document.body.classList.remove('locked'); });
  }
  function open() {
    if (!box) build();
    if (box.open) return;
    box.classList.remove('leave'); box.showModal(); box.scrollTop = 0;
    document.body.classList.add('locked');
  }
  function close() {
    if (!box.open || box.classList.contains('leave')) return;
    box.classList.add('leave');
    setTimeout(() => box.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-projects]')) open(); });
  return { open, close };
})();
