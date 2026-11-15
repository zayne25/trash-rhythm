// js/judge.js —— 判定引擎【甲】
// 纯逻辑模块：不碰 DOM / Canvas / 样式。窗口与倍率为冻结数值，禁止修改。
window.Game = window.Game || {};

Game.judge = {
  // ★判定窗口（冻结，单位秒）：修改前必须群内共识并更新 ARCHITECTURE.md
  WIN: { perfect: 0.055, good: 0.115, bad: 0.180 },

  // 连击倍率（冻结）：≥25 连击 ×1.5，≥10 连击 ×1.2
  multFor(combo) { return combo >= 25 ? 1.5 : combo >= 10 ? 1.2 : 1.0; },

  // 玩家按下某个桶。bin: 0可回收 1有害 2厨余 3其他；t 来自 Game.audio.getTime()
  // 逻辑：
  //   1. 在未判定音符里找 |hitTime - t| 最小且 ≤ WIN.bad 的那颗（notes 按 hitTime 升序，可提前 break）
  //   2. 找不到 → return null（空按）
  //   3. note.bin !== bin → result='wrongBin'；否则按 |Δ| 分档 perfect/good/bad
  //   4. 标记 judged，调用内部 apply(note, result, delta)
  press(bin, t) {
    // TODO(甲)
    return null;
  },

  // 每帧调用：超时未处理（t - hitTime > WIN.bad）→ 自动判 miss
  update(t) { /* TODO(甲) */ },

  // 准确率（结算评级用）：(perfect + good*0.65 + bad*0.3) / 总音符数，0~1
  accuracy() {
    // TODO(甲)
    return 0;
  },

  // —— 内部实现（甲自定，建议放闭包里）——
  // apply(note, result, delta)：
  //   perfect/good/bad → combo++（bad 重置 combo）、score += round(base * multFor(combo))
  //   miss/wrongBin    → combo=0、lives-1
  //   st.judged++、st.counts[result]++、note.result = result
  //   最后调用 st.onJudge({ note, result, delta }) 供 fx/ui/audio.sfx 挂钩
};
