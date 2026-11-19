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
window.Game = window.Game || {};

Game.LEVELS = [
  { name: '第 1 关 · 环保新人', bpm: 100, speed: 170, duration: 50, step: 1,   density: 0.85, minGap: 0.45, diff: 1 },
  { name: '第 2 关 · 分类能手', bpm: 118, speed: 200, duration: 60, step: 0.5, density: 0.60, minGap: 0.40, diff: 2 },
  { name: '第 3 关 · 环保大师', bpm: 128, speed: 230, duration: 70, step: 0.5, density: 0.75, minGap: 0.34, diff: 3 },
];
