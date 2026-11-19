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

## 阶段四：组装联调

**11月19日 · 首页最高分永远显示 "--"（静默降级 + 只记通关两个成因）**

- 提示词（用户反馈 + 截图）：
  "首页的最高分怎么不更新"（三个关卡卡片全部显示「最高分 --」）。
- 定位过程（先用探针复现，再改代码）：
  ① 无头实测完美通关后 dump-dom 读 title，发现 localStorage 里没有写入；
  ② 给 storage.set 打桩，发现一次都没被调用 → 说明 `cleared` 判定为 false；
  ③ 又发现自己的测试脚本有时钟陷阱：一开局就把 getTime 覆盖成 5，导致 judge 立刻连判 3 个
     miss → 直接失败结算，属测试构造问题，不是产品 bug；
  ④ 修正测试（点开后同步改 state 再让时钟前进）后，正常环境完全通过：
     `LS={"0":1888}`、结算页 1888、返回菜单显示「最高分 1888」。
  结论：代码在正常浏览器里是对的，用户的 "--" 来自环境——预览面板的 sandbox iframe 里
  `localStorage` 抛 SecurityError，而 storage.js 当时是 try/catch 静默降级，界面毫无提示。
- 我的修改：
  ① storage.js 增加内存兜底 `_mem`（写入永远先落内存，再尝试持久化）+ `_probe()` 探测
  `persistent` 标记，localStorage 被封时本轮打开期间最高分照样生效、不再"永远 --"；
  ② ui.refreshBest 在 persistent=false 时显示黄色提示条「当前环境不支持本地存储，
  最高分仅在本次打开期间有效」——把静默失败变成可解释的界面状态；
  ③ 结算规则放开：原来只有"通关"才写最高分，失败局的高分直接丢弃；现在任何结算都参与评比
  （storage.set 内部仍只在超过旧纪录时写入），"新纪录"提示也不再与通关强绑定；
  ④ index.html 加 #storage-note、css 加 .storage-note 样式，版本号升 v=9。
- 验证：两条路径都用无头 Edge 跑通——正常环境（persistent=true，LS 写入 1888，菜单刷新正确，
  提示条隐藏）；在 storage.js 加载前注入 localStorage 封锁（persistent=false，菜单仍显示 777，
  提示条出现）。截图确认首页「最高分 1888」正常显示。
- 教训（答辩可讲）：**"静默降级"必须配合"可见状态"**，否则用户只看到功能失效却拿不到线索；
  另外"只有通关才记录"这类产品规则，很容易被用户理解成"坏了"，规则要显式化。

**11月19日 · 答错反馈改造：弹窗卡片 → 结算页集中回顾**

- 提示词：
  "优化游戏错误反馈机制：将回答错误时显示的卡片统一汇总到游戏结束页面展示。游戏进行中仅显示简短的
  错误提示（如'回答错误'文字提示或轻微视觉反馈），不再弹出遮挡下落物品的错误卡片；游戏结束后在
  结束页面集中呈现所有答错的题目卡片。需保证提示与汇总信息清晰一致。"
- AI 输出的问题：
  ① 初版把知识点卡片做成游戏内 2.4s 弹窗（ui.popup），它覆盖在判定线正上方、正好压住后续下落
  的垃圾瓦片——玩家看不全来物，属于"反馈打断玩法"的设计错误；② 汇总数据没有落点，改的时候才
  补 state.mistakes 字段；③ 结算面板高度固定，错题多时会撑爆，需要限高可滚动。
- 我的修改：
  ① main.js onJudge 里去掉 ui.popup 调用，wrongBin 时只做轻量反馈（沿用 fx 的红圈 + 上浮文字
  + 错误音效 + 扣命），并把 {icon,name,bin,tip} 收进 st.mistakes；
  ② index.html 结算面板新增 #result-mistakes，ui.showResult 渲染"📖 答错回顾（N 题）"卡片列表
  （垃圾名 + 应投入分类用 cat-N 分类色高亮 + tip 知识点），无错题时整块隐藏；
  ③ base.css 的 .mistakes 限高 210px、overflow-y auto、虚线分隔，卡片描边用 --danger 强化"错题"语义。
- 验证：无头 Edge 脚本自动在判定窗口按错桶 → 3 次后失败结算 → 结算页正确出现 3 张错题卡
  （金属罐头/旧书…，分类名按桶颜色高亮）；游戏内截图确认仅"分类错误"红字 + 红圈特效，
  画面无任何遮挡，垃圾瓦片全程可见。
- 设计取舍（答辩可讲）：游戏内反馈只保留"不遮挡主视觉"的通道（颜色/文字/震屏/音效），
  把需要阅读的内容后置到结算页——既保住节奏流畅，又让学生真正复盘错题。

**11月18日 · 契约级时间基准错误：attach 叠加 startTime 导致下落延迟（最核心的一条）**

