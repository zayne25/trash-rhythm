// js/chart.js —— 谱面生成【甲】
// 职责：按关卡配置在节拍网格上生成音符（相对时间），开局时绑定绝对时间。
// 2026-11-30 扩展：种子随机（每日挑战/挑战码）、节奏模板抖动、无尽/错题特训池，
// 旧调用 generate(level, pool) 的行为保持兼容。
window.Game = window.Game || {};

Game.chart = (function () {
  // GO! 提示消失的时刻（与 ui.js 的 showReadyGo 时间轴一致：READY 1.6s + GO 0.8s）
  const GO_END = 2.4;
  const X_MIN = 120;         // 下落横坐标范围（避开屏幕两侧）
  const X_SPAN = 720;        // 120 ~ 840

  // 从垃圾池随机取一条（池为空时按关卡难度过滤 Game.TRASH 兜底，避免崩）
  // ★组长调整 2026-11-24（用户要求"一局内下落的垃圾应该不重复"）：原实现每颗
  // Math.random() 独立抽取，同一垃圾一局内可能反复出现——既削弱知识点覆盖面，
  // 也让玩家对着重复图标刷记忆。改为"洗牌袋"抽样：对池做 Fisher-Yates 洗牌后
  // 逐颗弹出，池 ≥ count 时一局内严格不重复（L1 20=20 恰好全池覆盖一次）；
  // 池意外耗尽时重洗兜底，不会崩。甲确认时请知悉（core 模块文件）。
  function buildPool(pool, level) {
    let list = pool;
    if (!list || !list.length) {
      list = Game.TRASH.filter(function (item) {
        return item.diff <= level.diff;
      });
    }
    return list;
  }

  // 字符串种子 → 可复现随机数（mulberry32），同一挑战码得到同一谱面
  function makeRng(seed) {
    let h = 2166136261;
    const str = String(seed == null ? '' : seed);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6D2B79F5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 洗牌袋：传入 rng 时按种子复现，否则沿用 Math.random（桌面旧行为）
  function shuffle(list, rng) {
    const rand = rng || Math.random;
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  // 在等间隔基准上做 ±1 网格抖动：每局节奏不同，但不会挤成不可读的连打
  function jitterSlots(slots, count, rng, minGap) {
    const n = Math.min(count, slots.length);
    const used = new Set();
    const picked = [];
    for (let k = 0; k < n; k++) {
      const base = n === 1 ? 0 : Math.round((k * (slots.length - 1)) / (n - 1));
      const jitter = Math.floor(rng() * 3) - 1;
      let idx = Math.max(0, Math.min(slots.length - 1, base + jitter));
      while (used.has(idx) && idx < slots.length - 1) idx++;
      if (used.has(idx)) continue;
      used.add(idx);
      picked.push(slots[idx]);
    }
    picked.sort((a, b) => a - b);
    return picked.filter((v, i) => i === 0 || v - picked[i - 1] >= (minGap || 0));
  }

  return {
    // 生成谱面。notes 必须按 offset 升序（judge.js 依赖此顺序做剪枝）。
    // level 字段见 data/levels.js：bpm / duration / step(相邻音符节拍间隔) /
    //   density(生成概率) / minGap(最小间隔秒) / count(可选，固定音符数量，优先于 density)
    generate(level, pool, opts) {
      opts = opts || {};
      const seeded = opts.seed !== undefined && opts.seed !== null && opts.seed !== '';
      const rng = seeded ? makeRng(opts.seed) : Math.random;
      const lvl = Object.assign({}, level);
      if (typeof opts.speedScale === 'number' && opts.speedScale > 0) {
        lvl.speed = Math.max(80, lvl.speed * opts.speedScale);
      }

      const notes = [];
      const spb = 60 / lvl.bpm;          // 一拍秒数
      const stepSec = (opts.step || lvl.step) * spb;    // 网格点间隔（秒）
      const duration = opts.duration || lvl.duration;

      // 前奏动态计算：让第一颗垃圾恰好在 GO! 消失后从顶端进入（老关卡行为不变）
      const visibleAt = 550 / lvl.speed;
      const leadInSec = Math.ceil((GO_END + visibleAt) / spb) * spb;

      // 先收集所有可用网格点（offset 用乘法一次算出，避免浮点累加漂移）
      const slots = [];
      for (let i = 0; ; i++) {
        const offset = leadInSec + i * stepSec;
        if (offset > duration) break;
        slots.push(offset);
      }

      let picked;
      const count = opts.count || lvl.count;
      if (opts.mode === 'endless' || lvl.endless) {
        // 无尽：密度随时间爬升，直到 count 上限（默认 160 颗，约 3 分钟）
        picked = [];
        let lastOffset = -Infinity;
        for (let i = 0; i < slots.length; i++) {
          const progress = slots.length > 1 ? i / (slots.length - 1) : 0;
          const density = 0.35 + progress * 0.5;
          if (rng() > density) continue;
          if (slots[i] - lastOffset < (lvl.minGap || 0.3)) continue;
          picked.push(slots[i]);
          lastOffset = slots[i];
          if (picked.length >= (count || 160)) break;
        }
      } else if (count > 0) {
        const n = Math.min(count, slots.length);
        if (seeded) {
          // 种子局：等间隔基准 ±1 网格抖动，每局节奏不同但仍有可读间隔
          picked = jitterSlots(slots, n, rng, lvl.minGap);
        } else {
          const set = new Set();
          for (let k = 0; k < n; k++) {
            const idx = n === 1 ? 0 : Math.round((k * (slots.length - 1)) / (n - 1));
            set.add(idx);
          }
          picked = Array.from(set).map((idx) => slots[idx]).sort((a, b) => a - b);
        }
      } else {
        picked = [];
        let lastOffset = -Infinity;
        for (const offset of slots) {
          if (rng() > lvl.density) continue;
          if (offset - lastOffset < lvl.minGap) continue;
          picked.push(offset);
          lastOffset = offset;
        }
      }

      // 不重复洗牌袋：池 ≥ count 时一局内严格不重复；种子局顺序也可复现
      let bag = shuffle(buildPool(pool, lvl).slice(), rng);
      for (const offset of picked) {
        if (!bag.length) bag = shuffle(buildPool(pool, lvl).slice(), rng);
        const trash = bag.pop();
        notes.push({
          id: notes.length,
          offset: offset,
          hitTime: 0,                                    // 由 attach() 绑定
          bin: trash.bin,
          trash: trash,
          x: X_MIN + rng() * X_SPAN,
          speed: lvl.speed,                              // 速度倍率/无尽可按音符记录
          judged: false,
          result: null,
        });
      }

      // 网格顺序推进，notes 天然按 offset 升序（judge 依赖，勿打乱）
      return notes;
    },

    // 每日挑战种子：同一天所有玩家拿到同一份谱面（无需服务器）
    seedForDate(date) {
      const d = date || new Date();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return 'daily-' + d.getFullYear() + m + day;
    },

    // 每周挑战种子：同一 ISO 周内所有人拿到同一份谱面
    seedForWeek(date) {
      const d = date || new Date();
      const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = target.getUTCDay() || 7;
      target.setUTCDate(target.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
      const week = Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
      return 'weekly-' + target.getUTCFullYear() + '-' + String(week).padStart(2, '0');
    },

    // 开局绑定时间（main.js 在 audio.start() 之后调用）
    // ★组长热修 2026-11-18（甲确认时请知悉）：不再加 startTime，hitTime 必须与
    // audio.getTime() 同基准（相对时钟起点）。否则 dtn = (startTime+offset) - (currentTime-startTime)
    // 会多算 2×startTime：首颗垃圾到线时间被推迟，且 startTime 随页面打开时长增长 →
    // 越到后面等待越久（重开一局尤其明显）。改后 hitTime = offset，与 BGM 节拍严格对齐。
    attach(notes) {
      for (let i = 0; i < notes.length; i++) {
        notes[i].hitTime = notes[i].offset;
      }
    },
  };
})();
