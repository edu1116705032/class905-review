/* ============================================================
   app.js · 放映引擎 + 渲染器
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const D = window.DATA;
  const CH = window.CHAPTERS;

  const THEMES = [
    { id: 'launch', name: '发布会', c: ['#6b8cff', '#14171d'] },
    { id: 'candy', name: '糖果', c: ['#ff4d6d', '#fff7ef'] },
    { id: 'neon', name: '荧光', c: ['#c6ff3d', '#1a0d38'] },
    { id: 'draft', name: '草稿', c: ['#2b5bd7', '#ffffff'] },
    { id: 'paper', name: '试卷', c: ['#23456b', '#f3eee1'] },
    { id: 'board', name: '黑板', c: ['#dbeaad', '#16302a'] },
    { id: 'terminal', name: '终端', c: ['#37e07c', '#050706'] },
    { id: 'news', name: '号外', c: ['#a3261b', '#eceae2'] }
  ];
  const SPEEDS = [0.5, 0.75, 1, 1.5, 2];

  const state = {
    ci: 0, si: 0, spd: 1, theme: 'launch', style: 'lively', lang: 'zh',
    seen: new Set(), t0: Date.now(), lastNav: 0, swipe: false, wallSub: 'all',
    wallList: [], cmIdx: -1
  };

  /* 每科一个色：暗色底上够亮，浅色底上不至于糊 */
  const SUBJ_COLOR = {
    '语文': '#7c9bff', '数学': '#ffb347', '英语': '#46e0c0',
    '物理': '#b98cff', '化学': '#ff7b9c', '历史': '#f0c560', '道法': '#6ee7a0'
  };
  /* 卡片体型：s11 方 / s21 横 / s12 竖 / s22 大块，dense 自动补齐空位 */
  const SHAPES = ['s22', 's11', 's21', 's11', 's12', 's11', 's21', 's11', 's11',
    's22', 's11', 's21', 's12', 's11', 's11', 's21', 's11'];
  const RADII = ['r0', 'r1', 'r2', 'r3'];
  function subjColor(name) { return SUBJ_COLOR[name] || 'var(--a1)'; }
  function cardExtra(title) { return (window.CARD_EXTRA && window.CARD_EXTRA[title]) || {}; }

  const store = {
    get(k, d) { try { const v = localStorage.getItem('wb905.' + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('wb905.' + k, v); } catch (e) {} }
  };

  function T(k) {
    const d = window.I18N[state.lang] || {};
    const z = window.I18N.zh || {};
    return d[k] != null ? d[k] : (z[k] != null ? z[k] : k);
  }

  function mk(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* ---------- 场景搭建 ---------- */
  function addDeco(root, i) {
    if (state.style !== 'lively') return;
    const sets = [
      ['div.deco.ring', 'width:200px;height:200px;right:-80px;top:-90px;', 'div.deco.dots', 'width:150px;height:100px;right:56px;bottom:92px;'],
      ['div.deco.blob', 'width:280px;height:280px;background:var(--a1);right:-110px;top:-120px;', 'div.deco.bar', 'width:96px;height:9px;left:-18px;bottom:120px;'],
      ['div.deco.cross', 'width:54px;height:54px;right:120px;top:96px;', 'div.deco.ring', 'width:150px;height:150px;left:-70px;bottom:-60px;']
    ];
    const s = sets[i % 3];
    [0, 2].forEach((k) => {
      const d = mk('div', s[k].replace('div.', '').replace(/\./g, ' '));
      d.style.cssText = s[k + 1];
      root.appendChild(d);
    });
  }

  function stag(inner) {
    let n = 0;
    return function (el) {
      el.classList.add('stag');
      el.style.setProperty('--i', n++);
      inner.appendChild(el);
      return el;
    };
  }

  function buildScene(sc, idx) {
    const root = mk('div', 'scene' + (sc.center ? ' center' : ''));
    addDeco(root, idx);
    const inner = mk('div', 'inner');
    root.appendChild(inner);
    const add = stag(inner);

    if (sc.k) add(mk('p', 'kicker', sc.k));

    const type = sc.t;
    let body;

    if (type === 'cover') {
      const d = mk('p', 'display', T(sc.display));
      if (sc.tw) {
        const txt = T(sc.display);
        d.textContent = '';
        Array.from(txt).forEach((c, i) => {
          const s = mk('i');
          s.textContent = c === ' ' ? '\u00a0' : c;
          s.style.setProperty('--i', i);
          d.appendChild(s);
        });
      }
      add(d);
    }

    if (type === 'title') {
      const lines = T('c3').split('|');
      lines.forEach((ln, i) => {
        const h = mk('h1', 'h1 stack');
        h.innerHTML = i === 1 ? '<span class="strike">' + ln + '</span>' : ln;
        add(h);
      });
      if (sc.p) add(mk('p', 'lead', T(sc.p)));
    }

    if (type === 'big') {
      const d = mk('p', 'display' + (sc.small ? ' small' : ''), sc.display + (sc.unit ? '<span class="unit">' + sc.unit + '</span>' : ''));
      add(d);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'quote') {
      add(mk('p', 'quote', sc.q));
    }

    if (type === 'kpi') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      const row = mk('div', 'kpi-row');
      sc.items.forEach((it, i) => {
        row.appendChild(mk('div', 'kpi i' + (i + 1), '<b>' + it[0] + '</b><span>' + it[1] + '</span>'));
      });
      add(row);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'cols') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      const box = mk('div', 'cols');
      sc.items.forEach((it, i) => {
        const h = Math.round((it[1] / 780) * 300);
        const c = mk('div', 'col');
        c.innerHTML = '<div class="v">' + it[1] + '</div><div class="b" style="--h:' + h + 'px;background:' + it[2] + '"></div><div class="k">' + it[0] + '</div>';
        c.style.setProperty('--i', i);
        box.appendChild(c);
      });
      add(box);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'bars') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      const rows = mk('div', 'rows');
      sc.rows.forEach((r, i) => {
        const t = mk('div', 'track');
        t.innerHTML = '<div class="fill" style="--w:' + r.a + '%;--i:' + i + '"></div>' +
          (typeof r.b === 'number' && r.b > r.a ? '<div class="gapfill" style="left:' + r.a + '%;width:' + (r.b - r.a) + '%"></div><div class="mark" style="left:' + r.b + '%"></div>' : '');
        const rw = mk('div', 'row');
        rw.innerHTML = '<div class="name"><i></i>' + r.name + '</div>';
        rw.appendChild(t);
        rw.appendChild(mk('div', 'val', r.val));
        rows.appendChild(rw);
      });
      add(rows);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'gap') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      const val = (r) => (r.gap != null ? r.gap : r.pt);
      const maxAbs = Math.max.apply(null, sc.rows.map((r) => Math.abs(val(r)))) || 1;
      const rows = mk('div', 'rows');
      sc.rows.forEach((r, i) => {
        const v = val(r);
        const w = (Math.abs(v) / maxAbs) * 47;
        const t = mk('div', 'track');
        t.innerHTML = '<div class="zero"></div><div class="gbar ' + (v >= 0 ? 'pos' : 'neg') + '" style="--w:' + w + '%;--i:' + i + '"></div>';
        const rw = mk('div', 'row');
        rw.innerHTML = '<div class="name"><i></i>' + r.name + '</div>';
        rw.appendChild(t);
        rw.appendChild(mk('div', 'val', (v > 0 ? '+' : '') + v));
        rows.appendChild(rw);
      });
      add(rows);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'board') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      if (sc.p) add(mk('p', 'lead', sc.p));
      const b = mk('div', 'board');
      sc.rows.forEach((r) => {
        b.appendChild(mk('div', 'brow', '<span class="rk">' + r[0] + '</span><span>' + r[1] + '</span><span class="why">' + r[2] + '</span><span class="pt">' + r[3] + '</span>'));
      });
      add(b);
      if (sc.note) add(mk('p', 'tiny', sc.note));
    }

    if (type === 'text') {
      add(mk('h2', 'h2', sc.h));
      if (sc.p) add(mk('p', 'lead', sc.p));
      if (sc.bullets) {
        const l = mk('div', 'numlist');
        sc.bullets.forEach((t) => l.appendChild(mk('div', 'nitem', '<span class="n">—</span><div><div class="t">' + t + '</div></div>')));
        add(l);
      }
    }

    if (type === 'numlist') {
      if (sc.h) add(mk('h2', 'h2', sc.h));
      const l = mk('div', 'numlist');
      sc.items.forEach((it) => {
        l.appendChild(mk('div', 'nitem', '<span class="n">' + it[0] + '</span><div><div class="t">' + it[1] + '</div>' + (it[2] ? '<div class="d">' + it[2] + '</div>' : '') + '</div>'));
      });
      add(l);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'chart') {
      add(mk('h2', 'h2', sc.h));
      add(mk('div', 'chartwrap', chartTrend()));
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'hist') {
      add(mk('h2', 'h2', sc.h));
      add(mk('div', 'chartwrap', chartHist(sc.buckets)));
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'heat') {
      add(mk('h2', 'h2', sc.h));
      add(heatMap());
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'radar') {
      add(mk('h2', 'h2', sc.h));
      if (sc.p) add(mk('p', 'lead', sc.p));
      add(mk('div', 'chartwrap', radarClass()));
    }

    if (type === 'wall') {
      add(mk('h2', 'h2', sc.h));
      if (sc.p) add(mk('p', 'lead', sc.p));
      add(wallBox());
    }

    if (type === 'lwall') {
      add(mk('h2', 'h2', sc.h));
      const w = mk('div', 'lwall');
      window.LANGWALL.forEach((r) => {
        w.appendChild(mk('div', 'lrow' + (r.k === (window.LANGS.find((x) => x.id === state.lang) || {}).name ? ' on' : ''), '<em>' + r.k + '</em><span>' + r.t + '</span>'));
      });
      add(w);
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    if (type === 'steps') {
      add(mk('h2', 'h2', sc.h));
      if (sc.p) add(mk('p', 'lead', sc.p));
      add(stepsBox(sc.rows));
    }

    if (type === 'closing') {
      add(mk('h1', 'h1 e1', T('e1')));
      add(mk('p', 'display', '<span style="font-size:.42em">' + T('e2') + '</span>'));
      if (sc.p) add(mk('p', 'lead', sc.p));
    }

    return root;
  }

  /* ---------- 图表 ---------- */
  function chartTrend() {
    const W = 620, H = 250, pl = 40, pb = 34, pt = 16, pr = 18;
    const vals = D.trend, labels = D.trendLabels, max = 25;
    const x = (i) => pl + (i * (W - pl - pr)) / (vals.length - 1);
    const y = (v) => pt + (1 - v / max) * (H - pt - pb);
    let g = '';
    [0, 5, 10, 15, 20, 25].forEach((v) => {
      g += '<line class="g" x1="' + pl + '" y1="' + y(v) + '" x2="' + (W - pr) + '" y2="' + y(v) + '"/>';
      g += '<text class="ax" x="' + (pl - 8) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v + '</text>';
    });
    const pts = vals.map((v, i) => x(i) + ',' + y(v)).join(' ');
    let dots = '';
    vals.forEach((v, i) => { dots += '<circle class="dot" style="--i:' + i + '" cx="' + x(i) + '" cy="' + y(v) + '" r="4.5"/>'; });
    let lab = '';
    labels.forEach((l, i) => { lab += '<text class="ax" x="' + x(i) + '" y="' + (H - 12) + '" text-anchor="middle">' + l + '</text>'; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="分差收敛曲线">' + g +
      '<polyline class="ln" pathLength="1" points="' + pts + '"/>' + dots + lab +
      '<text class="ax" x="' + (W - pr) + '" y="' + (y(1.5) - 12) + '" text-anchor="end" fill="currentColor">1.5</text></svg>';
  }

  function chartHist(buckets) {
    const W = 620, H = 250, pl = 40, pb = 40, pt = 16, pr = 16;
    const max = Math.max.apply(null, buckets.map((b) => Math.max(b.a, b.b))) || 1;
    const bw = (W - pl - pr) / buckets.length;
    const y = (v) => pt + (1 - v / max) * (H - pt - pb);
    let g = '';
    for (let v = 0; v <= max; v += Math.ceil(max / 4)) {
      g += '<line class="g" x1="' + pl + '" y1="' + y(v) + '" x2="' + (W - pr) + '" y2="' + y(v) + '"/>';
      g += '<text class="ax" x="' + (pl - 8) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v + '</text>';
    }
    let bars = '';
    buckets.forEach((b, i) => {
      const cx = pl + i * bw;
      const w = bw * 0.32;
      bars += '<rect class="bar" style="--i:' + i + '" x="' + (cx + bw * 0.1) + '" y="' + y(b.a) + '" width="' + w + '" height="' + (H - pb - y(b.a)) + '" rx="3"/>';
      bars += '<rect class="bar bar2" style="--i:' + i + '" x="' + (cx + bw * 0.54) + '" y="' + y(b.b) + '" width="' + w + '" height="' + (H - pb - y(b.b)) + '" rx="3"/>';
      bars += '<text class="ax" x="' + (cx + bw / 2) + '" y="' + (H - 16) + '" text-anchor="middle">' + b.from + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="分数段分布">' + g + bars + '</svg>';
  }

  function heatMap() {
    const host = mk('div', 'heat');
    host.setAttribute('data-interactive', '');
    const cols = ['基础', '选择', '填空', '得分', '综合'];
    host.appendChild(mk('div', 'hd', ''));
    cols.forEach((c) => host.appendChild(mk('div', 'hd', c)));
    let n = 0;
    D.heat.forEach((row) => {
      host.appendChild(mk('div', 'rl', row.sub));
      row.v.forEach((v) => {
        const c = mk('div', 'cell', v);
        c.style.setProperty('--i', n++);
        let a = 0;
        if (v < 63) a = 0.82; else if (v < 70) a = 0.6; else if (v < 76) a = 0.38; else if (v < 82) a = 0.18;
        if (a) c.style.background = 'rgba(226,66,54,' + a + ')';
        if (a >= 0.55) c.style.color = '#fff';
        host.appendChild(c);
      });
    });
    return host;
  }

  /* ---------- 卡片墙 ---------- */
  function wallBox() {
    const subs = ['all', '语文', '数学', '英语', '物理', '化学', '历史', '道法'];
    let html = '<div class="wallbar">';
    subs.forEach((s) => {
      const c = s === 'all' ? '' : ' style="--c:' + subjColor(s) + '"';
      html += '<span class="chip' + (state.wallSub === s ? ' on' : '') + '" data-sub="' + s + '"' + c + '>' + (s === 'all' ? '全部 17' : s) + '</span>';
    });
    html += '</div><div class="wall" id="wall"></div>';
    setTimeout(fillWall, 0);
    return box(html);
  }

  function box(html) {
    const d = mk('div');
    d.innerHTML = html;
    return d;
  }

  function fillWall() {
    const host = $('#wall');
    if (!host) return;
    const src = (window.FEATURED && window.FEATURED.length) ? window.FEATURED : window.POINTS;
    const list = src.filter((p) => state.wallSub === 'all' || p[0] === state.wallSub);
    state.wallList = list;
    host.innerHTML = list.map((p, i) => {
      const ex = cardExtra(p[1]);
      const keys = ex.keys || [];
      const shape = SHAPES[i % SHAPES.length];
      const rad = RADII[i % RADII.length];
      const body = keys.length ? keys : [p[2]];
      return '<article class="kcard ' + shape + ' ' + rad + '" data-i="' + i + '"' +
        ' style="--c:' + subjColor(p[0]) + ';--i:' + i + '" data-interactive>' +
        '<span class="knum">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="khead"><span class="ksub">' + p[0] + '</span>' +
        (ex.tag ? '<span class="ktag">' + ex.tag + '</span>' : '') + '</div>' +
        '<h3 class="ktitle">' + p[1] + '</h3>' +
        '<ul class="kkeys">' + body.map((k) => '<li>' + k + '</li>').join('') + '</ul>' +
        '<div class="kfoot"><span class="kcount">' + body.length + ' 条要点</span>' +
        '<span class="kmore">放大 ↗</span></div>' +
        '</article>';
    }).join('');
    syncWallFade(host);
  }

  /* 只有还需要滚动时才做底部渐隐，避免大屏上最后一行被无谓地压暗 */
  function syncWallFade(host) {
    if (!host) return;
    requestAnimationFrame(() => {
      host.classList.toggle('more', host.scrollHeight - host.clientHeight > 6);
    });
  }

  /* ---------- 放大层 ---------- */
  function openCard(i) {
    const list = state.wallList || [];
    const p = list[i];
    if (!p) return;
    state.cmIdx = i;
    const ex = cardExtra(p[1]);
    const keys = (ex.keys && ex.keys.length) ? ex.keys : [p[2]];
    let h = '<div class="cm-back" data-mclose></div>' +
      '<div class="cm-panel">' +
      '<div class="cm-body">' +
      '<div class="cm-side">' +
      '<div class="cm-ghost">' + String(i + 1).padStart(2, '0') + '</div>' +
      '<div class="cm-top">' +
      '<div class="cm-meta"><span class="cm-sub">' + p[0] + '</span>' +
      (ex.tag ? '<span class="cm-tag">' + ex.tag + '</span>' : '') + '</div>' +
      '<h2 class="cm-title">' + p[1] + '</h2>' +
      '</div>' +
      '<div class="cm-mid">' +
      (ex.hook ? '<p class="cm-hook">' + ex.hook + '</p>' : '') +
      '</div>' +
      '<div class="cm-bot">' +
      '<div class="cm-idx"><span>第 ' + String(i + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0') + ' 张</span>' +
      '<span class="cm-dots">' + list.map((_, n) => '<i class="' + (n === i ? 'on' : '') + '"></i>').join('') + '</span></div>' +
      '</div>' +
      '</div>' +
      '<div class="cm-main">' +
      '<section class="cm-sec"><h4>要点</h4><ol class="cm-keys">' +
      keys.map((k) => '<li>' + k + '</li>').join('') + '</ol></section>' +
      (ex.trap ? '<section class="cm-sec cm-warn"><h4>易错</h4><p>' + ex.trap + '</p></section>' : '') +
      (ex.exam ? '<section class="cm-sec cm-exam"><h4>中考怎么考</h4><p>' + ex.exam + '</p></section>' : '') +
      '</div>' +
      '</div>' +
      '<div class="cm-bar">' +
      '<button class="cm-btn" data-mprev aria-label="上一张">←</button>' +
      '<button class="cm-btn" data-mnext aria-label="下一张">→</button>' +
      '<span class="cm-pos">' + String(i + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0') + '</span>' +
      '<span class="grow"></span>' +
      '<span class="cm-tip hide-sm">← → 切换　·　Esc 关闭</span>' +
      '<button class="cm-btn wide" data-mclose>关闭</button>' +
      '</div></div>';
    const el = $('#cmodal');
    el.style.setProperty('--c', subjColor(p[0]));
    el.innerHTML = h;
    el.classList.add('on');
  }

  function closeCard() {
    const el = $('#cmodal');
    if (!el) return;
    el.classList.remove('on');
    state.cmIdx = -1;
  }

  function stepCard(d) {
    const list = state.wallList || [];
    if (!list.length || state.cmIdx < 0) return;
    const n = (state.cmIdx + d + list.length) % list.length;
    const el = $('#cmodal');
    el.classList.add('swap');
    setTimeout(() => { openCard(n); el.classList.remove('swap'); }, 120);
  }

  (function bindCardModal() {
    const el = $('#cmodal');
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('[data-mclose]')) { closeCard(); return; }
      if (e.target.closest('[data-mprev]')) { stepCard(-1); return; }
      if (e.target.closest('[data-mnext]')) { stepCard(1); }
    });
    addEventListener('resize', () => syncWallFade($('#wall')));
  })();

  function stepsBox(rows) {
    const done = JSON.parse(store.get('measures', '[]'));
    let html = '<div class="steps" data-interactive>';
    rows.forEach((r, i) => {
      html += '<div class="step' + (done.indexOf(i) > -1 ? ' done' : '') + '" data-step="' + i + '">' +
        '<div class="box"><svg viewBox="0 0 16 16"><path d="M3 8.5 L6.5 12 L13 4.5"/></svg></div>' +
        '<div><div class="st">' + r[0] + '</div><div class="tiny">' + r[1] + '</div></div>' +
        '<div class="who">' + r[2] + '</div><div class="dued">' + r[3] + '</div></div>';
    });
    return box(html + '</div>');
  }

  /* ---------- 雷达（班级层面，七科得分率） ---------- */
  function radarClass() {
    const S = D.subjectList;
    const W = 520, H = 470, R = 172, cx = 260, cy = 246;
    const pt = (i, r) => {
      const a = (Math.PI * 2 * i) / S.length - Math.PI / 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    let ring = '';
    [0.25, 0.5, 0.75, 1].forEach((k) => {
      ring += '<polygon points="' + S.map((_, i) => pt(i, R * k).join(',')).join(' ') +
        '" fill="none" stroke="currentColor" stroke-opacity=".13" stroke-width="1"/>';
    });
    let axes = '', labs = '';
    S.forEach((s, i) => {
      const e = pt(i, R);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="currentColor" stroke-opacity=".13" stroke-width="1"/>';
      const t = pt(i, R + 24);
      labs += '<text x="' + t[0] + '" y="' + (t[1] + 4) + '" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">' + s.name + '</text>';
    });
    const poly = (key, stroke, fill, dash) => {
      const p = S.map((s, i) => pt(i, (s[key] / s.full) * R).join(',')).join(' ');
      return '<polygon points="' + p + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"' +
        (dash ? ' stroke-dasharray="5 5"' : '') + '/>';
    };
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto" role="img" aria-label="七科得分率雷达图">' +
      ring + axes +
      poly('g', 'currentColor', 'none', true) +
      poly('b', 'var(--a2)', 'none') +
      poly('a', 'var(--a1)', 'color-mix(in srgb, var(--a1) 20%, transparent)') +
      labs +
      '<g font-size="11.5" font-family="var(--font-mono)">' +
      '<rect x="150" y="432" width="10" height="10" rx="3" fill="var(--a1)"/><text x="168" y="441" fill="currentColor" opacity=".65">905</text>' +
      '<rect x="216" y="432" width="10" height="10" rx="3" fill="var(--a2)" opacity=".8"/><text x="234" y="441" fill="currentColor" opacity=".65">907</text>' +
      '<rect x="282" y="432" width="10" height="10" rx="3" fill="currentColor" opacity=".3"/><text x="300" y="441" fill="currentColor" opacity=".65">年级</text>' +
      '</g></svg>';
  }

  /* ---------- 装配 ---------- */
  const deck = $('#deck');

  function build() {
    deck.innerHTML = '';
    let idx = 0;
    CH.forEach((c) => {
      const sec = mk('section', 'ch');
      sec.dataset.name = T(c.name);
      c.scenes.forEach((sc) => {
        sec.appendChild(buildScene(sc, idx));
        idx++;
      });
      deck.appendChild(sec);
    });
  }

  function chapters() {
    return $$('.ch', deck).map((el) => ({ el: el, scenes: $$('.scene', el) }));
  }

  /* ---------- 渲染 ---------- */
  function render() {
    const chs = chapters();
    if (!chs.length) return;
    state.ci = Math.max(0, Math.min(state.ci, chs.length - 1));
    state.si = Math.max(0, Math.min(state.si, chs[state.ci].scenes.length - 1));
    chs.forEach((c, i) => c.el.classList.toggle('on', i === state.ci));
    chs[state.ci].scenes.forEach((s, i) => s.classList.toggle('on', i === state.si));
    renderHud(chs);
    if (typeof renderScrub === 'function' && $('#scrub')) renderScrub();
    scheduleNotes();
    pokeHint();
    try { history.replaceState(null, '', '#c' + (state.ci + 1) + 's' + (state.si + 1)); } catch (e) {}
    syncOutLink();
  }

  /* 去工具页时带上当前屏，回来能落回原处 */
  function syncOutLink() {
    const a = $('#schoolsLink');
    if (a) a.href = 'schools.html?from=c' + (state.ci + 1) + 's' + (state.si + 1);
  }

  function renderHud(chs) {
    if (!chs) chs = chapters();
    const cur = CH[state.ci];
    $('#hudIdx').textContent = pad(state.ci + 1) + ' / ' + pad(chs.length);
    $('#hudName').textContent = T(cur.name);
    const dots = $('#dots');
    dots.innerHTML = '';
    chs[state.ci].scenes.forEach((_, i) => {
      const b = mk('i');
      if (i === state.si) b.className = 'on';
      dots.appendChild(b);
    });
    const total = chs.reduce((a, c) => a + c.scenes.length, 0);
    let done = 0;
    for (let i = 0; i < state.ci; i++) done += chs[i].scenes.length;
    done += state.si + 1;
    $('#prog').style.width = (done / total) * 100 + '%';
    $('#hudKp').textContent = T('ui_reviewed') + ' ' + state.seen.size + ' ' + T('ui_points');
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  /* ---------- 导航 ---------- */
  function next() {
    const now = Date.now();
    if (now - state.lastNav < 230) return;
    state.lastNav = now;
    const chs = chapters();
    if (state.si < chs[state.ci].scenes.length - 1) state.si++;
    else if (state.ci < chs.length - 1) { state.ci++; state.si = 0; burst(); }
    else return;
    render();
  }

  function prev() {
    const now = Date.now();
    if (now - state.lastNav < 230) return;
    state.lastNav = now;
    const chs = chapters();
    if (state.si > 0) state.si--;
    else if (state.ci > 0) { state.ci--; state.si = chs[state.ci].scenes.length - 1; }
    else return;
    render();
  }

  function go(ci, si) {
    const chs = chapters();
    state.ci = Math.max(0, Math.min(ci, chs.length - 1));
    state.si = Math.max(0, Math.min(si || 0, chs[state.ci].scenes.length - 1));
    render();
  }

  /* ---------- 批注 ---------- */
  let noteEl = null, timers = [];
  function ensureNote() {
    if (!noteEl) { noteEl = mk('div', 'note'); document.body.appendChild(noteEl); }
    return noteEl;
  }
  function hideNote() { if (noteEl) noteEl.classList.remove('show'); }
  function showNote(kp) {
    if (!kp) return;
    const el = ensureNote();
    el.dataset.kind = kp.dataset.kind || 'kp';
    el.innerHTML = '<b>' + (kp.dataset.label || '') + '</b>' + (kp.dataset.note || '');
    const r = kp.getBoundingClientRect();
    el.classList.add('show');
    const w = el.offsetWidth, h = el.offsetHeight;
    let x = r.right + 14;
    if (x + w > window.innerWidth - 14) x = r.left - w - 14;
    if (x < 12) x = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
    let y = r.top + r.height / 2 - h / 2;
    y = Math.max(60, Math.min(y, window.innerHeight - h - 66));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (!state.seen.has(kp)) { state.seen.add(kp); renderHud(); }
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; hideNote(); }
  function scheduleNotes() {
    clearTimers();
    const sc = $('.scene.on');
    if (!sc) return;
    const list = $$('.kp', sc).slice(0, 2);
    list.forEach((kp, i) => {
      timers.push(setTimeout(() => showNote(kp), (700 + i * 700) / state.spd));
      timers.push(setTimeout(hideNote, (700 + i * 700 + 2800) / state.spd));
    });
  }

  /* ---------- 提示 / 计时 ---------- */
  let idleT = null;
  function pokeHint() {
    const h = $('#hint');
    h.textContent = T('ui_hint');
    h.classList.remove('show');
    clearTimeout(idleT);
    idleT = setTimeout(() => h.classList.add('show'), 2600);
  }
  setInterval(() => {
    const s = Math.floor((Date.now() - state.t0) / 1000);
    $('#clock').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }, 1000);

  /* ---------- 撒纸屑 ---------- */
  const cv = $('#fx');
  const ctx = cv.getContext('2d');
  let parts = [];
  function size() { cv.width = innerWidth; cv.height = innerHeight; }
  size();
  addEventListener('resize', size);
  function burst() {
    if (state.style !== 'lively') return;
    const cols = ['#ff4d6d', '#ffb703', '#3d7bff', '#c6ff3d', '#46e0c0'];
    for (let i = 0; i < 34; i++) {
      parts.push({ x: innerWidth * (0.15 + Math.random() * 0.7), y: innerHeight * 0.42, vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 7, r: 3 + Math.random() * 4, c: cols[i % cols.length], a: 1, rot: Math.random() * 6 });
    }
    if (!raf) loop();
  }
  let raf = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.a -= 0.012; p.rot += 0.12; });
    parts = parts.filter((p) => p.a > 0);
    parts.forEach((p) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.a); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6); ctx.restore();
    });
    if (!parts.length) { cancelAnimationFrame(raf); raf = 0; }
  }

  /* ---------- 设置面板 ---------- */
  function buildPanel() {
    const p = $('#panel');
    let h = '<div class="sect"><h4>' + T('ui_setting') + ' · 语言</h4><div class="wallbar" id="langRow">';
    window.LANGS.forEach((l) => { h += '<span class="chip' + (l.id === state.lang ? ' on' : '') + '" data-lang="' + l.id + '">' + l.name + '</span>'; });
    h += '</div></div>';
    h += '<div class="sect"><h4>风格</h4><div class="switchrow">' +
      '<span>' + T('ui_style_minimal') + '</span>' +
      '<div class="switch' + (state.style === 'lively' ? ' on' : '') + '" data-toggle="style"><i></i></div>' +
      '<span>' + T('ui_style_lively') + '</span></div></div>';
    h += '<div class="sect"><h4>' + T('ui_theme') + '</h4><div class="swatches" id="swRow">';
    THEMES.forEach((t) => {
      h += '<div class="sw' + (t.id === state.theme ? ' on' : '') + '" data-theme="' + t.id + '" style="background:' + t.c[1] + '"><i style="background:' + t.c[0] + '"></i><span>' + t.name + '</span></div>';
    });
    h += '</div></div>';
    h += '<div class="sect"><h4>' + T('ui_speed') + '</h4><div class="seg" id="spdRow">';
    SPEEDS.forEach((s) => { h += '<div class="' + (s === state.spd ? 'on' : '') + '" data-spd="' + s + '">' + s + '×</div>'; });
    h += '</div></div>';
    p.innerHTML = h;
  }

  $('#panel').addEventListener('click', (e) => {
    const t = e.target.closest('[data-lang],[data-style],[data-theme],[data-spd],[data-toggle]');
    if (!t) return;
    if (t.dataset.toggle) {
      setStyle(state.style === 'lively' ? 'minimal' : 'lively');
      t.classList.toggle('on', state.style === 'lively');
      return;
    }
    if (t.dataset.lang) setLang(t.dataset.lang);
    if (t.dataset.style) setStyle(t.dataset.style);
    if (t.dataset.theme) setTheme(t.dataset.theme);
    if (t.dataset.spd) setSpeed(parseFloat(t.dataset.spd));
    buildPanel();
  });

  function setLang(id) {
    state.lang = id;
    store.set('lang', id);
    $('#langBtn').textContent = (window.LANGS.find((l) => l.id === id) || {}).name || '中文';
    const ci = state.ci, si = state.si;
    build();
    state.ci = ci; state.si = si;
    render();
    toast(T('ui_setting') + ': ' + $('#langBtn').textContent);
  }
  function setStyle(v) {
    state.style = v;
    document.documentElement.dataset.style = v;
    store.set('style', v);
    if (v === 'lively') burst();
  }
  function setTheme(v) {
    state.theme = v;
    document.documentElement.dataset.theme = v;
    store.set('theme', v);
  }
  function setSpeed(v) {
    state.spd = v;
    document.documentElement.style.setProperty('--spd', v);
    store.set('spd', v);
    scheduleNotes();
  }

  const toastEl = $('#toast');
  let toastT = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 1600);
  }

  /* ---------- 总览 ---------- */
  function toggleOv(force) {
    const ov = $('#ov');
    const on = force !== undefined ? force : !ov.classList.contains('on');
    if (on) {
      let h = '<h3>' + T('ui_overview') + ' · ' + CH.length + ' 章 ' + CH.reduce((a, c) => a + c.scenes.length, 0) + ' 屏</h3><div class="ov-grid">';
      CH.forEach((c, i) => {
        h += '<div class="ov-card' + (i === state.ci ? ' cur' : '') + '" data-ch="' + i + '"><em>' + pad(i + 1) + ' · ' + c.scenes.length + ' 屏</em><strong>' + T(c.name) + '</strong></div>';
      });
      ov.innerHTML = h + '</div>';
    }
    ov.classList.toggle('on', on);
  }
  $('#ov').addEventListener('click', (e) => {
    const c = e.target.closest('[data-ch]');
    if (!c) return;
    go(Number(c.dataset.ch), 0);
    toggleOv(false);
  });

  /* ---------- 全局事件 ---------- */
  document.addEventListener('click', (e) => {
    if (state.swipe) { state.swipe = false; return; }
    const kp = e.target.closest('.kp');
    if (kp) { e.stopPropagation(); showNote(kp); timers.push(setTimeout(hideNote, 3600 / state.spd)); return; }
    const card = e.target.closest('.kcard');
    if (card) { e.stopPropagation(); openCard(Number(card.dataset.i)); return; }
    const chip = e.target.closest('[data-sub]');
    if (chip) { e.stopPropagation(); state.wallSub = chip.dataset.sub; $$('[data-sub]').forEach((c) => c.classList.toggle('on', c === chip)); fillWall(); return; }
    const step = e.target.closest('.step');
    if (step) {
      e.stopPropagation();
      const i = Number(step.dataset.step);
      let done = JSON.parse(store.get('measures', '[]'));
      if (done.indexOf(i) > -1) done = done.filter((x) => x !== i); else done.push(i);
      store.set('measures', JSON.stringify(done));
      step.classList.toggle('done');
      if (done.length === 5) burst();
      return;
    }
    if (e.target.closest('[data-interactive]')) return;

    if ($('#black').classList.contains('on')) { $('#black').classList.remove('on'); return; }
    if ($('#ov').classList.contains('on')) return;
    if ($('#panel').classList.contains('on')) { $('#panel').classList.remove('on'); return; }
    next();
  });

  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if ($('#cmodal') && $('#cmodal').classList.contains('on')) {
      if (k === 'Escape') { e.preventDefault(); closeCard(); }
      else if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); stepCard(1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); stepCard(-1); }
      return;
    }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter' || k === 'n' || k === 'N') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace' || k === 'p' || k === 'P') { e.preventDefault(); prev(); }
    else if (k === 'Escape') toggleOv();
    else if (k === 'b' || k === 'B' || k === '.') $('#black').classList.toggle('on');
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen && document.exitFullscreen(); }
    else if (k === '-' || k === '_') setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(state.spd) - 1)]);
    else if (k === '=' || k === '+') setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(state.spd) + 1)]);
    else if (k === 't' || k === 'T') state.t0 = Date.now();
    else if (/^[1-8]$/.test(k)) setTheme(THEMES[Number(k) - 1].id);
  });

  let tx = 0, ty = 0;
  addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy)) { state.swipe = true; if (dx < 0) next(); else prev(); }
  }, { passive: true });

  $('#setBtn').addEventListener('click', (e) => { e.stopPropagation(); $('#panel').classList.toggle('on'); buildPanel(); });
  $('#langBtn').addEventListener('click', (e) => { e.stopPropagation(); $('#panel').classList.add('on'); buildPanel(); });

  /* ---------- 拖动进度条 ---------- */
  const scrubEl = $('#scrub'), scrubFill = $('#scrubFill'), scrubKnob = $('#scrubKnob'), scrubTip = $('#scrubTip');
  const scrubRail = scrubEl ? scrubEl.querySelector('.scrub-rail') : null;
  let scrubbing = false, scrubIdx = 0;

  function totalScenes() { return CH.reduce(function (a, c) { return a + c.scenes.length; }, 0); }
  function globalIdx() {
    let n = 0;
    for (let i = 0; i < state.ci; i++) n += CH[i].scenes.length;
    return n + state.si;
  }
  function posToIdx(r) {
    const t = totalScenes();
    return t <= 1 ? 0 : Math.max(0, Math.min(t - 1, Math.round(r * (t - 1))));
  }
  function goGlobal(n) {
    let k = n;
    for (let i = 0; i < CH.length; i++) {
      if (k < CH[i].scenes.length) { state.ci = i; state.si = k; render(); return; }
      k -= CH[i].scenes.length;
    }
  }
  function paint(p, idx) {
    if (!scrubEl) return;
    const sr = scrubEl.getBoundingClientRect(), rr = scrubRail.getBoundingClientRect();
    const px = (rr.left - sr.left) + p * rr.width;
    scrubFill.style.width = p * 100 + '%';
    scrubKnob.style.left = p * 100 + '%';
    scrubTip.style.left = px + 'px';
    if (idx != null) {
      let k = idx, ci = 0;
      for (let i = 0; i < CH.length; i++) {
        if (k < CH[i].scenes.length) { ci = i; break; }
        k -= CH[i].scenes.length;
      }
      scrubTip.textContent = pad(ci + 1) + '/' + pad(CH.length) + ' · ' + T(CH[ci].name) + ' · 第 ' + (idx + 1) + '/' + totalScenes() + ' 屏';
    }
  }
  function renderScrub() {
    const t = totalScenes();
    if (t <= 1) return;
    paint(globalIdx() / (t - 1), globalIdx());
  }
  function scrubAt(clientX, commit) {
    const rr = scrubRail.getBoundingClientRect();
    const r = Math.max(0, Math.min(1, (clientX - rr.left) / rr.width));
    scrubIdx = posToIdx(r);
    paint(scrubIdx / (totalScenes() - 1), scrubIdx);
    if (commit) goGlobal(scrubIdx);
  }
  if (scrubEl) {
    scrubEl.addEventListener('pointerdown', function (e) {
      scrubbing = true;
      scrubEl.classList.add('drag');
      if (scrubEl.setPointerCapture) { try { scrubEl.setPointerCapture(e.pointerId); } catch (err) {} }
      scrubAt(e.clientX, false);
    });
    scrubEl.addEventListener('pointermove', function (e) { if (scrubbing) scrubAt(e.clientX, false); });
    scrubEl.addEventListener('pointerup', function (e) {
      if (!scrubbing) return;
      scrubbing = false;
      scrubEl.classList.remove('drag');
      scrubAt(e.clientX, true);
    });
    scrubEl.addEventListener('pointercancel', function () { scrubbing = false; scrubEl.classList.remove('drag'); });
  }

  /* ---------- 初始化 ---------- */
  const s = parseFloat(store.get('spd', '1'));
  if (SPEEDS.indexOf(s) > -1) state.spd = s;
  const th = store.get('theme', 'launch');
  if (THEMES.some((t) => t.id === th)) state.theme = th;
  state.style = store.get('style', 'lively');
  state.lang = store.get('lang', 'zh');
  if (!window.I18N[state.lang]) state.lang = 'zh';

  document.documentElement.dataset.style = state.style;
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.style.setProperty('--spd', state.spd);
  $('#langBtn').textContent = (window.LANGS.find((l) => l.id === state.lang) || {}).name || '中文';

  build();

  const m = /#c(\d+)s(\d+)/.exec(location.hash || '');
  if (m) {
    state.ci = Number(m[1]) - 1;
    state.si = Number(m[2]) - 1;
  }
  const qs = new URLSearchParams((location.hash.split('?')[1] || '') || location.search.replace(/^\?/, ''));
  if (qs.get('theme') && THEMES.some((t) => t.id === qs.get('theme'))) setTheme(qs.get('theme'));
  if (qs.get('style')) setStyle(qs.get('style'));

  render();
  buildPanel();
})();
