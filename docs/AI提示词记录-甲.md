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

## 阶段三：实现 —— audio.js（待填）

（待填）

## 阶段四：实现 —— chart.js / judge.js（待填）

（待填）

## 阶段五：联调与调试（待填）

（待填）
