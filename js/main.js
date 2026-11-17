// js/main.js —— 入口与状态机【组长独占，其他成员禁止修改】
// 状态机：menu → playing ⇄ paused → result → menu / retry
// ★必须用 ||：main.js 在所有模块之后加载，无条件赋值会把 audio/chart/judge/fx/render/input/ui/storage 全部冲掉
window.Game = window.Game || { state: null };

(function () {
  const cv = document.getElementById('stage');
  Game.canvas = cv;

  // TODO(组长): 按 devicePixelRatio 缩放画布（逻辑分辨率固定 960×640，见 ARCHITECTURE.md 第 7 节）

  Game.state = { scene: 'menu' };

  // TODO(组长): 实现开局流程
  // newRun(levelIdx) 步骤：
  //   1. 取 Game.LEVELS[levelIdx]，按 level.diff 过滤 Game.TRASH 得 pool
  //   2. notes = Game.chart.generate(level, pool)
  //   3. startTime = Game.audio.start(level)
  //   4. Game.chart.attach(notes, startTime)
  //   5. 初始化 state（score/combo/lives/counts/onJudge 等，字段见 ARCHITECTURE.md 第 3 节）
  //   6. Game.ui.startLevel(levelIdx)，启动 rAF 主循环
  Game.main = {
    newRun(levelIdx) { console.log('TODO(main): newRun', levelIdx); },

    // TODO(组长): Esc/P 暂停 = Game.audio.pause()/resume() + Game.ui.showPause()
    togglePause() {},
    backToMenu() {},
    retry() {},
  };

  // TODO(组长): rAF 主循环（playing 时）：
  //   const t = Game.audio.getTime();
  //   Game.judge.update(t);          // 自动漏接
  //   Game.fx.update(dt);
  //   Game.render.draw(t);           // 需先 ctx.setTransform(dpr,0,0,dpr,0,0)
  //   Game.ui.updateHUD();
  //   结束判定：全部 judged 且 t > 最后一个 hitTime + 0.6 → showResult；lives<=0 → endRun(false)

  Game.ui.init();
  Game.input.init();
})();
