/* Motion system: WAAPI + a tiny tween engine. Global speed multiplies every duration. */
(function () {
  const M = {};
  let speed = 1;
  M.instant = false;

  M.setSpeed = function (s) {
    speed = s;
    document.documentElement.style.setProperty('--speed', s);
    document.querySelectorAll('.anim-run').forEach(a => { try { a.playbackRate = s; } catch (e) {} });
  };
  M.speed = () => speed;
  M.scale = ms => ms / speed;

  /* easings: string form for WAAPI, function form for tweens */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    const sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
      return sy(Math.max(0, Math.min(1, t)));
    };
  }
  const defs = {
    std: [.4, 0, .2, 1], out: [0, 0, .2, 1], spring: [.34, 1.56, .64, 1],
    soft: [.25, .8, .25, 1], in: [.4, 0, 1, 1],
  };
  M.ease = {}; M.easeFn = { linear: t => t };
  for (const k in defs) { M.ease[k] = `cubic-bezier(${defs[k].join(',')})`; M.easeFn[k] = bezier(...defs[k]); }

  function endOf(kf, prop) { return Array.isArray(kf[prop]) ? kf[prop][kf[prop].length - 1] : kf[prop]; }
  function commit(el, kf) {
    for (const p in kf) {
      if (p === 'offset' || p === 'easing' || p === 'composite') continue;
      const v = endOf(kf, p);
      if (v == null) continue;
      try { el.style[p] = v; } catch (e) {}
    }
  }

  /* animate(el, [from, to], {duration, delay, easing}) */
  M.animate = function (el, keyframes, opts) {
    opts = opts || {};
    const last = Array.isArray(keyframes) ? keyframes[keyframes.length - 1] : keyframes;
    if (M.instant) { commit(el, last); if (opts.done) opts.done(); return null; }
    const d = (opts.duration == null ? 400 : opts.duration), delay = opts.delay || 0;
    const easing = Array.isArray(opts.easing) ? opts.easing : (opts.easing || M.ease.std);
    const a = el.animate(keyframes, { duration: d, delay, easing, fill: 'both' });
    a.playbackRate = speed;
    el.classList.add('anim-run');
    (el.__anims = el.__anims || []).push(a);
    a.onfinish = () => {
      try { a.commitStyles(); } catch (e) { commit(el, last); }
      a.cancel();
      el.__anims = (el.__anims || []).filter(x => x !== a);
      if (!el.__anims.length) el.classList.remove('anim-run');
      if (opts.done) opts.done();
    };
    return a;
  };

  M.cancelAll = function (root) {
    root.querySelectorAll('.anim-run').forEach(el => {
      (el.__anims || []).forEach(a => { try { a.cancel(); } catch (e) {} });
      el.__anims = []; el.classList.remove('anim-run');
    });
  };

  /* fade up in */
  M.in = function (el, o) {
    o = o || {};
    const dy = o.dy == null ? 24 : o.dy, sc = o.from == null ? 0.96 : o.from;
    const base = o.base || '';
    return M.animate(el, [
      { opacity: 0, transform: `translateY(${dy}px) scale(${sc}) ${base}` },
      { opacity: 1, transform: `translateY(0) scale(1) ${base}` },
    ], { duration: o.duration || 450, delay: o.delay || 0, easing: o.spring ? M.ease.spring : M.ease.std, done: o.done });
  };

  /* sticker pop */
  M.pop = function (el, o) {
    o = o || {};
    const base = o.base || '';
    return M.animate(el, [
      { opacity: 0, transform: `scale(.4) ${base}` },
      { opacity: 1, transform: `scale(1.08) ${base}`, offset: .7 },
      { opacity: 1, transform: `scale(1) ${base}` },
    ], { duration: o.duration || 500, delay: o.delay || 0, easing: M.ease.spring, done: o.done });
  };

  /* 卡片按压微倾：按哪边哪边沉，最多 8°，松手 400ms 弹回 */
  M.tilt = function (el, max) {
    const m = max == null ? 8 : max;
    let on = false;
    el.addEventListener('pointermove', ev => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (ev.clientX - r.left) / r.width - .5;
      const dy = (ev.clientY - r.top) / r.height - .5;
      on = true;
      el.style.transition = 'transform .12s linear';
      el.style.transform = 'perspective(900px) rotateX(' + (-dy * m).toFixed(2) + 'deg) rotateY(' + (dx * m).toFixed(2) + 'deg) scale(.97)';
    });
    el.addEventListener('pointerleave', () => {
      if (!on) return;
      on = false;
      el.style.transition = 'transform .4s ' + M.ease.spring;
      el.style.transform = '';
      setTimeout(() => { el.style.transition = ''; }, 430);
    });
  };

  /* line drawing */
  M.draw = function (el, o) {
    o = o || {};
    const L = el.getTotalLength();
    el.style.strokeDasharray = L;
    return M.animate(el, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
      { duration: o.duration || 900, delay: o.delay || 0, easing: M.ease.std, done: o.done });
  };

  /* rAF tween, virtual time honours speed changes */
  M.tween = function (duration, easeName, onU, onDone, delay) {
    if (M.instant) { onU(1); if (onDone) onDone(); return () => {}; }
    const fn = M.easeFn[easeName] || M.easeFn.std;
    delay = delay || 0;
    let v = 0, last = performance.now(), raf, alive = true;
    const tick = now => {
      if (!alive) return;
      v += (now - last) * speed; last = now;
      const t = Math.min(1, Math.max(0, (v - delay) / duration));
      onU(fn(t));
      if (t < 1) raf = requestAnimationFrame(tick); else if (onDone) onDone();
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  };

  M.wait = ms => new Promise(res => { if (M.instant) res(); else setTimeout(res, ms / speed); });

  /* number roll */
  M.count = function (el, to, o) {
    o = o || {};
    const from = o.from || 0, fmt = o.fmt || (v => String(Math.round(v)));
    return M.tween(o.duration || 900, 'out', t => { el.textContent = fmt(from + (to - from) * t); }, o.done, o.delay || 0);
  };

  M.stagger = (els, gap, fn) => els.forEach((el, i) => fn(el, i * gap));
  M.withInstant = fn => { const prev = M.instant; M.instant = true; try { fn(); } finally { M.instant = prev; } };

  /* DOM builders */
  M.h = function (tag, props) {
    const el = document.createElement(tag);
    setProps(el, props, false);
    appendKids(el, arguments, 2);
    return el;
  };
  M.s = function (tag, props) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    setProps(el, props, true);
    appendKids(el, arguments, 2);
    return el;
  };
  function setProps(el, props, svg) {
    if (!props) return;
    for (const k in props) {
      const v = props[k];
      if (v == null) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && !svg) el.style.cssText = v;
      else if (k === 'style' && svg) el.setAttribute('style', v);
      else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else el.setAttribute(k, v);
    }
  }
  function appendKids(el, args, from) {
    for (let i = from; i < args.length; i++) appendOne(el, args[i]);
  }
  function appendOne(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(x => appendOne(el, x)); return; }
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }

  /* tab capsule: slides like a drop of water to the active tab */
  M.capsule = function (container, idx, animated) {
    const tabs = [...container.children].filter(c => c.classList.contains('tab'));
    tabs.forEach((t, i) => t.classList.toggle('on', i === idx));
    const t = tabs[idx]; if (!t) return;
    let pill = container.querySelector('.pill');
    if (!pill) { pill = M.h('div', { class: 'pill' }); container.prepend(pill); }
    const cr = container.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const x = tr.left - cr.left, w = tr.width, y = tr.top - cr.top;
    /* 视图还藏着的时候量不到宽度，隔一帧再量，别把胶囊定格成 0 宽（那就是"点了变白"的元凶） */
    if (!w) {
      const tries = container.__capTry || 0;
      if (tries < 4) {
        container.__capTry = tries + 1;
        requestAnimationFrame(() => M.capsule(container, idx, animated));
      }
      return;
    }
    container.__capTry = 0;
    if (container.classList.contains('tabs')) { pill.style.top = y + 'px'; pill.style.height = tr.height + 'px'; }
    const prevX = pill.dataset.x, prevW = pill.dataset.w;
    pill.dataset.x = x; pill.dataset.w = w;
    if (!animated || M.instant || prevX == null || prevX === String(x)) {
      M.withInstant(() => M.animate(pill, [{ transform: `translateX(${x}px) scaleX(1)`, width: w + 'px' }, { transform: `translateX(${x}px) scaleX(1)`, width: w + 'px' }], { duration: 1 }));
      return;
    }
    const fx = parseFloat(prevX), fw = parseFloat(prevW), W = Math.max(fw, w);
    pill.style.width = W + 'px';
    const mid = (fx + x) / 2;
    M.animate(pill, [
      { transform: `translateX(${fx}px) scaleX(${fw / W})` },
      { transform: `translateX(${mid}px) scaleX(1.22)`, offset: .55 },
      { transform: `translateX(${x}px) scaleX(${w / W})` },
    ], { duration: 420, easing: M.ease.spring });
  };

  window.M = M;
})();
