// js/storage.js —— 本地持久化【丙】
// 用 localStorage 存每关最高分，key: 'trash-rhythm-best'，值为 { "0": 1234, "1": ... }
window.Game = window.Game || {};

Game.storage = {
  get(levelIdx) {
    // TODO(丙): 读取并 JSON.parse，异常时返回 {}；无记录返回 0
    return 0;
  },
  set(levelIdx, score) {
    // TODO(丙): 仅当 score > 现有记录时写入，再 JSON.stringify 存回
  },
};
