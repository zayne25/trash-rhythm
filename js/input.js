// js/input.js —— 输入模块【乙】
// 职责：键盘 / 鼠标 / 触屏三端输入，统一收敛到 press(bin)，屏蔽 scene 状态。
window.Game = window.Game || {};

Game.input = {}; // 骨架占位：后续 Object.assign(Game.input, ...) 需要它先存在

(function () {
  // 把指针事件坐标换算成画布 960×640 逻辑坐标（canvas CSS 尺寸可能与逻辑分辨率不同）
  function toLogical(e) {
    const rect = Game.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (Game.render.W / rect.width),
      y: (e.clientY - rect.top) * (Game.render.H / rect.height),
    };
  }

  // 判断逻辑坐标落在哪个桶内（不命中返回 -1）
  function hitBin(x, y) {
    for (let i = 0; i < 4; i++) {
      const r = Game.render.binRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  Object.assign(Game.input, {
    // ★键位映射（冻结）：D 可回收 / F 有害 / J 厨余 / K 其他
    KEYS: { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 },

    // 统一输入入口：
    //   1. scene !== 'playing' 直接 return
    //   2. 记录 state.pressedBin / state.pressedAt = performance.now()（仅供 render 高亮，不参与判定）
    //   3. res = Game.judge.press(bin, Game.audio.getTime())（判定时间走唯一时间源）
    //   4. res 为 null（没打到任何音符）→ Game.fx.spawnTap(bin)
    press(bin) {
      const st = Game.state;
      if (!st || st.scene !== 'playing') return;
      st.pressedBin = bin;
      st.pressedAt = performance.now(); // 仅视觉反馈用，判定一律走 Game.audio.getTime()
      const res = Game.judge.press(bin, Game.audio.getTime());
      if (!res) Game.fx.spawnTap(bin);
    },

    init() {
      // 键盘：忽略按住重复触发；Esc/P 暂停；D/F/J/K 分拣
      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (e.code === 'Escape' || e.code === 'KeyP') {
          Game.main.togglePause();
          return;
        }
        const bin = Game.input.KEYS[e.code];
        if (bin !== undefined) {
          e.preventDefault(); // 防止按键滚动页面等默认行为
          Game.input.press(bin);
        }
      });

      // 指针（pointerdown 天然兼容鼠标与触屏）：点击桶区域即分拣
      Game.canvas.addEventListener('pointerdown', (e) => {
        const p = toLogical(e);
        const bin = hitBin(p.x, p.y);
        if (bin !== -1) Game.input.press(bin);
      });
    },
  });
})();