- 提示词（用户反馈，两次表述相反，实为同一 bug 的两个侧面）：
  "开头时有时很久才有垃圾下落" / "重开一局后出现 ready go 后马上下落垃圾…应在提示出现时立即
  开始下落垃圾，去掉当前的延迟等待。"
- 根因（用页面内探针实测定位，不是猜）：`audio.getTime()` 返回**相对时间**
  `t = ctx.currentTime - startTime`（开局为 −2），但 `chart.attach()` 按契约注释写成**绝对时间**
  `hitTime = startTime + offset`。判定与绘制都取 `dtn = hitTime - t`，于是
  `dtn = offset + 2×startTime - currentTime`——**多算了一整份 startTime**。
  两个可观测后果：① 首颗垃圾到线时间被推迟 2×startTime（新开页面约 4 秒）；
  ② startTime 随页面打开时长单调增大（stop() 不冻结 ctx），**每重开一局延迟更长**，
  这解释了"有时很久"和"重开时等很久"的随机性。
- 定位过程：无头浏览器截图看到瓦片在 y≈-30 边界闪烁、箭头已画但瓦片不画 → 注入标题探针
  打印 `T / hit0 / N`，发现 `T=0.70` 时 `hit0=3.20`（期望 1.20）→ 反推公式立刻定位到 attach。
- 我的修改：
  ① `chart.attach(notes)` 改为 `hitTime = offset`（与 getTime 同基准，相对时钟起点），
  与 BGM 节拍严格对齐；main.js 同步改调用；② 前奏恢复契约值 2 拍；③ 版本号 v=6。
- 验证：探针 `T=0.70 / hit0=1.20` 正确；三帧截图——READY 显示期间垃圾已从顶端滑入、
  GO 阶段瓦片在半屏、之后"漏接"红色反馈与进度条正常推进。
- 教训（答辩可讲）：**跨模块契约里"绝对时间/相对时间"必须指名单位与基准**，注释写"绝对"
  而调用方用"相对"，语法检查、纯逻辑单测（我之前的 node 模拟是直接按 hitTime 按键，绕过了
  真实时钟差）都发现不了，只有做"端到端时间轴"验证才暴露。

**11月18日 · 修复"重开一局后 ready go 还没完垃圾就砸下来"（组长热修 render/chart）**

- 提示词（用户反馈）：
  "重开一局后出现 ready go 后马上下落垃圾。"
- 根因（两个叠加）：
  ① `render.js` 的 `drawNotes` 把绘制窗口写死为 `dtn > 2.2 break`——这个 2.2s 是按老速度
  260px/s 调的（全屏行程 550/260≈2.1s 恰好从顶端画起）。速度调到 220 后行程变 2.5s，
  垃圾只画最后 2.2s，前 0.3s 被砍掉 → 垃圾在半空 y≈36px 凭空出现再下落，观感像"突然砸下"；
  ② `chart.js` 前奏只有 2 拍（1.2s），而垃圾从顶端到判定线要 2.5s，导致第一颗垃圾在
  READY 倒计时期间就已进入屏幕。
- 我的修改（跨文件热修，已在注释中标注归属，需甲乙确认吸收）：
  ① render.js：绘制窗口改为 `(R.JUDGE_Y + 40) / speed` 随速度换算，垃圾永远从屏幕顶端平滑进入；
  ② chart.js：`LEAD_IN_BEATS` 2 → 5（第1关 3.0s），使 READY(1.6s)+GO(0.8s) 播完的瞬间
  第一颗垃圾恰好从顶端出现，倒计时画面干净；
  ③ index.html 版本号升 v=4 强刷缓存。
- 验证：无头 Edge 双时间点截图——开局 1.05s（READY 大字、画布干净无垃圾）、开局 3.35s
  （READY 已消失、首颗垃圾正从顶端滑入、上方两个方位箭头清晰）。教训：**凡是"按时间窗口
  截断绘制"的常量，都必须由速度/尺寸推导，不能写死**——速度一调就错位，而且静态截图不
  仔细看发现不了。

**11月18日 · 可玩性修复：开局 READY/GO 提示 + 出生前方位箭头 + 速度回调**

- 提示词：
  "修复关卡游戏中的两个问题：1）点击关卡开启游戏后，应显示 ready go 提示，确保提示在游戏正式开始前
  清晰可见并按时消失；2）重新开始一局时垃圾下落速度过慢，玩家无法判断垃圾何时出现，需要调整生成与
  下落节奏，并在垃圾即将出现时给出明确的可视化提示。保持现有核心玩法不变。"
- AI 输出的问题：
  ① 第一版出生提示窗口算错——用 `dtn ≤ 1.6s` 作为显示条件，但垃圾在 dtn≈2.5s 时就已经进入屏幕，
  导致提示永远不显示；② 只改了 index.html 的 ?v= 版本号却没升 JS/CSS 的引用版本，用户浏览器仍会
  吃旧缓存（这也是之前"画布空白"的同类坑）；③ READY 定时器未清理，快速重开会导致提示错拍残留。
