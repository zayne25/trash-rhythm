// data/levels.js —— 关卡配置【丙】
// schema（冻结字段）：name/bpm/speed/duration/step/density/minGap/diff/count
// 扩展字段：theme（BGM 主题）/ story（剧情）/ chapter（章节）/ tags（难度标签）/ matrix（难度矩阵）
window.Game = window.Game || {};

Game.CHAPTERS = [
  { id: 'home', name: '小区起点', desc: '认识四类桶' },
  { id: 'school', name: '校园时光', desc: '常见误区' },
  { id: 'street', name: '社区街角', desc: '高频易错' },
  { id: 'station', name: '分类辅导站', desc: '专项突破' },
  { id: 'festival', name: '节日集市', desc: '应景垃圾' },
  { id: 'plant', name: '回收处理厂', desc: '最终挑战' },
];

Game.LEVELS = [
  { name: '第 1 关 · 环保新人', bpm: 100, speed: 150, duration: 50, step: 1, count: 20, density: 0.27, minGap: 0.45, diff: 1,
    theme: 'sky', story: '小区清晨：从最简单的瓶罐纸张开始，认识四类垃圾桶。',
    chapter: 'home', tags: ['节奏稳定', '基础识别'], matrix: { rhythm: 1, cognition: 1, density: 1, hint: 1 } },
  { name: '第 2 关 · 分类能手', bpm: 118, speed: 165, duration: 60, step: 1, count: 30, density: 0.6, minGap: 0.40, diff: 2,
    theme: 'mint', story: '校园午后：饮料瓶、旧书和过期药品混在一起，别被外观骗了。',
    chapter: 'school', tags: ['中速', '少量易错'], matrix: { rhythm: 2, cognition: 2, density: 2, hint: 1 } },
  { name: '第 3 关 · 环保大师', bpm: 128, speed: 180, duration: 70, step: 1, count: 40, density: 0.75, minGap: 0.34, diff: 3,
    theme: 'ocean', story: '社区街角：高频易错垃圾登场，考验真实生活里的判断力。',
    chapter: 'street', tags: ['高速', '易错混合'], matrix: { rhythm: 3, cognition: 3, density: 3, hint: 0 } },
  { name: '第 4 关 · 易错特训', bpm: 120, speed: 170, duration: 65, step: 1, count: 35, density: 0.7, minGap: 0.38, diff: 3,
    theme: 'trick', tricky: true, story: '分类辅导站：椰子壳、大棒骨、沾油餐盒——专治“我以为”。',
    chapter: 'station', tags: ['条件判断', '易错专练'], matrix: { rhythm: 2, cognition: 4, density: 2, hint: 0 } },
  { name: '第 5 关 · 节日限定', bpm: 132, speed: 185, duration: 65, step: 0.5, count: 42, density: 0.75, minGap: 0.34, diff: 3,
    theme: 'fest', festival: true, story: '节日集市：月饼盒、糖果包装与聚餐垃圾，热闹里也要分得清。',
    chapter: 'festival', tags: ['半拍网格', '场景垃圾'], matrix: { rhythm: 4, cognition: 3, density: 3, hint: 0 } },
  { name: '第 6 关 · 回收处理厂', bpm: 138, speed: 195, duration: 75, step: 0.5, count: 50, density: 0.85, minGap: 0.30, diff: 3,
    theme: 'ocean', boss: true, story: '终点站回收处理厂：所有垃圾汇成最后一波，守住分类关。',
    chapter: 'plant', tags: ['半拍高密度', '全类型混合'], matrix: { rhythm: 5, cognition: 4, density: 5, hint: 0 } },
];

Game.ENDLESS_LEVEL = {
  name: '无尽生存', bpm: 122, speed: 172, duration: 180, step: 0.5,
  count: 160, minGap: 0.32, diff: 3, theme: 'endless', endless: true,
  chapter: 'street', tags: ['密度递增', '耐力'], matrix: { rhythm: 4, cognition: 3, density: 5, hint: 0 },
  story: '垃圾车不停驶来：速度不升但密度越来越高，撑住你的连击！',
};

Game.DAILY_LEVEL = {
  name: '每日挑战', bpm: 126, speed: 178, duration: 60, step: 0.5,
  count: 36, minGap: 0.34, diff: 3, theme: 'sky',
  chapter: 'station', tags: ['每日同谱', '全类型'], matrix: { rhythm: 3, cognition: 3, density: 3, hint: 0 },
  story: '今天的分类试卷：所有玩家拿到同一份谱面，来刷新本地最佳吧。',
};

// 每周挑战：按周 seed 换主题垃圾池，仍需本地榜单即可完成
Game.WEEKLY_LEVEL = {
  name: '每周挑战', bpm: 130, speed: 180, duration: 70, step: 0.5,
  count: 44, minGap: 0.32, diff: 3, theme: 'mint',
  chapter: 'festival', tags: ['每周主题', '全类型'], matrix: { rhythm: 4, cognition: 4, density: 4, hint: 0 },
  story: '本周主题试卷：同一周内所有人拿到同一份谱面，周末前刷新它！',
};
