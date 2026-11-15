// data/trash.js —— 垃圾分类数据【丙】
// schema（冻结）：{ id, name, bin: 0可回收|1有害|2厨余|3其他, diff: 1~3(关卡难度池), tip: '知识点' }
// 要求：≥40 条、四分类均衡、tip 一句话讲清"为什么"（wrongBin 弹窗会展示）
window.Game = window.Game || {};

Game.TRASH = [
  // TODO(丙): 补足 ≥40 条。首条为格式示例：
  { id: 't01', name: '废电池', bin: 1, diff: 1, tip: '废电池含汞、镉等重金属，随意丢弃会污染土壤和地下水，属于有害垃圾。' },
];
