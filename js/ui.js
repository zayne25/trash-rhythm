// js/ui.js —— 页面外壳与 HUD【丙】
// 职责：三个页面的显示切换、HUD 更新、知识点弹窗、结算页、暂停遮罩。
window.Game = window.Game || {};

Game.ui = {
  CAT_NAMES: ['可回收物', '有害垃圾', '厨余垃圾', '其他垃圾'], // 与 render.BIN_NAMES 一致

  // 初始化：绑定按钮（.level-card → Game.main.newRun、btn-resume/btn-quit/btn-retry/btn-back），
  //         刷新菜单最高分（.lv-best[data-best=i] ← Game.storage.get(i)，0 显示 '--'）
  init() { /* TODO(丙) */ },

  // 切页：showScreen('menu' | 'game' | 'result')，操作 #screen-* 的 .hidden
  showScreen(name) { /* TODO(丙) */ },

  // 开局：切到 game 页，#hud-level = level.name，清空 HUD
  startLevel(levelIdx) { /* TODO(丙) */ },

  // 每帧刷新：#hud-score / #hud-combo（≥2 连击显示 "N 连击 ×倍率"）/
  //           #hud-lives（'♥'.repeat(lives) + '♡'.repeat(3-lives)）/ #hud-progress 宽度%
  updateHUD() { /* TODO(丙) */ },

  // 分类错误弹窗（wrongBin 时由 main.onJudge 调用）：
  //   "<名字> 属于 <分类名(cat-N 着色)>" + "<tip>"，2.4 秒后自动隐藏（注意 clearTimeout 防叠加）
  popup(note, result) { /* TODO(丙) */ },

  showPause(show) { /* TODO(丙): #pause-overlay 的 .hidden */ },

  // 结算：评级 S(≥0.9)/A(≥0.75)/B(≥0.6)/C，未通关(生命耗尽)直接 C 且标题"游戏结束"；
  //       通关时 Game.storage.set 更新最高分，破纪录显示 #result-record
  //       评级元素 #result-grade 需按结果追加 grade-S / grade-A / grade-B / grade-C 类（css 已定义配色）
  showResult() { /* TODO(丙) */ },
};
