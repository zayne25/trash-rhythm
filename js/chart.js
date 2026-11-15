// js/chart.js —— 谱面生成【甲】
// 职责：按关卡配置在节拍网格上生成音符（相对时间），开局时绑定绝对时间。
window.Game = window.Game || {};

Game.chart = {
  // 生成谱面。notes 必须按 offset 升序（judge.js 依赖此顺序做剪枝）。
  // level 字段见 data/levels.js：bpm / duration / step(相邻音符节拍间隔) / density(生成概率) / minGap(最小间隔秒)
  generate(level, pool) {
    const notes = [];
    // TODO(甲):
    //   const spb = 60 / level.bpm;
    //   从 level.leadIn(建议 2 拍) 遍历到 level.duration，步长 level.step
    //   Math.random() > level.density → 跳过；与上一颗间隔 < level.minGap → 跳过
    //   从 pool 随机取垃圾，push { id, offset, hitTime:0, bin, trash, x, judged:false, result:null }
    //   x = 120 + Math.random() * 720（下落横坐标，注意避开两侧）
    return notes;
  },

  // 开局绑定绝对时间（main.js 在 audio.start() 之后调用）
  attach(notes, startTime) {
    // TODO(甲): for (const n of notes) n.hitTime = startTime + n.offset;
  },
};
