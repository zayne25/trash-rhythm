// js/storage.js —— 本地持久化【丙】
// 用 localStorage 存每关最高分，key: 'trash-rhythm-best'，值为 { "0": 1234, "1": ... }
// 注意：某些嵌入式预览面板（sandbox iframe）会禁用 localStorage 并抛 SecurityError。
// 此前的实现是"静默降级"，导致首页最高分永远是 '--' 且用户看不出原因——现在改为：
//   ① 始终维护一份内存兜底，本轮打开期间最高分照常生效；
//   ② 暴露 persistent 标记，UI 可在菜单上提示"当前环境不支持本地存储"。
window.Game = window.Game || {};

Game.storage = {
  KEY: 'trash-rhythm-best',

  _mem: {},        // 内存兜底：localStorage 不可用时的会话内存储

  // 探测 localStorage 是否真的可写（隐私模式/沙箱 iframe 会抛异常）
  _probe() {
    try {
      const k = '__probe__';
      localStorage.setItem(k, '1');
      const ok = localStorage.getItem(k) === '1';
      localStorage.removeItem(k);
      return ok;
    } catch (e) {
      return false;
    }
  },

  // 内部：安全读取整包数据，任何异常（隐私模式/JSON 损坏）都返回 {}
  _all() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) { /* 落到内存兜底 */ }
    return this._mem;
  },

  get(levelIdx) {
    const all = this._all();
    const v = all[String(levelIdx)];
    return typeof v === 'number' && isFinite(v) ? v : 0;
  },

  set(levelIdx, score) {
    // 仅当 score > 现有记录时写入
    if (typeof score !== 'number' || !isFinite(score)) return;
    if (score <= this.get(levelIdx)) return;
    const key = String(levelIdx);
    const val = Math.round(score);

    // 先写内存（保证本轮一定生效），再尝试持久化
    const mem = this._all();
    mem[key] = val;
    this._mem = mem;

    try {
      localStorage.setItem(this.KEY, JSON.stringify(mem));
    } catch (e) {
      // localStorage 不可用：保留内存兜底，不阻断游戏
    }
  },

  // ---- 玩家档案：key 'trash-rhythm-profile'，存评级/连击/错题，不改最高分接口 ----
  PROFILE_KEY: 'trash-rhythm-profile',
  DEFAULT_PROFILE: { grades: {}, maxCombo: 0, totalRuns: 0, perfect: 0, wrongBook: {}, xp: 0, seen: {}, correct: {} },
  GRADE_RANK: { C: 1, B: 2, A: 3, S: 4 },

  // 读档案，缺项用默认值补齐（兼容旧数据 / 沙箱禁用 localStorage）
  profile() {
    let saved = {};
    try {
      const raw = localStorage.getItem(this.PROFILE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (e) { /* 落到默认档案 */ }
    const p = Object.assign({}, this.DEFAULT_PROFILE, saved);
    if (!p.grades || typeof p.grades !== 'object') p.grades = {};
    if (!p.wrongBook || typeof p.wrongBook !== 'object') p.wrongBook = {};
    if (!p.seen || typeof p.seen !== 'object') p.seen = {};
    if (!p.correct || typeof p.correct !== 'object') p.correct = {};
    return p;
  },

  // 内部：写档案，localStorage 不可用时只影响下次打开，不阻断本轮游戏
  _writeProfile(p) {
    try { localStorage.setItem(this.PROFILE_KEY, JSON.stringify(p)); } catch (e) { /* 忽略 */ }
    return p;
  },

  // 结算时记一笔：评级取最好、连击取最大、错题掌握度增减、经验累积
  recordRun(levelIdx, run) {
    const p = this.profile();
    const now = Date.now();
    p.totalRuns = (p.totalRuns || 0) + 1;
    p.maxCombo = Math.max(p.maxCombo || 0, Number(run.maxCombo) || 0);
    p.perfect = (p.perfect || 0) + (Number(run.perfect) || 0);
    p.xp = (p.xp || 0) + Math.round((run.score || 0) / 20) + (Number(run.perfect) || 0);

    const key = String(levelIdx);
    const grade = run.grade;
    if (grade && (this.GRADE_RANK[grade] || 0) > (this.GRADE_RANK[p.grades[key]] || 0)) {
      p.grades[key] = grade;
    }

    // 本次答对的垃圾：图鉴三态里标记“见过 + 答对”，并在错题本里提升掌握度
    (run.correctIds || []).forEach((id) => {
      if (!id) return;
      p.seen[id] = true;
      p.correct[id] = true;
      const item = p.wrongBook[id];
      if (item) {
        item.mastery = Math.min(3, (item.mastery || 0) + 1);
        item.lastRight = now;
      }
    });

    (run.mistakes || []).forEach((m) => {
      const id = m.id || m.name;
      if (!id) return;
      p.seen[id] = true;
      const item = p.wrongBook[id] || {
        name: m.name || '', bin: m.bin, tip: m.tip || '', icon: m.icon || '',
        count: 0, mastery: 0, lastWrong: 0, lastRight: 0,
      };
      item.count = (item.count || 0) + 1;
      item.mastery = Math.max(0, (item.mastery || 0) - 1); // 再错一次，掌握度回退
      item.lastWrong = now;
      item.name = item.name || m.name || '';
      item.bin = m.bin;
      item.tip = m.tip || item.tip;
      item.icon = m.icon || item.icon;
      p.wrongBook[id] = item;
    });
    return this._writeProfile(p);
  },

  // 错题复习权重：次数 + 7 天未复习加成 - 掌握度×2，供错题特训挑重点
  wrongWeight(item) {
    const staleDays = item.lastWrong ? (Date.now() - item.lastWrong) / 86400000 : 7;
    const staleBonus = staleDays >= 7 ? 6 : 0;
    return Math.max(0, (item.count || 0) + staleBonus - (item.mastery || 0) * 2);
  },

  // 错题按复习权重降序，供“我的错题”知识库页使用
  wrongBookList() {
    const p = this.profile();
    return Object.keys(p.wrongBook || {}).map((id) =>
      Object.assign({ id: id }, p.wrongBook[id])
    ).sort((a, b) => this.wrongWeight(b) - this.wrongWeight(a));
  },

  // 错题特训取题池：按复习权重取前 limit 条
  trainingPool(limit) {
    return this.wrongBookList().slice(0, limit || 18);
  },

  // 经验等级：每 200 XP 升 1 级
  xpLevel() {
    const xp = this.profile().xp || 0;
    return { level: Math.floor(xp / 200) + 1, current: xp % 200, need: 200,
      percent: Math.round((xp % 200) / 200 * 100) };
  },

  // 清空错题本（知识库页可手动“已全部掌握”）
  clearWrongBook() {
    const p = this.profile();
    p.wrongBook = {};
    return this._writeProfile(p);
  },

  // ---- 收藏（知识库"我的收藏"标签用）：key 'trash-rhythm-fav'，值为垃圾 id 数组 ----
  FAV_KEY: 'trash-rhythm-fav',

  // 读收藏列表（异常/损坏时返回空数组）
  favs() {
    try {
      const raw = localStorage.getItem(this.FAV_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) return arr;
    } catch (e) { /* 落到空数组 */ }
    return [];
  },

  isFav(id) {
    return this.favs().indexOf(id) !== -1;
  },

  // 切换收藏状态，返回切换后是否已收藏（供 UI 即时刷新）
  toggleFav(id) {
    const list = this.favs();
    const idx = list.indexOf(id);
    if (idx === -1) {
      list.push(id);
    } else {
      list.splice(idx, 1);
    }
    try {
      localStorage.setItem(this.FAV_KEY, JSON.stringify(list));
    } catch (e) { /* 持久化失败仅影响下次打开 */ }
    return idx === -1;
  },

  // ---- 排行榜 / 成就 / 自定义关卡 ----
  LEADER_KEY: 'trash-rhythm-leaderboard',
  ACH_KEY: 'trash-rhythm-achievements',
  CUSTOM_KEY: 'trash-rhythm-custom-levels',
  PK_KEY: 'trash-rhythm-pk-results',

  // 读本地排行榜（按分数降序，取前 20）
  leaderboard() {
    try {
      const raw = localStorage.getItem(this.LEADER_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) {
        return arr.sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 20);
      }
    } catch (e) { /* 落到空榜 */ }
    return [];
  },

  // 写入一条成绩，只保留前 20
  addLeaderboard(entry) {
    if (!entry || typeof entry.score !== 'number') return this.leaderboard();
    const list = this.leaderboard();
    list.push(Object.assign({
      date: new Date().toLocaleDateString('zh-CN'),
      ts: Date.now(), // 仅用于月度报告筛选，不参与任何游戏判定
    }, entry));
    list.sort((a, b) => (b.score || 0) - (a.score || 0));
    const top = list.slice(0, 20);
    try { localStorage.setItem(this.LEADER_KEY, JSON.stringify(top)); } catch (e) { /* 忽略 */ }
    return top;
  },

  // 导入/导出成绩（班级活动可互相交换，无需后端）
  exportLeaderboard() {
    return JSON.stringify(this.leaderboard(), null, 2);
  },

  importLeaderboard(text) {
    try {
      const arr = JSON.parse(text);
      if (!Array.isArray(arr)) return [];
      const list = this.leaderboard().concat(arr.filter((e) => e && typeof e.score === 'number'));
      list.sort((a, b) => (b.score || 0) - (a.score || 0));
      const top = list.slice(0, 20);
      try { localStorage.setItem(this.LEADER_KEY, JSON.stringify(top)); } catch (e) { /* 忽略 */ }
      return top;
    } catch (e) {
      return this.leaderboard();
    }
  },

  // 月度学习报告：按本机日期筛选本月成绩，输出可复制文本（无后端）
  monthlyReport(date) {
    const d = date || new Date();
    const year = d.getFullYear();
    const month = d.getMonth();
    const list = this.leaderboard().filter((e) => {
      const ts = Number(e.ts);
      if (!isFinite(ts) || !ts) return false;
      const when = new Date(ts);
      return when.getFullYear() === year && when.getMonth() === month;
    });
    if (!list.length) {
      return year + ' 年 ' + (month + 1) + ' 月暂无成绩记录。';
    }
    const sum = list.reduce((acc, e) => acc + (Number(e.score) || 0), 0);
    const best = list.reduce((a, b) => (Number(b.score) || 0) > (Number(a.score) || 0) ? b : a);
    const acc = Math.round(list.reduce((a, e) => a + (Number(e.acc) || 0), 0) / list.length);
    return year + ' 年 ' + (month + 1) + ' 月学习报告\n'
      + '完成局数：' + list.length + '\n'
      + '总分：' + sum + ' · 最高分：' + (best.score || 0) + '\n'
      + '平均准确率：' + acc + '%\n'
      + '最佳评级：' + (best.grade || '--') + '\n'
      + '最近记录：' + list.slice(0, 5).map((e) =>
        (e.level || e.mode || '关卡') + ' ' + (e.score || 0) + ' 分').join('、');
  },

  // 异步 PK：同一挑战码下的本地成绩留档，供朋友导入/对比
  pkResults(code) {
    if (!code) return [];
    try {
      const raw = localStorage.getItem(this.PK_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const list = all && all[code] ? all[code] : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { /* 落到空数组 */ }
    return [];
  },

  addPkResult(code, entry) {
    if (!code || !entry) return this.pkResults(code);
    let all = {};
    try {
      const raw = localStorage.getItem(this.PK_KEY);
      all = raw ? JSON.parse(raw) || {} : {};
    } catch (e) { /* 首次写入 */ }
    const list = Array.isArray(all[code]) ? all[code] : [];
    list.push(Object.assign({ ts: Date.now() }, entry));
    all[code] = list.slice(-10);
    try { localStorage.setItem(this.PK_KEY, JSON.stringify(all)); } catch (e) { /* 忽略 */ }
    return all[code];
  },

  // 成就：去重保存 id
  achievements() {
    try {
      const raw = localStorage.getItem(this.ACH_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) return arr;
    } catch (e) { /* 落到空数组 */ }
    return [];
  },

  unlockAchievement(id) {
    const list = this.achievements();
    if (list.indexOf(id) !== -1) return false;
    list.push(id);
    try { localStorage.setItem(this.ACH_KEY, JSON.stringify(list)); } catch (e) { /* 忽略 */ }
    return true;
  },

  // 成长外观：默认始终可用，S 评级解锁薄荷青，30 连击解锁海洋金
  unlockedCosmetics() {
    const got = this.achievements();
    const p = this.profile();
    const unlocked = ['default'];
    if (got.indexOf('perfect-s') !== -1 || Object.values(p.grades || {}).indexOf('S') !== -1) {
      unlocked.push('mint');
    }
    if (got.indexOf('combo-30') !== -1 || (p.maxCombo || 0) >= 30) {
      unlocked.push('gold');
    }
    return unlocked;
  },

  // 自定义关卡
  customLevels() {
    try {
      const raw = localStorage.getItem(this.CUSTOM_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) return arr;
    } catch (e) { /* 落到空数组 */ }
    return [];
  },

  saveCustomLevel(level) {
    const list = this.customLevels();
    list.push(level);
    try { localStorage.setItem(this.CUSTOM_KEY, JSON.stringify(list.slice(-20))); } catch (e) { /* 忽略 */ }
    return level;
  },

  // ---- 设置（BGM / 音效 / 音量）：key 'trash-rhythm-settings' ----
  SET_KEY: 'trash-rhythm-settings',
  // 0.85 与 audio.js 的 MASTER_VOLUME 契约一致；主题/大字体/低动效仅影响 UI，不碰判定
  DEFAULTS: {
    bgm: true, sfx: true, volume: 0.85, theme: 'sky',
    largeText: false, reduceMotion: false,
    offsetMs: 0, speed: 1, voice: false, // 判定偏移 / 下落速度倍率 / 语音播报
    shapeMark: true, cosmetic: 'default', // 桶位形状标记 / 成就外观
  },

  // 读设置（缺项用默认值补齐，兼容旧数据）
  settings() {
    let saved = {};
    try {
      const raw = localStorage.getItem(this.SET_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (e) { /* 落到默认值 */ }
    return {
      bgm: saved.bgm !== false,
      sfx: saved.sfx !== false,
      volume: typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1
        ? saved.volume : this.DEFAULTS.volume,
      theme: ['sky', 'mint', 'ocean'].indexOf(saved.theme) !== -1 ? saved.theme : this.DEFAULTS.theme,
      largeText: saved.largeText === true,
      reduceMotion: saved.reduceMotion === true,
      offsetMs: typeof saved.offsetMs === 'number' && saved.offsetMs >= -200 && saved.offsetMs <= 200
        ? saved.offsetMs : 0,
      speed: typeof saved.speed === 'number' && saved.speed >= 0.7 && saved.speed <= 1.5
        ? saved.speed : 1,
      voice: saved.voice === true,
      shapeMark: saved.shapeMark !== false,
      cosmetic: this.unlockedCosmetics().indexOf(saved.cosmetic) !== -1
        ? saved.cosmetic : this.DEFAULTS.cosmetic,
    };
  },

  // 增量保存设置（patch 与现有值合并）
  saveSettings(patch) {
    const next = Object.assign(this.settings(), patch);
    try {
      localStorage.setItem(this.SET_KEY, JSON.stringify(next));
    } catch (e) { /* 持久化失败仅影响下次打开 */ }
    return next;
  },

  // 重置全部本地数据（设置弹窗"确认重置"调用）：最高分 / 档案 / 收藏 / 设置一并清空
  resetAll() {
    this._mem = {};
    [this.KEY, this.PROFILE_KEY, this.FAV_KEY, this.SET_KEY,
      this.LEADER_KEY, this.ACH_KEY, this.CUSTOM_KEY, this.PK_KEY].forEach((k) => {
      try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ }
    });
  },
};

// 启动时探测一次，供 UI 提示用
Game.storage.persistent = Game.storage._probe();
