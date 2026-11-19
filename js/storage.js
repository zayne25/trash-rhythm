// js/storage.js —— 本地持久化【丙】
// 用 localStorage 存每关最高分，key: 'trash-rhythm-best'，值为 { "0": 1234, "1": ... }
// 注意：某些嵌入式预览面板（sandbox iframe）会禁用 localStorage 并抛 SecurityError。
// 此前的实现是"静默降级"，导致首页最高分永远是 '--' 且用户看不出原因——现在改为：
//   ① 始终维护一份内存兜底，本轮打开期间最高分照常生效；
//   ② 暴露 persistent 标记，UI 可在菜单上提示"当前环境不支持本地存储"。
window.Game = window.Game || {};

Game.storage = {
  KEY: 'trash-rhythm-best',

  _mem: {},        // 内存兜底：localStorage 不可用时的会话内存储

  // 探测 localStorage 是否真的可写（隐私模式/沙箱 iframe 会抛异常）
  _probe() {
    try {
      const k = '__probe__';
      localStorage.setItem(k, '1');
      const ok = localStorage.getItem(k) === '1';
      localStorage.removeItem(k);
      return ok;
    } catch (e) {
      return false;
    }
  },

  // 内部：安全读取整包数据，任何异常（隐私模式/JSON 损坏）都返回 {}
  _all() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) { /* 落到内存兜底 */ }
    return this._mem;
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
    const key = String(levelIdx);
    const val = Math.round(score);

    // 先写内存（保证本轮一定生效），再尝试持久化
    const mem = this._all();
    mem[key] = val;
    this._mem = mem;

    try {
      localStorage.setItem(this.KEY, JSON.stringify(mem));
    } catch (e) {
      // localStorage 不可用：保留内存兜底，不阻断游戏
    }
  },
};

// 启动时探测一次，供 UI 提示用
Game.storage.persistent = Game.storage._probe();