- 我的修改：
  ① 提示窗口改为"瓦片进入屏幕前 1.5 秒"：`visibleAt = (JUDGE_Y+40)/speed`，
  条件 `visibleAt < dtn ≤ visibleAt+1.5`，亮度随接近从 0.2 升到 1，瓦片露头即撤；
  ② 样式与脚本统一升到 ?v=3，并在 index.html 注释里写明"每次改 JS 必须递增 v"；
  ③ showReadyGo() 内 clearTimeout 两个旧定时器再重开。速度按用户反馈从 190/240/280 回调到
  220/260/300（介于"太快"和"太慢"之间），时间轴：READY 1.6s → GO! 0.8s → 约 3.2s 第一颗落线。
  验证：无头 Edge 双时间点截图——1.1s 时 READY 大字正确显示，4.5s 时 READY 已消失、顶部三个
  方位箭头清晰可见、瓦片正常下落。注明：出生提示逻辑按契约应属 render.js(乙)，组装期暂放 main.js 并注释。

**11月17日 · 任务3：main.js 组装（开局流程 / rAF 主循环 / 状态机）**

- 提示词：
  "阅读 ARCHITECTURE.md 契约第 3/5/6 节与 ui.js/storage.js 实际接口，实现 main.js：
  newRun 按契约顺序组装（取关卡→diff 过滤垃圾池→chart.generate→audio.start→chart.attach→
  初始化 state→ui.startLevel+启动主循环）；rAF 主循环（audio.getTime 取时→judge.update
  自动 miss→fx.update→setTransform 后 render.draw→fx.draw→ui.updateHUD→结束判定：
  lives≤0 失败结算、全部判完且 t>最后 hitTime+0.6 通关结算）；togglePause（audio
  suspend/resume + ui.showPause）；backToMenu/retry；canvas 按 devicePixelRatio 放大
  BackingStore，绘制仍用 960×640 逻辑坐标。"
- AI 输出的问题：
  ① 初版漏了 state.maxCombo 字段（结算页 #result-combo 显示 undefined——ui.showResult
  读它但 judge 只维护 combo）；② dt 未限幅，切后台再回来特效会"瞬移"；③ 主循环每帧
  没重置 setTransform，上一帧 render 内部 save/restore 失配时会累积震屏偏移。
- 我的修改：
  ① 在 onJudge 回调里记账 maxCombo（组装层职责，不侵入 judge）；② dt = min(dt, 50ms)
  限幅；③ 每帧开头 setTransform(DPR,0,0,DPR,0,0)。验证：node stub DOM/AudioContext
  做全流程模拟——开局生成 74 颗音符、全判定 score=10200、主循环 100 帧无崩、暂停/恢复
  状态机正确、结算页标题/评级/分数/连击渲染正确、wrongBin 弹窗带 cat-N 着色且扣命
  lives 3→2、返回菜单/重开一局正常。另发现：audio 的 BGM 调度器用 setInterval，node
  测完进程不退出是正常现象（浏览器无此问题），测试脚本需显式退出。

**11月17日 · 修复 main.js 全局命名空间被重置（点关卡无反应的根因）**

- 提示词（组员乙发现并反馈）：
  "main.js 第 3 行 window.Game = { state: null }; 是无条件赋值，而 main.js 加载在所有
  模块最后，会把 audio/chart/judge/fx/render/input/ui/storage 全部冲掉——连锁导致它
  自己末尾的 Game.ui.init() 抛 TypeError，关卡卡片永远绑定不上事件。这是'点关卡进不去'
  的真正原因。改成 window.Game = window.Game || { state: null }; 或挪到所有模块之前即可。"
- AI 输出的问题：
  写骨架时 main.js 用 `window.Game = { state: null }` 做"初始化"，忽略了 index.html 中
  main.js 是**最后一个**加载的脚本（第 134 行），此时 Game 已存在且装着九个模块。无条件
  赋值把全局命名空间整体重置，前序模块全部丢失，随后 Game.ui.init() / Game.input.init()
  立即抛 TypeError，脚本中断，所以界面能显示（HTML+CSS）但所有交互失效。
- 我的修改：
  改为 `window.Game = window.Game || { state: null };`（保留兜底初始化，不覆盖已有对象），
  并在行尾注释写明原因防止回退。验证：刷新页面控制台零报错，点关卡卡片能进入
  TODO(main): newRun 分支——证明 ui.init() 已成功执行、事件已绑定。
  根因复盘：与"乙合并冲突时删掉 render.js 冻结常量块"属同类问题——**骨架代码被当作
  "可随意重写的草稿"而不是"契约的一部分"**。此类 bug 语法检查查不出（node --check 通过），
  只有真正在浏览器里打开页面才会暴露，已把"改完必须开页面看控制台"写进团队约定。

## 阶段五：部署与文档（待填）

（待填）
