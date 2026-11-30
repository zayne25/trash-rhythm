// js/main.js —— 入口与状态机【组长独占，其他成员禁止修改】
// 状态机：menu → playing ⇄ paused → result → menu / retry
// ★必须用 ||：main.js 在所有模块之后加载，无条件赋值会把 audio/chart/judge/fx/render/input/ui/storage 全部冲掉
window.Game = window.Game || { state: null };

(function () {
  const cv = document.getElementById('stage');
  Game.canvas = cv;

  // 画布按 devicePixelRatio 放大BackingStore，绘制仍用 960×640 逻辑坐标（ARCHITECTURE 第 7 节）
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Game.render.W * DPR;
  cv.height = Game.render.H * DPR;
  const ctx = cv.getContext('2d');

  // ---- 主循环：优先 rAF；常驻看门狗保证"rAF 饿死"的环境（嵌入式预览/后台标签/
  //      无头虚拟时间等）也能持续出帧并评估结束条件，否则会出现"音符判完却永不结算" ----
  let running = false;      // 循环是否在跑（暂停/结算时置 false）
  let useTimer = false;     // 是否已降级为 setTimeout 驱动
  let lastFrame = 0;
  let guardTimer = 0;
  let slowFrames = 0;       // 连续慢帧计数（rAF 被节流的检测）

  function schedule() {
    if (!running) return;
    if (useTimer) {
      setTimeout(() => frame(performance.now()), 16);
      return;
    }
    requestAnimationFrame(frame);
    // 常驻看门狗：每帧布防。若 600ms 内 rAF 没能触发下一帧，就用定时器补一帧。
    // 补帧时先查 lastFrame，避免和刚触发的 rAF 帧重复跑。
    clearTimeout(guardTimer);
    guardTimer = setTimeout(() => {
      if (running && performance.now() - lastFrame > 500) frame(performance.now());
    }, 600);
  }

  function frame(now) {
    clearTimeout(guardTimer);              // 本帧已执行，撤销看门狗补帧
    const st = Game.state;
    if (!st || st.scene !== 'playing') { running = false; return; } // 暂停/结算时自然停摆

    // dt 限幅 [0, 50ms]：上限防切后台特效瞬移；下限防负 dt——
    // rAF 帧用 vsync 时间戳、看门狗补帧用 performance.now()，两者交错时 now-lastFrame
    // 可能为负，负 dt 会让特效时间倒流（e.t<0），effects 画环时 arc 半径为负直接抛异常，
    // 主循环中断 → 游戏中途冻结无法结算（11-19 联调实测定位）
    const dt = Math.max(0, Math.min((now - lastFrame) / 1000, 0.05));

    // 自适应降级：某些预览面板把 rAF 节流到 0.4~0.5 秒一帧（偶发触发但极慢），
    // 旧看门狗阈值救不了 → 画面只有 2fps，用户感知为"下落不顺滑"。
    // 连续 3 帧间隔超 120ms 就判定 rAF 不可用，本局剩余时间改用 16ms 定时器（60fps）。
    if (now - lastFrame > 120) slowFrames++; else slowFrames = 0;
    if (slowFrames >= 3 && !useTimer) useTimer = true;
    lastFrame = now;

    const t = Game.audio.getTime();          // ★唯一时间源
    Game.judge.update(t);                    // 超时自动 miss（含扣命，触发 onJudge）
    Game.fx.update(dt);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);  // 每帧重置，防止上一帧 save/restore 残留
    Game.render.draw(t);                     // 场景（内部含震屏偏移）
    drawSpawnHints(ctx, t, st.notes, st.level.speed); // 出生前提示箭头
    Game.fx.draw(ctx);                       // 特效叠在场景之上
    Game.ui.updateHUD();

    // 结束判定：生命耗尽 → 失败结算；全部判完且过尾音 0.6s → 通关结算
    const notes = st.notes;
    if (st.lives <= 0) { endRun(false); return; }
    const lastHit = notes.length ? notes[notes.length - 1].hitTime : 0;
    if (st.judged >= notes.length && t > lastHit + 0.6) { endRun(true); return; }

    schedule();
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastFrame = performance.now();
    schedule();
  }

  function stopLoop() {
    running = false;
    clearTimeout(guardTimer);
  }

  // ---- 出生前提示：垃圾还没进入屏幕时，在其落点 x 的顶部画一个下指箭头 ----
  // 窗口 = 瓦片进入屏幕前 1.5 秒；越接近出现时刻越亮，瓦片露头后箭头消失（交给瓦片本身）。
  // 注：本应属于 render.js（乙），组装期临时放在 main.js，待乙重构时挪入。
  // 竖屏全屏舞台时由 Game.ui.applyStageLayout 写入 Game.render.HINT（箭头放大下移）；
  // 桌面/横屏为 null，走下面这份默认值，画面不变
  const HINT_DEFAULT = { pre: 1.5, y: 26, half: 9 };
  let _hintColor = '';
  function hintColor() {
    if (!_hintColor) {
      _hintColor = (getComputedStyle(document.documentElement)
        .getPropertyValue('--accent') || '#3b82f6').trim();
    }
    return _hintColor;
  }
  function drawSpawnHints(ctx, t, notes, speed) {
    const HINT = Game.render.HINT || HINT_DEFAULT;
    const noteSpeed = speed * Game.judge.speedFactor(t); // 与 render 的减速观感一致
    const visibleAt = (Game.render.JUDGE_Y + 40) / noteSpeed; // 距落线多少秒时瓦片开始进入屏幕
    const c = hintColor();
    ctx.save();
    for (const n of notes) {
      if (n.judged) continue;
      const dtn = n.hitTime - t;
      if (dtn <= visibleAt || dtn > visibleAt + HINT.pre) continue; // 只在"即将出现"窗口显示
      const near = 1 - (dtn - visibleAt) / HINT.pre; // 0→1，越接近出现越亮
      ctx.globalAlpha = 0.2 + 0.8 * near;
      ctx.fillStyle = c;
      // 下指箭头
      ctx.beginPath();
      ctx.moveTo(n.x, HINT.y + 7);
      ctx.lineTo(n.x - HINT.half, HINT.y - 5);
      ctx.lineTo(n.x + HINT.half, HINT.y - 5);
      ctx.closePath();
      ctx.fill();
      // 下方竖线：指向即将出现的位置，长度随接近缩短
      ctx.strokeStyle = c;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(n.x, HINT.y + 12);
      ctx.lineTo(n.x, HINT.y + 12 + 18 * (1 - near));
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 判定回调：所有视觉/听觉反馈统一在这里分发（judge 纯逻辑，不碰 DOM）----
  function onJudge(ev) {
    const st = Game.state;
    const cfg = Game.storage.settings();
    // 音效开关（设置弹窗）：关闭时跳过播放（存储层仍照常记录）
    if (cfg.sfx) Game.audio.sfx(ev.result);
    Game.fx.spawnJudge(ev.note.x, Game.render.JUDGE_Y, ev.result, ev.shielded);
    // 四类垃圾各有自己的"变废为宝"反馈：完美命中给一圈对应处理动画
    if (ev.result === 'perfect' && ev.note.trash) {
      Game.fx.spawnRecycle(ev.note.x, Game.render.JUDGE_Y - 16, ev.note.bin);
    }
    if (ev.shielded) Game.ui.showSkillTip('护盾抵消一次失误');
    // 连击分层：audio.js 按 combo 自动加切分镲/高音琶音
    Game.audio.setIntensity(st.combo);
    // 分类错 / 漏接：不再弹知识点卡片（会遮挡下落物），只做轻量反馈（音效/特效/扣命），
    // 题目统一收进 st.mistakes，由结算页分区集中展示（选错 / 漏接 分开归类，用户要求区分）。
    // 漏接同样值得回顾：玩家没来得及处理，正确分类知识点照样要补。
    if (ev.result === 'wrongBin' || ev.result === 'miss') {
      // 非阻断知识横幅（丙 2026-11-30）：只在 HUD 下方轻提示，不遮挡下落物
      Game.ui.showKnowledgeTip(ev.note, ev.result);
      st.mistakes.push({
        kind: ev.result,               // 'wrongBin' = 选错（按了但分类错）/'miss' = 漏接（没按）
        id: ev.note.trash.id,          // 错题本按 id 聚合，跨局累计
        icon: ev.note.trash.icon || '',
        name: ev.note.trash.name,
        bin: ev.note.bin,              // 该垃圾应投入的分类
        tip: ev.note.trash.tip,
      });
    }
    // 最大连击：apply 先更新 combo 再回调，这里顺势记账（供结算页显示）
    if ((ev.result === 'perfect' || ev.result === 'good') && st.combo > st.maxCombo) {
      st.maxCombo = st.combo;
    }
    // 本局答对清单：结算时写进图鉴三态与错题掌握度（bad 也算分类正确）
    if ((ev.result === 'perfect' || ev.result === 'good' || ev.result === 'bad')
      && ev.note.trash) {
      if (!st.correctIds) st.correctIds = [];
      st.correctIds.push(ev.note.trash.id);
    }
    // 学会新垃圾：首次答对给轻提示音；开启语音播报时由 ui 读出名称
    if ((ev.result === 'perfect' || ev.result === 'good') && ev.note.trash) {
      const id = ev.note.trash.id;
      if (!st.learned) st.learned = [];
      if (st.learned.indexOf(id) === -1) {
        st.learned.push(id);
        if (cfg.voice && typeof Game.ui.speakTrash === 'function') {
          Game.ui.speakTrash(ev.note.trash);
        } else if (cfg.sfx) {
          Game.audio.knowledgeChime();
        }
      }
    }
  }

  // ---- 开局流程（ARCHITECTURE 第 6 节规定的顺序）----
  // 2026-11-30：支持 opts.mode（story/training/endless/daily/custom/duel）、
  // seed（挑战码）、speedScale、pool、levelKey；旧的 newRun(0) 行为完全兼容。
  function newRun(levelIdx, opts) {
    opts = opts || {};
    const cfg = Game.storage.settings();
    const speedScale = opts.speedScale || cfg.speed || 1;
    const base = typeof levelIdx === 'number' ? Game.LEVELS[levelIdx] : levelIdx;
    const level = Object.assign({}, base || Game.LEVELS[0]);
    level.speed = Math.max(80, level.speed * speedScale);

    // 按模式选垃圾池：错题特训按复习权重挑重点；自定义关卡直接用传入池；其余按 diff 过滤
    let pool;
    if (opts.mode === 'training') {
      const ids = Game.storage.trainingPool(opts.count || 18).map((w) => w.id);
      pool = Game.TRASH.filter((item) => ids.indexOf(item.id) !== -1);
      if (!pool.length) pool = Game.TRASH.filter((item) => item.diff <= level.diff);
      opts = Object.assign({}, opts, { count: Math.min(opts.count || pool.length, pool.length) });
    } else if (opts.pool && opts.pool.length) {
      pool = opts.pool;
    } else {
      pool = Game.TRASH.filter((item) => item.diff <= level.diff);
    }

    const seed = opts.seed !== undefined && opts.seed !== null
      ? opts.seed
      : opts.mode === 'daily' ? Game.chart.seedForDate()
        : opts.mode === 'weekly' ? Game.chart.seedForWeek() : null;
    const chartOpts = Object.assign({}, opts, { seed: seed });
    const notes = Game.chart.generate(level, pool, chartOpts);
    const startTime = Game.audio.start(level);
    Game.chart.attach(notes);                // hitTime 与 audio.getTime() 同基准（相对时钟起点）

    Game.state = {
      scene: 'playing',
      levelIdx: typeof levelIdx === 'number' ? levelIdx : (opts.levelKey || 0),
      level: level,
      notes: notes,
      mode: opts.mode || 'story',
      seed: seed,
      opts: opts,
      speedScale: speedScale,
      inputOffsetMs: cfg.offsetMs || 0,
      duel: opts.duel || null,
      coop: opts.coop || null,
      pk: opts.pk || null,
      demo: opts.mode === 'demo',
      learner: opts.player || opts.learner || 0, // 接力模式传 player:1/2/3/4，旧 opts.learner 仍兼容
      learned: [],
      correctIds: [],
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: opts.lives || (opts.mode === 'demo' ? Infinity : 3),
      // 环保能量与主动技能（演示模式默认满能量）
      energy: opts.mode === 'demo' ? Game.judge.ENERGY.max : 0,
      hintBin: null,
      hintUntil: 0,
      slowFrom: 0,
      slowUntil: 0,
      shieldActive: false,
      shieldUsed: 0,
      // 本局用时：对游戏时钟取差（暂停冻结、丢帧不影响）
      beginAt: Game.audio.getTime(),
      elapsed: 0,
      judged: 0,
      mistakes: [],
      counts: { perfect: 0, good: 0, bad: 0, miss: 0, wrongBin: 0 },
      pressedBin: null,
      pressedAt: null,
      onJudge: onJudge,
    };

    Game.ui.startLevel(typeof levelIdx === 'number' ? levelIdx : (opts.levelKey || 0), level, opts);
    Game.input.refocus();
    Game.ui.showReadyGo();
    if (level.story) Game.ui.showStory(level.story);
    startLoop();
  }

  // ---- 结算：audio 停排、场景切 result，数值由 ui.showResult 读取 ----
  function endRun(cleared) {
    stopLoop();
    if (cleared && !(Game.state && Game.state.demo)) Game.audio.victory();
    Game.audio.stop();
    Game.state.scene = 'result';             // 主循环下帧自然停
    Game.ui.showResult();
    return cleared;
  }

  Game.main = {
    newRun: newRun,

    // 主动技能入口：时间仍取 Game.audio.getTime()，judge 只改视觉/护盾状态
    useSkill(kind) {
      const st = Game.state;
      if (!st || st.scene !== 'playing') return false;
      const t = Game.audio.getTime();
      const ok = Game.judge.useSkill(kind, t);
      if (ok) {
        if (Game.audio.skill) Game.audio.skill(kind);
        if (kind === 'hint' && st.hintBin != null) {
          Game.ui.showSkillTip('提示：下一颗投「' + Game.render.BIN_NAMES[st.hintBin] + '」桶');
        } else if (kind === 'slow') {
          Game.ui.showSkillTip('节拍不变，垃圾下落变慢 5 秒');
        } else if (kind === 'shield') {
          Game.ui.showSkillTip('护盾就位：抵消下一次失误扣命');
        }
        Game.ui.updateHUD();
      }
      return ok;
    },

    // Esc/P 或按钮：playing ⇄ paused，音频时钟 suspend/resume 零漂移
    togglePause() {
      const st = Game.state;
      if (!st || (st.scene !== 'playing' && st.scene !== 'paused')) return;
      if (st.scene === 'playing') {
        st.scene = 'paused';
        Game.audio.pause();
        Game.ui.showPause(true);
      } else {
        st.scene = 'playing';
        Game.audio.resume();
        Game.ui.showPause(false);
        startLoop();                          // 暂停期间 rAF 已停，恢复要重启
      }
    },

    backToMenu() {
      stopLoop();
      if (Game.state && (Game.state.scene === 'playing' || Game.state.scene === 'paused')) {
        Game.audio.stop();
      }
      Game.state = { scene: 'menu' };
      Game.ui.showScreen('menu');
    },

    retry() {
      const st = Game.state;
      const opts = st && st.opts ? Object.assign({}, st.opts) : null;
      // 接力模式完整跑完后点"再来一局"视为新一轮，清掉旧的接力成绩
      if (opts && opts.duel && opts.duel.scores.length >= 2) {
        opts.duel = { seed: opts.duel.seed, scores: [] };
        opts.player = 1;
      }
      if (opts && opts.coop && opts.coop.scores.length >= 4) {
        opts.coop = { seed: opts.coop.seed, scores: [] };
        opts.player = 1;
      }
      newRun(st && st.levelIdx !== undefined ? st.levelIdx : 0, opts);
    },
  };

  Game.ui.init();
  Game.input.init();
  Game.render.preloadIcons(); // 开局预热 44 张垃圾图标，游戏内瓦片直接可绘
})();
