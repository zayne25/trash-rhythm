# AGENTS · AI 协作规则

> 三名成员各用自己的 CodeBuddy 账号开发。**开工第一句提示词固定为：**
>
> “请先阅读根目录的 ARCHITECTURE.md 和 AGENTS.md，严格遵守其中的接口契约与代码规则，我要开发 <模块名> 模块：……”

## 代码规则

1. 只用原生 HTML / CSS / JS，**不引入任何第三方库和 CDN**；
2. BGM 与音效一律 **WebAudio 程序化合成**，禁止外部音频文件（规避版权 + 保证可部署）；
3. 时间计算一律基于 `Game.audio.getTime()`，禁止 `performance.now()` / `Date.now()` 做判定；
4. **不修改所有权之外的文件**（见 ARCHITECTURE.md 第 1 节）；要改接口先在群里说；
5. 颜色、字号只能引用 `css/base.css` 中的 CSS 变量，禁止写死色值；
6. 驼峰命名、中文注释、每个函数单一职责、禁止挂额外全局变量（统一走 `window.Game`）；
7. commit 信息格式：`feat|fix|docs|chore(模块): 中文说明`，单次 commit 只动一个模块。

## 提示词日志（任务书要求，也是报告素材）

每次让 AI 生成代码后，在 `docs/AI提示词记录-<甲|乙|丙>.md` 追加一条：

```markdown
### M月D日 · <目标>
- 提示词：<原文>
- AI 输出的问题：<错在哪 / 不符合契约的地方>
- 我的修改：<我怎么改的>
```

要求：每开发阶段（对应需求 / 设计 / 实现 / 调试）至少 3 条，共 8 条以上。
**"AI 输出的问题 + 我的修改"是拿分重点**——证明你在主导 AI，而不是被 AI 主导。

## 分支与合并流程

```bash
# 每天开工
git checkout feat/<你的分支> && git pull origin feat/<你的分支>
# ...用 CodeBuddy 开发...
git add <自己名下的文件>
git commit -m "feat(<模块>): <说明>"
git push origin feat/<你的分支>
# → 到 Gitee 仓库页发起 Pull Request（feat/* → master），组长审核合并
```

- 组长审核只看两件事：**有没有碰别人的文件、有没有遵守契约**；
- 合并后组长立刻运行一遍，`master` 必须永远可运行；
- 里程碑打 tag：`v0.1`（骨架）、`v0.5`（可玩 MVP）、`v0.9`（内容完整）、`v1.0`（发布）。
