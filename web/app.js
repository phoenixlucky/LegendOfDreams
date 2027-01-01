(() => {
  const get = key => { try { return localStorage.getItem('mengshenlu:' + key); } catch { return null; } };
  const set = (key,value) => { try { localStorage.setItem('mengshenlu:' + key, String(value)); } catch {} };
  const reading = document.querySelector('[data-reading]');
  const resume = document.querySelector('[data-continue]');
  const siteMenu = document.querySelector('.site-menu');
  if (siteMenu) {
    const closeOutside = event => {
      if (!siteMenu.contains(event.target)) siteMenu.open = false;
    };
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    siteMenu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && siteMenu.open) {
        siteMenu.open = false;
        siteMenu.querySelector('summary').focus();
      }
    });
  }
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
  const gallery = document.querySelector('.archive[data-gallery-size]');
  if (gallery) {
    const buttons = [...gallery.querySelectorAll('[data-character-filter]')];
    const query = gallery.querySelector('#portrait-query');
    const reset = gallery.querySelector('.portrait-search button');
    const status = gallery.querySelector('.portrait-search [role="status"]');
    const key = 'mengshenlu:portraits';
    let category = '全部';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (buttons.some(b => b.dataset.characterFilter === saved?.category)) category = saved.category;
      if (typeof saved?.query === 'string') query.value = saved.query;
    } catch {}

    function filterPortraits() {
      const terms = query.value.trim().normalize('NFKC').toLowerCase().split(/\s+/);
      let total = 0;
      for (const button of buttons) {
        const active = category === button.dataset.characterFilter;
        button.classList.toggle('selected', active);
        button.setAttribute('aria-pressed', String(active));
      }
      for (const group of gallery.querySelectorAll('[data-character-group]')) {
        let count = 0;
        const included = category === '全部' || group.dataset.characterGroup === category;
        for (const entry of group.querySelectorAll('.portrait-entry')) {
          const label = [...entry.querySelectorAll('small,strong,.character-caption span')].map(n => n.textContent).join(' ').toLowerCase();
          entry.hidden = !included || !terms.every(term => label.includes(term));
          if (!entry.hidden) count++;
        }
        group.hidden = !count;
        group.querySelector('h2 span').textContent = count + ' 位';
        total += count;
      }
      reset.hidden = !query.value && category === '全部';
      status.textContent = total ? '共 ' + total + ' 位' : '无匹配';
      try { sessionStorage.setItem(key, JSON.stringify({category, query:query.value})); } catch {}
    }
    function clearPortraits() {
      category = '全部';
      query.value = '';
      filterPortraits();
    }
    reset.onclick = () => { clearPortraits(); query.focus(); };
    query.addEventListener('input', filterPortraits);
    for (const button of buttons) button.onclick = () => {
      category = button.dataset.characterFilter;
      filterPortraits();
    };
    filterPortraits();
    // 从其他入口打开小传时，旧筛选可能隐藏返回目标。
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('.portrait-entry[hidden]')) clearPortraits();
  }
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

  for (const link of document.querySelectorAll('.view-art,.portrait-zoom,.scene-thumb')) {
    if (!window.HTMLDialogElement) break;
    const portrait = link.matches('.portrait-zoom');
    const scene = link.matches('.scene-thumb');
    const source = portrait ? link.parentElement.querySelector('img') : link.querySelector('img');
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
      if (portrait || scene) {
        const entries = [...document.querySelectorAll(portrait
          ? '.portrait-entry:not([hidden]) .portrait-zoom'
          : '.scene-card:not([hidden]) .scene-thumb')];
        let index = entries.indexOf(link);
        const title = document.createElement('a');
        title.className = 'art-title';
        viewer.querySelector('span').replaceWith(title);
        const nav = document.createElement('div');
        nav.className = 'art-controls art-nav';
        nav.innerHTML = '<button>上一幅</button><span aria-live="polite"></span><button>下一幅</button>';
        const [prev, next] = nav.querySelectorAll('button');
        const info = document.createElement('div');
        const strip = document.createElement('div');
        if (scene) {
          viewer.classList.add('scene-viewer');
          info.className = 'art-info';
          info.innerHTML = '<small></small><p></p>';
          strip.className = 'art-strip';
          if (entries.length > 1) entries.forEach((entry, i) => {
            const pick = document.createElement('button');
            pick.append(entry.querySelector('img').cloneNode());
            pick.onclick = () => show(i - index);
            strip.append(pick);
          });
          info.append(strip);
          viewer.append(info);
        }
        function show(offset) {
          if (index + offset < 0 || index + offset >= entries.length) return;
          if (stage.classList.contains('enlarged')) toggleZoom();
          index += offset;
          const current = entries[index];
          image.src = current.href;
          image.alt = current.parentElement.querySelector('img').alt;
          viewer.setAttribute('aria-label', image.alt);
          const detail = current.parentElement.querySelector(portrait ? '.character-card' : '.scene-caption');
          title.href = detail.href;
          title.textContent = detail.querySelector(portrait ? 'strong' : 'h3').textContent;
          if (scene) {
            info.querySelector('small').textContent = detail.querySelector('small').textContent;
            info.querySelector('p').textContent = detail.querySelector('p').textContent;
            [...strip.children].forEach((pick, i) => pick.setAttribute('aria-pressed', String(i === index)));
            requestAnimationFrame(() => {
              const active = strip.children[index];
              if (active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
            });
          }
          nav.querySelector('span').textContent = (index + 1) + ' / ' + entries.length;
          prev.disabled = index === 0;
          next.disabled = index === entries.length - 1;
        }
        prev.onclick = () => show(-1);
        next.onclick = () => show(1);
        // 只在适屏时接管单指横滑，放大后交给浏览器平移。
        let start;
        stage.onpointerdown = e => {
          start = e.pointerType === 'touch' && e.isPrimary && !stage.classList.contains('enlarged') ? e : null;
        };
        stage.onpointercancel = () => { start = null; };
        stage.onpointerup = e => {
          if (!start || start.pointerId !== e.pointerId) return;
          const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
          start = null;
          if (Math.abs(dx) >= 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
            show(dx < 0 ? 1 : -1);
          }
        };
        viewer.onkeydown = e => {
          if (stage.classList.contains('enlarged')) {
            if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
              e.preventDefault();
              stage.scrollBy({left: e.key === 'ArrowLeft' ? -80 : e.key === 'ArrowRight' ? 80 : 0,
                              top: e.key === 'ArrowUp' ? -80 : e.key === 'ArrowDown' ? 80 : 0});
            }
            return;
          }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            show(e.key === 'ArrowLeft' ? -1 : 1);
          }
        };
        if (entries.length > 1) viewer.append(nav);
        show(0);
      }
      close.onclick = () => viewer.close();
      stage.onclick = e => { if (e.target === stage) viewer.close(); };
      viewer.onclose = () => viewer.remove();
      document.body.append(viewer);
      viewer.showModal();
    });
  }
  const sceneFilters = [...document.querySelectorAll('[data-scene-filter]')];
  if (sceneFilters.length) {
    const key = 'mengshenlu:realm';
    let saved;
    try { saved = sessionStorage.getItem(key); } catch {}
    const target = document.getElementById(location.hash.slice(1))?.dataset.sceneRealm;
    if (target && saved && saved !== '全部') saved = target;
    for (const button of sceneFilters) button.onclick = () => selectRealm(button);
    selectRealm(sceneFilters.find(b => b.dataset.sceneFilter === saved) || sceneFilters[0]);
    function selectRealm(button) {
      try { sessionStorage.setItem(key, button.dataset.sceneFilter); } catch {}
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
    }
  }
})();
