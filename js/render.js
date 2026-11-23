// js/render.js —— Canvas 渲染【乙】
// 只读 Game.state 绘制，禁止写任何游戏状态（分数/连击/生命一律由 judge.js 管理）。
window.Game = window.Game || {};

Game.render = {
  // ★坐标常量（冻结，input.js 的点击判定依赖 binRect）
  W: 960,
  H: 640,
  JUDGE_Y: 520,
  BIN: { y: 556, w: 190, h: 76, gap: 16, pad: 56 },
  BIN_NAMES: ['可回收物', '有害垃圾', '厨余垃圾', '其他垃圾'],
  BIN_KEYS: ['D', 'F', 'J', 'K'],
  BIN_COLORS: ['#3b82f6', '#ef4444', '#22c55e', '#9ca3af'], // 与 css 变量 --bin-0~3 一致

  binRect(i) {
    const B = this.BIN;
    return { x: B.pad + i * (B.w + B.gap), y: B.y, w: B.w, h: B.h };
  },
};

(function () {
  // 画布内用到的字体（与 base.css body 字体一致，非色值不违反规则5）
  const FONT = 'system-ui, "Microsoft YaHei", sans-serif';

  // ---- 调色板：一律取 css/base.css 的 CSS 变量，丙切换浅色主题后本模块自动跟随 ----
  // 变量缺失时才使用浅蓝白兜底值；瓦片底/字色待丙在 base.css 补 --tile / --tile-text 后生效
  let palette = null;
  function loadPalette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    palette = {
      bg1: v('--bg-1', '#eaf4ff'),        // 背景渐变起色（浅蓝白）
      bg2: v('--bg-2', '#ffffff'),        // 背景渐变止色
      accent: v('--accent', '#3b82f6'),   // 判定线呼吸发光（蓝色 accent）
      grid: v('--accent-2', '#60a5fa'),   // 节拍网格线（淡蓝）
      muted: v('--muted', '#94a3b8'),     // 瓦片中性灰描边
      tileFill: v('--tile', '#ffffff'),   // 瓦片白底
      tileText: v('--tile-text', '#12325b'), // 瓦片深字
      binText: '#ffffff',                 // 桶内文字白色（压在彩色底上，四桶通用）
    };
  }

  // #rrggbb → rgba(r,g,b,a)，用于给 CSS 变量色值叠加透明度
  function withAlpha(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  // 圆角矩形路径（不依赖 ctx.roundRect，兼容旧浏览器）
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 把任意时间相位归一化到 [0,1)——t 可为负（开局倒计时），不能直接取模
  function phaseOf(t, period) {
    return ((t / period) % 1 + 1) % 1;
  }

  // ① 背景：浅色线性渐变（--bg-1 → --bg-2）
  function drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, Game.render.H);
    g.addColorStop(0, palette.bg1);
    g.addColorStop(1, palette.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Game.render.W, Game.render.H);
  }

  // ② 节拍网格线：按 bpm 求半拍间距，判定线下方若干淡蓝横线随时间上移
  function drawGrid(ctx, t, level) {
    const half = 30 / level.bpm;            // 半拍秒数
    const spacing = half * level.speed;     // 对应像素间距（与下落速度一致）
    const phase = phaseOf(t, half);
    ctx.strokeStyle = withAlpha(palette.grid, 0.22);
    ctx.lineWidth = 1;
    for (let y = Game.render.JUDGE_Y - phase * spacing; y < Game.render.H; y += spacing) {
      if (y < Game.render.JUDGE_Y) continue; // 只画判定线下方
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(Game.render.W, y);
      ctx.stroke();
    }
  }

  // ③ 判定线：y=520 横线，透明度/线宽随节拍相位呼吸发光
  function drawJudgeLine(ctx, t, bpm) {
    const pulse = 1 - phaseOf(t, 60 / bpm); // 正拍瞬间最亮，随后衰减
    const R = Game.render;
    ctx.save();
    ctx.shadowColor = palette.accent;
    ctx.shadowBlur = 6 + 14 * pulse;
    ctx.strokeStyle = withAlpha(palette.accent, 0.55 + 0.45 * pulse);
    ctx.lineWidth = 2 + 2 * pulse;
    ctx.beginPath();
    ctx.moveTo(0, R.JUDGE_Y);
    ctx.lineTo(R.W, R.JUDGE_Y);
    ctx.stroke();
    ctx.restore();
  }

  // ---- 垃圾图标缓存（组长 2026-11-23）：美术组实拍图标 assets/trash/<id>.png，
  //      替换原"纯文字名称"占位。首次绘制时按需加载，加载完成前回退为纯名称兜底。
  const ICONS = {};
  function getIcon(src) {
    if (!src) return null;
    let im = ICONS[src];
    if (!im) {
      im = new Image();
      im.src = src;
      ICONS[src] = im;
    }
    return im.complete && im.naturalWidth > 0 ? im : null;
  }

  // 开局/进菜单时批量预热（避免游戏内图标"逐个蹦出来"）
  Game.render.preloadIcons = function () {
    (Game.TRASH || []).forEach((t) => getIcon(t.icon));
  };

  // ④ 下落音符：100×100 方形瓦片（白底灰描边，绝不露出分类颜色防泄题）。
  //    组长调整 2026-11-23（用户反馈"图标太小看不清"）：去掉瓦片内名称文字，
  //    只放一张大图标——图标 PNG 本身自带垃圾名称标注，34px 时标注糊成一团，
  //    放大到 88px 后图标形貌和名称都清晰可读；等比缩放防变形（素材非正方形），
  //    图标未加载完成时回退为纯名称兜底。
  function drawNotes(ctx, t, speed) {
    const R = Game.render;
    const TW = 100, TH = 100;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const n of Game.state.notes || []) {
      const dtn = n.hitTime - t;
      // 组长热修 2026-11-18（乙重构时请吸收本行）：绘制窗口不能写死 2.2s——
      // 必须随 speed 换算全屏行程，否则速度调慢后垃圾会在半空凭空出现而非从顶端滑入
      if (dtn > (R.JUDGE_Y + TH / 2) / speed) break; // 谱面按 offset 升序，后面更远，直接截断
      if (n.judged) continue;          // 已判定的反馈交给 fx
      const y = R.JUDGE_Y - dtn * speed;
      if (y < -TH / 2 - 4) continue;   // 还没进入可视区（瓦片变大，随高度修正）
      const left = n.x - TW / 2, top = y - TH / 2;
      roundRect(ctx, left, top, TW, TH, 14);
      ctx.fillStyle = palette.tileFill;
      ctx.fill();
      ctx.strokeStyle = palette.muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const im = getIcon(n.trash.icon);
      if (im) {
        // 大图标等比 contain 缩放：适配 88×88 内容区并居中，不拉伸变形
        const s = Math.min((TW - 12) / im.naturalWidth, (TH - 12) / im.naturalHeight);
        const w = im.naturalWidth * s, h = im.naturalHeight * s;
        ctx.drawImage(im, n.x - w / 2, y - h / 2, w, h);
      } else {
        // 兜底：图标尚未加载完成时显示名称
        ctx.fillStyle = palette.tileText;
        ctx.font = '17px ' + FONT;
        ctx.fillText(n.trash.name, n.x, y);
      }
    }
  }

  // ⑤ 四个分类桶：BIN_COLORS 填色 + 白色名称 + 键位角标，按下 130ms 内提亮
  function drawBins(ctx, st) {
    const R = Game.render;
    const now = performance.now(); // 仅用于按下高亮的视觉反馈，判定时间仍走 audio.getTime()
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const r = R.binRect(i);
      const pressed = st.pressedBin === i && st.pressedAt != null && now - st.pressedAt < 130;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = R.BIN_COLORS[i];
      ctx.fill();
      if (pressed) { // 提亮：叠一层半透明白
        roundRect(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fill();
      }
      // 分类名称（白色居中）
      ctx.fillStyle = palette.binText;
      ctx.font = 'bold 16px ' + FONT;
      ctx.fillText(R.BIN_NAMES[i], r.x + r.w / 2, r.y + r.h / 2 + 2);
      // 键位角标（右上角小圆片）
      const kx = r.x + r.w - 20, ky = r.y + 18;
      ctx.beginPath();
      ctx.arc(kx, ky, 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.binText;
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(R.BIN_KEYS[i], kx, ky + 1);
    }
  }

  // 挂到 Game.render，保留 stub 冻结常量与 binRect
  Object.assign(Game.render, {
    // 每帧绘制（main.js 已做 dpr setTransform，这里全用逻辑坐标）
    draw(t) {
      if (!palette) loadPalette();
      const ctx = Game.canvas.getContext('2d');
      drawBackground(ctx); // 背景不参与震屏，避免露边
      const st = Game.state;
      if (!st || !st.level) return; // 菜单等场景只画背景
      ctx.save();
      const off = Game.fx.offset(); // 震屏：miss/wrongBin 时整体平移
      ctx.translate(off.dx, off.dy);
      drawGrid(ctx, t, st.level);
      drawJudgeLine(ctx, t, st.level.bpm);
      drawNotes(ctx, t, st.level.speed);
      drawBins(ctx, st);
      ctx.restore();
    },
  });
})();
