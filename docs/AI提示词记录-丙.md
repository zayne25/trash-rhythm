# AI 提示词记录 —— 丙（组长：ui / storage / data / 组装 / 部署）

> 按 AGENTS.md 规范记录：目标 → 提示词 → AI 输出的问题 → 我的修改。
> 每阶段 ≥3 条，报告直接取材。

## 阶段二：骨架与契约

**11月15日 · 设计仓库骨架与接口契约**

- 提示词：
  "我要做一个三人协作的节奏音游《垃圾分类大作战》（原生 JS + Canvas + WebAudio，零构建）。
  请生成仓库骨架：按甲/乙/丙三人分工拆出模块桩文件（只含接口注释和冻结常量，不写实现），
  并生成 ARCHITECTURE.md（接口契约：唯一时间源、音符对象、判定窗口表、文件所有权表）和
  AGENTS.md（AI 代码规则、commit 规范、提示词日志模板）。"
- AI 输出的问题：
  ① 初版把 index.html 同时分给三人（必然冲突）；② 数据文件用了 .json（file:// 下 fetch 被拦截）；
  ③ 判定窗口数值与设计说明不一致。
- 我的修改：
  ① index.html 与 main.js 改为组长独占；② 改为 data/*.js 全局变量；③ 统一冻结为
  55/115/180ms 并在契约中标注"冻结"。另补充：界面整体确定为蓝白清爽浅色主题，
  同步更新了 AGENTS.md 第 5 条与 ARCHITECTURE.md 第 7 节。

## 阶段三：实现 —— ui.js / storage.js / data

**11月15日 · 任务1：补全 44 条垃圾分类数据**

- 提示词：
  "请先阅读项目根目录的 ARCHITECTURE.md 和 AGENTS.md，严格遵守接口契约。现在补全
  data/trash.js：把垃圾清单扩充到 44 条，四类各 11 条左右，每条严格按 schema
  { id:'t01' 格式, name, bin: 0可回收/1有害/2厨余/3其他, diff: 1~3, tip }，tip 必须是一句
  能讲清'为什么这样分类'的知识点（wrongBin 弹窗会展示给玩家）。注意易错点：大棒骨、
  用过的纸巾、烟蒂、陶瓷碎片属于其他垃圾（不是厨余）；旧衣服、牛奶盒、易拉罐是可回收物；
  废电池、过期药品、灯管、水银温度计是有害垃圾。同时检查 data/levels.js 三关是否符合
  '逐关变难'。"
- AI 输出的问题：
  ① 初稿把"大棒骨"归入厨余垃圾（只看"骨头像食物残渣"，没考虑太硬难粉碎的处理环节）；
  ② 把"瓜子壳"放进其他垃圾（按易腐植物性废弃物应投厨余）；③ 部分 tip 是"属于××垃圾"
  的同义反复，没讲清"为什么"；④ 条目数随机、四类不均衡，diff 没有梯度。
- 我的修改：
  ① 大棒骨改为其他垃圾（依据：粉碎机难处理）；② 瓜子壳改回厨余；③ 重写全部 tip，
  每条补充"为什么"（如纸巾→遇水即溶纤维短、陶瓷→不能与玻璃同炉再生）；④ 固定四类
  各 11 条共 44 条，diff 按 1/2/3 分层，第 1 关垃圾池只含简单条目。另让 AI 输出
  名称/分类/依据对照表，人工逐条核对，分类错误率 0%。levels.js 检查确认 BPM/速度/
  时长/密度/难度池逐关递增，无需修改。

**11月15日 · 任务2：实现 storage.js 与 ui.js 页面外壳**

- 提示词：
  "请先阅读 ARCHITECTURE.md 和 AGENTS.md，严格遵守接口契约。实现 js/storage.js：
  localStorage key 'trash-rhythm-best'，get 读不到返回 0，set 只在新分数更高时写入，
  JSON 序列化并异常容错。再实现 js/ui.js：init() 绑定按钮与菜单最高分刷新；
  showScreen/startLevel/updateHUD/popup/showPause/showResult 按契约实现……"
- AI 输出的问题：
  ① 初版 updateHUD 未做防御，菜单页（state.score 未定义）会报错；② popup 连续触发时
  旧定时器没清，弹窗会提前消失；③ 结算"破纪录"判断放在 storage.set 之后用旧值比较，
  顺序错了会永远显示新纪录。
- 我的修改：
  ① updateHUD 开头加 `st.score === undefined` 守卫；② popup 内 clearTimeout(this._popupTimer)
  再 setTimeout；③ 先读 oldBest 再 set，用 `st.score > oldBest` 判断。另用 node 模拟
  localStorage 逐项验证：低分不写入、无记录返回 0、隐私模式异常静默降级。

## 阶段四：组装联调（待填）

（待填）

## 阶段五：部署与文档（待填）

（待填）

## 阶段四：组装联调（待填）

（待填）

## 阶段五：部署与文档（待填）

（待填）
