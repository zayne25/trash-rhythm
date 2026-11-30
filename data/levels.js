// data/levels.js —— 关卡配置【丙】
// schema（冻结）：
//   name    关卡名
//   bpm     节拍速度（BGM 与谱面共用）
//   speed   下落速度（像素/秒），y = JUDGE_Y - (hitTime - t) * speed
//   duration 谱面时长（秒，按节拍数换算）
//   step    相邻音符的节拍间隔（1 = 每拍一颗，0.5 = 半拍网格）
//   density 每个网格点的生成概率 0~1
//   minGap  相邻音符最小间隔（秒），防止不可读的密集音符
//   diff    难度等级，谱面垃圾池 = Game.TRASH 中 diff ≤ 该值的条目
// 2026-11-30 扩展：theme（BGM 主题）/ story（剧情场景）/ count 等模式字段
window.Game = window.Game || {};

Game.LEVELS = [
  // 原有三关：数值与顺序保持不变，只补主题与剧情文案
  { name: '第 1 关 · 环保新人', bpm: 100, speed: 150, duration: 50, step: 1, count: 20, density: 0.27, minGap: 0.45, diff: 1,
    theme: 'sky', story: '小区清晨：从最简单的瓶罐纸张开始，认识四类垃圾桶。' },
  { name: '第 2 关 · 分类能手', bpm: 118, speed: 165, duration: 60, step: 1, count: 30, density: 0.6, minGap: 0.40, diff: 2,
    theme: 'mint', story: '校园午后：饮料瓶、旧书和过期药品混在一起，别被外观骗了。' },
  { name: '第 3 关 · 环保大师', bpm: 128, speed: 180, duration: 70, step: 1, count: 40, density: 0.75, minGap: 0.34, diff: 3,
    theme: 'ocean', story: '社区街角：高频易错垃圾登场，考验真实生活里的判断力。' },

  // 新增关卡（剧情主线延伸）
  { name: '第 4 关 · 易错特训', bpm: 120, speed: 170, duration: 65, step: 1, count: 35, density: 0.7, minGap: 0.38, diff: 3,
    theme: 'trick', tricky: true, story: '分类辅导站：椰子壳、大棒骨、沾油餐盒——专治“我以为”。' },
  { name: '第 5 关 · 节日限定', bpm: 132, speed: 185, duration: 65, step: 0.5, count: 42, density: 0.75, minGap: 0.34, diff: 3,
    theme: 'fest', festival: true, story: '节日集市：月饼盒、糖果包装与聚餐垃圾，热闹里也要分得清。' },
  { name: '第 6 关 · 回收处理厂', bpm: 138, speed: 195, duration: 75, step: 0.5, count: 50, density: 0.85, minGap: 0.30, diff: 3,
    theme: 'ocean', boss: true, story: '终点站回收处理厂：所有垃圾汇成最后一波，守住分类关。' },
];

// 无尽模式配置（由菜单入口直接传给 chart.generate 的 opts.mode='endless'）
Game.ENDLESS_LEVEL = {
  name: '无尽生存', bpm: 122, speed: 172, duration: 180, step: 0.5,
  count: 160, minGap: 0.32, diff: 3, theme: 'endless', endless: true,
  story: '垃圾车不停驶来：速度不升但密度越来越高，撑住你的连击！',
};

// 每日挑战配置（seed 由 chart.seedForDate 生成，全员同谱）
Game.DAILY_LEVEL = {
  name: '每日挑战', bpm: 126, speed: 178, duration: 60, step: 0.5,
  count: 36, minGap: 0.34, diff: 3, theme: 'sky',
  story: '今天的分类试卷：所有玩家拿到同一份谱面，来刷新本地最佳吧。',
};
