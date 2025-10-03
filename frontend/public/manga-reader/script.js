// Minimal, dependency-free manga reader logic with localStorage persistence
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Helpers
  function makePages(baseDir, count, start = 1, ext = 'jpg') {
    // baseDir like '/chapters/gokurakugai/Chapitre 26'
    return Array.from({ length: count }, (_, i) => encodeURI(`${baseDir}/${start + i}.${ext}`));
  }

  // Demo data: replace with your own
  const demo = {
    series: 'Grand Blue',
    chapters: [
      {
        id: '84',
        number: 84,
        title: 'CLEAN chapitre 84',
        // Your repo has PSDs for this chapter; using placeholders instead
        pages: Array.from({ length: 8 }, (_, i) => `https://picsum.photos/1000/1400?random=${84}${i}`),
      },
      {
        id: '26',
        number: 26,
        title: 'Chapitre 26',
        // Uses your real images: frontend/public/chapters/gokurakugai/Chapitre 26/1.jpg ... 30.jpg
        pages: makePages('/chapters/gokurakugai/Chapitre 26', 30, 1, 'jpg'),
      },
    ],
  };

  // State
  let state = {
    series: demo.series,
    chapters: demo.chapters,
    currentChapterId: null,
  };

  // Storage keys
  const LS_LAST = 'mr:lastRead';
  const LS_FAV = 'mr:favorites';
  const LS_COM = 'mr:comments';

  // Load persisted
  const persistedLast = localStorage.getItem(LS_LAST);
  const persistedFav = localStorage.getItem(LS_FAV);
  const persistedComments = localStorage.getItem(LS_COM);

  let lastRead = persistedLast ? JSON.parse(persistedLast) : {}; // { [series]: chapterId }
  let favorites = persistedFav ? JSON.parse(persistedFav) : []; // [series]
  let comments = persistedComments ? JSON.parse(persistedComments) : {}; // { [series:chapter:pageIdx]: [ { text, ts } ] }

  // Elements
  const elSeriesTitle = '#seriesTitle' ? $('#seriesTitle') : null;
  const elChaptersList = $('#chaptersList');
  const elPages = $('#pagesContainer');
  const elIndicator = $('#chapterIndicator');

  const tplChapter = $('#chapterItemTpl');
  const tplPage = $('#pageTpl');

  // Init
  function init() {
    elSeriesTitle.textContent = state.series;
    renderChapters();

    // Load last read for this series if present, else the first chapter
    const defaultChapter = lastRead[state.series] || state.chapters[0].id;
    openChapter(defaultChapter);

    // Toolbar buttons
  $('#btnPrev')?.addEventListener('click', () => goSiblingChapter(-1));
  $('#btnNext')?.addEventListener('click', () => goSiblingChapter(1));
  $('#share')?.addEventListener('click', doShare);
  $('#download')?.addEventListener('click', doDownload);

    // Favorites actions
  $('#btnFavorite')?.addEventListener('click', toggleFavorite);
  $('#btnResume')?.addEventListener('click', openLastRead);
    updateFavButton();

    // Social copy
    $('#copy-link')?.addEventListener('click', () => copyToClipboard(location.href));
  }

  function renderChapters() {
    elChaptersList.innerHTML = '';
    state.chapters
      .slice()
      .sort((a, b) => b.number - a.number)
      .forEach((ch) => {
        const li = tplChapter.content.firstElementChild.cloneNode(true);
        const btn = li.querySelector('.chapter-btn');
        li.dataset.id = ch.id;
        li.querySelector('.number').textContent = ch.number;
        li.querySelector('.title').textContent = ch.title;
        btn.addEventListener('click', () => openChapter(ch.id));
        elChaptersList.appendChild(li);
      });
  }

  function openChapter(chapterId) {
    const chapter = state.chapters.find((c) => c.id === chapterId);
    if (!chapter) return;
    state.currentChapterId = chapterId;

    // Persist last read
    lastRead[state.series] = chapterId;
    localStorage.setItem(LS_LAST, JSON.stringify(lastRead));

    // Update indicator
  const orderDesc = state.chapters.slice().sort((a, b) => b.number - a.number);
  const pos = orderDesc.findIndex((c) => c.id === chapterId) + 1;
  elIndicator.textContent = `Chapitre ${chapter.number} • ${pos}/${orderDesc.length}`;

    // Mark active in list
  $$('#chaptersList .chapter-item').forEach((li) => li.classList.toggle('active', li.dataset.id === chapterId));

    // Render pages
    elPages.innerHTML = '';
    chapter.pages.forEach((src, i) => {
      const pageEl = tplPage.content.firstElementChild.cloneNode(true);
      const img = pageEl.querySelector('img');
      const list = pageEl.querySelector('.comments-list');
      const input = pageEl.querySelector('.comment-input');
      const send = pageEl.querySelector('.comment-send');

      img.src = src;
      img.alt = `Page ${i + 1}`;

      const key = commentKey(state.series, chapterId, i);
      renderComments(list, key);

      send.addEventListener('click', () => {
        const text = input.value.trim();
        if (!text) return;
        addComment(key, text);
        input.value = '';
        renderComments(list, key);
      });

      elPages.appendChild(pageEl);
    });

    // Scroll top on change
    window.scrollTo({ top: 0, behavior: 'smooth' });

    updateFavButton();
  }

  function goSiblingChapter(delta) {
    // Navigate in ascending order by chapter number
    const order = state.chapters.slice().sort((a, b) => a.number - b.number);
    const idx = order.findIndex((c) => c.id === state.currentChapterId);
    if (idx < 0) return;
    const target = order[idx + delta];
    if (target) openChapter(target.id);
  }

  function doShare() {
    const url = new URL(location.href);
    url.searchParams.set('series', encodeURIComponent(state.series));
    url.searchParams.set('chapter', state.currentChapterId);

    if (navigator.share) {
      navigator.share({ title: `${state.series} — Chapitre ${currentChapter()?.number}`, url: url.toString() }).catch(() => {});
    } else {
      copyToClipboard(url.toString());
      toast('Lien copié');
    }
  }

  function doDownload() {
    // Simple: open current page image in a new tab; in practice, you may zip pages server-side
    const first = $('#pages img');
    if (first) window.open(first.src, '_blank');
  }

  function toggleFavorite() {
    const i = favorites.indexOf(state.series);
    if (i >= 0) favorites.splice(i, 1); else favorites.push(state.series);
    localStorage.setItem(LS_FAV, JSON.stringify(favorites));
    updateFavButton();
  }

  function updateFavButton() {
    const btn = $('#fav-toggle');
    if (!btn) return;
    const isFav = favorites.includes(state.series);
    btn.textContent = isFav ? '★ Retirer des favoris' : '☆ Ajouter aux favoris';
  }

  function openLastRead() {
    const id = lastRead[state.series];
    if (id) openChapter(id);
  }

  function currentChapter() {
    return state.chapters.find((c) => c.id === state.currentChapterId);
  }

  // Comments helpers
  function commentKey(series, chapterId, pageIdx) {
    return `${series}:${chapterId}:${pageIdx}`;
  }

  function getComments(key) {
    return comments[key] || [];
  }

  function addComment(key, text) {
    const arr = comments[key] || [];
    arr.push({ text, ts: Date.now() });
    comments[key] = arr;
    localStorage.setItem(LS_COM, JSON.stringify(comments));
  }

  function renderComments(listEl, key) {
    listEl.innerHTML = '';
    const arr = getComments(key);
    if (!arr.length) return;
    arr.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'comment';
      const date = new Date(c.ts).toLocaleString();
      item.innerHTML = `<div class="meta">Anonyme • ${date}</div><div class="text"></div>`;
      item.querySelector('.text').textContent = c.text;
      listEl.appendChild(item);
    });
  }

  function copyToClipboard(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  // Tiny toast
  let toastTimeout;
  function toast(msg) {
    let t = $('#_toast');
    if (!t) {
      t = document.createElement('div');
      t.id = '_toast';
      Object.assign(t.style, {
        position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
        background: '#0b2235', color: '#fff', border: '1px solid #1f2a36',
        padding: '10px 14px', borderRadius: '10px', zIndex: 9999,
      });
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { t.style.opacity = '0'; }, 1400);
  }

  // Deep-link support ?series=&chapter=
  function readUrl() {
    const url = new URL(location.href);
    const series = url.searchParams.get('series');
    const chapter = url.searchParams.get('chapter');
    if (series) state.series = decodeURIComponent(series);
    if (chapter) state.currentChapterId = chapter;
  }

  // Boot
  readUrl();
  init();
})();
