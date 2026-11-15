// js/audio.js —— 音频模块【甲】
// 职责：WebAudio 程序化合成 BGM 与音效，提供唯一时间源。禁止引入外部音频文件。
window.Game = window.Game || {};

Game.audio = {
  // TODO(甲): 内部实现 AudioContext（首次调用时创建，注意 resume 用户手势限制）
  // TODO(甲): BGM 合成参考——八分音符调度器（lookahead 0.12s / 每 40ms 排一次）：
  //   每小节 8 步：step0 底鼓、step4 底鼓+军鼓、step2/6 军鼓、每步踩镲、step0/3/6 贝斯音
  //   调度循环用 setInterval，音量经 master GainNode(0.85) 统一控制

  // 开局：创建/唤醒 AudioContext，startTime = ctx.currentTime + 2.0（2 秒准备），
  //       返回 startTime（main.js 用它给谱面绑绝对时间）
  start(level) {
    // TODO(甲)
    return 0;
  },

  // ★唯一时间源：t = ctx.currentTime - startTime（单位：秒，可为负数=尚未开始）
  // 禁止任何模块用 performance.now()/Date.now() 做判定
  getTime() {
    // TODO(甲)；未运行时返回 -9999（调用方据 scene 判断，不会误用）
    return -9999;
  },

  stop() { /* TODO(甲): 停止调度器 */ },
  pause() { /* TODO(甲): ctx.suspend() —— currentTime 会冻结，恢复后继续，音画不漂移 */ },
  resume() { /* TODO(甲): ctx.resume() */ },

  // 判定音效：perfect(高音上滑) / good(中音) / bad(短促低) / miss(低鸣) / wrongBin(双降音)
  sfx(result) { /* TODO(甲) */ },
};
