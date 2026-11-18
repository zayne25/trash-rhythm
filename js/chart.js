// js/chart.js —— 谱面生成【甲】
// 职责：按关卡配置在节拍网格上生成音符（相对时间），开局时绑定绝对时间。
window.Game = window.Game || {};

Game.chart = (function () {
  // 前奏 2 拍（契约值）：READY/GO 提示出现后约 0.6s，第一颗垃圾就从屏幕顶端滑入，
  // 提示与垃圾下落之间没有空等。曾试过 5 拍（等倒计时播完再落），但用户反馈等待太长，已恢复。
  const LEAD_IN_BEATS = 2;   // 前奏 2 拍：提示出现后垃圾立即开始下落
  const X_MIN = 120;         // 下落横坐标范围（避开屏幕两侧）
  const X_SPAN = 720;        // 120 ~ 840

  // 从垃圾池随机取一条（池为空时按关卡难度过滤 Game.TRASH 兜底，避免崩）
  function pickTrash(pool, level) {
    let list = pool;
    if (!list || !list.length) {
      list = Game.TRASH.filter(function (item) {
        return item.diff <= level.diff;
      });
    }
    return list[Math.floor(Math.random() * list.length)];
  }

  return {
    // 生成谱面。notes 必须按 offset 升序（judge.js 依赖此顺序做剪枝）。
    // level 字段见 data/levels.js：bpm / duration / step(相邻音符节拍间隔) / density(生成概率) / minGap(最小间隔秒)
    generate(level, pool) {
      const notes = [];
      const spb = 60 / level.bpm;          // 一拍秒数
      const stepSec = level.step * spb;    // 网格点间隔（秒）
      const leadInSec = LEAD_IN_BEATS * spb;
      let lastOffset = -Infinity;

      // 按网格序号推进：offset 用乘法一次算出，避免浮点累加漂移
      for (let i = 0; ; i++) {
        const offset = leadInSec + i * stepSec;
        if (offset > level.duration) break;

        // 概率密度过滤：密度越低谱面越稀
        if (Math.random() > level.density) continue;
        // 最小间隔过滤：防止相邻音符密到不可读
        if (offset - lastOffset < level.minGap) continue;

        const trash = pickTrash(pool, level);
        notes.push({
          id: notes.length,
          offset: offset,
          hitTime: 0,                                    // 由 attach() 绑定
          bin: trash.bin,
          trash: trash,
          x: X_MIN + Math.random() * X_SPAN,
          judged: false,
          result: null,
        });
        lastOffset = offset;
      }

      // 网格顺序推进，notes 天然按 offset 升序（judge 依赖，勿打乱）
      return notes;
    },

    // 开局绑定时间（main.js 在 audio.start() 之后调用）
    // ★组长热修 2026-11-18（甲确认时请知悉）：不再加 startTime，hitTime 必须与
    // audio.getTime() 同基准（相对时钟起点）。否则 dtn = (startTime+offset) - (currentTime-startTime)
    // 会多算 2×startTime：首颗垃圾到线时间被推迟，且 startTime 随页面打开时长增长 →
    // 越到后面等待越久（重开一局尤其明显）。改后 hitTime = offset，与 BGM 节拍严格对齐。
    attach(notes) {
      for (let i = 0; i < notes.length; i++) {
        notes[i].hitTime = notes[i].offset;
      }
    },
  };
})();
