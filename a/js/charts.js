/* Hand-rolled SVG charts. All motion goes through M, so speed control and instant rebuilds work everywhere.
   数据只有班级汇总，所以这里只有「班级层面」的图：平均分、最高/最低、四个率、级名次、分差走势。 */
(function () {
  const C = window.CORE;
  let A = null;
  const svg = (W, H) => M.s('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}` });
  const tx = (x, y, s, a) => { const el = M.s('text', Object.assign({ x, y }, a || {})); el.textContent = s; return el; };
  const popKf = [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }];
  const CH = { init: a => { A = a; } };
  const sign = v => (v >= 0 ? '+' : '−') + C.num(Math.abs(v), 1);
  const pct = v => C.num(v, 1) + '%';

  /* ---------- trend: average totals of both classes ---------- */
  CH.trend = function () {
    const W = 900, H = 520, L = 90, R = 70, T = 60, B = 80, n = A.trend.length;
    const X = i => L + (W - L - R) * (n > 1 ? i / (n - 1) : .5);
    /* 只按两个班的分数定刻度，否则两条线会被压成一条 */
    const vals = A.trend.flatMap(t => [t.c5, t.c7]);
    const lo = Math.floor((Math.min(...vals) - 10) / 10) * 10, hi = Math.ceil((Math.max(...vals) + 10) / 10) * 10;
    const tick = (hi - lo) > 60 ? 20 : 10;
    const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const s = svg(W, H);
    for (let v = lo; v <= hi; v += tick) s.append(M.s('line', { class: 'gridline', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), tx(L - 12, Y(v), C.num(v), { 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
    A.trend.forEach((t, i) => s.append(tx(X(i), H - B + 46, C.t('exam.' + t.id), { 'text-anchor': 'middle', class: 'fg xlab' })));

    const grp = (k, cls, fcls) => {
      const g = M.s('g');
      const p = M.s('path', { class: 'ln ' + cls, d: A.trend.map((t, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(t[k])).join(' ') });
      g.append(p);
      A.trend.forEach((t, i) => g.append(M.s('circle', { class: fcls, cx: X(i), cy: Y(t[k]), r: 9, style: 'opacity:0' })));
      return { g, p };
    };
    const a = grp('c5', 'c5s', 'c5f'), b = grp('c7', 'c7s', 'c7f');
    const g10 = M.s('g', { style: 'opacity:0' });
    A.trend.forEach((t, i) => {
      const y1 = Y(Math.max(t.c5, t.c7)), y2 = Y(Math.min(t.c5, t.c7));
      const left = a.c5 > b.c7;
      g10.append(M.s('line', { class: 'gapln', x1: X(i), x2: X(i), y1, y2 }),
        tx(X(i) + 24, (y1 + y2) / 2, '−' + C.num(Math.abs(t.gap), 1),
          { class: 'fg gaplbl', 'text-anchor': 'start' }));
    });
    s.append(a.g, b.g, g10);

    /* 平均总分的数值标签 */
    const labels = [];
    A.trend.forEach((t, i) => {
      [['c5', t.c5, 34], ['c7', t.c7, -24]].forEach(([k, v, dy]) => {
        const el = tx(X(i) + (i === 0 ? 16 : -16), Y(v) + dy, C.num(v, 1),
          { class: 'fg ptlbl', 'text-anchor': i === 0 ? 'start' : 'end', style: 'opacity:0' });
        s.append(el); labels.push({ el, k });
      });
    });

    const box = M.h('div', { class: 'chartbox' }, s, M.h('div', { class: 'legend' },
      M.h('span', { class: 'frag', 'data-f': 1 }, M.h('i', { class: 'lc5' }), C.t('ui.c5')),
      M.h('span', { class: 'frag', 'data-f': 2 }, M.h('i', { class: 'lc7' }), C.t('ui.c7'))));
    box.classList.add('frag'); box.dataset.f = 1;

    const drawLine = (o, delay, key) => {
      o.p.style.opacity = '0';
      M.animate(o.p, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay });
      M.draw(o.p, { duration: 1000, delay });
      [...o.g.querySelectorAll('circle')].forEach((c, i) => M.animate(c, popKf, {
        duration: 360, delay: delay + Math.max(0, 1000 * (n > 1 ? i / (n - 1) : 0) - 150), easing: M.ease.spring,
      }));
      labels.filter(l => l.k === key).forEach((l, i) => M.animate(l.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: delay + 700 + i * 260 }));
    };
    return {
      box,
      c5: () => drawLine(a, 80, 'c5'),
      c7: () => drawLine(b, 80, 'c7'),
      gap: () => M.animate(g10, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 150 }),
    };
  };

  /* ---------- waterfall: split the gap by subject ---------- */
  CH.waterfall = function () {
    const subs = A.subjects, n = subs.length, W = 960, H = 520, L = 60, R = 40, T = 80, B = 90;
    const cols = n + 1, cw = (W - L - R) / cols, bw = Math.min(76, cw * .6);
    const items = [];
    let cum = 0;
    subs.forEach((sb, i) => { const a = cum, b = cum + sb.diff; cum = b; items.push({ sb, a, b, i }); });
    items.push({ sb: null, a: 0, b: A.gap, i: n });
    /* 柱子是逐科累加的，所以坐标范围要覆盖整条累计路径，而不只是单项差 */
    const ext = Math.max(...items.map(it => Math.max(Math.abs(it.a), Math.abs(it.b))), Math.abs(A.gap));
    const maxAbs = Math.max(1, ext * 1.15);
    const Y = v => T + (H - T - B) * (1 - (v + maxAbs) / (2 * maxAbs)), y0 = Y(0);
    const s = svg(W, H);
    s.append(M.s('line', { class: 'axis', x1: L - 20, x2: W - R + 10, y1: y0, y2: y0 }), tx(L - 26, y0, '0', { 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
    const step = maxAbs > 5 ? 2 : maxAbs > 2.5 ? 1 : .5;
    for (let v = step; v < maxAbs; v += step) {
      [-v, v].forEach(vv => s.append(M.s('line', { class: 'gridline', x1: L - 10, x2: W - R, y1: Y(vv), y2: Y(vv) }), tx(L - 26, Y(vv), (vv > 0 ? '+' : '−') + C.num(Math.abs(vv), step < 1 ? 1 : 0), { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'xlab' })));
    }

    items.forEach(it => {
      const cx = L + cw * it.i + cw / 2;
      const val = it.sb ? it.sb.diff : A.gap, up = val >= 0;
      const top = Y(Math.max(it.a, it.b)), h = Math.max(4, Math.abs(Y(it.a) - Y(it.b)));
      const rect = M.s('rect', {
        class: 'bar ' + (it.sb ? (up ? 'upf tb-bot' : 'dnf tb-top') : 'totf tb-top'),
        x: cx - bw / 2, y: top, width: bw, height: h, rx: 6,
      });
      const label = tx(cx, up ? top - 14 : top + h + 28, sign(val), { class: 'fg vlab', 'text-anchor': 'middle' });
      const name = tx(cx, H - B + 46, it.sb ? C.t('subj.' + it.sb.key) : C.t('ui.sum'), { 'text-anchor': 'middle', class: it.sb ? 'xlab' : 'fg xlab' });
      s.append(rect, label, name);
      it.rect = rect; it.label = label; it.name = name; it.cx = cx;
      if (it.i < n) {
        const nx = L + cw * (it.i + 1) + cw / 2;
        const yy = it.i === n - 1 ? y0 : Y(it.b);
        s.append(M.s('line', { class: 'conn', x1: cx + bw / 2, x2: nx - bw / 2, y1: yy, y2: yy }));
      }
    });
    const worstIt = items[A.subjects.findIndex(x => x.key === A.worst.key)];
    const tag = tx(worstIt.cx, worstIt.rect.getAttribute('y') ? +worstIt.rect.getAttribute('y') - 44 : 60, '▼ ' + C.t('ui.lag'), { class: 'tag', 'text-anchor': 'middle', style: 'opacity:0' });
    s.append(tag);

    const box = M.h('div', { class: 'chartbox frag', 'data-f': 1 }, s,
      M.h('div', { class: 'legend' },
        M.h('span', {}, M.h('i', { class: 'lup' }), C.t('ui.lead')),
        M.h('span', {}, M.h('i', { class: 'ldn' }), C.t('ui.lag'))));
    return {
      box,
      grow: () => items.forEach((it, i) => {
        M.animate(it.rect, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 120 + i * 90, easing: M.ease.spring });
        M.animate(it.label, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 420 + i * 90 });
      }),
      focus: () => {
        M.animate(tag, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 420, delay: 200, easing: M.ease.spring });
        items.forEach(it => {
          if (it === worstIt) { it.rect.classList.add('hot'); return; }
          [it.rect, it.label, it.name].forEach(el => M.animate(el, [{ opacity: 1 }, { opacity: .32 }], { duration: 400, delay: 200 }));
        });
      },
    };
  };

  /* ---------- range: 一个班一条「分数框」，圆点就是平均分 ---------- */
  /* ---------- radar: 七科得分率，五班 / 七班 / 全级 三条线 ---------- */
  CH.radar = function () {
    const n = A.subjects.length, W = 640, H = 580;
    const cx = W / 2, cy = 292, R = 232;
    const ang = i => (Math.PI * 2 * i) / n - Math.PI / 2;
    const pt = (i, k) => [cx + Math.cos(ang(i)) * R * k, cy + Math.sin(ang(i)) * R * k];
    const s = svg(W, H);

    /* 网格：四圈 + 七根轴 */
    [.25, .5, .75, 1].forEach(k => s.append(M.s('polygon', {
      class: 'gridline', fill: 'none',
      points: A.subjects.map((_, i) => pt(i, k).join(',')).join(' '),
    })));
    A.subjects.forEach((_, i) => {
      const e = pt(i, 1);
      s.append(M.s('line', { class: 'gridline', x1: cx, y1: cy, x2: e[0], y2: e[1] }));
    });

    /* 科目名：按所在方位决定对齐方式，避免文字压到轴上 */
    A.subjects.forEach((sb, i) => {
      const c = Math.cos(ang(i)), [x, y] = pt(i, 1.14);
      const anchor = Math.abs(c) < .22 ? 'middle' : (c > 0 ? 'start' : 'end');
      s.append(tx(x, y, C.t('subj.' + sb.key), { class: 'fg rlbl', 'text-anchor': anchor, 'dominant-baseline': 'middle' }));
    });

    const series = [
      { k: 'rateG', cls: 'gradeS', fcls: 'gradeF', dash: true },
      { k: 'rate7', cls: 'c7s', fcls: 'c7f' },
      { k: 'rate5', cls: 'c5s', fcls: 'c5f' },
    ];
    const made = series.map(se => {
      const pts = A.subjects.map((sb, i) => pt(i, sb[se.k]).join(',')).join(' ');
      const g = M.s('g');
      const area = M.s('polygon', { class: 'rareafill ' + se.fcls, points: pts, style: 'opacity:0' });
      const poly = M.s('polygon', { class: 'rpoly ' + se.cls, points: pts, fill: 'none' });
      if (se.dash) poly.setAttribute('stroke-dasharray', '9 8');
      g.append(area, poly);
      const dots = A.subjects.map((sb, i) => {
        const [x, y] = pt(i, sb[se.k]);
        return M.s('circle', { class: 'rdot ' + se.fcls, cx: x, cy: y, r: se.dash ? 5 : 6.5, style: 'opacity:0' });
      });
      dots.forEach(d => g.append(d));
      s.append(g);
      return { area, poly, dots, se };
    });

    /* 第四条：落后科目的那一段"缝" */
    const gaps = M.s('g', { style: 'opacity:0' });
    A.subjects.forEach((sb, i) => {
      if (!(sb.rate5 < sb.rate7)) return;
      const [x1, y1] = pt(i, sb.rate5), [x2, y2] = pt(i, sb.rate7);
      gaps.append(M.s('line', { class: 'gapseg', x1, y1, x2, y2 }));
      const mx = (x1 + x2) / 2 + Math.cos(ang(i) + Math.PI / 2) * 16;
      const my = (y1 + y2) / 2 + Math.sin(ang(i) + Math.PI / 2) * 16;
      gaps.append(tx(mx, my, sign(sb.diff), { class: 'gaplbl', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }));
    });
    s.append(gaps);

    const legend = M.h('div', { class: 'legend' },
      M.h('span', {}, M.h('i', { class: 'lc5' }), C.t('ui.c5')),
      M.h('span', {}, M.h('i', { class: 'lc7' }), C.t('ui.c7')),
      M.h('span', {}, M.h('i', { class: 'ldash' }), C.t('ui.grade')));

    const box = M.h('div', { class: 'chartbox radar frag', 'data-f': 3 }, s, legend);
    return {
      box,
      draw: () => made.forEach((m, k) => {
        const d = 120 + (2 - k) * 380;
        M.draw(m.poly, { duration: 900, delay: d });
        M.animate(m.area, [{ opacity: 0 }, { opacity: .13 }], { duration: 600, delay: d + 320 });
        m.dots.forEach((c, i) => M.animate(c, popKf, { duration: 320, delay: d + 520 + i * 45, easing: M.ease.spring }));
      }),
      notes: () => {
        M.animate(gaps, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 60 });
      },
    };
  };

  CH.range = function (subjectKey, onTab) {
    const cur = A.subjects.find(x => x.key === subjectKey) || A.worst;
    const W = 960, H = 396, L = 152, R = 80, T = 100, B = 56;
    const X = v => L + (W - L - R) * v / cur.full;
    const base = H - B;
    const s = svg(W, H);

    /* 全级平均：一条虚线参考，只给一个数字 */
    const gx = X(cur.avgG);
    s.append(M.s('line', { class: 'cut soft', x1: gx, x2: gx, y1: T - 34, y2: base }));
    s.append(tx(gx, T - 46, C.t('ui.grade') + ' ' + C.num(cur.avgG, 1), { class: 'fg xlab', 'text-anchor': 'middle' }));

    const rows = [
      { cls: 'c5', y: 154, name: C.t('ui.c5'), min: cur.min5, max: cur.max5, avg: cur.avg5 },
      { cls: 'c7', y: 266, name: C.t('ui.c7'), min: cur.min7, max: cur.max7, avg: cur.avg7 },
    ];
    const parts = [];
    rows.forEach(r => {
      const g = M.s('g');
      g.append(tx(L - 34, r.y, r.name, { class: 'fg rname', 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
      const box = M.s('rect', {
        class: 'rbox ' + r.cls + ' tb-left', x: X(r.min), y: r.y - 28,
        width: Math.max(8, X(r.max) - X(r.min)), height: 56, rx: 28,
      });
      g.append(box);
      /* 最低分、最高分写在框里两端，不再悬挂在网格上 */
      const lo = tx(X(r.min) + 18, r.y, C.num(r.min, r.min % 1 ? 1 : 0), { class: 'rlim', 'text-anchor': 'start', 'dominant-baseline': 'middle' });
      const hi = tx(X(r.max) - 18, r.y, C.num(r.max, r.max % 1 ? 1 : 0), { class: 'rlim', 'text-anchor': 'end', 'dominant-baseline': 'middle' });
      g.append(lo, hi);
      const dot = M.s('circle', { class: r.cls + 'f avgdot', cx: X(r.avg), cy: r.y, r: 13, style: 'opacity:0' });
      g.append(dot);
      const lbl = tx(X(r.avg), r.y - 44, C.num(r.avg, 1), { class: 'fg avglbl', 'text-anchor': 'middle', style: 'opacity:0' });
      g.append(lbl);
      s.append(g);
      parts.push({ g, box, dot, lbl, lo, hi });
    });

    /* 底部只留一条刻度轴：0 和满分 */
    s.append(M.s('line', { class: 'axis', x1: X(0), x2: X(cur.full), y1: base, y2: base }));
    [[0, X(0)], [cur.full, X(cur.full)]].forEach(([v, x]) => {
      s.append(M.s('line', { class: 'axis', x1: x, x2: x, y1: base - 6, y2: base + 6 }),
        tx(x, base + 30, C.num(v), { class: 'xlab', 'text-anchor': 'middle' }));
    });

    const tabs = M.h('div', { class: 'tabs tight', 'data-no-advance': '' });
    A.subjects.forEach(sb => {
      const b = M.h('button', { class: 'tab' + (sb.key === cur.key ? ' on' : ''), type: 'button' }, C.t('subj.' + sb.key));
      b.addEventListener('click', ev => { ev.stopPropagation(); if (sb.key !== cur.key) onTab(sb.key); });
      tabs.append(b);
    });
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 3 }, tabs, s);
    return {
      box, tabs,
      place: () => M.capsule(tabs, A.subjects.findIndex(x => x.key === cur.key), false),
      expand: () => parts.forEach((p, i) => {
        const d = 120 + i * 200;
        M.animate(p.box, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 560, delay: d, easing: M.ease.spring });
        M.animate(p.dot, popKf, { duration: 380, delay: d + 420, easing: M.ease.spring });
      }),
      labels: () => parts.forEach((p, i) => {
        M.animate(p.lbl, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 120 + i * 220, easing: M.ease.spring });
      }),
    };
  };

  /* ---------- stack: 每一科的分数档构成（特优 / 优秀 / 合格 / 不合格） ---------- */
  CH.stack = function () {
    const n = A.subjects.length, rowH = 62, W = 960, T = 56, B = 44, L = 176, R = 28;
    const H = T + n * rowH + B;
    const bw = W - L - R;
    const s = svg(W, H);
    const tiers = [
      { key: 'top', label: C.t('ui.tierTop'), color: 'var(--accent)', op: 1 },
      { key: 'good', label: C.t('ui.tierGood'), color: 'var(--accent)', op: .52 },
      { key: 'pass', label: C.t('ui.tierPass'), color: 'var(--muted)', op: .5 },
      { key: 'fail', label: C.t('ui.tierFail'), color: 'var(--muted)', op: .22 },
    ];
    const segs = [];
    A.subjects.forEach((sb, i) => {
      const y0 = T + i * rowH;
      s.append(tx(L - 76, y0 + 30, C.t('subj.' + sb.key), { class: 'fg sname', 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
      [['5', sb.top5, sb.good5, sb.pass5, y0 + 8, 'c5'], ['7', sb.top7, sb.good7, sb.pass7, y0 + 32, 'c7']].forEach(r => {
        const [tag, top, good, pass, y, cls] = r;
        s.append(tx(L - 14, y + 11, tag, { class: 'stag ' + cls + 's', 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
        let cum = 0;
        const vals = [top, Math.max(0, good - top), Math.max(0, pass - good), Math.max(0, 100 - pass)];
        vals.forEach((v, k) => {
          const x = L + bw * cum / 100, w = Math.max(0, bw * v / 100);
          cum += v;
          if (w < .6) return;
          const rect = M.s('rect', { x, y, width: w, height: 22, fill: tiers[k].color, 'fill-opacity': tiers[k].op, class: 'tb-left segrect' });
          s.append(rect); segs.push(rect);
        });
        s.append(M.s('line', { class: 'gridline', x1: L, x2: L + bw, y1: y + 26, y2: y + 26, style: 'opacity:0' }));
      });
    });
    const legend = M.h('div', { class: 'legend' }, tiers.map(t => M.h('span', {}, M.h('i', { style: `background:${t.color};opacity:${t.op}` }), t.label)));
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 5 }, s, legend);
    return {
      box,
      grow: () => segs.forEach((r, i) => M.animate(r, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 420, delay: 60 + i * 14, easing: M.ease.std })),
    };
  };

  /* ---------- profile: 七科得分率折线，五班 / 七班 / 全级 ---------- */
  CH.profile = function () {
    const n = A.subjects.length, W = 960, H = 470, L = 96, R = 70, T = 60, B = 84;
    const all = A.subjects.flatMap(s => [s.rate5, s.rate7, s.rateG]);
    const lo = Math.floor((Math.min(...all) - .04) * 10) / 10, hi = Math.ceil((Math.max(...all) + .03) * 10) / 10;
    const X = i => L + (W - L - R) * (n > 1 ? i / (n - 1) : .5);
    const Y = r => T + (H - T - B) * (1 - (r - lo) / (hi - lo));
    const s = svg(W, H);
    for (let v = lo; v <= hi + 1e-6; v += .1) {
      s.append(M.s('line', { class: 'gridline', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }),
        tx(L - 12, Y(v), C.num(v * 100, 0) + '%', { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'xlab' }));
    }
    A.subjects.forEach((sb, i) => s.append(tx(X(i), H - B + 40, C.t('subj.' + sb.key), { 'text-anchor': 'middle', class: 'fg xlab' })));

    const series = [
      { vals: A.rateG, cls: 'gradeS', fcls: 'gradeF', dash: true, r: 5 },
      { vals: A.rate5, cls: 'c5s', fcls: 'c5f', dash: false, r: 8 },
      { vals: A.rate7, cls: 'c7s', fcls: 'c7f', dash: false, r: 8 },
    ];
    const made = [];
    series.forEach(se => {
      const g = M.s('g');
      const p = M.s('path', { class: 'ln ' + se.cls, d: se.vals.map((r, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(r)).join(' ') });
      if (se.dash) p.setAttribute('stroke-dasharray', '8 8');
      g.append(p);
      const dots = se.vals.map((r, i) => {
        const c = M.s('circle', { cx: X(i), cy: Y(r), r: se.r, class: se.fcls, style: 'opacity:0' });
        return c;
      });
      dots.forEach(d => g.append(d));
      s.append(g);
      made.push({ p, dots, se });
    });
    const legend = M.h('div', { class: 'legend' },
      M.h('span', {}, M.h('i', { class: 'lc5' }), C.t('ui.c5')),
      M.h('span', {}, M.h('i', { class: 'lc7' }), C.t('ui.c7')),
      M.h('span', {}, M.h('i', { class: 'ldash' }), C.t('ui.grade')));
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 6 }, s, legend);
    return {
      box,
      draw: () => made.forEach((m, k) => {
        const d = 100 + k * 420;
        M.draw(m.p, { duration: 900, delay: d });
        m.dots.forEach((c, i) => M.animate(c, popKf, { duration: 300, delay: d + 600 + i * 40, easing: M.ease.spring }));
      }),
    };
  };

  /* ---------- rank table: 每科在级里的名次（1 / 2） ---------- */
  CH.rankTable = function () {
    const cols = [
      { k: 'ui.mean', get: s => s.rank5 },
      { k: 'ui.passRate', get: s => s.rankPass5 },
      { k: 'ui.goodRate', get: s => s.rankGood5 },
      { k: 'ui.topRate', get: s => s.rankTop5 },
      { k: 'ui.comp', get: s => s.compRank5 },
    ];
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 7 }, M.h('div', { class: 'rank' }));
    const grid = box.firstChild;
    const head = M.h('div', { class: 'rrow rhead' }, M.h('span', {}, C.t('ui.subject')), cols.map(c => M.h('span', {}, C.t(c.k))));
    grid.append(head);
    const rows = [];
    A.subjects.forEach(sb => {
      const row = M.h('div', { class: 'rrow' }, M.h('span', { class: 'rname' }, C.t('subj.' + sb.key)));
      cols.forEach(c => {
        const v = c.get(sb);
        row.append(M.h('span', { class: 'rcell ' + (v === 1 ? 'win' : v === 2 ? 'lose' : 'na') }, v == null ? '—' : C.num(v)));
      });
      grid.append(row); rows.push(row);
    });
    box.append(M.h('div', { class: 'legend' },
      M.h('span', {}, M.h('i', { class: 'winbg' }), C.t('ui.rankWin')),
      M.h('span', {}, M.h('i', { class: 'losebg' }), C.t('ui.rankLose'))));
    return {
      box,
      reveal: () => rows.forEach((r, i) => M.in(r, { delay: i * 90, dy: 12 })),
    };
  };

  /* ---------- dumbbell: 每一科的分差，从月考到期中 ---------- */
  CH.dumbbell = function () {
    const n = A.subjects.length, W = 960, H = 470, L = 150, R = 100, T = 66, B = 76;
    const vals = A.subjects.flatMap(s => [s.diffPrev, s.diff]);
    const lo = Math.min(-1, Math.floor((Math.min(...vals) - 1))), hi = Math.max(1, Math.ceil(Math.max(...vals) + 1));
    const X = v => L + (W - L - R) * (v - lo) / (hi - lo);
    const rowH = (H - T - B) / n;
    const s = svg(W, H);
    for (let v = lo; v <= hi; v++) {
      s.append(M.s('line', { class: v === 0 ? 'axis' : 'gridline', x1: X(v), x2: X(v), y1: T - 16, y2: H - B }),
        tx(X(v), H - B + 28, (v > 0 ? '+' : v < 0 ? '−' : '') + C.num(Math.abs(v)), { 'text-anchor': 'middle', class: 'xlab' }));
    }
    const parts = [];
    A.subjects.forEach((sb, i) => {
      const y = T + rowH * i + rowH / 2;
      s.append(tx(L - 24, y, C.t('subj.' + sb.key), { class: 'fg xlab', 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
      const line = M.s('line', { class: 'dline', x1: X(sb.diffPrev), x2: X(sb.diff), y1: y, y2: y });
      const d0 = M.s('circle', { class: 'dprev', cx: X(sb.diffPrev), cy: y, r: 7, style: 'opacity:0' });
      const better = sb.diff > sb.diffPrev;
      const d1 = M.s('circle', { cx: X(sb.diff), cy: y, r: 10, class: (better ? 'upf' : 'dnf') + ' dnow', style: 'opacity:0' });
      s.append(line, d0, d1);
      const lbl = tx(X(sb.diff) + (better ? 16 : -16), y - 1, sign(sb.diff), { class: 'fg dlab', 'text-anchor': better ? 'start' : 'end', 'dominant-baseline': 'middle', style: 'opacity:0' });
      s.append(lbl);
      parts.push({ line, d0, d1, lbl, better });
    });
    const legend = M.h('div', { class: 'legend' },
      M.h('span', {}, M.h('i', { class: 'hollow' }), C.t('exam.e1')),
      M.h('span', {}, M.h('i', { class: 'lup' }), C.t('ui.closedInline')),
      M.h('span', {}, M.h('i', { class: 'ldn' }), C.t('ui.widenedInline')));
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 8 }, s, legend);
    return {
      box,
      show: () => parts.forEach((p, i) => {
        const d = 120 + i * 110;
        M.animate(p.d0, popKf, { duration: 260, delay: d });
        M.draw(p.line, { duration: 420, delay: d + 120 });
        M.animate(p.d1, popKf, { duration: 340, delay: d + 460, easing: M.ease.spring });
        M.animate(p.lbl, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: d + 620 });
      }),
    };
  };

  /* ---------- catch-up: 追平某一科之后，我们的总分差还剩多少 ---------- */
  CH.catchBars = function () {
    const n = A.subjects.length, W = 960, H = 450, L = 70, R = 40, T = 70, B = 86;
    const vals = A.subjects.map(sb => A.catchUp(sb.key));
    const lo = Math.min(-1, Math.floor(Math.min(...vals))), hi = Math.max(1, Math.ceil(Math.max(...vals) + .5));
    const cw = (W - L - R) / n, bw = Math.min(70, cw * .55);
    const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), y0 = Y(0);
    const s = svg(W, H);
    for (let v = lo; v <= hi; v++) {
      s.append(M.s('line', { class: v === 0 ? 'axis' : 'gridline', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }),
        tx(L - 12, Y(v), (v > 0 ? '+' : v < 0 ? '−' : '') + C.num(Math.abs(v)), { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'xlab' }));
    }
    const bars = [];
    A.subjects.forEach((sb, i) => {
      const v = A.catchUp(sb.key), cx = L + cw * i + cw / 2;
      const top = Math.min(y0, Y(v)), h = Math.max(3, Math.abs(Y(v) - y0));
      const rect = M.s('rect', { class: 'bar ' + (v >= 0 ? 'upf tb-bot' : 'dnf tb-top'), x: cx - bw / 2, y: top, width: bw, height: h, rx: 6 });
      /* 柱子够高就把数值写在柱内，避免压到底部的科目名 */
      const inside = v < 0 && h >= 30;
      const lbl = tx(cx, inside ? top + h - 12 : (v >= 0 ? top - 12 : top + h + 24), sign(v),
        { class: 'fg vlab', 'text-anchor': 'middle', style: 'opacity:0' + (inside ? ';fill:var(--bg)' : '') });
      s.append(rect, lbl, tx(cx, H - B + 40, C.t('subj.' + sb.key), { 'text-anchor': 'middle', class: 'xlab' }));
      bars.push({ rect, lbl });
    });
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 2 }, s);
    return {
      box,
      grow: () => bars.forEach((b, i) => {
        M.animate(b.rect, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 480, delay: 100 + i * 80, easing: M.ease.spring });
        M.animate(b.lbl, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 420 + i * 80 });
      }),
    };
  };

  /* ---------- mistake-notebook loop ---------- */
  CH.loop = function () {
    const W = 900, H = 340, s = svg(W, H);
    const defs = M.s('defs');
    const mk = M.s('marker', { id: 'arw', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mk.append(M.s('path', { d: 'M2 1L8 5L2 9', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
    defs.append(mk); s.append(defs);
    const nodes = [0, 1, 2].map(i => {
      const x = 150 + i * 300, y = 130;
      const g = M.s('g');
      g.append(M.s('circle', { class: 'lnode', cx: x, cy: y, r: 54, style: 'opacity:0' }));
      g.append(tx(x, y, C.num(i + 1), { class: 'fg nnum', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }));
      g.append(tx(x, y + 90, C.t('loop.' + (i + 1)), { class: 'fg nttl', 'text-anchor': 'middle' }));
      g.append(tx(x, y + 112, C.t('loop.d' + (i + 1)), { 'text-anchor': 'middle', class: 'ndesc' }));
      const ck = M.s('g', { style: 'opacity:0' });
      ck.append(M.s('circle', { class: 'ckc', cx: x + 42, cy: y - 42, r: 15 }), M.s('path', { class: 'ckp', d: `M${x + 34} ${y - 42} L${x + 40} ${y - 35} L${x + 51} ${y - 50}` }));
      g.append(ck);
      s.append(g);
      return { g, ck };
    });
    const arrow = (x1, x2) => M.s('path', { class: 'larr', d: `M${x1} 130 L${x2} 130`, 'marker-end': 'url(#arw)' });
    const a1 = arrow(210, 386), a2 = arrow(510, 686);
    const back = M.s('path', { class: 'larr', d: 'M750 190 L750 312 L150 312 L150 190', 'marker-end': 'url(#arw)' });
    s.append(a1, a2, back);
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 4 }, s);
    return {
      box,
      play: () => {
        nodes.forEach((nd, i) => {
          M.animate(nd.g.querySelector('circle'), popKf, { duration: 420, delay: i * 260, easing: M.ease.spring });
          M.animate(nd.ck, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 380, delay: 900 + i * 260, easing: M.ease.spring });
          const p = nd.ck.querySelector('.ckp');
          p.style.strokeDasharray = 40; p.style.strokeDashoffset = 40;
          M.animate(p, [{ strokeDashoffset: 40 }, { strokeDashoffset: 0 }], { duration: 300, delay: 1000 + i * 260 });
        });
        [a1, a2, back].forEach((p, i) => M.draw(p, { duration: i === 2 ? 900 : 320, delay: i === 2 ? 1500 : 200 + i * 260 }));
      },
    };
  };

  /* ---------- parallel circuit: groups helping each other ---------- */
  CH.circuit = function () {
    const W = 900, H = 400, s = svg(W, H);
    const defs = M.s('defs');
    const mk = M.s('marker', { id: 'arw2', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mk.append(M.s('path', { d: 'M2 1L8 5L2 9', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6' }));
    defs.append(mk); s.append(defs);
    const yT = 90, yB = 330, xL = 90, xR = 810;
    const wires = [
      M.s('path', { class: 'wire', d: `M${xL} ${yT} L${xR} ${yT} L${xR} ${yB} L${xL} ${yB} L${xL} 225` }),
      M.s('path', { class: 'wire', d: `M${xL} 175 L${xL} 90` }),
    ];
    wires.forEach(w => s.append(w));
    s.append(M.s('line', { class: 'batt', x1: xL - 16, x2: xL + 16, y1: 175, y2: 175 }), M.s('line', { class: 'batt thin', x1: xL - 8, x2: xL + 8, y1: 225, y2: 225 }));
    const lamps = [];
    [320, 460, 600].forEach((x, i) => {
      s.append(M.s('path', { class: 'wire br', d: `M${x} ${yT} L${x} ${yB}` }));
      const g = M.s('g');
      g.append(M.s('circle', { class: 'lamp', cx: x, cy: 210, r: 34, style: 'opacity:0' }));
      g.append(tx(x, 210, C.t('ui.group') + ' ' + C.num(i + 1), { class: 'lampLbl', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }));
      s.append(g);
      lamps.push(g.querySelector('circle'));
    });
    const box = M.h('div', { class: 'chartbox frag', 'data-f': 5 }, s);
    return {
      box,
      play: () => {
        wires.forEach((w, i) => M.draw(w, { duration: 700, delay: i * 120 }));
        lamps.forEach((l, i) => M.animate(l, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, delay: 500 + i * 220, easing: M.ease.spring }));
      },
    };
  };

  /* ---------- 75 mini slides ---------- */
  CH.deck = function (pages) {
    const box = M.h('div', { class: 'deck-wrap frag', 'data-f': 1 });
    const counter = M.h('div', { class: 'deck-count' }, M.h('b', { class: 'mono' }, '0'), M.h('span', {}, C.t('ui.pages')));
    const grid = M.h('div', { class: 'deck' });
    const minis = [];
    for (let i = 0; i < pages; i++) { const m = M.h('div', { class: 'mini' }, M.h('i'), M.h('u')); grid.append(m); minis.push(m); }
    const title = M.h('div', { class: 'deck-title' }, C.T('s04.ppt'));
    box.append(counter, grid, title);
    return {
      box,
      flip: () => {
        minis.forEach((m, i) => M.in(m, { duration: 260, dy: 0, from: .6, delay: i * 20, spring: true }));
        M.count(counter.firstChild, pages, { duration: pages * 11 + 120, fmt: v => C.num(Math.round(v)) });
        M.in(title, { duration: 500, delay: pages * 11 + 180, spring: true });
      },
    };
  };

  window.CH = CH;
})();
