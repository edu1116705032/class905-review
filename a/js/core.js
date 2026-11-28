/* i18n core: lookup, number formatting per locale, {token} filling, [[highlight]] and {{egg}} markup */
(function () {
  const C = {};
  C.LANGS = [
    { code: 'zh', tag: 'zh-CN' }, { code: 'en', tag: 'en-GB' }, { code: 'ja', tag: 'ja-JP' }, { code: 'ko', tag: 'ko-KR' },
    { code: 'fr', tag: 'fr-FR' }, { code: 'de', tag: 'de-DE' }, { code: 'ru', tag: 'ru-RU' }, { code: 'es', tag: 'es-ES' },
    { code: 'lzh', tag: 'zh-CN' }, { code: 'idm', tag: 'zh-CN' },
  ];
  let lang = 'zh';
  C.setLang = l => { lang = l; };
  C.lang = () => lang;
  C.tag = () => (C.LANGS.find(x => x.code === lang) || C.LANGS[0]).tag;
  C.dict = code => window.I18N[code] || {};
  C.t = key => { const d = C.dict(lang); return d[key] || C.dict('en')[key] || C.dict('zh')[key] || key; };
  C.num = (v, dec) => new Intl.NumberFormat(C.tag(), { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }).format(v);
  C.date = s => new Intl.DateTimeFormat(C.tag(), { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(s + 'T09:00:00'));

  /* token values for the current analysis A and scene state st */
  C.tokens = function (st) {
    const A = window.A, D = window.SITE_DATA, m = D.meta;
    const n0 = v => C.num(Math.round(v)), n1 = v => C.num(v, 1), n2 = v => C.num(v, 2);
    const sj = k => C.t('subj.' + k);
    const worst = A.worst, best = A.best, gw = A.goodWorst;
    const cur = A.subjects.find(s => s.key === (st && st.subject)) || worst;
    const t = {
      gap: n1(Math.abs(A.gap)), gapPrev: n0(Math.abs(A.gapPrev)), pages: n0(m.rivalPages), points: n0(m.rivalPoints),
      mins: n0(m.mins), langs: n0(m.langs), n5: n0(A.n5), n7: n0(A.n7), exams: n0(A.exams.length),
      worst: sj(worst.key), worstDiff: n1(Math.abs(worst.diff)), best: sj(best.key), bestDiff: n1(best.diff),
      subject: sj(cur.key), lag: n0(A.lagCount), lead: n0(A.leadCount),
      goodWorst: sj(gw.key), gw5: n1(gw.good5), gw7: n1(gw.good7),
      gn5: n0(worst.goodN5), gn7: n0(worst.goodN7), tn5: n0(worst.topN5), tn7: n0(worst.topN7),
      each: n0(m.each), gain: n0(A.gain), perSubject: n0(A.perSubject), perHead: n2(A.perHead), minutes: n0(m.weekMinutes),
      t5a: n1(A.trend[0].c5), t5b: n1(A.trend[A.trend.length - 1].c5), d5: n1(A.trend[A.trend.length - 1].c5 - A.trend[0].c5),
      t7a: n1(A.trend[0].c7), t7b: n1(A.trend[A.trend.length - 1].c7), d7: n1(Math.abs(A.trend[A.trend.length - 1].c7 - A.trend[0].c7)),
      min5: n0(cur.min5), max5: n0(cur.max5), min7: n0(cur.min7), max7: n0(cur.max7), avgG: n1(cur.avgG),
      avg5: n1(cur.avg5), avg7: n1(cur.avg7),
      nGoodWin: n0(A.subjects.filter(s => s.rankGood5 === 1).length),
      nTopWin: n0(A.subjects.filter(s => s.rankTop5 === 1).length),
      closedCount: n0(A.subjects.filter(s => s.diff > s.diffPrev).length),
      widenedCount: n0(A.subjects.filter(s => s.diff < s.diffPrev).length),
      k1: n0(A.kpi.k1), k2: n0(A.kpi.k2), k3: n0(A.kpi.k3), days: n0(window.ANALYSIS.daysTo(m.examDate)),
      examDate: C.date(m.examDate), year: String(new Date().getFullYear()), city: m.city,
      c5: C.t('ui.c5'), c7: C.t('ui.c7'), grade: C.t('ui.grade'),
      flipCount: n0(A.flipCount), flipList: A.flips.map(sj).join(' · '),
      flip: C.t('ui.flip'), tapTab: C.t('ui.tapTab'),
    };
    t.__raw = { k1: A.kpi.k1, k2: A.kpi.k2, k3: A.kpi.k3, gain: A.gain, perSubject: A.perSubject,
      days: window.ANALYSIS.daysTo(m.examDate), pages: m.rivalPages, points: m.rivalPoints };
    return t;
  };
  C.T = (key, st) => { const tk = C.tokens(st); return C.t(key).replace(/\{([a-zA-Z0-9]+)\}/g, (m, k) => (tk[k] != null ? tk[k] : m)); };

  /* rich fragment: [[x]] -> highlighted mark, {{eggKey}} -> knowledge sticker */
  C.rich = function (key, f, st) {
    const s = C.T(key, st), frag = document.createDocumentFragment();
    const re = /\[\[([\s\S]*?)\]\]|\{\{([a-zA-Z0-9.]+)\}\}/g;
    let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) frag.append(s.slice(last, m.index));
      if (m[1] != null) frag.append(M.h('mark', { class: 'hl' }, m[1]));
      else frag.append(M.h('span', { class: 'egg frag', 'data-f': f }, M.h('b', { text: C.t(m[2] + '.t') }), M.h('span', { text: C.t(m[2] + '.b') })));
      last = re.lastIndex;
    }
    if (last < s.length) frag.append(s.slice(last));
    return frag;
  };

  window.CORE = C;
})();
