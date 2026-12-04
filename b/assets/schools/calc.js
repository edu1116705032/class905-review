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
  /* 2027 起东莞中考：8 科计分，卷面 800 折算为 680。
     权重见东莞市教育局《深化高中阶段学校考试招生制度改革的实施意见》：
       语数英 120×1 · 物理 100×0.8 · 化学/道法/历史/体育 100×0.6
     体育 100×0.6 = 60，与「学校已折好 60 分」一致。 */
  var SUBJECTS = [
    { id: 'chinese', name: '语文', full: 120, w: 1 },
    { id: 'math', name: '数学', full: 120, w: 1 },
    { id: 'english', name: '英语', full: 120, w: 1 },
    { id: 'physics', name: '物理', full: 100, w: 0.8 },
    { id: 'chemistry', name: '化学', full: 100, w: 0.6 },
    { id: 'politics', name: '道法', full: 100, w: 0.6 },
    { id: 'history', name: '历史', full: 100, w: 0.6 },
    { id: 'pe', name: '体育', full: 100, w: 0.6, pe: true }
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
    + '.dgc-detailbtn{margin-top:12px;width:100%;background:var(--bg2);border:1px solid var(--ln);'
    + 'color:var(--tx);font:inherit;font-size:12px;padding:10px;border-radius:10px;cursor:pointer;'
    + 'transition:background .2s,border-color .2s,color .2s}'
    + '.dgc-detailbtn:hover{border-color:var(--line2,rgba(255,255,255,.22));color:var(--c3)}'
    + '.dgc-score b.bump{animation:dgcBump .34s cubic-bezier(.34,1.56,.64,1)}'
    + '@keyframes dgcBump{0%{transform:scale(1)}38%{transform:scale(1.07)}100%{transform:scale(1)}}'
    + '.dgc-detail.on{animation:dgcIn .32s cubic-bezier(.16,1,.3,1)}'
    + '.dgc-detail{display:none;margin-top:10px;padding:4px 2px 0}'
    + '.dgc-detail.on{display:block}'
    + '.dgc-drow{display:grid;grid-template-columns:1fr auto 60px;gap:8px;align-items:center;'
    + 'font-size:12px;padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.06)}'
    + '.dgc-drow:last-child{border-bottom:0}'
    + '.dgc-drow span{color:var(--tx)}'
    + '.dgc-drow i{font-style:normal;color:var(--mu);font-size:11px;font-variant-numeric:tabular-nums}'
    + '.dgc-drow b{text-align:right;font-weight:500;font-variant-numeric:tabular-nums}'
    + '.dgc-drow.tot span,.dgc-drow.tot b{color:var(--c3)}'
    + '.dgc-more{font-size:12px;color:var(--mu);text-align:center;padding:11px;margin-top:4px;'
    + 'border:1px dashed var(--ln);border-radius:10px;cursor:pointer;transition:color .2s,border-color .2s}'
    + '.dgc-more:hover{color:var(--tx);border-color:var(--line2,rgba(255,255,255,.22))}'
    + '.dgc-gt{display:flex;align-items:center;gap:7px;font-size:11px;color:var(--mu);'
    + 'letter-spacing:.4px;padding:13px 10px 5px;position:sticky;top:0;background:var(--bg);z-index:1}'
    + '.dgc-gt i{font-style:normal;font-size:10px;padding:1px 6px;border-radius:99px;'
    + 'background:var(--bg2);color:var(--dim,#5a616b)}'
    + '@media(prefers-reduced-motion:reduce){.dgc *{animation-duration:.01ms!important;transition-duration:.01ms!important}}';

  var state = { hukou: 'hz', minban: 'zf', scope: 'all', trend: 0.5, scores: {}, showAll: false,
                rule: 'B', peMode: '60', showDetail: false };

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

  /* 两版折分规则
     A：所有分数加起来 × 0.85（粗暴等比，800→680）
     B：按 2027 官方权重逐科折算后相加（语数英×1、物理×0.8、化/道/历/体×0.6）
     体育：peMode='60' 表示学校已折好，直接填 60 分制；='100' 则填卷面分由工具折。 */
  function peValue() {
    var raw = state.scores.pe || 0;
    return state.peMode === '60' ? Math.min(raw, 60) : Math.min(raw, 100);
  }

  function converted() {
    var total = 0, detail = [];
    SUBJECTS.forEach(function (s) {
      var isPe = !!s.pe;
      var cap = isPe && state.peMode === '60' ? 60 : s.full;
      var raw = Math.min(state.scores[s.id] || 0, cap);
      var val;
      if (state.rule === 'A') {
        // 等比 0.85：体育若填的是已折好的 60 分制，先还原成 100 卷面再折
        var base = isPe && state.peMode === '60' ? raw / 0.6 : raw;
        val = base * 0.85;
      } else if (isPe) {
        val = state.peMode === '60' ? raw : raw * 0.6;
      } else {
        val = raw * s.w;
      }
      total += val;
      detail.push({ name: s.name, raw: raw, val: val, cap: cap, w: s.w });
    });
    return { total: total, detail: detail };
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
      + '<p>2027 东莞新中考总分 680：可切「按官方权重」或「全部 ×0.85」两种折分算法。结果仍是估算，不是录取承诺。</p></div>';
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

    /* ---- 折分规则：两版 ---- */
    var rowRule = el('div', 'dgc-row');
    rowRule.innerHTML = '<div><div class="dgc-lab">折分规则</div>'
      + '<div class="dgc-sub-note">2027 中考总分 680，两种算法都给</div></div>';
    var segR = el('div', 'dgc-seg');
    [['B', '按 2027 权重'], ['A', '全部 ×0.85']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.dataset.r = p[0];
      b.setAttribute('aria-pressed', p[0] === state.rule);
      b.onclick = function () { state.rule = p[0]; sync(); };
      segR.appendChild(b);
    });
    segR.appendChild(el('i', 'ink'));
    rowRule.appendChild(segR);
    left.appendChild(rowRule);

    /* ---- 体育怎么填 ---- */
    var rowPe = el('div', 'dgc-row');
    rowPe.innerHTML = '<div><div class="dgc-lab">体育成绩</div>'
      + '<div class="dgc-sub-note">学校已按 100×0.6 折成 60 分的，直接填 60 分制</div></div>';
    var segPe = el('div', 'dgc-seg');
    [['60', '已折好（60）'], ['100', '卷面（100）']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.dataset.p = p[0];
      b.setAttribute('aria-pressed', p[0] === state.peMode);
      b.onclick = function () {
        state.peMode = p[0];
        var pe = parseFloat(state.scores.pe || 0);
        var cap = p[0] === '60' ? 60 : 100;
        if (pe > cap) { state.scores.pe = cap; inputs.pe.value = cap; }
        sync();
      };
      segPe.appendChild(b);
    });
    segPe.appendChild(el('i', 'ink'));
    rowPe.appendChild(segPe);
    left.appendChild(rowPe);

    var subs = el('div', 'dgc-subs');
    var inputs = {};
    SUBJECTS.forEach(function (s) {
      var d = el('div', 'dgc-sub');
      var isPe = !!s.pe;
      var cap = isPe && state.peMode === '60' ? 60 : s.full;
      d.innerHTML = '<label>' + s.name + ' <b class="cap-' + s.id + '">/' + cap + '</b></label>';
      var inp = document.createElement('input');
      inp.type = 'number';
      inp.min = 0; inp.max = cap; inp.step = 0.5;
      inp.placeholder = '—';
      inp.inputMode = 'decimal';
      if (isPe) inp.value = state.scores.pe || '';
      inp.oninput = function () {
        state.scores[s.id] = parseNum(inp.value, cap);
        sync();
      };
      d.appendChild(inp);
      inputs[s.id] = inp;
      subs.appendChild(d);
    });
    left.appendChild(subs);

    var metaRow = el('div', 'dgc-meta');
    metaRow.innerHTML = '<span>卷面合计 800 → 折算 680</span>'
      + '<span>可填这次期中，也可填预估</span>';
    left.appendChild(metaRow);

    var detBtn = el('button', 'dgc-detailbtn', '查看每科折算明细 ▾');
    detBtn.type = 'button';
    detBtn.onclick = function () {
      state.showDetail = !state.showDetail;
      sync();
    };
    left.appendChild(detBtn);
    var detBox = el('div', 'dgc-detail');
    left.appendChild(detBox);

    var hint = el('div', 'dgc-fine');
    hint.innerHTML = '留空按 0 计。<b>规则 A</b>：所有分数相加 × 0.85（800→680 的等比粗算）。'
      + '<b>规则 B</b>：按东莞市教育局 2027 新中考权重逐科折算——语数英 ×1、物理 ×0.8、'
      + '化学/道法/历史/体育 ×0.6，四舍五入取整，合计 680。'
      + '体育若学校已折好 60 分，切到「已折好」直接填，规则 B 下不再重复折算。';
    left.appendChild(hint);

    /* ---- 结果 ---- */
    var right = el('div', 'dgc-card dgc-out');
    var scoreBox = el('div', 'dgc-score');
    scoreBox.innerHTML = '<b id="dgcV">0</b><span>分 / ' + EXAM + '（2027 折算）</span>';
    right.appendChild(scoreBox);
    var rateBox = el('div', 'dgc-rate', '折分方式同上 · 还没填分');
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
            || (b.dataset.s && b.dataset.s === state.scope)
            || (b.dataset.r && b.dataset.r === state.rule)
            || (b.dataset.p && b.dataset.p === state.peMode);
          b.setAttribute('aria-pressed', !!on);
        });
        ink(seg);
      });

      var CV = converted();
      var est = Math.round(CV.total);
      var v = root.querySelector('#dgcV');
      if (v) {
        if (v.textContent !== String(est)) {
          v.textContent = est;
          v.classList.remove('bump');
          void v.offsetWidth;
          v.classList.add('bump');
        }
      }
      var ruleTxt = state.rule === 'A' ? '规则 A · 全部 ×0.85' : '规则 B · 2027 官方权重';
      rateBox.textContent = ruleTxt + (CV.total > 0 ? ' · 折算后 ' + est + ' / ' + EXAM : ' · 还没填分');
      bar.firstChild.style.width = Math.min(100, (CV.total / EXAM) * 100) + '%';

      // 体育满分标记随模式切换
      var capPe = root.querySelector('.cap-pe');
      if (capPe) capPe.textContent = '/' + (state.peMode === '60' ? 60 : 100);
      var peInput = inputs.pe;
      if (peInput) { peInput.max = state.peMode === '60' ? 60 : 100; }

      // 每科折算明细
      if (detBtn && detBox) {
        detBtn.textContent = (state.showDetail ? '收起明细 ▴' : '查看每科折算明细 ▾');
        detBox.className = 'dgc-detail' + (state.showDetail ? ' on' : '');
        if (state.showDetail) {
          detBox.innerHTML = CV.detail.map(function (d) {
            var isPe = d.name === '体育';
            var coef, expr;
            if (state.rule === 'A') {
              coef = 0.85;
              expr = (isPe && state.peMode === '60')
                ? d.raw + ' → 卷面 ' + Math.round(d.raw / 0.6) + ' × 0.85'
                : d.raw + ' × 0.85';
            } else if (isPe && state.peMode === '60') {
              coef = 1;
              expr = d.raw + '（已折好，不再乘）';
            } else {
              coef = d.w;
              expr = d.raw + ' × ' + d.w;
            }
            return '<div class="dgc-drow"><span>' + d.name + '</span>'
              + '<i>' + expr + '</i>'
              + '<b>' + (Math.round(d.val * 10) / 10) + '</b></div>';
          }).join('') + '<div class="dgc-drow tot"><span>合计</span><i></i><b>' + est + '</b></div>';
        }
      }

      var rows = [];
      SCHOOLS.forEach(function (s) {
        if (state.scope === 'pub' && s.type !== '公办') return;
        if (state.scope === 'pri' && s.type !== '民办') return;
        var p = predict(s);
        if (!p) return;
        var d = est - p.l27;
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

      if (!CV.total) {
        sum.innerHTML = '<div><em>可冲</em><b>—</b></div><div><em>稳妥</em><b>—</b></div>'
          + '<div><em>保底</em><b>—</b></div><div><em>较难</em><b>—</b></div>';
        scopeNote.textContent = '填上分数后，这里会显示各档多少所';
        list.innerHTML = '<div class="dgc-empty">填上分数，这里会按冲刺 / 稳妥 / 保底排出来</div>';
        return;
      }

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
    converted: converted,
    state: state
  };
})();
