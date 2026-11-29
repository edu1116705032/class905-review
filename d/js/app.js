/* App shell: navigation, presenter controls, language / style / speed, timer, notes. */
(function () {
  const C = window.CORE;
  const stage = document.getElementById('stage');
  const nav = document.getElementById('nav');
  const bar = document.getElementById('bar');
  const clockEl = document.getElementById('clock');
  const counterEl = document.getElementById('counter');
  const progressEl = document.getElementById('progress');
  const notesEl = document.getElementById('notes');
  const notesBody = document.getElementById('notes-body');
  const notesTitle = document.getElementById('notes-title');
  const toastEl = document.getElementById('toast');

  const STEPS = window.STEPS, ORDER = window.SCENE_ORDER, START = window.SCENE_START;
  const state = { step: 0, lang: 'zh', theme: 'keynote', speed: 1, notes: false };
  let cur = null, curF = -1, A = null, t0 = null, timer = null, toastTimer = null;

  /* ---------- settings ---------- */
  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem('wb5.settings') || '{}');
      Object.assign(state, { lang: s.lang || 'zh', theme: s.theme || 'keynote', speed: s.speed || 1 });
    } catch (e) {}
  }
  function saveSettings() {
    try { localStorage.setItem('wb5.settings', JSON.stringify({ lang: state.lang, theme: state.theme, speed: state.speed })); } catch (e) {}
  }

  /* ---------- chrome ---------- */
  function buildNav() {
    nav.innerHTML = '';
    ORDER.forEach((key, i) => {
      const b = M.h('button', { class: 'tab', type: 'button' }, C.t('nav.' + key));
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        const idx = STEPS.findIndex(s => s.s === key);
        if (idx >= 0) go(idx, { dir: idx > state.step ? 1 : -1 });
      });
      nav.append(b);
    });
    M.capsule(nav, 0, false);
  }
  function buildSelects() {
    const lang = document.getElementById('sel-lang');
    lang.innerHTML = '';
    C.LANGS.forEach(l => lang.append(M.h('option', { value: l.code }, (window.I18N[l.code] || {})['ui.self'] || l.code)));
    lang.value = state.lang;
    const theme = document.getElementById('sel-theme');
    theme.innerHTML = '';
    ['keynote', 'pop', 'ink'].forEach(k => theme.append(M.h('option', { value: k }, C.t('theme.' + k))));
    theme.value = state.theme;
    document.getElementById('sel-speed').value = String(state.speed);
  }
  function paintTexts() {
    document.querySelectorAll('[data-ui]').forEach(el => { el.textContent = C.t(el.dataset.ui); });
    document.title = C.t('ui.title');
    document.getElementById('brand').textContent = C.t('ui.brand');
    document.getElementById('btn-prev').title = C.t('ui.prev');
    document.getElementById('btn-next').title = C.t('ui.next');
    document.getElementById('btn-notes').textContent = C.t('ui.notes');
    document.getElementById('btn-full').textContent = C.t('ui.full');
    const sel = document.getElementById('sel-lang');
    [...sel.options].forEach(o => { o.textContent = (window.I18N[o.value] || {})['ui.self'] || o.value; });
    const th = document.getElementById('sel-theme');
    [...th.options].forEach(o => { o.textContent = C.t('theme.' + o.value); });
    document.documentElement.lang = C.tag();
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 1400);
  }

  /* ---------- navigation ---------- */
  function plannedMin(n) {
    const st = STEPS[n], i = ORDER.indexOf(st.s);
    const start = START[st.s], end = i + 1 < ORDER.length ? START[ORDER[i + 1]] : 40;
    const all = STEPS.filter(s => s.s === st.s), k = STEPS.slice(0, n + 1).filter(s => s.s === st.s).length;
    return start + (end - start) * (k / all.length);
  }
  function paintProgress() {
    counterEl.textContent = (state.step + 1) + ' / ' + STEPS.length;
    progressEl.style.width = ((state.step + 1) / STEPS.length * 100).toFixed(1) + '%';
    M.capsule(nav, ORDER.indexOf(STEPS[state.step].s), true);
    if (state.notes) paintNotes();
  }
  function paintNotes() {
    if (!state.notes) { notesEl.hidden = true; return; }
    notesEl.hidden = false;
    const st = STEPS[state.step];
    notesTitle.textContent = C.t('nav.' + st.s) + ' · ' + (state.step + 1);
    notesBody.textContent = st.n || '';
  }
  function swap(inst, animateOut) {
    const old = cur && cur.root;
    if (old && old !== inst.root) {
      if (animateOut) {
        old.style.pointerEvents = 'none';
        M.animate(old, [{ opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(.92)', filter: 'blur(8px)' }],
          { duration: 400, easing: M.ease.std, done: () => old.remove() });
      } else old.remove();
    }
    cur = inst;
  }
  function go(n, opts) {
    opts = opts || {};
    n = Math.max(0, Math.min(STEPS.length - 1, n));
    const step = STEPS[n], same = cur && cur.key === step.s;
    if (same && !opts.force) {
      if (step.f === curF && !opts.rebuild) { state.step = n; paintProgress(); return; }
      if (step.f > curF) {
        for (let f = curF + 1; f <= step.f; f++) ENGINE.step(cur, f, f === step.f);
      } else {
        ENGINE.exit(cur);
        const inst = ENGINE.mount(step.s, step.f, false);
        swap(inst, false);
      }
    } else {
      if (cur) ENGINE.exit(cur);
      const inst = ENGINE.mount(step.s, step.f, opts.dir !== -1);
      swap(inst, opts.dir !== -1 && !same);
    }
    curF = step.f; state.step = n;
    if (t0 === null && n > 0) t0 = Date.now();
    paintProgress();
  }
  function rerender() {
    if (!cur) return;
    ENGINE.exit(cur);
    const inst = ENGINE.mount(cur.key, curF, true);
    swap(inst, false);
  }

  /* ---------- timer ---------- */
  function tick() {
    if (t0 === null) { clockEl.innerHTML = '<b>00:00</b>'; return; }
    const el = (Date.now() - t0) / 1000, plan = plannedMin(state.step) * 60;
    const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    clockEl.innerHTML = '<b>' + fmt(el) + '</b> / ' + fmt(plan);
    clockEl.classList.toggle('behind', el > plan + 90);
    clockEl.classList.toggle('ahead', el < plan - 60);
  }

  /* ---------- init ---------- */
  function init() {
    loadSettings();
    A = window.ANALYSIS.compute(window.SITE_DATA);
    window.A = A;
    C.setLang(state.lang);
    ENGINE.init(A);
    document.documentElement.dataset.theme = state.theme;
    M.setSpeed(state.speed);
    paintTexts();
    buildNav();
    buildSelects();
    go(0, { dir: 1 });
    const jump = /^#(\d+)$/.exec(location.hash);
    if (jump) go(Math.min(STEPS.length, Math.max(1, +jump[1])) - 1, { dir: 1, force: true });
    paintProgress();
    tick();
    timer = setInterval(tick, 500);

    document.getElementById('sel-lang').addEventListener('change', ev => {
      state.lang = ev.target.value; C.setLang(state.lang); saveSettings();
      paintTexts(); buildNav(); rerender(); paintProgress();
    });
    document.getElementById('sel-theme').addEventListener('change', ev => {
      state.theme = ev.target.value; document.documentElement.dataset.theme = state.theme; saveSettings();
      paintTexts(); rerender();
    });
    document.getElementById('sel-speed').addEventListener('change', ev => {
      state.speed = parseFloat(ev.target.value); M.setSpeed(state.speed); saveSettings();
      toast('× ' + state.speed);
    });
    document.getElementById('btn-prev').addEventListener('click', ev => { ev.stopPropagation(); go(state.step - 1, { dir: -1 }); });
    document.getElementById('btn-next').addEventListener('click', ev => { ev.stopPropagation(); go(state.step + 1, { dir: 1 }); });
    document.getElementById('btn-notes').addEventListener('click', ev => { ev.stopPropagation(); state.notes = !state.notes; paintNotes(); });
    document.getElementById('btn-full').addEventListener('click', ev => {
      ev.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    });
    clockEl.addEventListener('click', () => { t0 = state.step > 0 ? Date.now() : null; tick(); toast(C.t('ui.plan') + ' 00:00'); });

    stage.addEventListener('click', ev => {
      if (ev.target.closest('[data-no-advance],button,input,select,label,a')) return;
      go(state.step + 1, { dir: 1 });
    });

    document.addEventListener('keydown', ev => {
      const k = ev.key;
      if (ev.target.matches('input,select,textarea')) {
        if (k === 'Escape') ev.target.blur();
        return;
      }
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { ev.preventDefault(); go(state.step + 1, { dir: 1 }); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { ev.preventDefault(); go(state.step - 1, { dir: -1 }); }
      else if (k === 'Home') { ev.preventDefault(); go(0, { dir: -1 }); }
      else if (k === 'End') { ev.preventDefault(); go(STEPS.length - 1, { dir: 1 }); }
      else if (k === 'n' || k === 'N') { state.notes = !state.notes; paintNotes(); }
      else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
      else if (k === 'l' || k === 'L') {
        const i = C.LANGS.findIndex(l => l.code === state.lang);
        const nx = C.LANGS[(i + 1) % C.LANGS.length];
        state.lang = nx.code; C.setLang(nx.code); saveSettings(); paintTexts(); buildNav(); rerender(); paintProgress();
        toast((window.I18N[nx.code] || {})['ui.self'] || nx.code);
      } else if (k === 't' || k === 'T') {
        const list = ['keynote', 'pop', 'ink'];
        state.theme = list[(list.indexOf(state.theme) + 1) % list.length];
        document.documentElement.dataset.theme = state.theme; saveSettings();
        document.getElementById('sel-theme').value = state.theme; paintTexts(); rerender();
        toast(C.t('theme.' + state.theme));
      } else if (k === 's' || k === 'S') {
        const list = [0.5, 1, 1.5, 2, 3];
        state.speed = list[(list.indexOf(state.speed) + 1) % list.length];
        M.setSpeed(state.speed); saveSettings(); document.getElementById('sel-speed').value = String(state.speed);
        toast('× ' + state.speed);
      }
    });

    window.addEventListener('resize', () => { if (cur) { M.capsule(nav, ORDER.indexOf(cur.key), false); const t = cur.root.querySelector('.tabs'); if (t) M.capsule(t, A.subjects.findIndex(x => x.key === (cur.ctx.st.subject || A.worst.key)), false); } });
  }

  window.APP = {
    rerender,
    go,
    get state() { return state; },
  };
  init();
})();
