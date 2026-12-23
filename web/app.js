(() => {
  const get = key => { try { return localStorage.getItem('mengshenlu:' + key); } catch { return null; } };
  const set = (key,value) => { try { localStorage.setItem('mengshenlu:' + key, String(value)); } catch {} };
  const reading = document.querySelector('[data-reading]');
  if (reading) set('chapter', reading.dataset.reading);
  const resume = document.querySelector('[data-continue]');
  const last = Number(get('chapter'));
  if (resume && Number.isInteger(last) && last >= 1 && last <= 99) {
    resume.href = document.body.dataset.base + 'chapters/' + String(last).padStart(2,'0') + '.html';
  }
  const cards = [...document.querySelectorAll('[data-chapter]')];
  const search = document.querySelector('#search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  let volume = 'all';
  function filter() {
    const query = (search?.value || '').trim().toLowerCase();
    let visible = 0;
    for (const card of cards) {
      const show = (volume === 'all' || card.dataset.volume === volume) && card.dataset.search.toLowerCase().includes(query);
      card.hidden = !show;
      if (show) visible++;
    }
    const empty = document.querySelector('#empty');
    if (empty) empty.hidden = visible > 0;
  }
  for (const button of filters) button.addEventListener('click', () => {
    volume = button.dataset.filter;
    for (const b of filters) { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); }
    filter();
  });
  search?.addEventListener('input', filter);
  const characterFilters = [...document.querySelectorAll('[data-character-filter]')];
  for (const button of characterFilters) button.addEventListener('click', () => {
    for (const b of characterFilters) {
      b.classList.toggle('selected',b === button);
      b.setAttribute('aria-pressed',String(b === button));
    }
    for (const group of document.querySelectorAll('[data-character-group]')) {
      group.hidden = button.dataset.characterFilter !== '全部' && group.dataset.characterGroup !== button.dataset.characterFilter;
    }
  });
  const gallery = document.querySelector('.archive[data-gallery-size]');
  const gallerySizeButtons = gallery ? [...gallery.querySelectorAll('button[data-gallery-size]')] : [];
  function applyGallerySize(mode, persist = false) {
    if (!['small','medium','large'].includes(mode)) return;
    gallery.dataset.gallerySize = mode;
    for (const button of gallerySizeButtons) {
      const selected = button.dataset.gallerySize === mode;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    if (persist) set('gallerySize', mode);
  }
  if (gallery) {
    applyGallerySize(get('gallerySize'));
    for (const button of gallerySizeButtons) button.addEventListener('click', () => applyGallerySize(button.dataset.gallerySize, true));
  }
  let size = Math.min(26, Math.max(16, Number(get('size')) || 19));
  const applySize = () => document.documentElement.style.setProperty('--reading-size', size + 'px');
  applySize();
  document.querySelector('#smaller')?.addEventListener('click', () => { size = Math.max(16,size-1); set('size',size); applySize(); });
  document.querySelector('#larger')?.addEventListener('click', () => { size = Math.min(26,size+1); set('size',size); applySize(); });
  const theme = document.querySelector('#theme');
  function applyTheme() {
    const night = get('night') === 'true';
    document.body.classList.toggle('night',night);
    if (theme) theme.textContent = night ? '日间' : '夜间';
  }
  applyTheme();
  theme?.addEventListener('click', () => { set('night',get('night') !== 'true'); applyTheme(); });

  const sceneFilters = [...document.querySelectorAll('[data-scene-filter]')];
  for (const button of sceneFilters) button.addEventListener('click', () => {
    for (const b of sceneFilters) {
      b.classList.toggle('selected', b === button);
      b.setAttribute('aria-pressed', String(b === button));
    }
    let count = 0;
    for (const card of document.querySelectorAll('[data-scene-realm]')) {
      const visible = button.dataset.sceneFilter === '全部' || card.dataset.sceneRealm === button.dataset.sceneFilter;
      card.hidden = !visible;
      if (visible) count++;
    }
    const label = document.querySelector('.scene-count');
    if (label) label.textContent = count + ' 处场景';
  });

})();
