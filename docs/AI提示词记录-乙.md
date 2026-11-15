# AI 提示词记录 —— 乙（render：render / effects / input）

> 按 AGENTS.md 规范记录：目标 → 提示词 → AI 输出的问题 → 我的修改。
> 每阶段 ≥3 条，报告直接取材。

### 示例（正式条目照此格式写，写完删除本示例）

**M月D日 · 实现音符下落绘制**

- 提示词：
  “请先阅读 ARCHITECTURE.md 和 AGENTS.md。实现 js/render.js 的 draw(t)：按
  y = JUDGE_Y - (hitTime - t) × level.speed 绘制下落音符瓦片（124×44 圆角矩形 + trash.name），
  绘制判定线（随节拍呼吸发光）与四个分类桶（BIN 常量坐标，键位角标），背景节拍网格线。
  只读 state，禁止写状态，颜色用中性描边不露分类色。”
- AI 输出的问题：
  ① 给音符描边用了分类色（泄题，违反设计说明 2.2）；② 用 performance.now() 做桶按下高亮
  时把整个渲染时间基准搞混；③ 循环里没按 hitTime 升序提前 break，每帧全量遍历。
- 我的修改：
  ① 描边改中性白灰；② 高亮判断改用 state.pressedAt；③ 加 `if (hitTime - t > 2.2) break`。

## 阶段一：需求分析（待填）

（待填）

## 阶段二：视觉规范设计（待填）

（待填）

## 阶段三：实现 —— render.js（待填）

（待填）

## 阶段四：实现 —— effects.js / input.js（待填）

（待填）

## 阶段五：联调与调试（待填）

（待填）
