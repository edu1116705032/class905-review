/* ============================================================
   东莞高中 · 页面逻辑
   依赖 schools.data.js（DG_SCHOOLS / DG_META）
   ============================================================ */
(function () {
  'use strict';

  var S = window.DG_SCHOOLS || [];
  var state = { onlyOfficial: localStorage.getItem('dgOnlyOfficial') === '1' || location.search.indexOf('off=1') > -1 };
  var M = window.DG_META || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 取数工具 ---------- */
  function base(s, y) {
    var L = s.lines || {};
    if (s.type === '公办') return (L.hz && L.hz[y]) || (L.gf && L.gf[y]) || null;
    return (L.gf && L.gf[y]) || (L.zf && L.zf[y]) || null;
  }
  function feeText(s) {
    var f = s.fee || {};
    if (s.type === '公办') return f.tuition ? f.tuition : '—';
    if (f.zf) return (f.zf / 10000).toFixed(1).replace('.0', '') + ' 万';
    return '—';
  }
  function tierClass(s) { return s.tier || 'N'; }

  /* ---------- Hero 数字滚动 ---------- */
  function animateNum(el, to, dur) {
    var t0 = performance.now();
    dur = dur || 900;
    function step(t) {
      // iframe / 跨文档时 rAF 时间戳与 performance.now() 基准可能不同，先夹住再算
      var p = Math.max(0, Math.min(1, (t - t0) / dur));
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  (function stats() {
    var pub = S.filter(function (s) { return s.type === '公办'; }).length;
    var pri = S.filter(function (s) { return s.type === '民办'; }).length;
    var plan = S.reduce(function (a, s) { return a + ((s.plan && s.plan.total) || 0); }, 0);
    var items = [
      [S.length, '所普通高中'],
      [pub, '所公办'],
      [pri, '所民办'],
      [plan, '2026 招生计划（人）']
    ];
    var host = $('#stats');
    items.forEach(function (it, i) {
      var d = document.createElement('div');
      d.className = 'stat';
      d.innerHTML = '<i></i><b>0</b><span>' + it[1] + '</span>';
      host.appendChild(d);
      setTimeout(function () { animateNum($('b', d), it[0]); }, 120 + i * 90);
    });
  })();

  /* ---------- 顶栏 Tab 水滴 ---------- */
  var tabState = 'all';
  function ink() {
    var box = $('#tabs i');
    var on = $('#tabs button[aria-pressed="true"]');
    if (!on || !box) return;
    box.style.width = on.offsetWidth + 'px';
    box.style.transform = 'translateX(' + on.offsetLeft + 'px)';
  }
  $('#tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    tabState = b.dataset.t;
    $$('#tabs button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    ink();
    render(true);
  });

  /* ---------- 片区快筛 ---------- */
  var areas = ['全部'];
  S.forEach(function (s) { if (areas.indexOf(s.area) < 0 && s.area !== '待核') areas.push(s.area); });
  var areaState = '全部';
  var areaHost = $('#areaChips');
  areas.forEach(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = a;
    b.setAttribute('aria-pressed', a === '全部');
    b.onclick = function () {
      areaState = a;
      $$('.chip', areaHost).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      render(true);
    };
    areaHost.appendChild(b);
  });

  /* ---------- 筛选抽屉 ---------- */
  var sheet = $('#sheet'), sheetBg = $('#sheetBg');
  function openSheet(v) {
    sheet.classList.toggle('show', v);
    sheetBg.classList.toggle('show', v);
  }
  $('#filterBtn').onclick = function () { openSheet(true); };
  sheetBg.onclick = function () { openSheet(false); };
  $('#doneBtn').onclick = function () { openSheet(false); };

  var sorts = [
    ['line-desc', '分数线 高→低'],
    ['line-asc', '分数线 低→高'],
    ['plan-desc', '计划 多→少'],
    ['fee-asc', '学费 低→高']
  ];
  var sortState = 'line-desc';
  var sortHost = $('#sortChips');
  sorts.forEach(function (p) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = p[1];
    b.setAttribute('aria-pressed', p[0] === sortState);
    b.onclick = function () {
      sortState = p[0];
      $$('.chip', sortHost).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      render(true);
    };
    sortHost.appendChild(b);
  });

  $('#fmin').oninput = $('#fmax').oninput = function () { render(true); };
  $('#resetBtn').onclick = function () {
    $('#fmin').value = ''; $('#fmax').value = '';
    sortState = 'line-desc';
    $$('.chip', sortHost).forEach(function (x, i) { x.setAttribute('aria-pressed', i === 0); });
    areaState = '全部';
    $$('.chip', areaHost).forEach(function (x, i) { x.setAttribute('aria-pressed', i === 0); });
    tabState = 'all';
    $$('#tabs button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.t === 'all'); });
    ink(); render(true);
  };

  var offBtn = $('#offBtn');
  function paintOff() {
    offBtn.setAttribute('aria-pressed', state.onlyOfficial);
    offBtn.textContent = state.onlyOfficial ? '只看官方 ✓' : '只看官方';
    offBtn.style.background = state.onlyOfficial ? 'rgba(70,224,192,.16)' : '';
    offBtn.style.borderColor = state.onlyOfficial ? 'rgba(70,224,192,.55)' : '';
    offBtn.style.color = state.onlyOfficial ? '#7fe6cd' : '';
  }
  offBtn.onclick = function () {
    state.onlyOfficial = !state.onlyOfficial;
    localStorage.setItem('dgOnlyOfficial', state.onlyOfficial ? '1' : '0');
    paintOff();
    if (dt.classList.contains('show')) closeDetail();
  };
  paintOff();

  var qInput = $('#q');
  var qt = null;
  qInput.oninput = function () {
    clearTimeout(qt);
    qt = setTimeout(function () { render(true); }, 120);
  };

  /* ---------- 表格渲染 ---------- */
  var tbody = $('#tbody');
  function render(stagger) {
    var q = qInput.value.trim();
    var min = parseFloat($('#fmin').value), max = parseFloat($('#fmax').value);

    var rows = S.filter(function (s) {
      if (tabState !== 'all' && s.type !== tabState) return false;
      if (areaState !== '全部' && s.area !== areaState) return false;
      if (q && (s.name + s.town + (s.addr && s.addr.text) + (s.note || '')).indexOf(q) < 0) return false;
      var b = base(s, '2026');
      if (!isNaN(min) && (!b || b < min)) return false;
      if (!isNaN(max) && (!b || b > max)) return false;
      return true;
    });

    var noData = rows.filter(function (s) { return !base(s, '2026'); });
    rows = rows.filter(function (s) { return !!base(s, '2026'); });

    rows.sort(function (a, b) {
      if (sortState === 'line-asc') return base(a, '2026') - base(b, '2026');
      if (sortState === 'plan-desc') return ((b.plan && b.plan.total) || 0) - ((a.plan && a.plan.total) || 0);
      if (sortState === 'fee-asc') {
        var fa = (a.fee && (a.fee.tuition || a.fee.zf)) || 9e9;
        var fb = (b.fee && (b.fee.tuition || b.fee.zf)) || 9e9;
        return fa - fb;
      }
      return base(b, '2026') - base(a, '2026');
    });
    rows = rows.concat(noData);

    tbody.innerHTML = '';
    rows.forEach(function (s, i) {
      var b26 = base(s, '2026'), b25 = base(s, '2025');
      var tr = document.createElement('tr');
      tr.dataset.no = s.no;
      tr.tabIndex = 0;
      if (stagger) {
        tr.className = 'row-in';
        tr.style.animationDelay = Math.min(i * 13, 340) + 'ms';
      }
      var trend = (b26 && b25) ? (b26 - b25) : null;
      var trendHtml = trend === null ? '<span class="flat">—</span>'
        : trend > 0 ? '<span class="up">↑' + trend + '</span>'
          : trend < 0 ? '<span class="dn">↓' + Math.abs(trend) + '</span>'
            : '<span class="flat">0</span>';

      var sub = base(s, '2026') ? (s.note || '') : '2026 普高名单中无此校';
      if (sub.length > 16) {
        var cut = sub.slice(0, 15);
        var k = cut.search(/[（(，,]/);
        sub = k > 6 ? cut.slice(0, k) : cut + '…';
      }

      tr.innerHTML =
        '<td><span class="tier ' + tierClass(s) + '">' + (s.tier || '–') + '</span></td>' +
        '<td><div class="nm">' + s.name + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</td>' +
        '<td class="tow">' + s.type + '</td>' +
        '<td class="tow">' + s.town + '</td>' +
        '<td class="num">' + (b25 || '—') + '</td>' +
        '<td class="num ' + (b26 ? 'hot' : '') + '">' + (b26 || '—') + '</td>' +
        '<td>' + trendHtml + '</td>' +
        '<td class="num">' + ((s.plan && s.plan.total) || '—') + '</td>' +
        '<td class="num">' + feeText(s) + '</td>';
      tbody.appendChild(tr);
    });

    var total = rows.length;
    var pub = rows.filter(function (s) { return s.type === '公办'; }).length;
    $('#cnt').innerHTML = '共 <b>' + total + '</b> 所 · 公办 ' + pub + ' / 民办 ' + (total - pub);
  }

  /* ---------- 详情 ---------- */
  var dt = $('#dt'), dtCard = $('#dtCard');
  var lastFocus = null;

  function lineCell(label, y25, y26) {
    if (!y25 && !y26) return '';
    if (y26) {
      return '<div><em>' + label + '</em><b>' + y26 + '<small>' + (y25 ? '2025 ' + y25 : '') + '</small></b></div>';
    }
    return '<div><em>' + label + '</em><b>' + y25 + '<small>2025（2026 未招）</small></b></div>';
  }

  function openDetail(no, ev) {
    var s = S.filter(function (x) { return x.no === +no; })[0];
    if (!s) return;
    var L = s.lines || {}, P = s.plan, F = s.fee, A = s.addr || {};
    var isPub = s.type === '公办';

    var cells = '';
    if (isPub) {
      cells += lineCell('本市户籍', L.hz && L.hz['2025'], L.hz && L.hz['2026']);
      cells += lineCell('随迁子女', L.sq && L.sq['2025'], L.sq && L.sq['2026']);
      cells += lineCell('走读生', L.zd && L.zd['2025'], L.zd && L.zd['2026']);
    } else {
      cells += lineCell('公费生', L.gf && L.gf['2025'], L.gf && L.gf['2026']);
      cells += lineCell('自费生', L.zf && L.zf['2025'], L.zf && L.zf['2026']);
    }
    if (!cells) cells = '<div><em>录取线</em><b class="none">官方名单中无数据</b></div>';

    var planTxt = '—';
    if (P) {
      var bits = [];
      if (P.hz) bits.push('户籍生 ' + P.hz);
      if (P.sq) bits.push('随迁子女 ' + P.sq);
      if (P.gf) bits.push('公费生 ' + P.gf);
      if (P.zf) bits.push('自费生 ' + P.zf);
      if (P.other) bits.push(P.other);
      planTxt = '共 <b>' + P.total + '</b> 人' + (bits.length ? '（' + bits.join(' · ') + '）' : '')
        + (P.note ? '<br><span style="color:var(--dim)">' + P.note + '</span>' : '');
    }

    var feeTxt;
    if (isPub) {
      feeTxt = '学费 <b>' + (F && F.tuition ? F.tuition + ' 元/学期' : '待核') + '</b>'
        + (F && F.tier ? '　<span style="color:var(--dim)">' + F.tier + '（公办学费三档：普通 965 / 市一级 1060 / 省一级 1150）</span>' : '');
    } else if (F) {
      feeTxt = '公费生 <b>' + (F.gf ? F.gf + ' 元' : '—') + '</b> / 学期'
        + '<br>自费生 <b>' + (F.zf ? F.zf.toLocaleString('en-US') + ' 元' : '—') + '</b> / 学期'
        + (F.room ? '<br>住宿费 <b>' + F.room + ' 元</b> / 学期' : '');
    } else {
      feeTxt = '<span class="none">该赛道未招生</span>';
    }

    var notes = [];
    if (s.note) notes.push(s.note);
    if (s.townNote) notes.push('<span class="warn">' + s.townNote + '</span>');
    if (A.extra && A.extra !== '待核') notes.push('地址备注：' + A.extra);
    if (!base(s, '2026')) notes.push('<span class="warn">2026 年普通高中录取名单中未出现该校，线上数据仅供核对。</span>');
    if (s.life && s.life.conflict) notes.push('<span class="warn">口径差异：' + s.life.conflict + '</span>');

    /* ---------- 生活信息（带来源角标） ---------- */
    var L = s.life || null;
    var onlyOff = state.onlyOfficial;
    var BASE_LV = { 1: 'A', 2: 'A', 5: 'A', 7: 'A', 29: 'A', 45: 'A', 50: 'A', 62: 'A' };
    function badge(lv) {
      var t = lv === 'A' ? '官方' : (lv === 'C' ? '学生' : '汇总');
      return '<i class="bd bd-' + lv + '" title="' + (lv === 'A' ? '官方来源' : lv === 'C' ? '学生分享' : '汇总帖') + '">' + t + '</i>';
    }
    function lrows(defs, srcObj, srcLv) {
      var h = '', hidden = 0;
      defs.forEach(function (d) {
        var v = (srcObj && srcObj[d[1]]) || '';
        var lv = (srcLv && srcLv[d[1]]) || 'B';
        if (!v) return;
        if (onlyOff && lv !== 'A') { hidden++; return; }
        h += '<div class="lr"><span>' + d[0] + badge(lv) + '</span><b>' + v + '</b></div>';
      });
      if (hidden) h += '<div class="lr dim"><span></span><b>另有 ' + hidden + ' 项第三方信息，已按「只看官方」隐藏</b></div>';
      return h;
    }
    function sec(title, body) {
      return body ? '<div class="dt-sec"><h4>' + title + '</h4><div class="kv lkv">' + body + '</div></div>' : '';
    }

    var lifeHtml = '';
    if (L) {
      var b = L.base || {};
      lifeHtml += sec('学校底子',
        lrows([['创办与规模', 'found'], ['校园面积', 'area'], ['办学背景', 'bg']],
          b, { found: BASE_LV[s.no] || 'B', area: BASE_LV[s.no] || 'B', bg: BASE_LV[s.no] || 'B' }));
      lifeHtml += sec('军训', lrows([['时间', 'jx'], ['地点与备注', 'jxnote']], L, L.lv)
        + (L.jxsrc ? '<div class="lr dim"><span>依据</span><b>' + L.jxsrc + '</b></div>' : ''));
      lifeHtml += sec('住宿', lrows([
        ['宿舍人数', 'dorm'], ['床型', 'bed'], ['卫浴', 'bath'], ['热水', 'hot'], ['空调', 'ac'],
        ['插座', 'socket'], ['洗衣机', 'wash'], ['门禁/电梯', 'gate'], ['熄灯/起床', 'sleep']
      ], L, L.lv));
      lifeHtml += sec('手机与电子设备', lrows([
        ['手机', 'phone'], ['相机/运动相机', 'camera'], ['手表/手环', 'watch'], ['MP3·随身听', 'mp3']
      ], L, L.lv)
        + (L.devsrc ? '<div class="lr dim"><span>依据</span><b>' + L.devsrc + '</b></div>' : ''));
      lifeHtml += sec('食堂与就餐', lrows([['食堂', 'food'], ['出校就餐', 'out']], L, L.lv));
      lifeHtml += sec('班型与分班', lrows([['重点班型', 'cls'], ['进入方式', 'enter']], L, L.lv));
      lifeHtml += sec('社团与活动', lrows([['社团与活动', 'soc']], L, L.lv));
      lifeHtml += sec('师资', lrows([['师资概况', 'teacher']], L, L.lv));
      if (!lifeHtml && onlyOff) {
        lifeHtml = '<div class="dt-sec"><h4>生活信息</h4><div class="kv dim">该校暂无官方来源的生活信息。'
          + '关掉顶部「只看官方」可查看第三方汇总。</div></div>';
      }
    }

    dtCard.innerHTML =
      '<div class="dt-h">' +
        '<div class="tag">' + s.type + ' · ' + s.area + ' · ' + (s.tier ? '梯度 ' + s.tier + '（第 ' + s.rank + '）' : '无 2026 线') + '</div>' +
        '<h2>' + s.name + '</h2>' +
        '<div class="meta">' + s.town + (A.text ? ' · ' + A.text : '') + '</div>' +
        '<button class="dt-x" type="button" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="dt-b">' +
        '<div class="dt-sec"><h4>录取分数线（第一志愿）</h4><div class="lineGrid">' + cells + '</div></div>' +
        '<div class="dt-sec"><h4>2026 招生计划</h4><div class="kv">' + planTxt + '</div></div>' +
        '<div class="dt-sec"><h4>费用</h4><div class="kv">' + feeTxt + '</div></div>' +
        lifeHtml +
        (notes.length ? '<div class="dt-sec"><h4>口径与待核</h4><div class="kv">' + notes.join('<br>') + '</div></div>' : '') +
      '</div>' +
      '<div class="dt-f">分数线/计划：东莞市教育局；生活信息：' + ((L && L.src) || '官网、汇总帖、学生分享会分别标注')
        + '。<br>「官方」可追溯至学校官网、招生专访或政府问政回复；「汇总」为公众号横评；「学生」为贴吧/学生分享，易过时。<br>'
        + '数据截至 2026 年 7 月，2027 年以官方最新公告为准。</div>';

    dt.classList.add('show');
    document.body.classList.add('lock');
    lastFocus = ev && ev.target;
    var x = $('.dt-x', dt);
    if (x) x.focus();
  }

  function closeDetail() {
    dt.classList.remove('show');
    document.body.classList.remove('lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  dt.addEventListener('click', function (e) {
    if (e.target.classList.contains('dt-bg') || e.target.classList.contains('dt-x')) closeDetail();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (dt.classList.contains('show')) closeDetail();
      else if (sheet.classList.contains('show')) openSheet(false);
    }
  });

  tbody.addEventListener('click', function (e) {
    var tr = e.target.closest('tr');
    if (tr) openDetail(tr.dataset.no, e);
  });
  tbody.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var tr = e.target.closest('tr');
      if (tr) openDetail(tr.dataset.no, e);
    }
  });

  /* ---------- 计算器 ---------- */
  if (window.DGCalc) window.DGCalc.mount('#dg-calc');

  /* ---------- 启动 ---------- */
  requestAnimationFrame(function () {
    ink();
    render(true);
    // 深链接：schools.html#dg07 直接打开某校详情
    var m = /^#dg(\d+)$/.exec(location.hash);
    if (m) {
      var row = tbody.querySelector('tr[data-no="' + (+m[1]) + '"]');
      openDetail(+m[1], row || null);
    }
  });
  window.addEventListener('resize', function () { ink(); });
})();
