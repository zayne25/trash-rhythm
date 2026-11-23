// js/ui.js —— 页面外壳与 HUD【丙】
// 职责：三个页面的显示切换、HUD 更新、知识点弹窗、结算页、暂停遮罩。
window.Game = window.Game || {};

Game.ui = {
  CAT_NAMES: ['可回收物', '有害垃圾', '厨余垃圾', '其他垃圾'], // 与 render.BIN_NAMES 一致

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
    document.getElementById('btn-help').addEventListener('click', () => this.showHelp(true));
    document.getElementById('btn-help-close').addEventListener('click', () => this.showHelp(false));
    help.addEventListener('click', (e) => { if (e.target === help) this.showHelp(false); });

    this.refreshBest();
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

  // 切页：showScreen('menu' | 'game' | 'result')，操作 #screen-* 的 .hidden
  showScreen(name) {
    ['menu', 'game', 'result'].forEach((n) => {
      document.getElementById('screen-' + n).classList.toggle('hidden', n !== name);
    });
    if (name !== 'game') this.showPause(false);
    this.showHelp(false);                     // 切页顺手关说明弹层，防止残留
    if (name === 'menu') this.refreshBest();
  },

  // 开局：切到 game 页，#hud-level = level.name，清空 HUD
  startLevel(levelIdx) {
    this.showScreen('game');
    document.getElementById('hud-level').textContent = Game.LEVELS[levelIdx].name;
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
      const dead = !Game.input.keyboardAlive || !document.hasFocus();
      hint.classList.toggle('hidden', !(st.scene === 'playing' && dead));
    }
  },

  // 分类错误弹窗（wrongBin 时由 main.onJudge 调用）：
  //   "<名字> 属于 <分类名(cat-N 着色)>" + "<tip>"，2.4 秒后自动隐藏（注意 clearTimeout 防叠加）
  popup(note, result) {
    const el = document.getElementById('popup');
    const t = note.trash;
    el.innerHTML =
      '<b>' + t.name + '</b> 属于 <span class="cat-' + note.bin + '">' +
      this.CAT_NAMES[note.bin] + '</span><br>' + t.tip;
    el.classList.remove('hidden');
    clearTimeout(this._popupTimer);
    this._popupTimer = setTimeout(() => el.classList.add('hidden'), 2400);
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

    this.showScreen('result');
  },
};
