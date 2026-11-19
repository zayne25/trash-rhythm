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
  // 难度曲线（组长调整 2026-11-19）：平均间隔 2.4s → 0.85s → 0.63s，
  // 音符全部落在节拍上（step=1 拍）。此前 L2/L3 用 0.5 拍网格 + 高密度，
  // 实测生成 140/221 颗、平均 0.42/0.31 秒一颗，3 条命必然扣光 → 无法通关。
  // 第 1 关定位"教学关"：按用户要求固定 20 颗（count 字段，等间隔铺满全关 ≈ 2.2 秒一颗），
  // 全程可见 3.7 秒，零压力认识分类。
  { name: '第 1 关 · 环保新人', bpm: 100, speed: 150, duration: 50, step: 1, count: 20, density: 0.27, minGap: 0.45, diff: 1 },
  { name: '第 2 关 · 分类能手', bpm: 118, speed: 200, duration: 60, step: 1, density: 0.6,  minGap: 0.40, diff: 2 },
  { name: '第 3 关 · 环保大师', bpm: 128, speed: 230, duration: 70, step: 1, density: 0.75, minGap: 0.34, diff: 3 },
];
