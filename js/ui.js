// js/ui.js —— 页面外壳与 HUD【丙】
// 职责：三个页面的显示切换、HUD 更新、知识点弹窗、结算页、暂停遮罩。
window.Game = window.Game || {};

Game.ui = {
  CAT_NAMES: ['可回收物', '有害垃圾', '厨余垃圾', '其他垃圾'], // 与 render.BIN_NAMES 一致
  ACHIEVEMENTS: {
    'perfect-s': '分类大师：S 评级',
    'no-mistake': '零失误：单局无错无漏',
    'combo-30': '连击达人：30 连击',
    'wrong-trainer': '纠错能手：完成错题特训',
    'endless-30': '耐力先锋：无尽 30 连击',
    'five-runs': '环保常客：累计 5 局',
  },

  // 初始化：绑定按钮（.level-card → Game.main.newRun、btn-resume/btn-quit/btn-retry/btn-back），
  //         刷新菜单最高分（.lv-best[data-best=i] ← Game.storage.get(i)，0 显示 '--'）
  init() {
    document.querySelectorAll('.level-card').forEach((card) => {
      card.addEventListener('click', () => {
        Game.main.newRun(Number(card.dataset.level));
      });
    });
    document.getElementById('btn-resume').addEventListener('click', () => Game.main.togglePause());
    document.getElementById('btn-restart').addEventListener('click', () => Game.main.retry());
    document.getElementById('btn-quit').addEventListener('click', () => Game.main.backToMenu());
    document.getElementById('btn-retry').addEventListener('click', () => Game.main.retry());
    document.getElementById('btn-back').addEventListener('click', () => Game.main.backToMenu());

    // 画面可见暂停按钮（丙 2026-11-23）：此前只能 Esc/P 暂停，鼠标/触屏玩家无法暂停
    document.getElementById('btn-pause').addEventListener('click', () => Game.main.togglePause());

    // 游戏说明弹层（主入口）：开/关，点背景空白处也可关闭
    const help = document.getElementById('help-overlay');
    document.getElementById('home-help').addEventListener('click', () => this.showHelp(true));
    document.getElementById('btn-help-close').addEventListener('click', () => this.showHelp(false));
    document.getElementById('btn-help-close2').addEventListener('click', () => this.showHelp(false));
    help.addEventListener('click', (e) => { if (e.target === help) this.showHelp(false); });

    // ---- 首页四大入口（丙 2026-11-23）----
    document.getElementById('home-start').addEventListener('click', () => this.showScreen('levels'));
    document.getElementById('home-wiki').addEventListener('click', () => this.showScreen('wiki'));
    document.getElementById('home-settings').addEventListener('click', () => {
      this.openModal('modal-settings');
      this.syncSettingsUI();
    });

    // ---- 关卡页扩展模式入口（无尽/每日/错题/对战/自定义/排行）----
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.handleMode(btn.dataset.mode));
    });

    // ---- 关卡页 / 知识库页的返回按钮（data-back 指定目标页）----
    document.querySelectorAll('.btn-back').forEach((btn) => {
      btn.addEventListener('click', () => this.showScreen(btn.dataset.back));
    });

    // ---- 设置弹窗通用关闭：右上 × 与点击遮罩空白处 ----
    document.querySelectorAll('.modal-close[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-mask').forEach((mask) => {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) mask.classList.add('hidden');
      });
    });

    // ---- 设置项即时保存并应用 ----
    document.getElementById('set-bgm').addEventListener('change', (e) => {
      Game.storage.saveSettings({ bgm: e.target.checked });
      this.applySettings();
    });
    document.getElementById('set-sfx').addEventListener('change', (e) => {
      Game.storage.saveSettings({ sfx: e.target.checked });
      this.applySettings();
    });
    document.getElementById('set-volume').addEventListener('input', (e) => {
      const vol = Number(e.target.value) / 100;
      document.getElementById('set-volume-val').textContent = e.target.value + '%';
      Game.storage.saveSettings({ volume: vol });
      this.applySettings();
    });
    document.getElementById('set-theme').addEventListener('change', (e) => {
      Game.storage.saveSettings({ theme: e.target.value });
      this.applySettings();
    });
    document.getElementById('set-large-text').addEventListener('change', (e) => {
      Game.storage.saveSettings({ largeText: e.target.checked });
      this.applySettings();
    });
    document.getElementById('set-reduce-motion').addEventListener('change', (e) => {
      Game.storage.saveSettings({ reduceMotion: e.target.checked });
      this.applySettings();
    });
    document.getElementById('set-offset').addEventListener('input', (e) => {
      const ms = Number(e.target.value);
      document.getElementById('set-offset-val').textContent = ms + 'ms';
      Game.storage.saveSettings({ offsetMs: ms });
    });
    document.getElementById('set-speed').addEventListener('change', (e) => {
      Game.storage.saveSettings({ speed: Number(e.target.value) });
    });
    document.getElementById('set-voice').addEventListener('change', (e) => {
      Game.storage.saveSettings({ voice: e.target.checked });
    });

    // ---- 重置数据二次确认：第一击只展开确认条，确认才真正清空 ----
    document.getElementById('btn-reset').addEventListener('click', () => {
      document.getElementById('reset-confirm').classList.remove('hidden');
    });
    document.getElementById('btn-reset-no').addEventListener('click', () => {
      document.getElementById('reset-confirm').classList.add('hidden');
    });
    document.getElementById('btn-reset-yes').addEventListener('click', () => {
      Game.storage.resetAll();
      document.getElementById('reset-confirm').classList.add('hidden');
      this.refreshBest();
      this.renderWiki(this._wikiTab || 'all');
    });

    // ---- 知识库标签切换与收藏（事件委托：卡片每次重渲染都重建）----
    document.querySelectorAll('.wiki-tab').forEach((tab) => {
      tab.addEventListener('click', () => this.renderWiki(tab.dataset.tab));
    });
    document.getElementById('wiki-grid').addEventListener('click', (e) => {
      if (e.target.closest('.clear-wrong')) {
        Game.storage.clearWrongBook();
        this.renderWiki('wrong');
        return;
      }
      const btn = e.target.closest('.fav-btn');
      if (!btn) return;
      Game.storage.toggleFav(btn.dataset.fav);
      this.renderWiki(this._wikiTab || 'all');
    });

    // 学习报告复制按钮：结算卡片由 JS 渲染，用事件委托绑定一次即可
    document.getElementById('screen-result').addEventListener('click', (e) => {
      if (e.target.closest('#btn-copy-report')) this.copyLearningReport();
      if (e.target.closest('#btn-duel-next')) this.startDuelNext();
      if (e.target.closest('#btn-download-poster')) this.downloadPoster();
    });

    // 成就/排行弹窗工具
    document.getElementById('btn-export-board').addEventListener('click', () => {
      document.getElementById('board-io').value = Game.storage.exportLeaderboard();
    });
    document.getElementById('btn-import-board').addEventListener('click', () => {
      const text = document.getElementById('board-io').value;
      Game.storage.importLeaderboard(text);
      this.renderBoard();
    });
    document.getElementById('btn-share-poster').addEventListener('click', () => {
      this.renderShare(Game.state || { score: 0, counts: {} }, 'C', 0);
      this.downloadPoster();
    });

    // 自定义关卡
    document.getElementById('btn-custom-start').addEventListener('click', () => this.startCustomLevel());

    this.refreshBest();
    this.applySettings(); // 开机读取已保存的音效/BGM 设置

    // 旋屏/窗口尺寸变化时重算舞台（游戏页可见才需要处理，防抖避免连续 resize 抖动）
    let layoutTimer = 0;
    const relayout = () => {
      clearTimeout(layoutTimer);
      layoutTimer = setTimeout(() => {
        if (!document.getElementById('screen-game').classList.contains('hidden')) {
          this.applyStageLayout();
        }
      }, 120);
    };
    window.addEventListener('resize', relayout);
    window.addEventListener('orientationchange', relayout);
  },

  // 游戏说明弹层开关（切页时顺手关闭，防止残留）
  showHelp(show) {
    document.getElementById('help-overlay').classList.toggle('hidden', !show);
  },

  // 秒 → "mm:ss"（HUD 实时用时与结算页共用）
  fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  },

  // 刷新菜单三个卡片的最高分（结算破纪录后回菜单也要是最新的）
  // 若 localStorage 不可用（沙箱 iframe/隐私模式），额外显示一条说明，
  // 否则用户只会看到永远 '--' 却不知道原因
  refreshBest() {
    document.querySelectorAll('.lv-best').forEach((el) => {
      const best = Game.storage.get(Number(el.dataset.best));
      el.textContent = best > 0 ? '最高分 ' + best : '最高分 --';
    });
    const note = document.getElementById('storage-note');
    if (note) note.classList.toggle('hidden', Game.storage.persistent !== false);
  },

  // 切页：showScreen('menu' | 'levels' | 'wiki' | 'game' | 'result')，操作 #screen-* 的 .hidden
  showScreen(name) {
    ['menu', 'levels', 'wiki', 'game', 'result'].forEach((n) => {
      document.getElementById('screen-' + n).classList.toggle('hidden', n !== name);
    });
    if (name !== 'game') this.showPause(false);
    this.showHelp(false);                     // 切页顺手关说明弹层，防止残留
    if (name === 'menu' || name === 'levels') this.refreshBest();
    if (name === 'wiki') this.renderWiki(this._wikiTab || 'all');
    if (name === 'game') this.applyStageLayout(); // 页面已可见，才能量到舞台尺寸
  },

  // 竖屏全屏舞台（丙 2026-11-24）：按舞台实际 CSS 尺寸动态拉长画布的"逻辑高度"。
  // 宽保持 960（谱面 x=120~840 不用动），H = W * 舞台高/舞台宽，比例一致不拉伸变形；
  // 判定线、桶区随 H 下移，四桶均分整个宽度，瓦片与桶同步放大。
  // 绘制层、input.js、effects.js、judge.js 都动态读 Game.render 的 W/H/BIN/JUDGE_Y，
  // 所以这里只改常量 + backing store 尺寸，节奏与判定逻辑零改动。
  applyStageLayout() {
    const cv = Game.canvas;
    if (!cv) return;
    const portrait = window.matchMedia &&
      window.matchMedia('(max-width: 640px) and (orientation: portrait)').matches;
    const W = 960;
    let H = 640, JUDGE_Y = 500, TILE = 82, HINT = null;
    let BIN = { y: 522, w: 190, h: 110, gap: 16, pad: 56 };

    if (portrait) {
      const r = cv.parentElement.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        H = Math.max(1100, Math.min(2600, Math.round(W * r.height / r.width)));
        const binH = Math.min(Math.round(H * 0.15), 300);  // 桶区占底部 15%
        const pad = 12, gap = 8;
        const bw = (W - 2 * pad - 3 * gap) / 4;             // 四桶均分宽度
        const binY = H - binH - Math.round(H * 0.012);
        JUDGE_Y = binY - Math.round(H * 0.02);
        BIN = { y: binY, w: bw, h: binH, gap, pad };
        TILE = 132;                                         // 瓦片放大约 1.6 倍
        HINT = { pre: 1.5, y: Math.round(H * 0.025), half: 22 };
      }
    }

    Object.assign(Game.render, { W, H, JUDGE_Y, BIN, TILE, HINT });
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const bw = W * DPR, bh = H * DPR;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  },

  // 开局：切到 game 页，#hud-level = level.name，清空 HUD
  startLevel(levelIdx, level, opts) {
    this.showScreen('game');
    const lv = level || Game.LEVELS[levelIdx] || Game.ENDLESS_LEVEL;
    const player = opts && opts.player ? '玩家' + opts.player + ' · ' : '';
    document.getElementById('hud-level').textContent = player + lv.name;
    document.getElementById('hud-score').textContent = '0';
    document.getElementById('hud-combo').textContent = '';
    document.getElementById('hud-lives').textContent = '';
    document.getElementById('hud-progress').style.width = '0%';
  },

  // 开局倒计时提示：READY（1.6s）→ GO!（0.8s）→ 自动隐藏。
  // 时间轴与甲的模块对齐：audio 2 秒准备期 + chart 前奏 2 拍（第1关约 1.2s），
  // 第一颗垃圾约在开局 3.2s 后落线，GO! 消失时正好开始有垃圾进入屏幕。
  // 连续重开时先清掉上一局的定时器，防止提示错拍残留。
  showReadyGo() {
    const el = document.getElementById('ready-go');
    clearTimeout(this._rgT1);
    clearTimeout(this._rgT2);
    el.classList.remove('hidden', 'go');
    el.textContent = 'READY';
    this._rgT1 = setTimeout(() => {
      el.textContent = 'GO!';
      el.classList.add('go');
      this._rgT2 = setTimeout(() => el.classList.add('hidden'), 800);
    }, 1600);
  },

  // 关卡场景卡：用同一条非阻断横幅显示剧情/模式说明，3 秒自动收起
  showStory(text) {
    const el = document.getElementById('knowledge-ribbon');
    if (!el || !text) return;
    clearTimeout(this._knowledgeTimer);
    el.innerHTML = '<b>场景</b> · ' + text;
    el.classList.remove('hidden');
    clearTimeout(this._storyTimer);
    this._storyTimer = setTimeout(() => el.classList.add('hidden'), 3000);
  },

  // 每帧刷新：#hud-score / #hud-combo（≥2 连击显示 "N 连击 ×倍率"）/
  //           #hud-time（本局用时，main.frame 累计 dt）/ #hud-lives（'♥'.repeat(lives) +
  //           '♡'.repeat(3-lives)）/ #hud-progress 宽度%
  updateHUD() {
    const st = Game.state;
    if (!st || st.score === undefined) return; // 菜单页没有运行数据，跳过
    document.getElementById('hud-score').textContent = st.score;
    // 用时 = 游戏时钟差（暂停冻结、丢帧不影响），写入 state 供结算页复用
    st.elapsed = Math.max(0, Game.audio.getTime() - (st.beginAt || 0));
    document.getElementById('hud-time').textContent = this.fmtTime(st.elapsed);
    document.getElementById('hud-combo').textContent =
      st.combo >= 2 ? st.combo + ' 连击 ×' + Game.judge.multFor(st.combo) : '';
    const lives = Math.max(0, Math.min(3, st.lives));
    document.getElementById('hud-lives').textContent = '♥'.repeat(lives) + '♡'.repeat(3 - lives);
    const total = st.notes ? st.notes.length : 0;
    const pct = total > 0 ? (st.judged / total) * 100 : 0;
    document.getElementById('hud-progress').style.width = pct.toFixed(1) + '%';

    // 线上键盘焦点提示（组长 2026-11-23，同日二次加固）：预览面板 iframe 中物理键盘
    // 事件只投递给持有焦点的文档，游戏收不到 → 按键没反应、音符自动漏接。
    // 判定条件不依赖 document.hasFocus()（部分嵌入环境该值不可靠），改用实测的
    // input.keyboardAlive：本局尚未收到任何真实按键时持续显示提示条，引导玩家
    // "点击画面激活键盘"；收到按键（或 hasFocus 恢复）后消失。本地顶层页面按键即通，几乎不显示。
    const hint = document.getElementById('input-hint');
    if (hint) {
      // 手机/平板（粗指针）没有物理键盘，keyboardAlive 永远为 false，若沿用键盘提示
      // 会一直挂着误导用户。触屏改显示"点按分类桶"引导，并在开局前 6 秒后自动收起。
      const coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        || navigator.maxTouchPoints > 0;
      if (coarse) {
        hint.textContent = '👆 点按下方分类桶进行分拣';
        hint.classList.toggle('hidden', !(st.scene === 'playing' && (st.elapsed || 0) < 6));
      } else {
        hint.textContent = '⌨️ 键盘无响应？点击一下画面任意位置激活键盘';
        const dead = !Game.input.keyboardAlive || !document.hasFocus();
        hint.classList.toggle('hidden', !(st.scene === 'playing' && dead));
      }
    }
  },

  // 语音播报（可选）：用浏览器原生 speechSynthesis 读垃圾名与分类，不引入外部音频
  speakTrash(trash) {
    if (!trash || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(trash.name + '，' + this.CAT_NAMES[trash.bin]);
      u.lang = 'zh-CN';
      u.rate = 1.05;
      u.volume = 0.7;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* 部分浏览器不支持语音时静默降级 */ }
  },

  // 关卡页扩展模式入口：无尽/每日/错题/对战/自定义/排行
  handleMode(mode) {
    if (mode === 'endless') {
      Game.main.newRun(Game.ENDLESS_LEVEL, { mode: 'endless', levelKey: 0 });
    } else if (mode === 'daily') {
      Game.main.newRun(Game.DAILY_LEVEL, {
        mode: 'daily', seed: Game.chart.seedForDate(), levelKey: 0,
      });
    } else if (mode === 'training') {
      const wrong = Game.storage.wrongBookList();
      if (!wrong.length) {
        window.alert('还没有错题记录，先玩一局再来特训吧！');
        return;
      }
      Game.main.newRun(Game.LEVELS[0], {
        mode: 'training', levelKey: 0, count: Math.min(18, wrong.length),
      });
    } else if (mode === 'duel') {
      this.startDuel();
    } else if (mode === 'custom') {
      this.openModal('modal-custom');
    } else if (mode === 'board') {
      this.openModal('modal-board');
      this.renderBoard();
    }
  },

  // 本地双人对战（接力）：两人玩同一随机种子，比分数，无需联网或分屏
  startDuel() {
    this._duel = { seed: 'duel-' + Math.floor(Math.random() * 1000000000), scores: [] };
    Game.main.newRun(Game.LEVELS[0], {
      mode: 'duel', duel: this._duel, player: 1, seed: this._duel.seed, levelKey: 0,
    });
  },

  // 玩家 1 结算后，玩家 2 用同一份谱面接力
  startDuelNext() {
    if (!this._duel) return;
    Game.main.newRun(Game.LEVELS[0], {
      mode: 'duel', duel: this._duel, player: 2, seed: this._duel.seed, levelKey: 0,
    });
  },

  // 读取自定义表单并开局
  startCustomLevel() {
    const q = (id) => document.getElementById(id);
    const diff = Number(q('custom-diff').value);
    let pool = Game.TRASH.filter((t) => t.diff <= diff);
    if (q('custom-tricky').checked) pool = pool.filter((t) => t.isTricky);
    if (pool.length < 4) {
      window.alert('这个池子太小了，请放宽难度或取消“只用易错垃圾”。');
      return;
    }
    const level = {
      name: q('custom-name').value || '我的分类课',
      bpm: Math.max(80, Math.min(180, Number(q('custom-bpm').value) || 120)),
      speed: Math.max(100, Math.min(260, Number(q('custom-speed').value) || 170)),
      duration: Math.max(30, Math.min(180, Number(q('custom-duration').value) || 60)),
      step: 1,
      count: Math.max(8, Math.min(80, Number(q('custom-count').value) || 24)),
      minGap: 0.32,
      diff: diff,
      theme: 'sky',
      story: '自定义课堂关卡：老师导入的参数已生效。',
    };
    Game.storage.saveCustomLevel(level);
    this.closeModal('modal-custom');
    Game.main.newRun(level, { mode: 'custom', pool: pool, levelKey: 0 });
  },

  // 成就与排行榜弹窗内容
  renderBoard() {
    const got = Game.storage.achievements();
    document.getElementById('board-achievements').innerHTML = got.length
      ? got.map((id) => '<span>' + (this.ACHIEVEMENTS[id] || id) + '</span>').join('')
      : '<span>还没有成就，先玩一局吧！</span>';
    const list = Game.storage.leaderboard();
    document.getElementById('board-list').innerHTML = list.length
      ? list.map((e, i) => '<div><span>' + (i + 1) + '. ' + (e.name || '玩家') +
          ' · ' + (e.level || e.mode || '关卡') + '</span><b>' + (e.score || 0) + '</b></div>').join('')
      : '<div>暂无成绩，快去刷新纪录！</div>';
  },

  // 兼容旧契约的 popup：改为调用非阻断知识横幅，不再使用遮挡画布的居中弹窗
  popup(note, result) {
    this.showKnowledgeTip(note, result);
  },

  // 非阻断知识横幅（丙 2026-11-30）：答错/漏接后 1.8 秒轻提示，pointer-events:none 不挡下落物
  showKnowledgeTip(note, result) {
    const el = document.getElementById('knowledge-ribbon');
    if (!el || !note || !note.trash) return;
    const trash = note.trash;
    const label = result === 'miss' ? '漏接' : '选错';
    el.innerHTML =
      '<b>' + label + '</b> · ' + trash.name + ' → ' +
      '<span class="cat-' + note.bin + '">' + this.CAT_NAMES[note.bin] + '</span>' +
      '<span class="kr-reason">' + (trash.reason || trash.tip) + '</span>';
    el.classList.remove('hidden');
    clearTimeout(this._storyTimer);
    clearTimeout(this._knowledgeTimer);
    this._knowledgeTimer = setTimeout(() => el.classList.add('hidden'), 1800);
  },

  showPause(show) {
    document.getElementById('pause-overlay').classList.toggle('hidden', !show);
  },

  // 结算：评级 S(≥0.9)/A(≥0.75)/B(≥0.6)/C，未通关(生命耗尽)直接 C 且标题"游戏结束"；
  //       通关时 Game.storage.set 更新最高分，破纪录显示 #result-record
  //       评级元素 #result-grade 需按结果追加 grade-S / grade-A / grade-B / grade-C 类（css 已定义配色）
  showResult() {
    const st = Game.state;
    const cleared = st.lives > 0;
    const acc = Game.judge ? Game.judge.accuracy() : 0;
    const grade = cleared
      ? (acc >= 0.9 ? 'S' : acc >= 0.75 ? 'A' : acc >= 0.6 ? 'B' : 'C')
      : 'C';

    document.getElementById('result-title').textContent = cleared ? '通关结算' : '游戏结束';

    const gradeEl = document.getElementById('result-grade');
    gradeEl.className = 'grade grade-' + grade;
    gradeEl.textContent = grade;

    document.getElementById('result-score').textContent = st.score;
    document.getElementById('result-combo').textContent = st.maxCombo;
    document.getElementById('result-acc').textContent = Math.round(acc * 100) + '%';

    // 判定分布条（丙 2026-11-24）：对/错/漏 三段比例条，一屏看清本局构成。
    // 数据全部来自 Game.state.counts（judge.js 已维护 perfect/good/bad/wrongBin/miss）
    const c = st.counts || {};
    const okCnt = (c.perfect || 0) + (c.good || 0) + (c.bad || 0);
    const wrongCnt = c.wrongBin || 0;
    const missCnt = c.miss || 0;
    const judged = okCnt + wrongCnt + missCnt;
    const verdict = document.getElementById('verdict');
    if (judged > 0) {
      verdict.classList.remove('hidden');
      const segs = [
        { el: document.getElementById('v-ok'), v: okCnt },
        { el: document.getElementById('v-wrong'), v: wrongCnt },
        { el: document.getElementById('v-miss'), v: missCnt },
      ];
      segs.forEach(({ el }) => { el.style.transition = 'none'; el.style.width = '0%'; });
      void verdict.getBoundingClientRect();   // 先归零再开过渡，重开一局也从头动画
      segs.forEach(({ el, v }) => {
        el.style.transition = 'width 0.7s ease-out';
        el.style.width = (v / judged * 100).toFixed(2) + '%';
      });
      document.getElementById('verdict-legend').textContent =
        '✓ 对 ' + okCnt + ' · ✗ 错 ' + wrongCnt + ' · ⏱ 漏 ' + missCnt;
    } else {
      verdict.classList.add('hidden');
    }

    // 连击星星（丙 2026-11-24）：轻量装饰反馈，1 连击 1 颗、封顶 5 颗，0 连击隐藏
    const stars = Math.min(st.maxCombo || 0, 5);
    const starEl = document.getElementById('combo-stars');
    starEl.textContent = '★'.repeat(stars);
    starEl.classList.toggle('hidden', stars === 0);

    // 双环（评级徽章大环 + 准确率小环，丙 2026-11-23 美化）：
    //   同一分档色、同一准确率比例、同一 0→目标值动画，视觉呼应；
    //   颜色通过 CSS 变量 --tier-* 引用（色值只在 base.css 定义），并写内联 style.stroke，
    //   即使浏览器把 base.css 缓存成旧版，SVG 也有内联 fill/stroke 兜底，不会退化成实心黑圆
    const pct = Math.round(acc * 100);
    const tier = pct >= 80 ? 'A' : pct >= 60 ? 'B' : pct >= 40 ? 'C' : 'D';
    // 从 base.css 读分档色：读到就用，读不到（旧版 CSS 被缓存）就清掉内联 stroke，
    // 让 SVG 自带的 stroke="#2563eb" 表现属性兜底，绝不出现实心黑圆或隐形的环
    const stroke = getComputedStyle(document.documentElement)
      .getPropertyValue('--tier-' + tier.toLowerCase()).trim();
    const rings = [
      { svg: document.getElementById('acc-ring'), fg: document.getElementById('acc-ring-fg'),
        base: 'acc-ring', c: 125.66 },                    // 2πr, r=20
      { svg: document.getElementById('grade-ring'), fg: document.getElementById('grade-ring-fg'),
        base: 'grade-ring', c: 263.89 },                  // 2πr, r=42
    ];
    rings.forEach(({ svg, fg, base, c }) => {
      // SVG 的 className 是只读 SVGAnimatedString，必须用 setAttribute
      svg.setAttribute('class', base + ' lv-' + tier);
      if (stroke) fg.style.stroke = stroke;
      else fg.style.removeProperty('stroke');
      fg.style.transition = 'none';
      fg.style.strokeDashoffset = c;                     // 先归零，重开一局也从头动画
      void fg.getBoundingClientRect();                   // 强制回流，让归零立即生效
      fg.style.transition = 'stroke-dashoffset 0.9s ease-out';
      fg.style.strokeDashoffset = c * (1 - pct / 100);
    });
    // 本局用时（丙 2026-11-23）：非限时玩法的时长正向统计，结算页留档
    document.getElementById('result-time').textContent = this.fmtTime(st.elapsed || 0);

    // 最高分：无论通关与否都参与评比（失败局的高分同样有价值），
    // storage.set 内部只在"超过旧纪录"时才真正写入
    const oldBest = Game.storage.get(st.levelIdx);
    Game.storage.set(st.levelIdx, st.score);
    const newBest = Game.storage.get(st.levelIdx);
    document.getElementById('result-best').textContent = newBest;
    document.getElementById('result-record').classList.toggle(
      'hidden', !(st.score > oldBest && st.score > 0)
    );

    // 得分对比条（丙 2026-11-24）：本局得分相对历史最高分的位置；
    // 破纪录时填充变金色与"新纪录"胶囊呼应。分母取 max(新旧最高分, 1)，
    // 保证破纪录时本局能填满整条（旧纪录只到一半左右，位置差即超出幅度）
    const denom = Math.max(newBest, st.score, 1);
    const scFill = document.getElementById('sc-fill');
    const isRecord = st.score > oldBest && st.score > 0;
    scFill.style.transition = 'none';
    scFill.style.width = '0%';
    void scFill.getBoundingClientRect();
    scFill.style.transition = 'width 0.7s ease-out';
    scFill.style.minWidth = st.score > 0 ? '4px' : '0';  // 低分时也保留一小截可见填充
    scFill.style.width = Math.min(st.score / denom * 100, 100).toFixed(2) + '%';
    scFill.classList.toggle('is-record', isRecord);
    document.getElementById('sc-label').textContent =
      '本局 ' + st.score + ' · 历史最高 ' + newBest;

    // 答错回顾（用户要求：漏接和选错要区分展示）：
    //   ❌ 选错 = 按了键但分类错（wrongBin），重点看"应投入哪类"的知识点；
    //   ⏱ 漏接 = 没来得及按键（miss），垃圾掉走了，同样补知识点。
    const wrap = document.getElementById('result-mistakes');
    const ms = st.mistakes || [];
    const wrong = ms.filter((m) => m.kind !== 'miss');
    const missed = ms.filter((m) => m.kind === 'miss');
    const card = (m) =>
      '<div class="mistake-card ' + (m.kind === 'miss' ? 'is-miss' : 'is-wrong') + '">'
      + '<span class="m-badge">' + (m.kind === 'miss' ? '⏱ 漏接' : '❌ 选错') + '</span>'
      + '<span class="m-name">'
      + (m.icon ? '<img class="m-icon" src="' + m.icon + '" alt="">' : '')
      + m.name + '</span>'
      + '　应投入：<span class="m-cat cat-' + m.bin + '">' + Game.render.BIN_NAMES[m.bin] + '</span>'
      + '<div class="m-tip">' + m.tip + '</div>'
      + '</div>';
    wrap.classList.toggle('hidden', ms.length === 0);
    wrap.innerHTML = ms.length
      ? '<h3>📖 答错回顾（选错 ' + wrong.length + ' · 漏接 ' + missed.length + '）</h3>'
      + (wrong.length ? '<h4 class="m-sub m-sub-wrong">❌ 选错 · 按了但分类放错</h4>' + wrong.map(card).join('') : '')
      + (missed.length ? '<h4 class="m-sub m-sub-miss">⏱ 漏接 · 没来得及处理</h4>' + missed.map(card).join('') : '')
      : '';

    // 学习档案（丙 2026-11-30）：评级取历史最好、连击取最大、错题按 id 累计
    Game.storage.recordRun(st.levelIdx, {
      grade: grade,
      maxCombo: st.maxCombo || 0,
      perfect: c.perfect || 0,
      mistakes: st.mistakes || [],
    });

    // 本地双人对战：玩家 1 完成后先显示接力页，玩家 2 用同一挑战码开局
    if (st.mode === 'duel' && st.duel) {
      st.duel.scores.push({
        player: st.learner || 1,
        score: st.score || 0,
        acc: Math.round(acc * 100),
        grade: grade,
        combo: st.maxCombo || 0,
      });
      if (st.duel.scores.length === 1) {
        this.showDuelInterim(st.duel);
        return;
      }
    }

    this.checkAchievements(st, grade, acc);
    Game.storage.addLeaderboard({
      name: st.mode === 'duel' ? '玩家' + (st.learner || 1) : '玩家',
      mode: st.mode || 'story',
      level: st.level && st.level.name ? st.level.name : '关卡',
      score: st.score || 0,
      acc: Math.round(acc * 100),
      grade: grade,
      combo: st.maxCombo || 0,
      seed: st.seed || '',
    });

    this.renderLearningReport(st, grade, acc);
    if (st.mode === 'duel' && st.duel && st.duel.scores.length >= 2) {
      this.appendDuelSummary(st.duel);
    }
    this.renderShare(st, grade, acc);
    this.showScreen('result');
  },

  // 双人对战接力页：玩家 1 的成绩先留档，再交给玩家 2
  showDuelInterim(duel) {
    const report = document.getElementById('learning-report');
    const share = document.getElementById('result-share');
    const first = duel.scores[0];
    report.innerHTML =
      '<h3>👥 双人对战 · 玩家 1 完成</h3>' +
      '<p>玩家1：' + first.score + ' 分 · ' + first.grade + ' · 准确率 ' + first.acc + '%</p>' +
      '<p>玩家2 将使用同一份谱面（挑战码 ' + duel.seed + '）。</p>' +
      '<button id="btn-duel-next" class="btn-plain">玩家 2 开始</button>';
    report.classList.remove('hidden');
    share.classList.add('hidden');
    document.getElementById('result-title').textContent = '等待玩家 2';
    this.showScreen('result');
  },

  // 双人对战最终页：把两人成绩并排显示
  appendDuelSummary(duel) {
    const report = document.getElementById('learning-report');
    const [a, b] = duel.scores;
    const winner = a.score === b.score ? '平局' : (a.score > b.score ? '玩家1 获胜' : '玩家2 获胜');
    report.innerHTML =
      '<h3>👥 双人对战结果：' + winner + '</h3>' +
      '<p>玩家1：' + a.score + ' 分 · ' + a.grade + ' · ' + a.acc + '% ｜ 玩家2：' +
      b.score + ' 分 · ' + b.grade + ' · ' + b.acc + '%</p>' +
      '<p>挑战码：' + duel.seed + '（可发给朋友玩同一份谱面）</p>' + report.innerHTML;
  },

  // 根据结算数据解锁成就
  checkAchievements(st, grade, acc) {
    const unlock = (id) => Game.storage.unlockAchievement(id);
    if (grade === 'S') unlock('perfect-s');
    if ((st.mistakes || []).length === 0) unlock('no-mistake');
    if ((st.maxCombo || 0) >= 30) unlock('combo-30');
    if (st.mode === 'training') unlock('wrong-trainer');
    if (st.mode === 'endless' && (st.judged || 0) >= 30) unlock('endless-30');
    if ((Game.storage.profile().totalRuns || 0) >= 5) unlock('five-runs');
  },

  // 结算学习报告：四类正确率 + 高频错题 Top5 + 一键复制文本，面向课堂作业/复盘
  renderLearningReport(st, grade, acc) {
    const el = document.getElementById('learning-report');
    if (!el) return;
    const results = ['perfect', 'good', 'bad'];
    const rows = [0, 1, 2, 3].map((bin) => {
      const list = (st.notes || []).filter((n) => n.bin === bin && n.result);
      const ok = list.filter((n) => results.indexOf(n.result) !== -1).length;
      const rate = list.length ? ok / list.length : 0;
      return { bin: bin, total: list.length, ok: ok, rate: rate };
    });
    const tally = {};
    (st.mistakes || []).forEach((m) => {
      const k = m.id || m.name;
      if (!k) return;
      const item = tally[k] || { name: m.name, bin: m.bin, tip: m.tip, count: 0 };
      item.count += 1;
      tally[k] = item;
    });
    const top = Object.keys(tally).map((k) => tally[k])
      .sort((a, b) => b.count - a.count).slice(0, 5);
    const profile = Game.storage.profile();
    const badges = [];
    if (profile.totalRuns >= 1) badges.push('环保萌新');
    if (grade === 'S' && (st.mistakes || []).length === 0) badges.push('零失误大师');
    if ((st.maxCombo || 0) >= 30 || profile.maxCombo >= 30) badges.push('连击达人');
    if (Object.keys(profile.wrongBook || {}).length > 0) badges.push('纠错练习生');

    const bar = (r) =>
      '<div class="report-row"><span class="report-cat cat-' + r.bin + '">' +
      this.CAT_NAMES[r.bin] + '</span>' +
      '<span class="report-track"><i style="width:' + (r.rate * 100).toFixed(0) + '%"></i></span>' +
      '<b>' + (r.total ? Math.round(r.rate * 100) + '%' : '--') + '</b></div>';
    const wrong = top.length
      ? top.map((m) => '<li><b>' + m.name + '</b> ×' + m.count +
          ' · 应投 ' + this.CAT_NAMES[m.bin] + '</li>').join('')
      : '<li>本局没有错题，保持得很好！</li>';

    this._reportText =
      '垃圾分类大作战 · 学习报告\n' +
      '评级：' + grade + ' · 准确率：' + Math.round(acc * 100) + '%\n' +
      '最大连击：' + (st.maxCombo || 0) + '\n' +
      '四类正确率：' + rows.map((r) => this.CAT_NAMES[r.bin] + ' ' +
        (r.total ? Math.round(r.rate * 100) + '%' : '--')).join(' / ') + '\n' +
      '高频错题：' + (top.length ? top.map((m) => m.name + '×' + m.count).join('、') : '无');

    el.innerHTML =
      '<h3>学习报告</h3>' +
      '<div class="report-badges">' + badges.map((b) => '<span>' + b + '</span>').join('') + '</div>' +
      '<div class="report-grid">' + rows.map(bar).join('') + '</div>' +
      '<h4>高频错题 Top 5</h4><ul class="report-wrong">' + wrong + '</ul>' +
      '<button id="btn-copy-report" class="btn-plain report-copy">复制学习报告</button>';
    el.classList.remove('hidden');
  },

  // 复制学习报告：优先用 Clipboard API，file:// 或旧浏览器回退到隐藏 textarea
  copyLearningReport() {
    const text = this._reportText || '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => this._fallbackCopy(text));
    } else {
      this._fallbackCopy(text);
    }
  },

  // 复制回退方案：不引入任何第三方库
  _fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 浏览器禁用剪贴板时静默 */ }
    document.body.removeChild(ta);
  },

  // 成绩分享海报：Canvas 原生绘制，无第三方库；颜色全部取当前浅色主题变量
  renderShare(st, grade, acc) {
    const el = document.getElementById('result-share');
    if (!el) return;
    el.innerHTML = '<button id="btn-download-poster" class="btn-plain">下载分享海报</button>';
    const cv = document.createElement('canvas');
    cv.width = 600;
    cv.height = 340;
    const c = cv.getContext('2d');
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    const bg = c.createLinearGradient(0, 0, 0, cv.height);
    bg.addColorStop(0, v('--bg-1', '#f4f9ff'));
    bg.addColorStop(1, v('--bg-2', '#dbeafe'));
    c.fillStyle = bg;
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = v('--panel', '#ffffff');
    c.fillRect(30, 30, cv.width - 60, cv.height - 60);
    c.strokeStyle = v('--accent-soft', '#bfdbfe');
    c.lineWidth = 2;
    c.strokeRect(30, 30, cv.width - 60, cv.height - 60);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = v('--text', '#16324a');
    c.font = 'bold 34px system-ui, "Microsoft YaHei", sans-serif';
    c.fillText('垃圾分类大作战', cv.width / 2, 78);
    c.fillStyle = v('--accent', '#2563eb');
    c.font = 'bold 96px system-ui, sans-serif';
    c.fillText(grade || 'C', cv.width / 2, 168);
    c.fillStyle = v('--text', '#16324a');
    c.font = '22px system-ui, "Microsoft YaHei", sans-serif';
    c.fillText('得分 ' + (st.score || 0) + ' · 准确率 ' + Math.round(acc * 100) + '%', cv.width / 2, 232);
    c.fillText('最大连击 ' + (st.maxCombo || 0) + ' · ' +
      ((st.level && st.level.name) || '分类挑战'), cv.width / 2, 268);
    c.fillStyle = v('--muted', '#647d92');
    c.font = '16px system-ui, "Microsoft YaHei", sans-serif';
    c.fillText('蓝白清爽 · 环保科普节奏游戏', cv.width / 2, 306);
    el.appendChild(cv);
    el.classList.remove('hidden');
    this._posterCanvas = cv;
  },

  // 下载海报（dataURL，不上传任何数据）
  downloadPoster() {
    if (!this._posterCanvas) return;
    const a = document.createElement('a');
    a.download = '垃圾分类大作战-成绩海报.png';
    a.href = this._posterCanvas.toDataURL('image/png');
    a.click();
  },

  // ---- 设置弹窗开关 ----
  openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  },

  closeModal(id) {
    document.getElementById(id).classList.add('hidden');
    if (id === 'modal-settings') {
      // 关闭弹窗时收起未确认的重置确认条
      document.getElementById('reset-confirm').classList.add('hidden');
    }
  },

  // 把已保存的设置同步到弹窗控件（每次打开设置时调用）
  syncSettingsUI() {
    const cfg = Game.storage.settings();
    document.getElementById('set-bgm').checked = cfg.bgm;
    document.getElementById('set-sfx').checked = cfg.sfx;
    const pct = Math.round(cfg.volume * 100);
    document.getElementById('set-volume').value = pct;
    document.getElementById('set-volume-val').textContent = pct + '%';
    document.getElementById('set-theme').value = cfg.theme;
    document.getElementById('set-large-text').checked = cfg.largeText;
    document.getElementById('set-reduce-motion').checked = cfg.reduceMotion;
    document.getElementById('set-offset').value = cfg.offsetMs;
    document.getElementById('set-offset-val').textContent = cfg.offsetMs + 'ms';
    document.getElementById('set-speed').value = String(cfg.speed);
    document.getElementById('set-voice').checked = cfg.voice;
  },

  // 应用设置到运行时：
  //   音效开关 → main.js 判定回调里读 Game.storage.settings().sfx 后再播（丙名下文件，已接入）；
  //   BGM 开关 / 音量 → 需要 master GainNode，契约上应由甲提供 Game.audio.setVolume(v)；
  //   此处前向兼容：接口一到位立即生效，缺位时静默跳过不报错（值已持久化不丢）。
  applySettings() {
    const cfg = Game.storage.settings();
    // 浅色主题变体 / 大字体 / 低动效只改 UI，不影响判定与音频时钟
    document.body.dataset.theme = cfg.theme;
    document.body.classList.toggle('large-text', !!cfg.largeText);
    document.body.classList.toggle('reduce-motion', !!cfg.reduceMotion);
    // BGM/音效双通道独立控制（audio.js 已实现），判定偏移写入 state 由 judge 读取
    if (typeof Game.audio.setVolume === 'function') Game.audio.setVolume(cfg.volume);
    if (typeof Game.audio.setBgmEnabled === 'function') Game.audio.setBgmEnabled(cfg.bgm);
    if (typeof Game.audio.setSfxEnabled === 'function') Game.audio.setSfxEnabled(cfg.sfx);
  },

  // ---- 知识库渲染：tab = 'all'（全部垃圾）| 'fav'（我的收藏）| 'wrong'（我的错题）----
  // 卡片复用结算页错题卡结构；扩展字段 reason/handling/isTricky 由 data/trash.js 提供
  renderWiki(tab) {
    this._wikiTab = tab;
    document.querySelectorAll('.wiki-tab').forEach((el) => {
      el.classList.toggle('active', el.dataset.tab === tab);
    });
    const favs = Game.storage.favs();
    let list = Game.TRASH;
    let countText = '共 ' + Game.TRASH.length + ' 条 · 四类各 11 条 · 点 ♥ 收藏到"我的收藏"';
    let emptyText = '暂无数据';

    if (tab === 'fav') {
      list = Game.TRASH.filter((t) => favs.indexOf(t.id) !== -1);
      countText = '已收藏 ' + list.length + ' 条 · 在卡片右上角点 ♥ 收藏';
      emptyText = '还没有收藏，去"全部垃圾"里点亮 ♥ 吧！';
    } else if (tab === 'wrong') {
      list = Game.storage.wrongBookList().map((w) => {
        const base = Game.TRASH.filter((t) => t.id === w.id || t.name === w.name)[0];
        return Object.assign({}, base || {
          id: w.id, name: w.name, bin: w.bin, icon: w.icon,
          tip: w.tip, reason: w.tip, handling: '', isTricky: true,
        }, { wrongCount: w.count || 0 });
      });
      countText = '累计错题 ' + list.length + ' 种 · 按错误次数排序';
      emptyText = '还没有错题记录，去玩一局吧！';
    }

    document.getElementById('wiki-count').textContent = countText;
    const grid = document.getElementById('wiki-grid');
    if (!list.length) {
      grid.innerHTML = '<p class="wiki-empty">' + emptyText + '</p>';
      return;
    }
    const clearBtn = tab === 'wrong'
      ? '<button class="btn-plain clear-wrong">全部掌握，清空错题</button>'
      : '';
    grid.innerHTML = clearBtn + list.map((t) => {
      const faved = favs.indexOf(t.id) !== -1;
      return '<div class="mistake-card wiki-card wk-' + t.bin + '">'
        + '<span class="m-badge bb-' + t.bin + '">' + this.CAT_NAMES[t.bin] + '</span>'
        + (t.isTricky ? '<span class="m-badge tricky-badge">易错</span>' : '')
        + (t.wrongCount ? '<span class="wrong-count">错 ' + t.wrongCount + ' 次</span>' : '')
        + '<span class="m-name">'
        + (t.icon ? '<img class="m-icon" src="' + t.icon + '" alt="">' : '')
        + t.name + '</span>'
        + '<button class="fav-btn' + (faved ? ' on' : '') + '" data-fav="' + t.id
        + '" aria-label="收藏">' + (faved ? '♥' : '♡') + '</button>'
        + '<div class="m-tip">' + t.tip + '</div>'
        + '<div class="m-detail">原因：' + (t.reason || t.tip)
        + '<br>处理：' + (t.handling || '按分类投入对应垃圾桶即可。') + '</div>'
        + '</div>';
    }).join('');
  },
};
