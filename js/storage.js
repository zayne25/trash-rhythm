// js/storage.js —— 本地持久化【丙】
// 用 localStorage 存每关最高分，key: 'trash-rhythm-best'，值为 { "0": 1234, "1": ... }
window.Game = window.Game || {};

Game.storage = {
  KEY: 'trash-rhythm-best',

  // 内部：安全读取整包数据，任何异常（隐私模式/JSON 损坏）都返回 {}
  _all() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || {};
    } catch (e) {
      return {};
    }
  },

  get(levelIdx) {
    const all = this._all();
    const v = all[String(levelIdx)];
    return typeof v === 'number' && isFinite(v) ? v : 0;
  },

  set(levelIdx, score) {
    // 仅当 score > 现有记录时写入
    if (typeof score !== 'number' || !isFinite(score)) return;
    if (score <= this.get(levelIdx)) return;
    try {
      const all = this._all();
      all[String(levelIdx)] = Math.round(score);
      localStorage.setItem(this.KEY, JSON.stringify(all));
    } catch (e) {
      // localStorage 不可用（隐私模式/配额满）时静默降级，不影响游戏
    }
  },
};
