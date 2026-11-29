/* 39 steps = 9 scenes. Each step: scene, fragment index, and the presenter's own note (Chinese only). */
window.SCENE_ORDER = ['cover', 'prologue', 'chase', 'anatomy', 'wind', 'everyone', 'training', 'goal', 'ending'];
/* planned minute at which each scene starts (40-minute lesson) */
window.SCENE_START = { cover: 0, prologue: 1, chase: 4, anatomy: 10, wind: 17, everyone: 22, training: 27, goal: 34, ending: 37 };

window.STEPS = [
  { s: 'cover', f: 0, n: '开场。三行标题念完，停一拍，等副标题出来。' },
  { s: 'cover', f: 1, n: '念友情提示，等右边的英文知识点自己蹦出来再往下。提一句：翻页笔、点屏幕都能用。' },

  { s: 'prologue', f: 0, n: '铺垫：从落后十七分，到只差一点五。语气放平，别急着抖包袱。' },
  { s: 'prologue', f: 1, n: '75 页 PPT 快闪时数一数页数，念出它的标题，停顿让大家笑。' },
  { s: 'prologue', f: 2, n: '重点页。先念英文句子，指着 being studied，再念《醉翁亭记》那句。' },
  { s: 'prologue', f: 3, n: '定调：这是复盘，不是吵架。最后半句"也顺便回击"轻一点带过。' },

  { s: 'chase', f: 0, n: '进入第一幕。' },
  { s: 'chase', f: 1, n: '先只看五班的线：平均总分涨了七分多。' },
  { s: 'chase', f: 2, n: '再放七班的线。这一步要老实说：他们是掉下来的，不是我们硬追上来的。' },
  { s: 'chase', f: 3, n: '指两条竖线说差距从十七缩到一点五，顺手带出追及问题。' },
  { s: 'chase', f: 4, n: '三张卡片一张张念，让大家体会 1.5 分有多小又有多大。' },

  { s: 'anatomy', f: 0, n: '进入第二幕，这是全课核心，语速可以慢一点。' },
  { s: 'anatomy', f: 1, n: '瀑布图出来后先讲颜色含义。' },
  { s: 'anatomy', f: 2, n: '点出最弱科目（数学），引出"平均数会骗人"。' },
  { s: 'anatomy', f: 3, n: '雷达图。三条线套在一起，哪一边凹进去，就是哪一科的底子薄。' },
  { s: 'anatomy', f: 4, n: '把落后那几段"缝"标出来，念一两科的分差，别全念完。' },
  { s: 'anatomy', f: 5, n: '看四档构成：高分段那一截，五班的深色总是短一截。' },
  { s: 'anatomy', f: 6, n: '七科连成线，指英语和数学那两段凹下去的地方。' },
  { s: 'anatomy', f: 7, n: '五条弱点逐条打勾，最后念《岳阳楼记》那句。' },

  { s: 'wind', f: 0, n: '第四幕：从我们的分数，转到考场的规则。语气放慢，让大家把注意力收回来。' },
  { s: 'wind', f: 1, n: '七科卷面表。挑两三个变化说，别一条条念完；数学的解答题占 62.5% 值得点一下。' },
  { s: 'wind', f: 2, n: '三个共同转向。这一页是全场的分水岭：我们前面讲的都是分数，这里讲分数怎么被考出来。' },
  { s: 'wind', f: 3, n: '三条主线收束，直接引出下一幕的训练方案。末尾那句"基础决定下限"要念清楚。' },
  { s: 'everyone', f: 0, n: '第五幕：差距平摊到每人身上很小。' },
  { s: 'everyone', f: 1, n: '互动页。请一位同学上来点科目，只追平那一科，看总分差怎么翻。' },
  { s: 'everyone', f: 2, n: '七根柱子只有数学是正的——想反超，先追数学，这一句要重。' },
  { s: 'everyone', f: 3, n: '大数字滚上来时停一下，再带出质量守恒。' },

  { s: 'training', f: 0, n: '进入第四幕：从问题转到办法。' },
  { s: 'training', f: 1, n: '五张卡片出来后，点一两张翻面演示。' },
  { s: 'training', f: 2, n: '逐行念表格，强调每行都有负责人。' },
  { s: 'training', f: 3, n: '指时间表说明不需要额外挤时间。' },
  { s: 'training', f: 4, n: '顺着循环走一遍：收集、归因、重做。' },
  { s: 'training', f: 5, n: '用并联电路比喻小组互助。' },
  { s: 'training', f: 6, n: '三个目标数字念清楚，这是下次考试要对照的。' },

  { s: 'goal', f: 0, n: '第五幕。倒计时数字出来后停两秒。' },
  { s: 'goal', f: 1, n: '向七班致谢，收住情绪。' },

  { s: 'ending', f: 0, n: '让"谢谢"自动轮播几种语言，可以顺势切换整页语言给大家看。' },
  { s: 'ending', f: 1, n: '念《行路难》这两句，念慢一点。' },
  { s: 'ending', f: 2, n: '最后一个被动语态出现，全课结束。' },
];
