// js/input.js —— 输入模块【乙】
// 职责：键盘 / 鼠标 / 触屏三端输入，统一收敛到 press(bin)，屏蔽 scene 状态。
window.Game = window.Game || {};

Game.input = {
  // ★键位映射（冻结）：D 可回收 / F 有害 / J 厨余 / K 其他
  KEYS: { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 },

  // 统一输入入口：
  //   1. scene !== 'playing' 直接 return
  //   2. 记录 state.pressedBin / state.pressedAt = performance.now()（供 render 高亮）
  //   3. res = Game.judge.press(bin, Game.audio.getTime())
  //   4. res 为 null → Game.fx.spawnTap(bin)
  press(bin) { /* TODO(乙) */ },

  init() {
    // TODO(乙):
    //   keydown：e.repeat 忽略；Escape/KeyP → Game.main.togglePause()；
    //            KEYS[e.code] 命中 → e.preventDefault() + press(bin)
    //   pointerdown（canvas）：把 clientX/Y 换算成逻辑坐标（按 getBoundingClientRect 缩放到 960×640），
    //            命中 Game.render.binRect(i) → press(i)
    //   建议统一用 pointerdown，天然兼容鼠标和触屏
  },
};
