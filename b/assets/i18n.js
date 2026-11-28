/* ============================================================
   i18n.js · 八种语言
   站内框架文案跟随语言；数据与知识点保持中文（中文教材内容）
   ============================================================ */
window.LANGS = [
  { id: 'zh', name: '中文', short: '中' },
  { id: 'en', name: 'English', short: 'EN' },
  { id: 'wy', name: '文言', short: '文' },
  { id: 'cy', name: '成语', short: '成' },
  { id: 'yue', name: '粤语', short: '粵' },
  { id: 'ja', name: '日本語', short: '日' },
  { id: 'de', name: 'Deutsch', short: 'DE' },
  { id: 'ko', name: '한국어', short: '한' }
];

window.I18N = {
  zh: {
    n1: '开场', n2: '数据', n3: '先说好的', n4: '差距在哪', n5: '分数背后',
    n6: '班级', n7: '七班', n8: '17', n9: '语言', n10: '方法',
    n11: '训练', n12: '目标', n13: '风险', n14: '收尾',
    c1: '75 页。', c2: '我们用了 1 个。',
    c3: '针对七班|针对五班的 17 个领先点|针对训练',
    csub: '这是 75 页的另一种解法：不是把它做短，是把它做活。',
    e1: '以上。17 个点，17 张卡，1.45 分。', e2: '下一站：稳',
    ui_hint: '点击继续 · ← → 翻页 · Esc 总览',
    ui_reviewed: '本节已复习', ui_points: '个考点',
    ui_setting: '设置', ui_style_lively: '活力', ui_style_minimal: '简约',
    ui_speed: '倍速', ui_overview: '章节总览', ui_theme: '主题'
  },
  en: {
    n1: 'Opening', n2: 'Numbers', n3: 'The Good News', n4: 'Where We Lag', n5: 'Behind the Average',
    n6: 'Our Class', n7: 'Class 7', n8: '17', n9: 'Languages', n10: 'Method',
    n11: 'Training', n12: 'Target', n13: 'Risks', n14: 'Closing',
    c1: '75 slides.', c2: 'We used one page.',
    c3: 'Aiming at Class 7|17 advantages of Class 5, reviewed|Targeted Training',
    csub: 'The other way to do 75 pages: not shorter — alive.',
    e1: 'That is all. 17 points, 17 cards, 1.45 points.', e2: 'Next stop: steady.',
    ui_hint: 'Click to continue · ← → to flip · Esc for overview',
    ui_reviewed: 'Reviewed', ui_points: 'key points',
    ui_setting: 'Settings', ui_style_lively: 'Lively', ui_style_minimal: 'Minimal',
    ui_speed: 'Speed', ui_overview: 'Overview', ui_theme: 'Theme'
  },
  wy: {
    n1: '開篇', n2: '數算', n3: '先言其善', n4: '所短', n5: '數外',
    n6: '班情', n7: '七班', n8: '十七', n9: '言語', n10: '法度',
    n11: '操練', n12: '志', n13: '患', n14: '終',
    c1: '七十五頁。', c2: '吾班一頁足矣。',
    c3: '對七班|對五班十七之先著|對症之練',
    csub: '此七十五頁之別解也：非使其短，乃使其活。',
    e1: '右上所陳：十七處，十七牘，差分一分四釐半。', e2: '下一程：穩',
    ui_hint: '點之則進 · 左右鍵翻頁 · Esc 觀其綱',
    ui_reviewed: '已溫', ui_points: '處',
    ui_setting: '設置', ui_style_lively: '活', ui_style_minimal: '簡',
    ui_speed: '遲速', ui_overview: '章目', ui_theme: '色'
  },
  cy: {
    n1: '開宗明義', n2: '數據說話', n3: '先揚其善', n4: '差距所在', n5: '分數之外',
    n6: '班級風貌', n7: '七班', n8: '十七', n9: '語言', n10: '方法',
    n11: '訓練', n12: '目標', n13: '風險', n14: '收束',
    c1: '七十五頁。', c2: '一頁足矣。',
    c3: '對症七班|五班十七處先機|對症下藥',
    csub: '七十五頁，別開生面：非刪繁就簡，乃點石成金。',
    e1: '一言以蔽之：十七處先機，十七張卡片，一分四釐之差。', e2: '下一步：求穩',
    ui_hint: '點擊繼續 · 左右翻頁 · 一覽無餘',
    ui_reviewed: '溫故', ui_points: '處',
    ui_setting: '設置', ui_style_lively: '生動', ui_style_minimal: '簡潔',
    ui_speed: '快慢', ui_overview: '提綱挈領', ui_theme: '風格'
  },
  yue: {
    n1: '開場', n2: '數字', n3: '先講好嘅', n4: '差喺邊', n5: '分數背後',
    n6: '我哋班', n7: '七班', n8: '17', n9: '語言', n10: '方法',
    n11: '訓練', n12: '目標', n13: '風險', n14: '收尾',
    c1: '75 頁。', c2: '我哋用咗一個。',
    c3: '針對七班|針對五班嘅 17 個領先點|針對訓練',
    csub: '呢個係 75 頁嘅另一種做法：唔係整短佢，係整活佢。',
    e1: '就咁多：17 個點，17 張卡，1.45 分。', e2: '下一站：穩',
    ui_hint: '撳一下就繼續 · 左右鍵翻頁 · Esc 睇目錄',
    ui_reviewed: '今節溫咗', ui_points: '個考點',
    ui_setting: '設定', ui_style_lively: '生猛', ui_style_minimal: '簡潔',
    ui_speed: '快慢', ui_overview: '章節目錄', ui_theme: '主題'
  },
  ja: {
    n1: '開幕', n2: '数字', n3: 'まず良い点', n4: '差の在処', n5: '数字の裏',
    n6: 'クラス', n7: '7組', n8: '17', n9: '言語', n10: '方法',
    n11: '訓練', n12: '目標', n13: 'リスク', n14: '結び',
    c1: '75 枚。', c2: 'こちらは 1 枚で。',
    c3: '7組に向けて|5組の 17 の優位点を再検討|狙い撃ちの訓練',
    csub: '75 枚の別解——短くするのではなく、生かす。',
    e1: '以上。17 の点、17 枚のカード、1.45 点。', e2: '次は：堅実に',
    ui_hint: 'クリックで進む · ← → で頁送り · Esc で一覧',
    ui_reviewed: '本節の復習', ui_points: '項目',
    ui_setting: '設定', ui_style_lively: '活発', ui_style_minimal: '簡素',
    ui_speed: '速度', ui_overview: '章一覧', ui_theme: 'テーマ'
  },
  de: {
    n1: 'Auftakt', n2: 'Zahlen', n3: 'Das Gute', n4: 'Wo es fehlt', n5: 'Hinter dem Schnitt',
    n6: 'Unsere Klasse', n7: 'Klasse 7', n8: '17', n9: 'Sprachen', n10: 'Methode',
    n11: 'Training', n12: 'Ziel', n13: 'Risiken', n14: 'Schluss',
    c1: '75 Folien.', c2: 'Wir brauchten eine.',
    c3: 'Gegen Klasse 7|17 Vorsprünge von Klasse 5, geprüft|Gezieltes Training',
    csub: 'Die andere Art, 75 Seiten zu machen: nicht kürzer, sondern lebendig.',
    e1: 'Das war es. 17 Punkte, 17 Karten, 1,45 Punkte.', e2: 'Nächstes Ziel: stabil.',
    ui_hint: 'Klicken zum Weitergehen · ← → blättern · Esc Übersicht',
    ui_reviewed: 'Wiederholt', ui_points: 'Lernpunkte',
    ui_setting: 'Einstellungen', ui_style_lively: 'Lebendig', ui_style_minimal: 'Schlicht',
    ui_speed: 'Tempo', ui_overview: 'Übersicht', ui_theme: 'Thema'
  },
  ko: {
    n1: '오프닝', n2: '숫자', n3: '먼저 좋은 점', n4: '격차의 위치', n5: '평균 뒤',
    n6: '우리 반', n7: '7반', n8: '17', n9: '언어', n10: '방법',
    n11: '훈련', n12: '목표', n13: '위험', n14: '마무리',
    c1: '75장.', c2: '우리는 한 장으로.',
    c3: '7반을 겨냥해|5반의 17가지 우위, 재검토|표적 훈련',
    csub: '75장을 다루는 다른 방법 — 줄이는 게 아니라 살리는 것.',
    e1: '이상입니다. 17개 지점, 17장 카드, 1.45점.', e2: '다음 목표: 안정',
    ui_hint: '클릭하여 계속 · ← → 넘기기 · Esc 전체 보기',
    ui_reviewed: '복습한', ui_points: '개 핵심',
    ui_setting: '설정', ui_style_lively: '활기', ui_style_minimal: '간결',
    ui_speed: '속도', ui_overview: '전체 목차', ui_theme: '테마'
  }
};

/* 语言墙：同一句话的八种说法 */
window.LANGWALL = [
  { k: '中文', t: '七班用 75 页 PPT 研究我们，我们用一个网页回答：受教。' },
  { k: 'English', t: 'Class 7 produced 75 slides to study us. Class 5 produced one page to say: point taken.' },
  { k: '文言', t: '七班為牘七十有六以察吾班，吾班為一頁以應之，曰：受教。' },
  { k: '成语', t: '七班陳師七十五頁，五班一頁面之，曰：受教。' },
  { k: '粤语', t: '七班出咗 75 頁 PPT 嚟研究我哋，我哋出咗一個網頁，得一個字：受教。' },
  { k: '日本語', t: '7組様より75ページのスライドを賜りました。5組は1ページにて、心より拝承いたしました。' },
  { k: 'Deutsch', t: 'Klasse 7 hat 75 Folien über uns erstellt. Klasse 5 hat eine Webseite erstellt. Effizienz.' },
  { k: '한국어', t: '7반은 75장의 PPT로 저희를 연구했습니다. 5반은 웹페이지 한 장으로 답했습니다.' }
];
