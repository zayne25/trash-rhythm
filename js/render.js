// js/render.js —— Canvas 渲染【乙】
// 只读 Game.state 绘制，禁止写任何游戏状态（分数/连击/生命一律由 judge.js 管理）。
window.Game = window.Game || {};

Game.render = {
  // ★坐标常量（冻结，input.js 的点击判定依赖 binRect）
  W: 960,
  H: 640,
  JUDGE_Y: 520,
  BIN: { y: 556, w: 190, h: 76, gap: 16, pad: 56 },
  BIN_NAMES: ['可回收物', '有害垃圾', '厨余垃圾', '其他垃圾'],
  BIN_KEYS: ['D', 'F', 'J', 'K'],
  BIN_COLORS: ['#3b82f6', '#ef4444', '#22c55e', '#9ca3af'], // 与 css 变量 --bin-0~3 一致

  binRect(i) {
    const B = this.BIN;
    return { x: B.pad + i * (B.w + B.gap), y: B.y, w: B.w, h: B.h };
  },

  // 每帧绘制（main.js 已做 dpr setTransform）。t 来自 Game.audio.getTime()
  // 绘制顺序（蓝白浅色主题，色值一律取 css/base.css 变量）：
  //   背景浅色渐变（--bg-1→--bg-2）→ 淡蓝节拍网格线 → 蓝色判定线（随节拍呼吸发光）→ 下落音符 → 四个桶
  // 音符 y = JUDGE_Y - (hitTime - t) * state.level.speed
  //   dtn = hitTime - t > 2.2 → break（谱面有序）；y < -30 → 跳过；judged → 跳过（反馈交给 fx）
  // 音符瓦片：124×44 圆角矩形，白底深字 + 中性灰描边（不能露出分类颜色，否则泄题），文字 trash.name 居中
  // 桶按下高亮：state.pressedBin === i 且 performance.now() - state.pressedAt < 130
  draw(t) {
    // TODO(乙)
  },
};
