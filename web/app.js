(() => {
  const get = key => { try { return localStorage.getItem('mengshenlu:' + key); } catch { return null; } };
  const set = (key,value) => { try { localStorage.setItem('mengshenlu:' + key, String(value)); } catch {} };
  const reading = document.querySelector('[data-reading]');
  const resume = document.querySelector('[data-continue]');
  function updateResume() {
    if (!resume) return;
    const last = Number(get('chapter'));
    const valid = Number.isInteger(last) && last >= 1 && last <= Number(resume.dataset.count);
    const number = valid ? last : 1;
    const anchor = get('position:' + number);
    const hash = /^read-[a-f0-9]{16}-\d+$/.test(anchor) ? '#' + anchor : '';
    resume.href = document.body.dataset.base + 'chapters/' + String(number).padStart(2,'0') + '.html' + hash;
    resume.title = '继续阅读第' + number + '章';
  }
  if (reading) set('chapter', reading.dataset.reading);
  updateResume();
  window.addEventListener('pageshow', updateResume);
  window.addEventListener('storage', updateResume);

  if (reading) {
    const paragraphs = [...reading.querySelectorAll('p[id^="read-"]')];
    const chapter = reading.dataset.reading;
    let timer;
    function savePosition() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      // 找到阅读区上缘的段落，长章也只需查询少数几个段落的位置。
      let lo = 0, hi = paragraphs.length;
      const edge = parseFloat(getComputedStyle(reading).fontSize) * 1.5 + 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (paragraphs[mid].getBoundingClientRect().top <= edge) lo = mid + 1;
        else hi = mid;
      }
      set('position:' + chapter, paragraphs[lo - 1]?.id ?? '');
      set('chapter', chapter);
      updateResume();
    }
    window.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(savePosition, 200);
    }, { passive: true });
    window.addEventListener('pagehide', savePosition);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) savePosition();
    });
  }
  const cards = [...document.querySelectorAll('[data-chapter]')];
  const search = document.querySelector('#search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  if (search) {
    const count = document.querySelector('#chapters .count');
    const total = count.textContent;
    const key = 'mengshenlu:directory';
    let volume = 'all';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (filters.some(b => b.dataset.filter === saved?.volume)) volume = saved.volume;
      if (typeof saved?.query === 'string') search.value = saved.query;
    } catch {}

    function filter() {
      const query = search.value.normalize('NFKC').trim().toLowerCase();
      const terms = query.split(/\s+/).map(term => {
        const number = term.match(/^第?(\d{1,2}|[一二三四五六七八九十]+)章?$/)?.[1];
        if (number) return data => data.numeral === number || Number(data.number) === Number(number);
        return data => data.search.toLowerCase().includes(term);
      });
      let visible = 0;
      for (const card of cards) {
        const show = (volume === 'all' || card.dataset.volume === volume) &&
          terms.every(matches => matches(card.dataset));
        card.hidden = !show;
        if (show) visible++;
      }
      for (const button of filters) {
        const selected = button.dataset.filter === volume;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      }
      count.textContent = query || volume !== 'all' ? '找到 ' + visible + ' 章' : total;
      document.querySelector('#empty').hidden = visible > 0;
      try { sessionStorage.setItem(key, JSON.stringify({ volume, query: search.value })); } catch {}
    }
    for (const button of filters) button.addEventListener('click', () => {
      volume = button.dataset.filter;
      filter();
    });
    document.querySelector('#reset-search').addEventListener('click', () => {
      volume = 'all';
      search.value = '';
      filter();
      search.focus();
    });
    search.addEventListener('input', filter);
    filter();
  }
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

  for (const link of document.querySelectorAll('.view-art')) {
    if (!window.HTMLDialogElement) break;
    const source = link.querySelector('img');
    link.setAttribute('aria-label', '查看大图 · ' + source.alt);
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const viewer = document.createElement('dialog');
      viewer.className = 'art-viewer';
      viewer.setAttribute('aria-label', source.alt);
      viewer.innerHTML = '<div class="art-controls"><span></span><button type="button" aria-pressed="false">放大</button><button type="button" autofocus>关闭</button></div><div class="art-stage"><img alt=""></div>';
      const [zoom, close] = viewer.querySelectorAll('button');
      const stage = viewer.querySelector('.art-stage');
      const image = viewer.querySelector('img');
      image.src = link.href;
      image.alt = source.alt;
      viewer.querySelector('span').textContent = source.alt;
      function toggleZoom() {
        const large = stage.classList.toggle('enlarged');
        zoom.textContent = large ? '适应屏幕' : '放大';
        zoom.setAttribute('aria-pressed', String(large));
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
        stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
      }
      zoom.onclick = image.onclick = toggleZoom;
      close.onclick = () => viewer.close();
      stage.onclick = e => { if (e.target === stage) viewer.close(); };
      viewer.onclose = () => viewer.remove();
      document.body.append(viewer);
      viewer.showModal();
    });
  }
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
