// js/effects.js —— 判定反馈特效【乙】
// 职责：判定时的视觉反馈。维护自身效果列表，由 main.js 每帧调 update(dt)/draw(ctx)。
window.Game = window.Game || {};

Game.fx = {
  // 文案与颜色（冻结，甲乙丙文案统一从这里取）
  LABEL: { perfect: '完美!', good: '良好', bad: '勉强', miss: '漏接', wrongBin: '分类错误!' },
  COLOR: { perfect: '#facc15', good: '#60a5fa', bad: '#9ca3af', miss: '#f87171', wrongBin: '#f87171' },

  // 判定命中：在 (x, y) 生成扩散圆环 + 上浮文字；perfect 追加粒子迸发；miss/wrongBin 触发震屏
  spawnJudge(x, y, result) { /* TODO(乙) */ },

  // 空按（没打到任何音符）：在桶中心生成灰色小圆环，提示"按了个寂寞"
  spawnTap(bin) { /* TODO(乙) */ },

  update(dt) { /* TODO(乙): e.t += dt，超时移除；dt 建议在 main 里 clamp 到 ≤0.05 */ },
  draw(ctx) { /* TODO(乙): 遍历效果列表绘制（圆环/文字/粒子），注意与震屏 offset 配合 */ },

  // 震屏偏移量：render.js 每帧先 ctx.translate(offset().dx, offset().dy) 再画场景
  offset() {
    // TODO(乙): 遍历 shake 效果，amp = px * (1 - t/0.3)，返回 { dx, dy }
    return { dx: 0, dy: 0 };
  },
};
