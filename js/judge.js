// js/judge.js —— 判定引擎【甲】
// 纯逻辑模块：不碰 DOM / Canvas / 样式。窗口与倍率为冻结数值，禁止修改。
window.Game = window.Game || {};

Game.judge = (function () {
  // ★判定窗口（冻结，单位秒）：修改前必须群内共识并更新 ARCHITECTURE.md
  const WIN = { perfect: 0.055, good: 0.115, bad: 0.180 };
  // 得分基数（冻结）
  const BASE = { perfect: 100, good: 60, bad: 30 };
  // 环保能量：命中累积，主动技能消耗；不参与判定窗口与得分倍率
  const ENERGY = { perfect: 10, good: 6, bad: 2, max: 100 };
  const SKILL_COST = { hint: 30, slow: 50, shield: 70 };
  const SKILL_TIME = { hint: 2.4, slow: 5, ramp: 0.4, slowFactor: 0.72 };

  // 连击倍率（冻结）：≥25 连击 ×1.5，≥10 连击 ×1.2
  function multFor(combo) {
    return combo >= 25 ? 1.5 : combo >= 10 ? 1.2 : 1.0;
  }

  // 取当前局状态（main.js 在 newRun 里初始化，judge 只读写约定的字段）
  function st() {
    return Game.state;
  }

  // 在未判定音符里找 |hitTime - t| 最小且 ≤ WIN.bad 的那颗
  // notes 按 hitTime 升序：hitTime - t > WIN.bad 说明后面的更远，可直接 break
  function findTarget(t) {
    const notes = st().notes;
    let best = null;
    let bestAbs = Infinity;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (n.judged) continue;
      const d = n.hitTime - t;
      if (d > WIN.bad) break;
      const abs = Math.abs(d);     // 按早/按晚都取绝对值比较
      if (abs <= WIN.bad && abs < bestAbs) {
        best = n;
        bestAbs = abs;
      }
    }
    return best;
  }

  // 按 |delta| 分档（分类对的前提下）
  function gradeOf(abs) {
    if (abs <= WIN.perfect) return 'perfect';
    if (abs <= WIN.good) return 'good';
    return 'bad';
  }

  // 结算一颗音符：更新 combo / score / lives / counts / judged，并回调 onJudge
  function apply(note, result, delta) {
    const s = st();
    if (!s.counts) {
      s.counts = { perfect: 0, good: 0, bad: 0, miss: 0, wrongBin: 0 };
    }

    note.result = result;
    note.judged = true;
    s.judged = (s.judged || 0) + 1;
    s.counts[result] = (s.counts[result] || 0) + 1;

    // 命中/勉强命中都攒能量；失误不攒，但护盾与演示模式可抵消扣命
    if (ENERGY[result]) {
      s.energy = Math.min(ENERGY.max, (s.energy || 0) + ENERGY[result]);
    }

    let shielded = false;
    if (result === 'perfect' || result === 'good') {
      s.combo = (s.combo || 0) + 1;
      s.score = (s.score || 0) + Math.round(BASE[result] * multFor(s.combo));
    } else if (result === 'bad') {
      // 契约第 4 节「30 × 连击倍率（combo 重置）」的先后顺序已由组长裁定：
      // 先用归零前的连击取倍率计分，再重置连击（与 perfect/good 先加 combo 再取倍率一致）
      s.score = (s.score || 0) + Math.round(BASE.bad * multFor(s.combo || 0));
      s.combo = 0;
    } else {
      // miss / wrongBin：重置连击；护盾或演示模式只挡扣命，不掩盖失误记录
      s.combo = 0;
      if (s.shieldActive) {
        s.shieldActive = false;
        shielded = true;
        s.shieldUsed = (s.shieldUsed || 0) + 1;
      } else if (!s.demo && typeof s.lives === 'number' && isFinite(s.lives)) {
        s.lives -= 1;
      }
    }

    // 交给 fx / ui / audio.sfx 挂钩（judge 自身不碰 DOM）
    if (typeof s.onJudge === 'function') {
      s.onJudge({ note: note, result: result, delta: delta, shielded: shielded });
    }
  }

  // 主动技能：只改视觉提示/下落观感/护盾状态，不碰 hitTime 与判定窗口
  function useSkill(kind, t) {
    const s = st();
    if (!s || s.scene !== 'playing' || !SKILL_COST[kind]) return false;
    const cost = SKILL_COST[kind];
    if ((s.energy || 0) < cost) return false;
    if (kind === 'shield' && s.shieldActive) return false;
    if (kind === 'slow' && s.slowUntil && s.slowUntil > t) return false;

    s.energy -= cost;
    if (kind === 'hint') {
      const note = (s.notes || []).find((n) => !n.judged && n.hitTime > t - WIN.bad);
      if (!note) { s.energy += cost; return false; }
      s.hintBin = note.bin;
      s.hintUntil = Math.min(note.hitTime + 1.2, t + SKILL_TIME.hint);
    } else if (kind === 'slow') {
      s.slowFrom = t;
      s.slowUntil = t + SKILL_TIME.slow;
    } else if (kind === 'shield') {
      s.shieldActive = true;
    }
    return true;
  }

  // 平滑减速系数：起止各 0.4s 渐变，命中瞬间仍在判定线上（hitTime 不变）
  function speedFactor(t) {
    const s = st();
    if (!s || !s.slowUntil || t >= s.slowUntil) return 1;
    const inP = Math.min(1, Math.max(0, (t - (s.slowFrom || 0)) / SKILL_TIME.ramp));
    const outP = Math.min(1, Math.max(0, (s.slowUntil - t) / SKILL_TIME.ramp));
    const p = Math.min(inP, outP);
    return 1 + (SKILL_TIME.slowFactor - 1) * p;
  }

  return {
    WIN: WIN,
    ENERGY: ENERGY,
    SKILL_COST: SKILL_COST,
    multFor: multFor,
    useSkill: useSkill,
    speedFactor: speedFactor,

    // 玩家按下某个桶。bin: 0可回收 1有害 2厨余 3其他；t 来自 Game.audio.getTime()
    press(bin, t) {
      const s = st();
      if (!s || !s.notes || !s.notes.length) return null;

      // 判定偏移（设置页校准）：正值 = 玩家习惯按晚，把按键时间向前修正；
      // 只影响手动 press，不改 auto-miss 与 Game.audio.getTime() 时间源。
      const adjustedT = t - ((s.inputOffsetMs || 0) / 1000);
      const note = findTarget(adjustedT);
      if (!note) return null;                  // 空按

      const delta = note.hitTime - adjustedT;  // 正数 = 按早了
      const result = note.bin !== bin ? 'wrongBin' : gradeOf(Math.abs(delta));
      apply(note, result, delta);
      return { note: note, result: result, delta: delta };
    },

    // 每帧调用：超时未处理（t - hitTime > WIN.bad）→ 自动判 miss
    update(t) {
      const s = st();
      if (!s || !s.notes) return;
      for (let i = 0; i < s.notes.length; i++) {
        const n = s.notes[i];
        if (n.judged) continue;
        if (n.hitTime - t > WIN.bad) break;    // 升序：后面的还没进窗口
        if (t - n.hitTime > WIN.bad) apply(n, 'miss', n.hitTime - t);
      }
    },

    // 准确率（结算评级用）：(perfect + good*0.65 + bad*0.3) / 总音符数，0~1
    accuracy() {
      const s = st();
      if (!s || !s.notes || !s.notes.length) return 0;
      const c = s.counts || {};
      const hit = (c.perfect || 0) + (c.good || 0) * 0.65 + (c.bad || 0) * 0.3;
      return hit / s.notes.length;
    },
  };
})();
