/* ============================================================
   东莞高中 · 分数线推算组件 v1
   用法：
     <div id="dg-calc"></div>
     <script src="schools.data.js"></script>
     <script src="calc.js"></script>
     <script>DGCalc.mount('#dg-calc')</script>

   算法（得分率法，跨年份可比）：
     R      = 各科得分 / 各科满分 的加权和 = 你的总分率
     line26 = 该校 2026 一志愿线（按赛道取：户籍/随迁/公费/自费）
     trend  = line26 - line25
     line27 = line26 + trend × K        K 默认 0.5（趋势延续一半），可关
     Δ      = R × 800 - line27          （换算回"分"，便于理解）
     Δ≥15 保 / 3~15 稳 / -8~3 冲 / <-8 不建议
   ============================================================ */
(function () {
  'use strict';

  var META = window.DG_META || { total: 800 };
  var TOTAL = META.total || 800;          // 2026 中考总分（分数线所在口径）
  var EXAM = META.examTotal2027 || 680;   // 2027 新中考总分：生地不计入，800 → 680
  var SCALE = EXAM / TOTAL;               // 分数线折算系数
  var SCHOOLS = window.DG_SCHOOLS || [];

  /* 按 2025/2026 东莞中考方案：语数英 360 + 道物化历 400 + 体育 40 = 800
     官方同分排位文本里「组合1（语数英）」「组合2（道物化历）」的最大值可反推。
     如 2027 方案有变，改这里即可，其余逻辑自动适配。 */
  var SUBJECTS = [
    { id: 'chinese', name: '语文', full: 120 },
    { id: 'math', name: '数学', full: 120 },
    { id: 'english', name: '英语', full: 120 },
    { id: 'physics', name: '物理', full: 100 },
    { id: 'chemistry', name: '化学', full: 100 },
    { id: 'politics', name: '道法', full: 100 },
    { id: 'history', name: '历史', full: 100 },
    { id: 'pe', name: '体育', full: 40 }
  ];

  var CSS = ''
    + '.dgc{--c1:var(--a1,#6b8cff);--c2:var(--a2,#ffb347);--c3:var(--a3,#46e0c0);'
    + '--bg:var(--card,#14171d);--bg2:var(--card2,#1b1f27);--tx:var(--text,#f4f6f9);'
    + '--mu:var(--muted,#8f96a0);--ln:var(--line,rgba(255,255,255,.12));'
    + 'font-family:var(--font,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif);'
    + 'color:var(--tx);max-width:1080px;margin:0 auto}'
    + '.dgc *{box-sizing:border-box}'
    + '.dgc-head{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px}'
    + '.dgc-head h3{margin:0;font-size:20px;font-weight:600;letter-spacing:.5px}'
    + '.dgc-head p{margin:0;font-size:13px;color:var(--mu);line-height:1.6}'
    + '.dgc-seg{display:inline-flex;background:var(--bg2);border:1px solid var(--ln);'
    + 'border-radius:999px;padding:3px;position:relative;gap:2px}'
    + '.dgc-seg button{position:relative;z-index:2;border:0;background:none;color:var(--mu);'
    + 'font:inherit;font-size:13px;padding:7px 15px;border-radius:999px;cursor:pointer;'
    + 'transition:color .28s var(--ease-out,cubic-bezier(.16,1,.3,1))}'
    + '.dgc-seg button[aria-pressed="true"]{color:var(--tx)}'
    + '.dgc-seg .ink{position:absolute;z-index:1;top:3px;bottom:3px;left:0;border-radius:999px;'
    + 'background:var(--c1);opacity:.22;transition:transform .4s cubic-bezier(.34,1.56,.64,1),width .4s cubic-bezier(.34,1.56,.64,1)}'
    + '.dgc-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:22px;align-items:start}'
    + '@media(max-width:860px){.dgc-grid{grid-template-columns:1fr}}'
    + '.dgc-card{background:var(--bg);border:1px solid var(--ln);border-radius:16px;padding:20px}'
    + '.dgc-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;align-items:center}'
    + '.dgc-lab{font-size:12px;color:var(--mu);letter-spacing:.6px;margin-bottom:6px}'
    + '.dgc-subs{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}'
    + '@media(max-width:520px){.dgc-subs{grid-template-columns:repeat(2,1fr)}}'
    + '.dgc-sub label{display:block;font-size:12px;color:var(--mu);margin-bottom:4px}'
    + '.dgc-sub label b{color:var(--tx);font-weight:500}'
    + '.dgc-sub input,.dgc-total input{width:100%;background:var(--bg2);border:1px solid var(--ln);'
    + 'color:var(--tx);font:inherit;font-size:16px;padding:9px 10px;border-radius:10px;text-align:center;'
    + 'transition:border-color .2s,box-shadow .2s}'
    + '.dgc-sub input:focus,.dgc-total input:focus{outline:none;border-color:var(--c1);box-shadow:0 0 0 3px rgba(107,140,255,.18)}'
    + '.dgc-sub input::-webkit-outer-spin-button,.dgc-sub input::-webkit-inner-spin-button{-webkit-appearance:none}'
    + '.dgc-sub input[type=number]{-moz-appearance:textfield}'
    + '.dgc-meta{display:flex;justify-content:space-between;font-size:12px;color:var(--mu);margin-top:10px}'
    + '.dgc-out{position:sticky;top:16px}'
    + '.dgc-score{display:flex;align-items:baseline;gap:10px;margin-bottom:2px}'
    + '.dgc-score b{font-size:56px;line-height:1;font-weight:600;letter-spacing:-1px;'
    + 'font-variant-numeric:tabular-nums;transition:color .3s}'
    + '.dgc-score span{font-size:13px;color:var(--mu)}'
    + '.dgc-rate{font-size:12px;color:var(--mu);margin-bottom:16px}'
    + '.dgc-bar{height:8px;border-radius:99px;background:var(--bg2);overflow:hidden;margin-bottom:6px}'
    + '.dgc-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--c1),var(--c3));'
    + 'transition:width .55s cubic-bezier(.16,1,.3,1)}'
    + '.dgc-scale{display:flex;justify-content:space-between;font-size:11px;color:var(--mu);margin-bottom:18px}'
    + '.dgc-list{display:flex;flex-direction:column;gap:2px;max-height:430px;overflow:auto;'
    + 'scrollbar-width:thin;margin:0 -6px;padding:0 6px}'
    + '.dgc-item{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;'
    + 'padding:9px 10px;border-radius:10px;opacity:0;transform:translateY(6px);'
    + 'animation:dgcIn .42s cubic-bezier(.16,1,.3,1) forwards}'
    + '@keyframes dgcIn{to{opacity:1;transform:none}}'
    + '.dgc-item:hover{background:var(--bg2)}'
    + '.dgc-item .nm{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.dgc-item .tw{font-size:11px;color:var(--mu)}'
    + '.dgc-item .ln{font-size:13px;font-variant-numeric:tabular-nums;color:var(--mu)}'
    + '.dgc-tag{font-size:11px;padding:2px 8px;border-radius:99px;white-space:nowrap}'
    + '.t-b{background:rgba(70,224,192,.15);color:var(--c3)}'
    + '.t-w{background:rgba(107,140,255,.16);color:var(--c1)}'
    + '.t-c{background:rgba(255,179,71,.16);color:var(--c2)}'
    + '.t-x{background:rgba(255,107,94,.14);color:#ff6b5e}'
    + '.t-n{background:rgba(143,150,160,.14);color:var(--mu)}'
    + '.dgc-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:14px 0 6px}'
    + '.dgc-sum div{background:var(--bg2);border-radius:10px;padding:8px 10px}'
    + '.dgc-sum em{display:block;font-size:11px;color:var(--mu);font-style:normal;letter-spacing:.5px}'
    + '.dgc-sum b{font-size:15px;font-weight:500;font-variant-numeric:tabular-nums}'
    + '.dgc-fine{font-size:11px;color:var(--mu);line-height:1.7;margin-top:14px;'
    + 'border-top:1px solid var(--ln);padding-top:10px}'
    + '.dgc-empty{font-size:12px;color:var(--mu);padding:26px 0;text-align:center}'
    + '.dgc-hint{font-size:12px;color:var(--mu);margin-right:2px;align-self:center}'
    + '.dgc-sub-note{font-size:10.5px;color:var(--dim,#5a616b);margin-top:3px;letter-spacing:.2px}'
    + '.dgc-scopenote{font-size:11px;color:var(--mu);margin:2px 0 8px;letter-spacing:.2px}'
    + '.dgc-scopenote b{color:var(--tx);font-weight:500}'
    + '.dgc-more{font-size:12px;color:var(--mu);text-align:center;padding:11px;margin-top:4px;'
    + 'border:1px dashed var(--ln);border-radius:10px;cursor:pointer;transition:color .2s,border-color .2s}'
    + '.dgc-more:hover{color:var(--tx);border-color:var(--line2,rgba(255,255,255,.22))}'
    + '.dgc-gt{display:flex;align-items:center;gap:7px;font-size:11px;color:var(--mu);'
    + 'letter-spacing:.4px;padding:13px 10px 5px;position:sticky;top:0;background:var(--bg);z-index:1}'
    + '.dgc-gt i{font-style:normal;font-size:10px;padding:1px 6px;border-radius:99px;'
    + 'background:var(--bg2);color:var(--dim,#5a616b)}'
    + '@media(prefers-reduced-motion:reduce){.dgc *{animation-duration:.01ms!important;transition-duration:.01ms!important}}';

  var state = { hukou: 'hz', minban: 'zf', scope: 'all', trend: 0.5, scores: {}, showAll: false };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function parseNum(v, max) {
    var n = parseFloat(v);
    if (isNaN(n) || n < 0) return 0;
    return Math.min(n, max);
  }

  /* 你的总分率 */
  function rate() {
    var got = 0, full = 0;
    SUBJECTS.forEach(function (s) {
      got += Math.min(state.scores[s.id] || 0, s.full);
      full += s.full;
    });
    return full ? got / full : 0;
  }

  /* 某校在所选赛道上的线 */
  function lineOf(sch, year) {
    var L = sch.lines || {};
    if (sch.type === '公办') {
      var a = L[state.hukou] && L[state.hukou][year];
      if (a) return a;
      return (L.zd && L.zd[year]) || 0;
    }
    var k = state.minban;
    return (L[k] && L[k][year]) || 0;
  }

  function predict(sch) {
    var l25 = lineOf(sch, '2025'), l26 = lineOf(sch, '2026');
    if (!l26) return null;
    var trend = l25 ? (l26 - l25) : 0;
    var pred = l26 + trend * state.trend;
    pred = Math.max(l26 - 30, Math.min(l26 + 30, pred));
    // 一律折算到 2027 的 680 分制再比较，避免跨年总分不同导致误判
    return { l25: l25, l26: l26, l27: pred * SCALE, trend: trend * SCALE,
             raw25: l25, raw26: l26 };
  }

  function grade(delta) {
    if (delta >= 15) return { k: 'b', t: '保底' };
    if (delta >= 3) return { k: 'w', t: '稳妥' };
    if (delta >= -8) return { k: 'c', t: '冲刺' };
    return { k: 'x', t: '较难' };
  }

  function mount(sel, opts) {
    var host = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!host) return;
    opts = opts || {};
    var root = el('div', 'dgc');
    var st = el('style', null, CSS);
    root.appendChild(st);

    var head = el('div', 'dgc-head');
    head.innerHTML = '<div><h3>这些分，能对上哪所高中</h3>'
      + '<p>按得分率换算，比「直接减分」可靠；但仍是估算，不是录取承诺。</p></div>';
    var segH = el('div', 'dgc-seg');
    [['hz', '本市户籍'], ['sq', '随迁子女']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.dataset.v = p[0];
      b.setAttribute('aria-pressed', p[0] === state.hukou);
      b.onclick = function () { state.hukou = p[0]; sync(); };
      segH.appendChild(b);
    });
    segH.appendChild(el('i', 'ink'));
    head.insertAdjacentHTML('beforeend', '<span class="dgc-hint">你是</span>');
    head.appendChild(segH);
    root.appendChild(head);

    /* ---- 表单 ---- */
    var grid = el('div', 'dgc-grid');
    var left = el('div', 'dgc-card');

    var segM = el('div', 'dgc-seg');
    [['gf', '民办公费'], ['zf', '民办自费']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.dataset.m = p[0];
      b.setAttribute('aria-pressed', p[0] === state.minban);
      b.onclick = function () { state.minban = p[0]; sync(); };
      segM.appendChild(b);
    });
    segM.appendChild(el('i', 'ink'));
    var rowTop = el('div', 'dgc-row');
    rowTop.innerHTML = '<div><div class="dgc-lab">民办按哪条线</div>'
      + '<div class="dgc-sub-note">公办不受此项影响，一直按「户籍/随迁」</div></div>';
    rowTop.appendChild(segM);
    left.appendChild(rowTop);

    var segS = el('div', 'dgc-seg');
    [['all', '全部'], ['pub', '只看公办'], ['pri', '只看民办']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.dataset.s = p[0];
      b.setAttribute('aria-pressed', p[0] === state.scope);
      b.onclick = function () { state.scope = p[0]; sync(); };
      segS.appendChild(b);
    });
    segS.appendChild(el('i', 'ink'));
    var rowScope = el('div', 'dgc-row');
    rowScope.innerHTML = '<div><div class="dgc-lab">看哪些学校</div></div>';
    rowScope.appendChild(segS);
    left.appendChild(rowScope);

    var subs = el('div', 'dgc-subs');
    var inputs = {};
    SUBJECTS.forEach(function (s) {
      var d = el('div', 'dgc-sub');
      d.innerHTML = '<label>' + s.name + ' <b>/' + s.full + '</b></label>';
      var inp = document.createElement('input');
      inp.type = 'number';
      inp.min = 0; inp.max = s.full; inp.step = 0.5;
      inp.placeholder = '—';
      inp.inputMode = 'decimal';
      inp.oninput = function () {
        state.scores[s.id] = parseNum(inp.value, s.full);
        sync();
      };
      d.appendChild(inp);
      inputs[s.id] = inp;
      subs.appendChild(d);
    });
    left.appendChild(subs);

    var metaRow = el('div', 'dgc-meta');
    metaRow.innerHTML = '<span>满分合计 ' + SUBJECTS.reduce(function (a, s) { return a + s.full; }, 0)
      + '（按 2026 方案，仅用于算得分率）</span><span>可直接填这次期中，也可填预估</span>';
    left.appendChild(metaRow);

    var hint = el('div', 'dgc-fine');
    hint.innerHTML = '留空按 0 计。2027 年东莞新中考总分由 800 改为 680（生物、地理不再计入总分），'
      + '所以分数线已统一折算到 680 分制再比。公式：Δ = 得分率 × 680 − 折算线，'
      + '折算线 = (2026线 + (2026−2025)×0.5) × 680/800。各科满分仍按 2026 方案填，仅用于算得分率。';
    left.appendChild(hint);

    /* ---- 结果 ---- */
    var right = el('div', 'dgc-card dgc-out');
    var scoreBox = el('div', 'dgc-score');
    scoreBox.innerHTML = '<b id="dgcV">0</b><span>分 / ' + EXAM + '（2027 口径推算）</span>';
    right.appendChild(scoreBox);
    var rateBox = el('div', 'dgc-rate', '得分率 0.0%');
    right.appendChild(rateBox);
    var bar = el('div', 'dgc-bar');
    bar.innerHTML = '<i style="width:0%"></i>';
    right.appendChild(bar);
    var scale = el('div', 'dgc-scale');
    scale.innerHTML = '<span>0</span><span>' + Math.round(EXAM / 2) + '</span><span>'
      + Math.round(EXAM * 0.75) + '</span><span>' + EXAM + '</span>';
    right.appendChild(scale);
    var sum = el('div', 'dgc-sum');
    right.appendChild(sum);
    var scopeNote = el('div', 'dgc-scopenote');
    right.appendChild(scopeNote);
    var list = el('div', 'dgc-list');
    right.appendChild(list);
    var fine = el('div', 'dgc-fine');
    fine.innerHTML = '来源：东莞市教育局 2025/2026 普通高中录取分数线（第一志愿）。'
      + '2027 招生计划与名额分配变化未计入，结果仅供定位参考。';
    right.appendChild(fine);

    grid.appendChild(left);
    grid.appendChild(right);
    root.appendChild(grid);
    host.appendChild(root);

    function ink(seg) {
      var on = seg.querySelector('[aria-pressed="true"]');
      var box = seg.querySelector('.ink');
      if (!on || !box) return;
      box.style.width = on.offsetWidth + 'px';
      box.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    }

    function sync() {
      root.querySelectorAll('.dgc-seg').forEach(function (seg) {
        seg.querySelectorAll('button').forEach(function (b) {
          var on = (b.dataset.v && b.dataset.v === state.hukou)
            || (b.dataset.m && b.dataset.m === state.minban)
            || (b.dataset.s && b.dataset.s === state.scope);
          b.setAttribute('aria-pressed', !!on);
        });
        ink(seg);
      });

      var R = rate();
      var est = Math.round(R * EXAM);
      var v = root.querySelector('#dgcV');
      if (v) v.textContent = est;
      rateBox.textContent = '得分率 ' + (R * 100).toFixed(1) + '%'
        + (R > 0 ? ' · 折算 2027 口径 ' + est + ' 分' : ' · 还没填分');
      bar.firstChild.style.width = Math.min(100, R * 100) + '%';

      var rows = [];
      SCHOOLS.forEach(function (s) {
        if (state.scope === 'pub' && s.type !== '公办') return;
        if (state.scope === 'pri' && s.type !== '民办') return;
        var p = predict(s);
        if (!p) return;
        var d = R * EXAM - p.l27;
        rows.push({ s: s, p: p, d: d, g: grade(d) });
      });
      rows.sort(function (a, b) {
        var ord = { c: 0, w: 1, b: 2, x: 3 };
        if (ord[a.g.k] !== ord[b.g.k]) return ord[a.g.k] - ord[b.g.k];
        // 冲刺 / 稳妥 / 保底：组内好学校优先（线高的在前）
        // 较难：反过来，差得最少的在前 —— 差 131 分的排最后，否则一屏全是够不着的
        if (a.g.k === 'x') return a.p.l27 - b.p.l27;
        return b.p.l27 - a.p.l27;
      });

      var cnt = { b: 0, w: 0, c: 0, x: 0 };
      rows.forEach(function (r) { cnt[r.g.k]++; });
      var nPub = rows.filter(function (r) { return r.s.type === '公办'; }).length;
      var nPri = rows.length - nPub;
      scopeNote.innerHTML = '公办 <b>' + nPub + '</b> 所按' + (state.hukou === 'hz' ? '户籍线' : '随迁线')
        + '　·　民办 <b>' + nPri + '</b> 所按' + (state.minban === 'gf' ? '公费线' : '自费线');
      sum.innerHTML = '<div><em>可冲</em><b>' + cnt.c + ' 所</b></div>'
        + '<div><em>稳妥</em><b>' + cnt.w + ' 所</b></div>'
        + '<div><em>保底</em><b>' + cnt.b + ' 所</b></div>'
        + '<div><em>较难</em><b>' + cnt.x + ' 所</b></div>';

      if (!R) {
        list.innerHTML = '<div class="dgc-empty">填上分数，这里会按冲刺 / 稳妥 / 保底排出来</div>';
        return;
      }
      list.innerHTML = '';
      var trackTxt = state.hukou === 'hz' ? '户籍生' : '随迁子女';
      var mbTxt = state.minban === 'gf' ? '公费生' : '自费生';
      var shown = rows.filter(function (r) { return state.showAll || r.g.k !== 'x'; });
      if (!shown.length && rows.length) shown = rows.slice();
      var GT = { c: '冲刺 · 差一点够得着', w: '稳妥 · 正常发挥能上', b: '保底 · 失手也在这', x: '较难 · 差 8 分以上' };
      var lastK = '';
      shown.forEach(function (r, i) {
        if (r.g.k !== lastK) {
          lastK = r.g.k;
          list.appendChild(el('div', 'dgc-gt', GT[r.g.k]
            + '<i>' + cnt[r.g.k] + '</i>'));
        }
        var it = el('div', 'dgc-item');
        it.style.animationDelay = Math.min(i * 12, 400) + 'ms';
        var floor = (r.p.l26 <= 480) ? ' · 卡控制线' : '';
        var feeTxt = '';
        if (r.s.type !== '公办' && r.s.fee && r.s.fee.zf) {
          feeTxt = ' · 自费 ' + (r.s.fee.zf / 10000).toFixed(1).replace('.0', '') + '万/学期';
        }
        var sub = r.s.town + ' · ' + r.s.type + ' · '
          + (r.s.type === '公办' ? trackTxt : mbTxt) + floor + feeTxt
          + (r.s.note ? ' · ' + r.s.note : '');
        it.innerHTML = '<div><div class="nm">' + r.s.name + '</div>'
          + '<div class="tw">' + sub + '</div></div>'
          + '<div class="ln">' + Math.round(r.p.l27) + '</div>'
          + '<div><span class="dgc-tag t-' + r.g.k + '">' + (r.d >= 0 ? '+' : '') + Math.round(r.d) + '</span></div>';
        it.title = r.s.name + '｜2025 ' + (r.p.l25 || '—') + ' → 2026 ' + r.p.l26
          + '｜预测 2027 ' + Math.round(r.p.l27) + '｜你差 ' + Math.round(r.d) + ' 分';
        list.appendChild(it);
      });

      if (!state.showAll && cnt.x && shown.length < rows.length) {
        var more = el('div', 'dgc-more', '还有 ' + cnt.x + ' 所差 8 分以上 · 展开看看');
        more.onclick = function () { state.showAll = true; sync(); };
        list.appendChild(more);
      } else if (state.showAll && cnt.x) {
        var less = el('div', 'dgc-more', '收起');
        less.onclick = function () { state.showAll = false; sync(); };
        list.appendChild(less);
      }
    }

    window.addEventListener('resize', function () {
      root.querySelectorAll('.dgc-seg').forEach(ink);
    });
    // 首帧后再量宽度，否则 offsetWidth 为 0
    requestAnimationFrame(function () { sync(); });

    return { refresh: sync, state: state };
  }

  window.DGCalc = {
    mount: mount,
    subjects: SUBJECTS,
    predict: predict,
    rate: rate,
    state: state
  };
})();
