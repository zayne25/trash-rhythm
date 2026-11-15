# AI 提示词记录 —— 甲（core：audio / chart / judge）

> 按 AGENTS.md 规范记录：目标 → 提示词 → AI 输出的问题 → 我的修改。
> 每阶段 ≥3 条，报告直接取材。

### 示例（正式条目照此格式写，写完删除本示例）

**M月D日 · 实现判定引擎 press()**

- 提示词：
  “请先阅读根目录的 ARCHITECTURE.md 和 AGENTS.md，严格遵守接口契约。实现 js/judge.js 的
  press(bin, t)：在未判定音符中找 |hitTime-t| 最小且 ≤0.18s 的音符（notes 按 hitTime 升序可提前
  break），note.bin !== bin 时 result='wrongBin'，否则按 ≤0.055/≤0.115/≤0.18 分档，调用内部
  apply 更新 combo/score/lives 并触发 state.onJudge。纯逻辑，不碰 DOM。”
- AI 输出的问题：
  ① delta 正负号反了（把按下早算成按下晚）；② 把 combo 倍率乘到了 miss 扣命逻辑上；③ 在
  judge 里直接操作了 DOM（违反模块边界）。
- 我的修改：
  ① 统一 delta = note.hitTime - t（正=按早）；② 倍率只作用于得分；③ 删掉 DOM 代码，改由
  onJudge 回调交给 fx/ui 处理。

## 阶段一：需求分析（待填）

（待填）

## 阶段二：设计（待填）

（待填）

## 阶段三：实现 —— audio.js

### 11月15日 · audio.js 音频时钟骨架

- 提示词：
  请先阅读项目根目录的 ARCHITECTURE.md 和 AGENTS.md，严格遵守接口契约与代码规则。
  现在实现 js/audio.js 的时钟部分（先不做 BGM）：
  模块内部用闭包保存 AudioContext、master GainNode(音量0.85)、startTime、running 状态；
  实现 start(level)：首次调用创建 AudioContext（开局由点击关卡按钮触发，满足用户手势要求），startTime = ctx.currentTime + 2.0（2秒准备时间），返回 startTime；
  实现 getTime()：返回 ctx.currentTime - startTime，未运行返回 -9999；
  实现 stop()（清理调度定时器）、pause()（ctx.suspend()，currentTime 会冻结所以暂停后音画零漂移）、resume()（ctx.resume()）。
  不修改任何其他文件。
  挂载到全局 Game.audio 对象。
- AI 输出的问题：
  暂未发现问题
- 我的修改：
  无

### 11月15日 · audio.js BGM 八分音符调度器 + 判定音效 sfx

- 提示词：
  继续在 js/audio.js 中实现 BGM 程序化合成（禁止外部音频文件）：一个八分音符调度器，
  setInterval 每 40ms 检查一次，把未来 0.12 秒内的节拍用 WebAudio 精确排程；每小节 8 步：
  step0 底鼓（sine 150Hz 指数下滑到 45Hz）、step4 底鼓+军鼓、step2 和 step6 军鼓
  （白噪声+带通）、每步踩镲（白噪声+高通6000Hz，强拍音量大些）、step0/3/6 贝斯
  （triangle，音高从 A2 附近的五声音阶循环取）；节拍时长 = 60/bpm/2，音色函数封装复用。
  然后实现 sfx(result)：perfect 是 1180→1560Hz 短促上滑音，good 是 880Hz 短音，
  bad 是 520Hz 短音，miss 是 180Hz 方波低鸣，wrongBin 是两个下行音。
- AI 输出的问题：
  ① scheduleStep 里 step0/4 分支先排了一个强拍踩镲，末尾又无条件补排一个弱拍踩镲，
  导致强拍上踩镲被触发两次（音量叠加失真、与"每步踩镲一次"的节奏设计不符）；
  ② nextStepTime 起点没有说明与 startTime 的关系，BGM 有和谱面错开一拍的风险。
- 我的修改：
  ① 把踩镲抽出来放最前，每步只调一次 playHiHat(t, s === 0 || s === 4)，用 accent 参数
  区分强拍（0.30）与弱拍（0.14）音量；② 明确 nextStepTime = startTime，让 BGM 第一个
  节拍正好落在 2 秒准备期结束处，与谱面同源对齐（都是 ctx.currentTime 推算）。

## 阶段四：实现 —— chart.js / judge.js（待填）

（待填）

## 阶段五：联调与调试（待填）

（待填）
