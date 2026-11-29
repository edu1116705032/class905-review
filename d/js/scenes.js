/* Scene renderers + the step engine (fragments, view switching, rebuilds). */
(function () {
  const C = window.CORE;
  const SC = {};
  const STATE = {};
  let A = null, D = null;
  const S = () => window.STEP_STATE || {};   /* transient scene state (subject tab) */

  /* ---------- small builders ---------- */
  const L = (st, key, f, cls) => M.h('p', { class: 'line frag ' + (cls || ''), 'data-f': f }, C.rich(key, f, st));
  const KICK = (key, f) => M.h('p', { class: 'kicker frag', 'data-f': f }, C.t(key));
  const TITLE = (st, key, f, cls) => M.h('h1', { class: 'title frag ' + (cls || ''), 'data-f': f }, C.T(key, st));
  const SUB = (st, key, f) => M.h('p', { class: 'sub frag', 'data-f': f }, C.T(key, st));
  const V = (a, b) => { const v = M.h('div', { class: 'view hide', 'data-view': a }); if (b != null) v.dataset.until = b; return v; };
  const WRAP = (...k) => M.h('div', { class: 'wrap stmt' }, ...k);
  const VIEWS = (...k) => M.h('div', { class: 'views wrap' }, ...k);

  function counter(st, key, token, dec, f) {
    const s = C.T(key, st), tk = C.tokens(st), val = tk[token], idx = s.indexOf(val);
    const el = M.h('div', { class: 'counterwrap frag', 'data-f': f });
    el.append(M.h('span', { class: 'pre' }, idx >= 0 ? s.slice(0, idx) : ''),
      M.h('b', { class: 'big mono cnum' }, C.num(0, dec)),
      M.h('span', { class: 'post' }, idx >= 0 ? s.slice(idx + val.length) : ''));
    el.__to = tk.__raw[token]; el.__dec = dec;
    return el;
  }
  function runCounter(el, delay) {
    if (!el) return;
    const b = el.querySelector('.cnum');
    M.count(b, el.__to, { duration: 1100, delay: delay || 120, fmt: v => C.num(v, el.__dec) });
  }

  /* ---------- cover ---------- */
  SC.cover = {
    build(root, ctx) {
      const st = ctx.st;
      const hero = V(0, 1); hero.classList.add('hero');
      hero.append(KICK('s01.kicker', 0),
        M.h('h1', { class: 'cover-l frag', 'data-f': 0 }, C.T('s01.t1', st)),
        M.h('h1', { class: 'cover-l cover-l2 frag', 'data-f': 0 }, C.T('s01.t2', st)),
        M.h('h1', { class: 'cover-l cover-l3 frag', 'data-f': 0 }, C.T('s01.t3', st)),
        SUB(st, 's01.sub', 0));
      const tips = V(1);
      tips.append(WRAP(KICK('s02.l1', 1), L(st, 's02.l2', 1), L(st, 's02.l3', 1, 'small')));
      root.append(VIEWS(hero, tips));
    },
  };

  /* ---------- prologue ---------- */
  SC.prologue = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1); v0.append(WRAP(L(st, 's03.l1', 0, 'small'), L(st, 's03.l2', 0), L(st, 's03.l3', 0)));

      const v1 = V(1, 2);
      const t1 = M.h('div', { class: 'txt' }, L(st, 's04.l1', 1, 'small'), L(st, 's04.l2', 1), L(st, 's04.l3', 1, 'small'));
      ctx.deck = CH.deck(D.meta.rivalPages);
      v1.append(M.h('div', { class: 'duo' }, t1, ctx.deck.box));

      const v2 = V(2, 3); v2.append(WRAP(L(st, 's05.l1', 2), L(st, 's05.l2', 2)));
      const v3 = V(3); v3.append(WRAP(L(st, 's06.l1', 3), L(st, 's06.l2', 3), L(st, 's06.l3', 3)));
      root.append(VIEWS(v0, v1, v2, v3));
    },
    anims: { 1: (root, ctx) => ctx.deck.flip() },
  };

  /* ---------- chase ---------- */
  SC.chase = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1); v0.append(WRAP(KICK('s07.kicker', 0), TITLE(st, 's07.title', 0), SUB(st, 's07.sub', 0)));

      const chart = CH.trend();
      ctx.trend = chart;
      const txts = M.h('div', { class: 'txt' },
        (() => { const v = M.h('div', { class: 'view hide', 'data-view': 1 }); v.dataset.until = 2; v.append(L(st, 's08.l1', 1, 'small'), L(st, 's08.l2', 1)); return v; })(),
        (() => { const v = M.h('div', { class: 'view hide', 'data-view': 2 }); v.dataset.until = 3; v.append(L(st, 's09.l1', 2, 'small'), L(st, 's09.l2', 2)); return v; })(),
        (() => { const v = M.h('div', { class: 'view hide', 'data-view': 3 }); v.dataset.until = 4; v.append(L(st, 's10.l1', 3), L(st, 's10.l2', 3)); return v; })());
      const v1 = V(1, 4);
      v1.append(M.h('div', { class: 'duo' }, txts, chart.box));

      const v4 = V(4);
      const cards = M.h('div', { class: 'grid3' },
        ['s11.c1', 's11.c2', 's11.c3'].map(k => M.h('div', { class: 'card metric popin frag', 'data-f': 4 }, M.h('div', { class: 'v', style: 'font-size:1.35rem' }, C.t(k)))));
      v4.append(WRAP(L(st, 's11.l1', 4), cards, L(st, 's11.l2', 4, 'small')));
      root.append(VIEWS(v0, v1, v4));
    },
    anims: {
      1: (r, ctx) => ctx.trend.c5(),
      2: (r, ctx) => ctx.trend.c7(),
      3: (r, ctx) => ctx.trend.gap(),
    },
  };

  /* ---------- anatomy ---------- */
  SC.anatomy = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1); v0.append(WRAP(KICK('s12.kicker', 0), TITLE(st, 's12.title', 0), SUB(st, 's12.sub', 0)));

      /* 1–2 瀑布图：把总分差拆到每一科 */
      const wf = CH.waterfall(); ctx.wf = wf;
      const wfTxt = M.h('div', { class: 'txt' },
        (() => { const v = V(1, 2); v.append(L(st, 's13.l1', 1), L(st, 's13.l2', 1, 'small')); return v; })(),
        (() => { const v = V(2, 3); v.append(L(st, 's14.l1', 2), L(st, 's14.l2', 2, 'small')); return v; })());
      const v1 = V(1, 3);
      v1.append(M.h('div', { class: 'duo' }, wfTxt, wf.box));

      /* 3–4 雷达图：七科一张图，三条线比形状 */
      const rd = CH.radar(); ctx.radar = rd;
      const rdTxt = M.h('div', { class: 'txt' },
        (() => { const v = V(3, 4); v.append(L(st, 's15.l1', 3), L(st, 's15.l2', 3, 'small')); return v; })(),
        (() => { const v = V(4, 5); v.append(L(st, 's16.l1', 4), L(st, 's16.l2', 4)); return v; })());
      const v3 = V(3, 5);
      v3.append(M.h('div', { class: 'duo' }, rdTxt, rd.box));

      /* 5 分数档构成 */
      const stk = CH.stack(); ctx.stack = stk;
      const v5 = V(5, 6);
      v5.append(M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's17.l1', 5), L(st, 's17.l2', 5, 'small')), stk.box));

      /* 6 七科得分率折线 */
      const pf = CH.profile(); ctx.prof = pf;
      const v6 = V(6, 7);
      v6.append(M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's18.l1', 6), L(st, 's18.l2', 6, 'small')), pf.box));

      /* 7 弱点清单 */
      const list = M.h('div', { class: 'checklist' }, ['s21.i1', 's21.i2', 's21.i3', 's21.i4', 's21.i5'].map(k => M.h('div', { class: 'chk frag', 'data-f': 7 },
        M.s('svg', { class: 'ck', viewBox: '0 0 40 40' }, M.s('circle', { class: 'ckc', cx: 20, cy: 20, r: 17 }), M.s('path', { class: 'ckp', d: 'M11 21 L18 28 L29 13' })),
        M.h('span', { class: 'chkt' }, C.T(k, st)))));
      const v7 = V(7);
      v7.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's21.l1', 7), L(st, 's21.l2', 7, 'small')), list)));
      root.append(VIEWS(v0, v1, v3, v5, v6, v7));
      ctx.checks = list;
    },
    anims: {
      1: (r, ctx) => ctx.wf.grow(),
      2: (r, ctx) => ctx.wf.focus(),
      3: (r, ctx) => ctx.radar.draw(),
      4: (r, ctx) => ctx.radar.notes(),
      5: (r, ctx) => ctx.stack.grow(),
      6: (r, ctx) => ctx.prof.draw(),
      7: (r, ctx) => {
        r.querySelectorAll('.chk').forEach((el, i) => {
          const c = el.querySelector('.ckc'), p = el.querySelector('.ckp');
          c.style.opacity = '0'; p.style.opacity = '0';
          M.animate(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: i * 200 });
          M.draw(c, { duration: 400, delay: i * 200 });
          p.style.strokeDasharray = 30; p.style.strokeDashoffset = 30;
          M.animate(p, [{ opacity: 1 }, { opacity: 1 }], { duration: 1, delay: i * 200 + 240 });
          M.animate(p, [{ strokeDashoffset: 30 }, { strokeDashoffset: 0 }], { duration: 300, delay: i * 200 + 240 });
        });
      },
    },
  };

  /* ---------- everyone ---------- */
  SC.everyone = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1);
      v0.append(WRAP(KICK('s22.kicker', 0), TITLE(st, 's22.title', 0), L(st, 's22.l1', 0), L(st, 's22.l2', 0), L(st, 's22.l3', 0, 'small')));

      /* 1 交互：只追平一科，总分差变成多少 */
      if (!st.subject) st.subject = A.worst.key;
      const cap = M.h('p', { class: 'catchcap frag', 'data-f': 1 });
      const big = M.h('div', { class: 'catchbig frag', 'data-f': 1 });
      const note = M.h('p', { class: 'catchcap small frag', 'data-f': 1 });
      const btns = [];
      const cta = M.h('div', { class: 'tabs', 'data-no-advance': '' });
      const paint = (key, slide) => {
        const v = A.catchUp(key), win = v >= 0;
        cap.textContent = C.T('s23.cap', { subject: key });
        big.textContent = (win ? '+' : '−') + C.num(Math.abs(v), 2);
        big.className = 'catchbig frag on ' + (win ? 'win' : 'lose');
        note.textContent = C.t(win ? 's23.win' : 's23.lose');
        btns.forEach(b => b.classList.toggle('on', b.dataset.k === key));
        /* 胶囊要跟着走：只改 .on 会让选中项变成"白字压在浅色底上"，看不见 */
        M.capsule(cta, btns.findIndex(b => b.dataset.k === key), !!slide);
      };
      A.subjects.forEach(sb => {
        const b = M.h('button', { class: 'tab', type: 'button', dataset: { k: sb.key } }, C.t('subj.' + sb.key));
        b.addEventListener('click', ev => {
          ev.stopPropagation();
          if (sb.key === st.subject) return;
          st.subject = sb.key; paint(sb.key, true);
          M.pop(big, { duration: 420, base: '' });
        });
        btns.push(b); cta.append(b);
      });
      const v1 = V(1, 2);
      v1.append(M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's23.l1', 1), L(st, 's23.l2', 1, 'small'), cta),
        M.h('div', { class: 'catchbox' }, cap, big, note)));
      ctx.catchPaint = () => paint(st.subject, false);

      /* 2 七科都追平之后的总额 */
      const cb = CH.catchBars(); ctx.cb = cb;
      const v2 = V(2, 3);
      v2.append(M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's24.l1', 2), L(st, 's24.l2', 2, 'small')), cb.box));

      /* 3 一分值多少 */
      const v3 = V(3);
      v3.append(WRAP(L(st, 's25.l1', 3), counter(st, 's25.big', 'gain', 0, 3), L(st, 's25.l2', 3, 'small')));
      root.append(VIEWS(v0, v1, v2, v3));
    },
    anims: {
      /* 这一屏真正露出来之后再量一次胶囊：建场时视图还是 display:none，量出来是 0 宽 */
      1: (r, ctx) => { if (ctx.catchPaint) ctx.catchPaint(); },
      2: (r, ctx) => ctx.cb.grow(),
      3: (r, ctx) => runCounter(r.querySelector('.counterwrap[data-f="3"]'), 200),
    },
    mount(root, ctx) { if (ctx.catchPaint) ctx.catchPaint(); },
  };

  /* ---------- wind: 2026 广东中考考情 ---------- */
  SC.wind = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1);
      v0.append(WRAP(KICK('wind.kicker', 0), TITLE(st, 'wind.title', 0), SUB(st, 'wind.sub', 0)));

      /* 1 七科卷面：一科一行 */
      const tbl = M.h('div', { class: 'wtable' },
        M.h('div', { class: 'wrow whead' },
          M.h('span', {}, C.t('wind.th1')),
          M.h('span', {}, C.t('wind.th2')),
          M.h('span', {}, C.t('wind.th3'))));
      ['chinese', 'math', 'english', 'physics', 'chemistry', 'politics', 'history'].forEach((k, i) => {
        tbl.append(M.h('div', { class: 'wrow frag', 'data-f': 1 },
          M.h('span', { class: 'wname' }, C.t('subj.' + k)),
          M.h('span', { class: 'wnum' }, C.t('wind.p' + (i + 1))),
          M.h('span', { class: 'wchg' }, C.t('wind.r' + (i + 1)))));
      });
      const v1 = V(1, 2);
      v1.append(WRAP(L(st, 'wind.l1', 1), tbl));

      /* 2 数学：一张卷子的构成 */
      const bar = M.h('div', { class: 'mbar' },
        M.h('i', { class: 's1', style: 'width:25%' }, '30'),
        M.h('i', { class: 's2', style: 'width:12.5%' }, '15'),
        M.h('i', { class: 's3', style: 'width:62.5%' }, '75'));
      const leg = M.h('div', { class: 'mlegend' },
        M.h('span', {}, M.h('i', { class: 's1' }), C.t('wind.m1a')),
        M.h('span', {}, M.h('i', { class: 's2' }), C.t('wind.m1b')),
        M.h('span', {}, M.h('i', { class: 's3' }), C.t('wind.m1c')));
      const diff = M.h('div', {},
        M.h('div', { class: 'barlbl sec' }, C.t('wind.m1y')),
        M.h('div', { class: 'grid3 wdiff' }, [['60', 'wind.m1d'], ['35', 'wind.m1e'], ['25', 'wind.m1f']].map(x =>
          M.h('div', {}, M.h('div', { class: 'wv mono' }, M.h('span', { class: 'wvn' }, x[0]), M.h('span', { class: 'wunit' }, C.t('wind.unit'))), M.h('div', { class: 'wk' }, C.t(x[1]))))));
      const v2 = V(2, 3);
      v2.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 'wind.m1l1', 2), L(st, 'wind.m1l2', 2, 'small'),
          M.h('p', { class: 'wmini' }, C.t('wind.m1note'))),
        M.h('div', {}, M.h('div', { class: 'barlbl' }, C.t('wind.m1x')), bar, leg, diff))));

      /* 3 数学：三种题型三种拿分动作 */
      const act = M.h('div', { class: 'wlist' }, [1, 2, 3].map(i => M.h('div', { class: 'wl wl2 frag', 'data-f': 3 },
        M.h('b', {}, C.t('wind.t' + i + 'a')),
        M.h('span', {}, C.t('wind.t' + i + 'b')))));
      const v3 = V(3, 4);
      v3.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 'wind.t0l1', 3), L(st, 'wind.t0l2', 3, 'small'),
          M.h('p', { class: 'wmini' }, C.t('wind.t0note'))),
        act)));

      /* 4 英语：三个转向 */
      const et = M.h('div', { class: 'wtable' },
        M.h('div', { class: 'wrow whead w3col' },
          M.h('span', {}, C.t('wind.th4')),
          M.h('span', {}, C.t('wind.th5')),
          M.h('span', {}, C.t('wind.th6'))));
      [1, 2, 3].forEach(i => et.append(M.h('div', { class: 'wrow w3col frag', 'data-f': 4 },
        M.h('span', { class: 'wname' }, C.t('wind.e' + i + 'a')),
        M.h('span', { class: 'wnum' }, C.t('wind.e' + i + 'b')),
        M.h('span', { class: 'wchg' }, C.t('wind.e' + i + 'c')))));
      const v4 = V(4, 5);
      v4.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 'wind.e0l1', 4), L(st, 'wind.e0l2', 4, 'small'),
          M.h('p', { class: 'wmini' }, C.t('wind.e4note'))),
        et)));

      /* 5 语文：20 题怎么分 */
      const yw = M.h('div', { class: 'grid3' }, [1, 2, 3].map(i => M.h('div', { class: 'card wbox frag spring', 'data-f': 5 },
        M.h('b', {}, C.t('wind.y' + i + 'a')),
        M.h('p', { class: 'wcd' }, C.t('wind.y' + i + 'b')))));
      const v5 = V(5, 6);
      v5.append(M.h('div', { class: 'wrap' }, L(st, 'wind.y0l1', 5), yw, L(st, 'wind.y0l2', 5, 'small')));

      /* 6 物理 & 化学 */
      const lh = M.h('div', { class: 'grid2' },
        M.h('div', { class: 'card wbox frag', 'data-f': 6 },
          M.h('b', {}, C.t('wind.l1a')), M.h('p', { class: 'wcd' }, C.t('wind.l1b'))),
        M.h('div', { class: 'card wbox frag', 'data-f': 6 },
          M.h('b', {}, C.t('wind.l2a')), M.h('p', { class: 'wcd' }, C.t('wind.l2b'))));
      const v6 = V(6, 7);
      v6.append(M.h('div', { class: 'wrap' }, L(st, 'wind.l0l1', 6), lh, L(st, 'wind.l0l2', 6, 'small')));

      /* 7 道法 & 历史 */
      const dh = M.h('div', { class: 'grid2' },
        M.h('div', { class: 'card wbox frag', 'data-f': 7 },
          M.h('b', {}, C.t('wind.d1a')), M.h('p', { class: 'wcd' }, C.t('wind.d1b'))),
        M.h('div', { class: 'card wbox frag', 'data-f': 7 },
          M.h('b', {}, C.t('wind.d2a')), M.h('p', { class: 'wcd' }, C.t('wind.d2b'))));
      const v7 = V(7, 8);
      v7.append(M.h('div', { class: 'wrap' }, L(st, 'wind.d0l1', 7), dh, L(st, 'wind.d0l2', 7, 'small')));

      /* 8 三个共同转向 */
      const cards = M.h('div', { class: 'grid3 wcards' }, [1, 2, 3].map(i => M.h('div', { class: 'card metric frag spring', 'data-f': 8 },
        M.h('div', { class: 'wct' }, M.h('em', { class: 'wn' }, C.num(i) + ' · '), C.t('wind.c' + i + '.t')),
        M.h('div', { class: 'wcd' }, C.t('wind.c' + i + '.b')))));
      const v8 = V(8, 9);
      v8.append(WRAP(L(st, 'wind.l2', 8), cards));

      /* 9 三条主线 */
      const v9 = V(9);
      v9.append(WRAP(L(st, 'wind.l3', 9),
        M.h('div', { class: 'wlines' }, [1, 2, 3].map(i => M.h('div', { class: 'wline frag', 'data-f': 9 },
          M.h('b', {}, C.t('wind.m' + i + '.t')), M.h('span', {}, C.t('wind.m' + i + '.b'))))),
        L(st, 'wind.l4', 9, 'small')));
      root.querySelectorAll('.wbox, .wcards .card').forEach(el => M.tilt(el, 7));
      root.append(VIEWS(v0, v1, v2, v3, v4, v5, v6, v7, v8, v9));
    },
    anims: {
      1: (r) => r.querySelectorAll('.wtable .wrow:not(.whead)').forEach((row, i) => M.in(row, { delay: i * 30, dy: 10, spring: true })),
      2: (r) => {
        r.querySelectorAll('.mbar i').forEach((el, i) => {
          const w = el.style.width; el.style.width = '0';
          M.animate(el, [{ width: '0' }, { width: w }], { duration: 620, delay: 100 + i * 90, easing: M.ease.spring });
        });
        r.querySelectorAll('.mlegend span').forEach((s, i) => M.in(s, { delay: 360 + i * 30, dy: 8 }));
        r.querySelectorAll('.wdiff .wvn').forEach((el, i) => {
          const to = parseInt(el.textContent, 10) || 0;
          M.count(el, to, { duration: 820, delay: 520 + i * 90 });
        });
      },
      3: (r) => r.querySelectorAll('.wlist .wl').forEach((el, i) => M.in(el, { delay: i * 30, dy: 10, spring: true })),
      4: (r) => r.querySelectorAll('.wtable .wrow:not(.whead)').forEach((row, i) => M.in(row, { delay: i * 30, dy: 10, spring: true })),
      5: (r) => r.querySelectorAll('.wbox').forEach((c, i) => M.in(c, { delay: i * 90, dy: 16, spring: true })),
      6: (r) => r.querySelectorAll('.wbox').forEach((c, i) => M.in(c, { delay: i * 90, dy: 16, spring: true })),
      7: (r) => r.querySelectorAll('.wbox').forEach((c, i) => M.in(c, { delay: i * 90, dy: 16, spring: true })),
      8: (r) => r.querySelectorAll('.wcards .card').forEach((c, i) => M.in(c, { delay: i * 90, dy: 16, spring: true })),
      9: (r) => r.querySelectorAll('.wline').forEach((c, i) => M.in(c, { delay: i * 90, dy: 14, spring: true })),
    },
  };

  /* ---------- training ---------- */
  SC.training = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1); v0.append(WRAP(KICK('s26.kicker', 0), TITLE(st, 's26.title', 0), SUB(st, 's26.sub', 0)));

      const cards = M.h('div', { class: 'cards' }, [1, 2, 3, 4, 5].map(i => {
        const inner = M.h('div', { class: 'c3inner' },
          M.h('div', { class: 'face front' }, M.h('div', { class: 'cardnum mono' }, String(i).padStart(2, '0')), M.h('h3', {}, C.T('card.' + i + '.t', st)), M.h('p', { class: 'chint' }, C.t('ui.flip'))),
          M.h('div', { class: 'face back' }, M.h('p', {}, C.T('card.' + i + '.b', st)), M.h('p', { class: 'cowner' }, C.T('card.' + i + '.o', st))));
        const card = M.h('div', { class: 'card3d frag spring', 'data-f': 1, 'data-no-advance': '' }, inner);
        card.addEventListener('click', ev => { ev.stopPropagation(); inner.classList.toggle('flipped'); });
        return card;
      }));
      const v1 = V(1, 2);
      v1.append(M.h('div', { class: 'wrap' }, L(st, 's27.l1', 1, 'small'), cards));

      const head = M.h('div', { class: 'prow phead' }, M.h('span', {}, C.t('plan.h1')), M.h('span', {}, C.t('plan.h2')), M.h('span', {}, C.t('plan.h3')));
      const tbl = M.h('div', { class: 'ptable' }, head, [1, 2, 3, 4].map(r => M.h('div', { class: 'prow frag', 'data-f': 2 },
        M.h('span', {}, C.T('plan.r' + r + 'a', st)), M.h('span', {}, C.T('plan.r' + r + 'b', st)), M.h('span', { class: 'who' }, C.T('plan.r' + r + 'c', st)))));
      const v2 = V(2, 3);
      v2.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's28.l1', 2), L(st, 's28.l2', 2, 'small')), tbl)));

      const slots = [
        { k: 'wk.morning', days: [1, 0, 1, 0, 1, 0, 0], min: 20 },
        { k: 'wk.noon', days: [0, 1, 0, 1, 0, 0, 0], min: 15 },
        { k: 'wk.evening', days: [1, 1, 1, 1, 1, 1, 0], min: 10 },
      ];
      const grid = M.h('div', { class: 'wk frag', 'data-f': 3 });
      grid.append(M.h('div', { class: 'wkrow wkhead' }, M.h('span'), [1, 2, 3, 4, 5, 6, 7].map(d => M.h('span', {}, C.t('day.' + d)))));
      slots.forEach(sl => {
        const row = M.h('div', { class: 'wkrow' }, M.h('span', { class: 'wklabel' }, C.t(sl.k)));
        sl.days.forEach(d => {
          const cell = M.h('div', { class: 'wkcell' });
          if (d) cell.append(M.h('i', { class: 'blk tb-left' }, C.num(sl.min)));
          row.append(cell);
        });
        grid.append(row);
      });
      const wkTotal = M.h('p', { class: 'wktotal frag', 'data-f': 3 }, C.t('ui.weekMin') + ' · ' + C.num(D.meta.weekMinutes));
      const v3 = V(3, 4);
      v3.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's29.l1', 3), L(st, 's29.l2', 3, 'small')), M.h('div', {}, grid, wkTotal))));

      const loop = CH.loop(); ctx.loop = loop;
      const v4 = V(4, 5);
      loop.box.classList.add('narrow');
      v4.append(M.h('div', { class: 'wrap' }, L(st, 's30.l1', 4), loop.box, L(st, 's30.l2', 4, 'small')));

      const circ = CH.circuit(); ctx.circ = circ; circ.box.classList.add('narrow');
      const v5 = V(5, 6);
      v5.append(M.h('div', { class: 'wrap' }, M.h('div', { class: 'duo' },
        M.h('div', { class: 'txt' }, L(st, 's31.l1', 5), L(st, 's31.l2', 5, 'small')), circ.box)));

      const kpis = M.h('div', { class: 'grid3' }, [1, 2, 3].map(i => M.h('div', { class: 'card metric kpi frag spring', 'data-f': 6 },
        M.h('div', { class: 'v mono' }, (C.tokens(st))['k' + i]),
        M.h('div', { class: 'k' }, C.T('kpi.' + i, st)))));
      const v6 = V(6);
      v6.append(WRAP(L(st, 's32.l1', 6), kpis, L(st, 's32.l2', 6, 'small')));
      root.append(VIEWS(v0, v1, v2, v3, v4, v5, v6));
    },
    anims: {
      2: (r) => r.querySelectorAll('.ptable .prow:not(.phead)').forEach((row, i) => M.in(row, { delay: i * 120, dy: 14 })),
      3: (r) => r.querySelectorAll('.blk').forEach((b, i) => M.animate(b, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 420, delay: 200 + i * 45, easing: M.ease.spring })),
      4: (r, ctx) => ctx.loop.play(),
      5: (r, ctx) => ctx.circ.play(),
    },
  };

  /* ---------- goal ---------- */
  SC.goal = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1);
      const days = window.ANALYSIS.daysTo(D.meta.examDate);
      const big = M.h('div', { class: 'days frag', 'data-f': 0 },
        M.h('b', { class: 'mono cnum' }, '0'), M.h('span', { class: 'unit' }, C.t('s33.unit')));
      big.__to = days;
      v0.append(WRAP(KICK('s33.kicker', 0), TITLE(st, 's33.title', 0), L(st, 's33.l1', 0, 'small'), big, L(st, 's33.l2', 0, 'small')));
      ctx.big = big;

      const v1 = V(1);
      v1.append(WRAP(L(st, 's35.l1', 1), L(st, 's35.l2', 1, 'small')));
      root.append(VIEWS(v0, v1));
    },
    anims: {
      0: (r, ctx) => M.count(ctx.big.querySelector('.cnum'), ctx.big.__to, { duration: 1200, delay: 250, fmt: v => C.num(Math.round(v)) }),
    },
  };

  /* ---------- ending ---------- */
  SC.ending = {
    build(root, ctx) {
      const st = ctx.st;
      const v0 = V(0, 1);
      const word = M.h('div', { class: 'tword frag', 'data-f': 0 }, '');
      const langName = M.h('div', { class: 'tlang frag', 'data-f': 0 }, '');
      const chips = M.h('div', { class: 'lchips frag', 'data-f': 0 }, C.LANGS.map((l, i) => M.h('span', { class: 'lchip' + (i === 0 ? ' on' : '') }, (window.I18N[l.code] || {})['ui.self'] || l.code)));
      const carousel = M.h('div', { class: 'thanks' }, langName, word, chips);
      v0.append(M.h('div', { class: 'wrap endwrap' }, L(st, 's36.l1', 0), L(st, 's36.l2', 0, 'small'), carousel));
      ctx.carousel = { word, langName, chips, i: 0, timer: null };

      const v1 = V(1, 2);
      v1.append(WRAP(M.h('blockquote', { class: 'quote frag', 'data-f': 1 }, C.rich('s37.l1', 1, st))));
      const v2 = V(2);
      v2.append(WRAP(L(st, 's38.l1', 2), L(st, 's38.l2', 2, 'small'), M.h('p', { class: 'hint frag', 'data-f': 2 }, C.t('ui.hint'))));
      root.append(VIEWS(v0, v1, v2));
    },
    anims: {
      0: (r, ctx) => {
        const c = ctx.carousel;
        const show = () => {
          const langs = C.LANGS;
          const l = langs[c.i % langs.length];
          const word = window.I18N[l.code]['ui.thanks'] || '';
          c.word.textContent = word;
          c.langName.textContent = window.I18N[l.code]['ui.self'] || l.code;
          [...c.chips.children].forEach((ch, k) => ch.classList.toggle('on', k === c.i % langs.length));
          c.i++;
          M.animate(c.word, [{ opacity: 0, transform: 'rotateX(-70deg)' }, { opacity: 1, transform: 'rotateX(0deg)' }], { duration: 460, easing: M.ease.spring });
          c.timer = setTimeout(show, 1600 / M.speed());
        };
        show();
      },
    },
    exit(root, ctx) { if (ctx.carousel && ctx.carousel.timer) clearTimeout(ctx.carousel.timer); },
  };

  /* ---------- engine ---------- */
  function activeUnder(el, f) {
    const v = el.closest('.view'); if (!v) return true;
    const a = +v.dataset.view, b = v.dataset.until == null ? Infinity : +v.dataset.until;
    return f >= a && f < b;
  }
  function show(el) {
    const isEgg = el.classList.contains('egg');
    el.classList.add('on');
    M.in(el, { base: isEgg ? 'rotate(-1.5deg)' : '', duration: 1 });
  }
  function setViews(root, f, animated) {
    root.querySelectorAll('.view').forEach(v => {
      const a = +v.dataset.view, b = v.dataset.until == null ? Infinity : +v.dataset.until;
      const active = f >= a && f < b, hidden = v.classList.contains('hide');
      if (active && hidden) {
        v.classList.remove('hide');
        M.in(v, { dy: 16, from: .98, duration: 420 });
      } else if (!active && !hidden) {
        const finish = () => { v.classList.add('hide'); v.style.opacity = ''; v.style.transform = ''; v.style.filter = ''; };
        if (animated) M.animate(v, [{ opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(.92)', filter: 'blur(8px)' }], { duration: 380, easing: M.ease.std, done: finish });
        else finish();
      }
    });
  }
  function reveal(root, f, animated) {
    const all = [...root.querySelectorAll('[data-f]')].filter(el => !el.classList.contains('on') && +el.dataset.f <= f && activeUnder(el, f));
    const prev = all.filter(el => +el.dataset.f < f), cur = all.filter(el => +el.dataset.f === f);
    prev.forEach(show);
    let k = 0;
    cur.forEach(el => {
      if (!animated) { show(el); return; }
      if (el.classList.contains('egg')) M.pop(el, { delay: 620 + k * 170, base: 'rotate(-1.5deg)' });
      else M.in(el, { delay: k * 110, spring: el.classList.contains('spring') });
      k++;
    });
    all.forEach(el => el.classList.add('on'));
  }

  const ENGINE = {
    init(a) { A = a; D = window.SITE_DATA; CH.init(a); },
    mount(key, f, animated) {
      const root = M.h('section', { class: 'scene sc-' + key });
      if (D.placeholder) root.append(M.h('div', { class: 'demo-badge' }, C.t('ui.demo')));
      STATE[key] = STATE[key] || { subject: null };
      const st = STATE[key];
      if (!st.subject) st.subject = A.worst.key;
      const ctx = { st, root };
      SC[key].build(root, ctx);
      document.getElementById('stage').append(root);
      for (let i = 0; i <= f; i++) {
        const live = i === f && animated;
        const run = () => {
          setViews(root, i, live);
          reveal(root, i, live);
          const fn = SC[key].anims && SC[key].anims[i];
          if (fn) fn(root, ctx);
        };
        if (live) run(); else M.withInstant(run);
      }
      if (SC[key].mount) SC[key].mount(root, ctx);
      return { root, ctx, key };
    },
    exit(inst) { if (inst && SC[inst.key].exit) SC[inst.key].exit(inst.root, inst.ctx); },
    step(inst, f, animated) {
      const run = () => {
        setViews(inst.root, f, animated);
        reveal(inst.root, f, animated);
        const fn = SC[inst.key].anims && SC[inst.key].anims[f];
        if (fn) fn(inst.root, inst.ctx);
      };
      if (animated) run(); else M.withInstant(run);
    },
  };
  window.ENGINE = ENGINE;
  window.SCENES = SC;
})();
