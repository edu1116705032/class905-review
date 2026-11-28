/* 全部指标由 SITE_DATA 现算，换一份同结构的真实数据，图表会自动重算。
   数据只有班级汇总，因此这里不产生任何「学生个人」的派生量。 */
(function () {
  const A = {};
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

  A.compute = function (D) {
    const exams = D.exams, subs = D.subjects, last = exams[exams.length - 1].id, first = exams[0].id;
    const g = (e, k) => D.stats[e][k];

    /* 总分 = 七科平均分之和 */
    const totalAvg = (e, who) => subs.reduce((x, sj) => x + (g(e, sj.key)[who].avg || 0), 0);
    const trend = exams.map(e => {
      const c5 = totalAvg(e.id, 'c5'), c7 = totalAvg(e.id, 'c7'), gr = totalAvg(e.id, 'grade');
      return { id: e.id, c5, c7, grade: gr, gap: c5 - c7 };
    });

    /* 最后一考：逐科对比 */
    const sub = subs.map(sj => {
      const now = g(last, sj.key), prev = g(first, sj.key);
      const a5 = now.c5, a7 = now.c7, aG = now.grade;
      return {
        key: sj.key, full: sj.full,
        avg5: a5.avg, avg7: a7.avg, avgG: aG.avg,
        diff: a5.avg - a7.avg,
        diffPrev: prev.c5.avg - prev.c7.avg,
        rate5: a5.avg / sj.full, rate7: a7.avg / sj.full, rateG: aG.avg / sj.full,
        min5: a5.min, min7: a7.min, max5: a5.max, max7: a7.max,
        pass5: a5.passRate, pass7: a7.passRate, passG: aG.passRate,
        good5: a5.goodRate, good7: a7.goodRate, goodG: aG.goodRate,
        top5: a5.topRate, top7: a7.topRate, topG: aG.topRate,
        low5: a5.lowRate, low7: a7.lowRate, lowG: aG.lowRate,
        goodN5: a5.goodN, goodN7: a7.goodN,
        topN5: a5.topN, topN7: a7.topN,
        lowN5: a5.lowN, lowN7: a7.lowN,
        rank5: a5.rank, rank7: a7.rank,
        rankPass5: a5.passRank, rankPass7: a7.passRank,
        rankGood5: a5.goodRank, rankGood7: a7.goodRank,
        rankTop5: a5.topRank, rankTop7: a7.topRank,
        rankLow5: a5.lowRank, rankLow7: a7.lowRank,
        comp5: a5.comp, comp7: a7.comp,
        compRank5: a5.compRank, compRank7: a7.compRank,
        n5: a5.n, n7: a7.n, nG: aG.n,
        c5: a5, c7: a7, grade: aG,
      };
    });

    const gap = sub.reduce((x, s) => x + s.diff, 0);
    const worst = sub.reduce((a, b) => (b.diff < a.diff ? b : a));
    const best = sub.reduce((a, b) => (b.diff > a.diff ? b : a));
    const lag = sub.filter(s => s.diff < 0), lead = sub.filter(s => s.diff > 0);
    /* 优秀率掉得最狠的一科 */
    const goodWorst = sub.reduce((a, b) => ((b.good5 - b.good7) < (a.good5 - a.good7) ? b : a));

    const n5 = D.classes[5].n, n7 = D.classes[7].n, each = D.meta.each;
    const perHead = Math.abs(gap) / n5;
    const gain = n5 * subs.length * each;           /* 每人每科多一分 = 全班总分 +n5×7 */
    const perSubject = subs.length * each;          /* 摊到每人身上 = 每科 +1 分，共七科 */

    /* 交互：某一科追平七班后，总分差距变成多少 */
    const catchUp = key => gap - sub.find(s => s.key === key).diff;
    /* 只追平这一科就能反超的科目 */
    const flips = sub.filter(s => gap - s.diff > 0).map(s => s.key);

    return {
      meta: D.meta, exams, subjects: sub, last, trend,
      sub, gap, gapPrev: trend[0].gap, worst, best,
      lag, lead, lagCount: lag.length, leadCount: lead.length,
      goodWorst,
      n5, n7, each, perHead, gain, perSubject, catchUp, flips, flipCount: flips.length,
      gradeTotal5: trend[trend.length - 1].c5,
      gradeTotal7: trend[trend.length - 1].c7,
      gradeTotalG: trend[trend.length - 1].grade,
      byKey: k => sub.find(s => s.key === k),
      rate5: sub.map(s => s.rate5), rate7: sub.map(s => s.rate7), rateG: sub.map(s => s.rateG),
      /* 三个目标数字，全部由数据推出 */
      kpi: {
        k1: Math.round(Math.abs(worst.diff)),
        k2: Math.max(1, Math.ceil(lag.length / 2)),
        k3: Math.max(1, Math.round(sub.reduce((n, s) => n + ((s.goodN7 || 0) - (s.goodN5 || 0)), 0))),
        lag: lag.length,
      },
    };
  };

  A.daysTo = dateStr => Math.max(0, Math.ceil((new Date(dateStr + 'T09:00:00') - Date.now()) / 86400000));

  window.ANALYSIS = A;
})();
