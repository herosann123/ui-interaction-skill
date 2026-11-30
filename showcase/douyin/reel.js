/* =========================================================================
   Douyin showcase reel · 1080×1920 · 30s
   Canvas timeline. `?render=1` exposes window.__renderAt(t) for frame capture.
   `?preview=1` plays the reel in the browser.
   ========================================================================= */
(function () {
  'use strict';

  var W = 1080;
  var H = 1920;
  var DURATION = 30;
  var canvas = document.getElementById('stage');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  var params = new URLSearchParams(location.search);
  var mode = params.get('render') === '1'
    ? 'render'
    : params.get('preview') === '1'
      ? 'preview'
      : null;

  var F = {
    sans: '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif',
    serif: 'Georgia, "SimSun", "Songti SC", serif',
    mono: '"Consolas", "JetBrains Mono", monospace'
  };

  var C = {
    cream: '#F4F1E8',
    cream2: '#EBE6D9',
    paper: '#FFFDF8',
    ink: '#1A1712',
    ink2: '#4F4A41',
    muted: '#6F685D',
    line: 'rgba(26,23,18,.14)',
    moss: '#2F5D50',
    moss2: '#7FB39D',
    terra: '#B85940',
    terra2: '#D07A5E',
    gold: '#D9A862',
    dark: '#141210',
    dark2: '#1C1916',
    white: '#F4EEE4'
  };

  var SCENES = [
    { start: 0, name: 'HOOK' },
    { start: 3, name: 'AUDIT' },
    { start: 7.5, name: 'BEFORE / AFTER' },
    { start: 12.5, name: 'MOTION' },
    { start: 17.5, name: 'MOBILE FLOW' },
    { start: 22.5, name: 'DESIGN CORE' },
    { start: 26.5, name: 'DELIVERY' }
  ];

  var ASSETS = {
    before: 'assets/before-mobile.png',
    after: 'assets/after-mobile.png',
    detail: 'assets/after-detail-mobile.png',
    northwind: '../../templates/demo-shell/screenshots/after-mobile.png',
    morrow: '../../cases/morrow-coffee/screenshots/after-mobile.png',
    directions: '../../directions/screenshots/gallery.png'
  };

  var images = {};
  var imageCount = 0;
  var imageTotal = Object.keys(ASSETS).length;
  var startT = mode === 'render' ? (parseFloat(params.get('t')) || 0) : 0;

  function markReady() {
    window.__ready = true;
    if (mode === 'render') drawFrame(startT);
    else if (mode === 'preview') startPreview();
  }

  function startPreview() {
    var started = performance.now();
    function loop(now) {
      drawFrame(((now - started) / 1000) % DURATION);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function loadImages() {
    Object.keys(ASSETS).forEach(function (key) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        imageCount += 1;
        if (imageCount === imageTotal) markReady();
      };
      img.onerror = function () {
        img.failed = true;
        imageCount += 1;
        if (imageCount === imageTotal) markReady();
      };
      img.src = ASSETS[key];
      images[key] = img;
    });
  }

  /* ---------------------------------------------------------------------
     math / easing
     --------------------------------------------------------------------- */
  function clamp(v, min, max) {
    return Math.max(min == null ? 0 : min, Math.min(max == null ? 1 : max, v));
  }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function easeInCubic(p) { return p * p * p; }
  function easeInOutCubic(p) {
    return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  }
  function easeOutExpo(p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); }
  function easeOutBack(p) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }
  function pingPong(p) { return 1 - Math.abs((p % 2) - 1); }
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------------------
     drawing primitives
     --------------------------------------------------------------------- */
  function roundPath(x, y, w, h, r) {
    var radius = Math.min(r == null ? 0 : r, w / 2, h / 2);
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), radius);
  }
  function fillRound(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    roundPath(x, y, w, h, r);
    ctx.fill();
  }
  function strokeRound(x, y, w, h, r, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width == null ? 1 : width;
    roundPath(x, y, w, h, r);
    ctx.stroke();
  }
  function line(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width == null ? 2 : width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function text(str, x, y, o) {
    o = o || {};
    var size = o.size || 32;
    var weight = o.weight == null ? 400 : o.weight;
    var family = o.family || F.sans;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * (o.alpha == null ? 1 : o.alpha);
    ctx.fillStyle = o.color || C.ink;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'top';
    ctx.letterSpacing = (o.letter || 0) + 'px';
    ctx.font = weight + ' ' + size + 'px ' + family;
    ctx.fillText(String(str), x, y);
    ctx.restore();
  }
  function textWidth(str, size, weight, family) {
    ctx.save();
    ctx.letterSpacing = '0px';
    ctx.font = (weight == null ? 400 : weight) + ' ' + size + 'px ' + (family || F.sans);
    var w = ctx.measureText(String(str)).width;
    ctx.restore();
    return w;
  }
  function label(str, x, y, color) {
    ctx.save();
    ctx.letterSpacing = '4px';
    text(str, x, y, { size: 18, weight: 500, family: F.mono, color: color || C.muted });
    ctx.restore();
  }
  function chip(str, x, y, o) {
    o = o || {};
    var size = o.size || 20;
    var family = o.family || F.mono;
    var padX = o.padX == null ? 14 : o.padX;
    var padY = o.padY == null ? 8 : o.padY;
    var w = textWidth(str, size, 600, family) + padX * 2;
    var h = size + padY * 2;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * (o.alpha == null ? 1 : o.alpha);
    fillRound(x, y, w, h, o.radius == null ? 999 : o.radius, o.bg || 'rgba(47,93,80,.1)');
    if (o.border) strokeRound(x, y, w, h, o.radius == null ? 999 : o.radius, o.border, 1);
    text(str, x + padX, y + padY - 1, {
      size: size,
      weight: 600,
      family: family,
      color: o.fg || C.moss
    });
    ctx.restore();
    return w;
  }
  function dot(x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawImageCover(img, x, y, w, h) {
    if (!img || !img.complete || !img.naturalWidth) {
      fillRound(x, y, w, h, 0, 'rgba(47,93,80,.18)');
      return;
    }
    var scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * scale;
    var dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /* ---------------------------------------------------------------------
     background / texture
     --------------------------------------------------------------------- */
  var grain = document.createElement('canvas');
  grain.width = 256;
  grain.height = 256;
  (function () {
    var g = grain.getContext('2d');
    var rand = mulberry32(20261129);
    for (var i = 0; i < 3200; i += 1) {
      var a = rand() * 0.07;
      g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')';
      g.fillRect(Math.floor(rand() * 256), Math.floor(rand() * 256), 1 + (rand() > 0.92 ? 1 : 0), 1);
    }
  })();
  var grainPattern = ctx.createPattern(grain, 'repeat');

  function bgCream(t) {
    t = t || 0;
    ctx.fillStyle = C.cream;
    ctx.fillRect(0, 0, W, H);
    var dx = Math.sin(t * 0.18) * 66;
    var dy = Math.cos(t * 0.14) * 44;
    var g1 = ctx.createRadialGradient(980 + dx, 180 + dy, 0, 980 + dx, 180 + dy, 720);
    g1.addColorStop(0, 'rgba(185,89,64,.14)');
    g1.addColorStop(0.55, 'rgba(185,89,64,.04)');
    g1.addColorStop(1, 'rgba(185,89,64,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(80 - dx * 0.6, 1760 - dy * 0.5, 0, 80 - dx * 0.6, 1760 - dy * 0.5, 760);
    g2.addColorStop(0, 'rgba(47,93,80,.13)');
    g2.addColorStop(1, 'rgba(47,93,80,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
    var ox = 150 + Math.sin(t * 0.27) * 38;
    var oy = 470 + Math.cos(t * 0.21) * 30;
    var orb = ctx.createRadialGradient(ox, oy, 0, ox, oy, 240);
    orb.addColorStop(0, 'rgba(185,89,64,.05)');
    orb.addColorStop(1, 'rgba(185,89,64,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);
  }
  function bgDark(t) {
    t = t || 0;
    ctx.fillStyle = C.dark;
    ctx.fillRect(0, 0, W, H);
    var dx = Math.sin(t * 0.16) * 58;
    var dy = Math.cos(t * 0.19) * 36;
    var g1 = ctx.createRadialGradient(180 + dx, 140 + dy, 0, 180 + dx, 140 + dy, 760);
    g1.addColorStop(0, 'rgba(47,93,80,.36)');
    g1.addColorStop(0.5, 'rgba(47,93,80,.11)');
    g1.addColorStop(1, 'rgba(47,93,80,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(980 - dx * 0.5, 1780 - dy * 0.5, 0, 980 - dx * 0.5, 1780 - dy * 0.5, 700);
    g2.addColorStop(0, 'rgba(184,89,64,.19)');
    g2.addColorStop(1, 'rgba(184,89,64,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
    var ox = 880 + Math.cos(t * 0.23) * 44;
    var oy = 260 + Math.sin(t * 0.18) * 34;
    var orb = ctx.createRadialGradient(ox, oy, 0, ox, oy, 220);
    orb.addColorStop(0, 'rgba(127,179,157,.06)');
    orb.addColorStop(1, 'rgba(127,179,157,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);
  }
  function grainAndVignette(t, dark) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate((t * 11) % 256, (t * 17) % 256);
    ctx.fillStyle = grainPattern;
    ctx.fillRect(-256, -256, W + 512, H + 512);
    ctx.restore();
    var sweepX = ((t * 130) % (W + 520)) - 260;
    var sweep = ctx.createLinearGradient(sweepX, 0, sweepX + 320, 0);
    sweep.addColorStop(0, 'rgba(255,253,248,0)');
    sweep.addColorStop(0.45, dark ? 'rgba(127,179,157,.055)' : 'rgba(255,253,248,.16)');
    sweep.addColorStop(1, 'rgba(255,253,248,0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, W, H);
    var v = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, H * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, dark ? 'rgba(0,0,0,.44)' : 'rgba(26,23,18,.14)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }
  function sceneHead(num, title, dark) {
    var color = dark ? 'rgba(244,238,228,.55)' : 'rgba(26,23,18,.5)';
    label(num + ' / ' + title, 72, 88, color);
    line(72, 130, 1008, 130, dark ? 'rgba(244,238,228,.12)' : 'rgba(26,23,18,.12)', 1);
  }
  function flash(t) {
    var starts = [0, 3, 7.5, 12.5, 17.5, 22.5, 26.5, 28];
    var alpha = 0;
    for (var i = 0; i < starts.length; i += 1) {
      var d = t - starts[i];
      if (d >= 0 && d < 0.2) alpha = Math.max(alpha, (1 - d / 0.2) * 0.5);
    }
    if (alpha > 0) {
      ctx.fillStyle = 'rgba(255,253,248,' + alpha + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------------------------------------------------------------------
     phone frames
     --------------------------------------------------------------------- */
  function phoneMetrics(x, y, w, h) {
    var bezel = Math.max(8, w * 0.018);
    var radius = w * 0.078;
    return {
      bezel: bezel,
      radius: radius,
      screen: {
        x: x + bezel,
        y: y + bezel,
        w: w - bezel * 2,
        h: h - bezel * 2,
        r: Math.max(4, radius - bezel)
      }
    };
  }
  function phoneBase(x, y, w, h, alpha) {
    var m = phoneMetrics(x, y, w, h);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 64;
    ctx.shadowOffsetY = 28;
    fillRound(x, y, w, h, m.radius, '#0B0B0B');
    ctx.restore();
    var metal = ctx.createLinearGradient(x, y, x + w, y + h);
    metal.addColorStop(0, '#2A2723');
    metal.addColorStop(0.45, '#0E0D0B');
    metal.addColorStop(1, '#24211D');
    fillRound(x, y, w, h, m.radius, metal);
    fillRound(m.screen.x, m.screen.y, m.screen.w, m.screen.h, m.screen.r, '#000');
    ctx.restore();
    return m;
  }
  function screenClip(m, fn) {
    ctx.save();
    roundPath(m.screen.x, m.screen.y, m.screen.w, m.screen.h, m.screen.r);
    ctx.clip();
    fn(m.screen);
    ctx.restore();
  }
  function phoneGloss(m) {
    ctx.save();
    roundPath(m.screen.x, m.screen.y, m.screen.w, m.screen.h, m.screen.r);
    ctx.clip();
    var g = ctx.createLinearGradient(m.screen.x, m.screen.y, m.screen.x + m.screen.w, m.screen.y + m.screen.h);
    g.addColorStop(0, 'rgba(255,255,255,.06)');
    g.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.fillStyle = g;
    ctx.fillRect(m.screen.x, m.screen.y, m.screen.w, m.screen.h);
    ctx.restore();
    strokeRound(m.screen.x, m.screen.y, m.screen.w, m.screen.h, m.screen.r, 'rgba(255,255,255,.14)', 1);
  }
  function drawPhone(img, x, y, w, h, o) {
    o = o || {};
    var m = phoneBase(x, y, w, h, o.alpha);
    screenClip(m, function (s) { drawImageCover(img, s.x, s.y, s.w, s.h); });
    phoneGloss(m);
    if (o.label) {
      text(o.label, x, y - 30, { size: 18, family: F.mono, color: o.labelColor || C.muted, letter: 2 });
    }
    return m;
  }
  function finger(x, y, alpha, scale) {
    var s = scale == null ? 1 : scale;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.4)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    dot(x, y, 22 * s, 'rgba(255,253,248,.94)');
    ctx.restore();
    dot(x, y, 12 * s, 'rgba(47,93,80,.28)');
    dot(x, y, 5 * s, 'rgba(47,93,80,.9)');
    ctx.restore();
  }
  function fingerTrail(x1, y1, x2, y2, p, alpha) {
    ctx.save();
    for (var i = 0; i < 8; i += 1) {
      var q = clamp(p - i * 0.045);
      var a = (1 - i / 8) * (alpha == null ? 0.22 : alpha);
      dot(lerp(x1, x2, q), lerp(y1, y2, q), 10 - i * 0.8, 'rgba(255,253,248,' + a + ')');
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     01 · HOOK
     --------------------------------------------------------------------- */
  function sceneHook(t) {
    bgCream(t);
    sceneHead('01', 'HOOK', false);

    var p1 = easeOutCubic(seg(t, 0.05, 0.75));
    text('你的页面', 88, 390 + (1 - p1) * 46, {
      size: 120, weight: 500, family: F.serif, color: C.ink, alpha: p1
    });
    var p2 = easeOutCubic(seg(t, 0.5, 1.2));
    text('不是不好看', 88, 548 + (1 - p2) * 46, {
      size: 120, weight: 500, family: F.serif, color: C.ink, alpha: p2
    });
    var p3 = easeOutCubic(seg(t, 1.05, 1.75));
    text('是不会动', 88, 706 + (1 - p3) * 46, {
      size: 120, weight: 500, family: F.serif, color: C.terra, alpha: p3
    });
    var underline = easeOutCubic(seg(t, 1.65, 2.2));
    fillRound(94, 846, 520 * underline, 8, 4, C.terra);

    text('42', 640, 1430, {
      size: 360, weight: 500, family: F.serif, color: 'rgba(184,89,64,.07)', alpha: 1
    });

    var ph = easeOutExpo(seg(t, 1.35, 2.35));
    ctx.save();
    ctx.translate(0, (1 - ph) * 120);
    ctx.globalAlpha = ph;
    drawPhone(images.before, 576, 1010, 420, 909, { rotate: -0.1 + Math.sin(t * 0.6) * 0.008, alpha: 1 });
    ctx.restore();

    var tag = seg(t, 1.9, 2.4);
    chip('P1 · clickable-div', 500, 940, {
      bg: 'rgba(184,89,64,.13)', fg: C.terra, border: 'rgba(184,89,64,.24)', alpha: tag
    });
    chip('P0 · reduced-motion', 760, 900, {
      bg: 'rgba(184,89,64,.13)', fg: C.terra, border: 'rgba(184,89,64,.24)', alpha: tag * 0.9
    });

    text('从体检开始，不靠感觉', 88, 1668, {
      size: 30, color: C.muted, alpha: seg(t, 2.1, 2.7)
    });
  }

  /* ---------------------------------------------------------------------
     02 · AUDIT
     --------------------------------------------------------------------- */
  var AUDIT_ROWS = [
    { n: '289', code: '<div onclick="openPost()">', rule: 'clickable-div', sev: 'P1', color: C.terra },
    { n: '525', code: "touchmove + preventDefault", rule: 'touch-hijack', sev: 'P1', color: C.terra },
    { n: '133', code: 'transition: width 1.2s', rule: 'layout-animation', sev: 'P1', color: C.terra },
    { n: '206', code: 'transition: max-height .5s', rule: 'max-height', sev: 'P2', color: C.gold },
    { n: '397', code: '.modal { position: fixed }', rule: 'custom-dialog', sev: 'P2', color: C.gold },
    { n: '64', code: 'no prefers-reduced-motion', rule: 'reduced-motion', sev: 'P0', color: '#E0634A' }
  ];

  function sceneAudit(t) {
    bgDark(t);
    sceneHead('02', 'AUDIT', true);

    text('先体检，再动手', 72, 188, {
      size: 88, weight: 500, family: F.serif, color: C.white,
      alpha: easeOutCubic(seg(t, 3.02, 3.55))
    });

    var panelIn = easeOutExpo(seg(t, 3.1, 3.7));
    var px = 72;
    var py = 330 + (1 - panelIn) * 40;
    var pw = 936;
    var ph = 710;
    ctx.save();
    ctx.globalAlpha = panelIn;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    fillRound(px, py, pw, ph, 28, C.dark2);
    ctx.restore();
    fillRound(px, py, pw, ph, 28, C.dark2);
    strokeRound(px, py, pw, ph, 28, 'rgba(244,238,228,.1)', 1);
    // window chrome
    fillRound(px, py, pw, 64, 28, 'rgba(255,255,255,.04)');
    dot(px + 28, py + 32, 6, '#E0634A');
    dot(px + 50, py + 32, 6, C.gold);
    dot(px + 72, py + 32, 6, C.moss2);
    text('before.html · 42 findings', px + 104, py + 20, {
      size: 18, family: F.mono, color: 'rgba(244,238,228,.55)'
    });

    var lineH = 86;
    for (var i = 0; i < AUDIT_ROWS.length; i += 1) {
      var row = AUDIT_ROWS[i];
      var rp = easeOutCubic(seg(t, 3.55 + i * 0.22, 4.0 + i * 0.22));
      if (rp <= 0) continue;
      var ly = py + 96 + i * lineH;
      ctx.save();
      ctx.globalAlpha = rp;
      ctx.translate((1 - rp) * 30, 0);
      if (rp > 0.9) {
        fillRound(px + 16, ly - 8, pw - 32, lineH - 16, 14, 'rgba(184,89,64,.08)');
      }
      text(row.n, px + 34, ly + 6, { size: 18, family: F.mono, color: 'rgba(244,238,228,.32)' });
      text(row.code, px + 108, ly + 1, { size: 24, family: F.mono, color: C.white });
      var chipW = textWidth(row.rule, 17, 600, F.mono) + 28;
      chip(row.sev + ' · ' + row.rule, px + pw - chipW - 24, ly - 4, {
        size: 17, bg: row.sev === 'P0' ? 'rgba(224,99,74,.16)' : row.sev === 'P1' ? 'rgba(184,89,64,.14)' : 'rgba(217,168,98,.12)',
        fg: row.color, border: 'rgba(255,255,255,.08)', padY: 7
      });
      ctx.restore();
    }

    // scan line
    var scanY = py + 86 + ((t - 3) * 150) % (ph - 120);
    var scan = ctx.createLinearGradient(px, scanY, px + pw, scanY);
    scan.addColorStop(0, 'rgba(127,179,157,0)');
    scan.addColorStop(0.5, 'rgba(127,179,157,.28)');
    scan.addColorStop(1, 'rgba(127,179,157,0)');
    ctx.fillStyle = scan;
    ctx.fillRect(px + 16, scanY, pw - 32, 2);
    ctx.restore();

    // count
    var count = Math.round(42 * easeOutCubic(seg(t, 4.2, 5.8)));
    text(String(count), 72, 1110, {
      size: 244, weight: 500, family: F.serif, color: C.white,
      alpha: seg(t, 4.0, 4.4)
    });
    text('项可定位的问题', 424, 1244, {
      size: 36, color: 'rgba(244,238,228,.62)',
      alpha: seg(t, 4.2, 4.7)
    });

    var chips = ['P0 · 1', 'P1 · 21', 'P2 · 20'];
    var cx = 72;
    for (var c = 0; c < chips.length; c += 1) {
      var cw = chip(chips[c], cx, 1400, {
        size: 22, bg: c === 0 ? 'rgba(224,99,74,.16)' : c === 1 ? 'rgba(184,89,64,.14)' : 'rgba(217,168,98,.12)',
        fg: c === 0 ? '#E0634A' : c === 1 ? C.terra2 : C.gold,
        border: 'rgba(255,255,255,.08)', padX: 20, padY: 12,
        alpha: seg(t, 4.8 + c * 0.15, 5.2 + c * 0.15)
      });
      cx += cw + 14;
    }

    text('每条都有 file:line，不靠感觉', 72, 1550, {
      size: 34, color: 'rgba(244,238,228,.7)',
      alpha: seg(t, 5.3, 5.8)
    });
    var cmdAlpha = seg(t, 6.0, 6.5);
    if (cmdAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = cmdAlpha;
      fillRound(72, 1636, 780, 74, 16, 'rgba(255,255,255,.045)');
      text('$ node scripts/audit.mjs ./src', 96, 1654, {
        size: 28, family: F.mono, color: C.moss2
      });
      var caret = (Math.floor(t * 2) % 2) === 0 ? 1 : 0;
      ctx.fillStyle = C.moss2;
      if (caret) ctx.fillRect(96 + textWidth('$ node scripts/audit.mjs ./src', 28, 400, F.mono), 1652, 12, 32);
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------------
     03 · BEFORE / AFTER
     --------------------------------------------------------------------- */
  function sceneCompare(t) {
    bgCream(t);
    sceneHead('03', 'BEFORE / AFTER', false);

    text('同一份内容', 72, 188, {
      size: 90, weight: 500, family: F.serif, color: C.ink,
      alpha: easeOutCubic(seg(t, 7.52, 7.95))
    });
    text('只改交互', 72, 300, {
      size: 90, weight: 500, family: F.serif, color: C.moss,
      alpha: easeOutCubic(seg(t, 7.65, 8.1))
    });

    var phoneIn = easeOutExpo(seg(t, 7.7, 8.5));
    var x = 260;
    var y = 520 + (1 - phoneIn) * 80 + Math.sin(t * 0.85) * 3;
    var w = 560;
    var h = 1212;
    var m = phoneBase(x, y, w, h, phoneIn);
    var s = m.screen;

    screenClip(m, function (sc) {
      drawImageCover(images.before, sc.x, sc.y, sc.w, sc.h);
      var p = easeInOutCubic(seg(t, 8.95, 10.45));
      if (p > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sc.x, sc.y, sc.w * p, sc.h);
        ctx.clip();
        drawImageCover(images.after, sc.x, sc.y, sc.w, sc.h);
        ctx.restore();
      }
    });
    phoneGloss(m);

    // before / after labels
    var lab = seg(t, 8.0, 8.4);
    text('BEFORE', 260, 410, { size: 20, family: F.mono, color: C.terra, letter: 3, alpha: lab });
    text('42 项', 260, 438, { size: 50, weight: 500, family: F.serif, color: C.terra, alpha: lab });
    var afterLab = seg(t, 9.9, 10.4);
    text('AFTER', 668, 410, { size: 20, family: F.mono, color: C.moss, letter: 3, alpha: afterLab });
    text('0 项', 668, 438, { size: 50, weight: 500, family: F.serif, color: C.moss, alpha: afterLab });

    // wipe line
    var wp = easeInOutCubic(seg(t, 8.95, 10.45));
    if (wp > 0 && wp < 1) {
      var lx = s.x + s.w * wp;
      var g = ctx.createLinearGradient(lx - 60, 0, lx + 60, 0);
      g.addColorStop(0, 'rgba(127,179,157,0)');
      g.addColorStop(0.5, 'rgba(127,179,157,.55)');
      g.addColorStop(1, 'rgba(127,179,157,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 60, s.y, 120, s.h);
      line(lx, s.y + 8, lx, s.y + s.h - 8, 'rgba(255,253,248,.9)', 3);
    }

    // 0 badge
    var badge = easeOutBack(seg(t, 10.5, 11.0));
    if (badge > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(badge);
      ctx.translate(846, 610);
      ctx.scale(badge, badge);
      ctx.save();
      ctx.shadowColor = 'rgba(47,93,80,.35)';
      ctx.shadowBlur = 30;
      dot(0, 0, 48, C.moss);
      ctx.restore();
      text('✓', -19, -30, { size: 52, weight: 700, color: C.cream });
      ctx.restore();
    }

    text('同一份动态、同一组字段、同一个成功态', 72, 1770, {
      size: 28, color: C.muted, alpha: seg(t, 8.4, 8.9)
    });
    chip('体检 42 → 0', 72, 1818, {
      size: 20, bg: 'rgba(47,93,80,.1)', fg: C.moss, border: 'rgba(47,93,80,.18)',
      alpha: seg(t, 10.9, 11.3)
    });
  }

  /* ---------------------------------------------------------------------
     04 · MOTION
     --------------------------------------------------------------------- */
  function beatIndex(t) {
    return clamp(Math.floor((t - 12.5) / 1.25), 0, 3);
  }
  function cardBase(x, y, w, h, active, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (active) {
      ctx.save();
      ctx.shadowColor = 'rgba(47,93,80,.18)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      fillRound(x, y, w, h, 28, C.paper);
      ctx.restore();
    }
    fillRound(x, y, w, h, 28, active ? C.paper : 'rgba(255,253,248,.66)');
    strokeRound(x, y, w, h, 28, active ? 'rgba(47,93,80,.32)' : 'rgba(26,23,18,.1)', active ? 2 : 1);
    ctx.restore();
  }
  function sceneMotion(t) {
    bgCream(t);
    sceneHead('04', 'MOTION', false);

    text('动效不是装饰', 72, 188, {
      size: 88, weight: 500, family: F.serif, color: C.ink,
      alpha: easeOutCubic(seg(t, 12.52, 12.95))
    });
    text('是手感的证据', 72, 296, {
      size: 88, weight: 500, family: F.serif, color: C.terra,
      alpha: easeOutCubic(seg(t, 12.65, 13.1))
    });
    chip('18 行为 · 56 模式', 760, 210, {
      size: 20, bg: 'rgba(26,23,18,.06)', fg: C.ink, border: 'rgba(26,23,18,.12)',
      alpha: seg(t, 12.7, 13.1)
    });

    var active = beatIndex(t);
    var beatT = clamp((t - 12.5) - active * 1.25, 0, 1.25);
    var cells = [
      { x: 70, y: 430, w: 454, h: 420, name: 'RIPPLE', sub: '按压反馈', code: 'data-ripple' },
      { x: 556, y: 430, w: 454, h: 420, name: 'TILT', sub: '指针门控', code: 'data-tilt' },
      { x: 70, y: 900, w: 454, h: 420, name: 'SNAP', sub: '原生滚动', code: '.mk-snap' },
      { x: 556, y: 900, w: 454, h: 420, name: 'SHEET', sub: '抽屉 / Toast', code: 'data-sheet' }
    ];

    for (var i = 0; i < cells.length; i += 1) {
      var cell = cells[i];
      var on = i === active;
      var p = easeOutCubic(seg(t, 12.6 + i * 0.08, 13.1 + i * 0.08));
      if (p <= 0) continue;
      var scale = on ? 1.015 + Math.sin(t * 2.2) * 0.004 : 0.985 + Math.sin(t * 1.4 + i) * 0.003;
      var alpha = p * (on ? 1 : 0.74);
      ctx.save();
      ctx.translate(cell.x + cell.w / 2, cell.y + cell.h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-(cell.x + cell.w / 2), -(cell.y + cell.h / 2));
      cardBase(cell.x, cell.y, cell.w, cell.h, on, alpha);
      text(cell.name, cell.x + 26, cell.y + 24, {
        size: 26, weight: 700, family: F.mono, color: on ? C.ink : C.muted, letter: 3, alpha: alpha
      });
      text(cell.sub, cell.x + 26, cell.y + 60, {
        size: 22, color: C.muted, alpha: alpha
      });
      chip(cell.code, cell.x + cell.w - 14 - textWidth(cell.code, 17, 600, F.mono) - 28, cell.y + 26, {
        size: 17, bg: on ? 'rgba(47,93,80,.1)' : 'rgba(26,23,18,.05)',
        fg: on ? C.moss : C.muted, padY: 7, alpha: alpha
      });
      drawMotionDemo(i, cell, on, beatT, alpha);
      ctx.restore();
    }

    text('一套库，覆盖按压 / 指针 / 滚动 / 弹层', 72, 1500, {
      size: 30, color: C.muted, alpha: seg(t, 13.0, 13.5)
    });
    var barP = easeOutCubic(seg(t, 17.0, 17.4));
    fillRound(72, 1570, 936 * barP, 4, 2, C.moss);
    text('18 个行为 · 5 组组件 · 4 套 preset', 72, 1600, {
      size: 24, family: F.mono, color: C.muted, alpha: barP
    });
  }
  function drawMotionDemo(index, cell, on, bt, alpha) {
    var cx = cell.x + cell.w / 2;
    var cy = cell.y + 250;
    if (index === 0) {
      // ripple button
      var press = Math.sin(clamp(bt / 0.9) * Math.PI);
      ctx.save();
      ctx.globalAlpha = alpha;
      fillRound(cx - 145, cy - 42, 290, 84, 18, C.moss);
      text('确认支付', cx, cy - 16, { size: 28, weight: 600, color: C.cream, align: 'center' });
      if (on) {
        for (var r = 0; r < 3; r += 1) {
          var rp = clamp(bt / 0.9 - r * 0.16);
          if (rp > 0 && rp < 1) {
            ctx.strokeStyle = 'rgba(127,179,157,' + (0.36 * (1 - rp)) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 30 + rp * 120, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        dot(cx + 70, cy + 8, 8 + press * 8, 'rgba(244,241,232,.8)');
      }
      ctx.restore();
    } else if (index === 1) {
      // tilt card
      var tilt = on ? Math.sin(bt * 5.2) * 0.075 : 0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      var g = ctx.createLinearGradient(-130, -80, 130, 80);
      g.addColorStop(0, '#2F5D50');
      g.addColorStop(1, '#B85940');
      fillRound(-145, -92, 290, 184, 22, g);
      text('MOTION', -118, -58, { size: 34, weight: 700, family: F.mono, color: C.cream, letter: 4 });
      text('tilts with the pointer', -118, 2, { size: 18, color: 'rgba(244,241,232,.72)' });
      ctx.restore();
      if (on) finger(cx + 90 - bt * 40, cy + 60 - bt * 20, 0.9, 0.8);
    } else if (index === 2) {
      // snap rail
      var shift = on ? easeInOutCubic(clamp(bt / 1.1)) * 132 : 0;
      for (var s = 0; s < 3; s += 1) {
        var sx = cx - 150 + s * 142 - shift;
        fillRound(sx, cy - 78, 128, 156, 16, s === 1 ? C.moss : 'rgba(26,23,18,.08)');
        text(String(s + 1), sx + 16, cy - 58, {
          size: 20, family: F.mono, weight: 700, color: s === 1 ? C.cream : C.muted
        });
      }
      line(cx - 150, cy + 100, cx + 150, cy + 100, 'rgba(26,23,18,.12)', 3);
      dot(cx - 150 + 150 * (on ? clamp(bt / 1.1) : 0), cy + 100, 5, C.moss);
    } else {
      // sheet + toast
      var up = on ? easeOutBack(clamp(bt / 1.0)) : 0;
      ctx.save();
      ctx.globalAlpha = alpha;
      fillRound(cx - 132, cy - 110, 264, 210, 18, 'rgba(26,23,18,.06)');
      var sy = cy + 10 - up * 100;
      fillRound(cx - 112, sy, 224, 150, 18, C.paper);
      fillRound(cx - 96, sy + 22, 140, 10, 5, 'rgba(26,23,18,.18)');
      fillRound(cx - 96, sy + 48, 192, 10, 5, 'rgba(26,23,18,.1)');
      fillRound(cx - 96, sy + 74, 110, 10, 5, 'rgba(26,23,18,.1)');
      if (up > 0.6) {
        fillRound(cx - 78, cy + 118, 156, 44, 999, C.ink);
        text('已收藏', cx, cy + 126, { size: 18, weight: 600, color: C.cream, align: 'center' });
      }
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------------
     05 · MOBILE FLOW
     --------------------------------------------------------------------- */
  function sceneFlow(t) {
    bgDark(t);
    sceneHead('05', 'MOBILE FLOW', true);

    text('移动端不是缩小版桌面', 72, 188, {
      size: 68, weight: 500, family: F.serif, color: C.white,
      alpha: easeOutCubic(seg(t, 17.52, 17.95))
    });
    text('是一条手势链路', 72, 276, {
      size: 68, weight: 500, family: F.serif, color: C.moss2,
      alpha: easeOutCubic(seg(t, 17.65, 18.1))
    });
    chip('MOSS · 真实案例', 792, 208, {
      size: 18, bg: 'rgba(127,179,157,.12)', fg: C.moss2, border: 'rgba(127,179,157,.2)',
      alpha: seg(t, 17.7, 18.1)
    });

    var push = 0;
    if (t < 19.0) push = easeInOutCubic(seg(t, 17.95, 18.85));
    else push = 1 - easeInOutCubic(seg(t, 19.15, 20.0));
    var pulling = t > 20.15 && t < 21.45;
    var pullP = pulling ? easeInOutCubic(seg(t, 20.15, 20.9)) : 0;
    var pullY = pulling ? 92 * pullP : 0;

    var x = 260;
    var y = 470 + Math.sin(t * 0.8) * 3;
    var w = 560;
    var h = 1212;
    var m = phoneBase(x, y, w, h, 1);
    var s = m.screen;

    screenClip(m, function (sc) {
      // feed
      ctx.save();
      ctx.translate(-sc.w * 0.24 * push, pullY);
      drawImageCover(images.after, sc.x, sc.y, sc.w, sc.h);
      if (push > 0) {
        ctx.fillStyle = 'rgba(10,12,10,' + (0.35 * push) + ')';
        ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
      }
      ctx.restore();

      // detail
      if (push > 0.001) {
        ctx.save();
        ctx.translate(sc.w * (1 - push), 0);
        drawImageCover(images.detail, sc.x, sc.y, sc.w, sc.h);
        ctx.restore();
      }

      // pull indicator
      if (pulling) {
        var iy = sc.y + 24 + pullY;
        ctx.save();
        ctx.globalAlpha = 0.9;
        fillRound(sc.x + sc.w / 2 - 90, iy - 14, 180, 30, 999, 'rgba(255,253,248,.92)');
        text(pullP > 0.8 ? '释放刷新' : '下拉刷新', sc.x + sc.w / 2, iy - 6, {
          size: 16, weight: 600, color: C.moss, align: 'center'
        });
        ctx.restore();
      }
    });
    phoneGloss(m);

    // gesture finger
    if (t > 18.05 && t < 18.7) {
      var p = easeOutCubic(seg(t, 18.05, 18.65));
      fingerTrail(790, 900, 430, 900, p, 0.22);
      finger(lerp(790, 430, p), 900, 1, 0.9);
    } else if (t > 19.25 && t < 19.9) {
      var q = easeOutCubic(seg(t, 19.25, 19.85));
      fingerTrail(280, 900, 700, 900, q, 0.22);
      finger(lerp(280, 700, q), 900, 1, 0.9);
    } else if (t > 20.25 && t < 21.1) {
      var r = easeOutCubic(seg(t, 20.25, 21.0));
      fingerTrail(540, 700, 540, 812, r, 0.22);
      finger(540, lerp(700, 812, r), 1, 0.9);
    }

    // updated badge
    var updated = seg(t, 21.0, 21.4);
    if (updated > 0) {
      var pulse = 1 + Math.sin((t - 21) * 4.2) * 0.045;
      ctx.save();
      ctx.globalAlpha = updated;
      ctx.translate(855, 1587);
      ctx.scale(pulse, pulse);
      ctx.translate(-855, -1587);
      fillRound(760, 1560, 190, 54, 999, C.moss);
      text('✓ 已更新', 790, 1570, { size: 20, weight: 600, color: C.cream });
      ctx.restore();
    }

    // stage labels
    var stages = [
      { name: 'PUSH', at: 18.0, x: 72 },
      { name: 'SWIPE BACK', at: 19.2, x: 390 },
      { name: 'PULL', at: 20.2, x: 750 }
    ];
    for (var i = 0; i < stages.length; i += 1) {
      var st = stages[i];
      var active = (i === 0 && t < 19.1) || (i === 1 && t >= 19.1 && t < 20.1) || (i === 2 && t >= 20.1);
      text(st.name, st.x, 1740, {
        size: 20, family: F.mono, letter: 3,
        color: active ? C.moss2 : 'rgba(244,238,228,.28)',
        alpha: seg(t, st.at, st.at + 0.3)
      });
      if (active) fillRound(st.x, 1780, 96, 4, 2, C.moss2);
    }
    text('44px targets · focus return · reduced-motion', 72, 1830, {
      size: 22, family: F.mono, color: 'rgba(244,238,228,.42)',
      alpha: seg(t, 21.0, 21.4)
    });
  }

  /* ---------------------------------------------------------------------
     06 · DESIGN CORE
     --------------------------------------------------------------------- */
  var ARCHETYPES = [
    { name: 'EDITORIAL', bg: '#F7F3EA', ink: '#1A1510', accent: '#B4552F', second: '#2F5D50', sub: '奶油 / 衬线 / 陶土', dark: false },
    { name: 'GALLERY', bg: '#FAF9F7', ink: '#141414', accent: '#C8401F', second: '#1F4D3A', sub: '白墙 / 粗体 / 留白', dark: false },
    { name: 'DEEP SPACE', bg: '#0B0D10', ink: '#E9ECF1', accent: '#8FB8FF', second: '#6EE7C8', sub: '深空 / 玻璃 / 荧光', dark: true },
    { name: 'OLD MONEY', bg: '#F4F1E8', ink: '#17211C', accent: '#2F4A3D', second: '#B99A5F', sub: '象牙 / 墨绿 / 金', dark: false }
  ];
  function sceneDesign(t) {
    bgCream(t);
    sceneHead('06', 'DESIGN CORE', false);

    text('不是一套皮肤', 72, 188, {
      size: 86, weight: 500, family: F.serif, color: C.ink,
      alpha: easeOutCubic(seg(t, 22.52, 22.95))
    });
    text('是一套设计系统', 72, 292, {
      size: 86, weight: 500, family: F.serif, color: C.moss,
      alpha: easeOutCubic(seg(t, 22.65, 23.1))
    });

    for (var i = 0; i < ARCHETYPES.length; i += 1) {
      var a = ARCHETYPES[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = 70 + col * 480;
      var cy = 400 + row * 430;
      var cw = 440;
      var ch = 390;
      var p = easeOutCubic(seg(t, 22.7 + i * 0.12, 23.25 + i * 0.12));
      if (p <= 0) continue;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * 30 + Math.sin(t * 0.7 + i) * 2);
      ctx.save();
      ctx.shadowColor = 'rgba(26,23,18,.12)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 16;
      fillRound(cx, cy, cw, ch, 24, a.bg);
      ctx.restore();
      fillRound(cx, cy, cw, ch, 24, a.bg);
      strokeRound(cx, cy, cw, ch, 24, a.dark ? 'rgba(255,255,255,.12)' : 'rgba(26,23,18,.12)', 1);
      text(a.name, cx + 26, cy + 24, {
        size: 22, weight: 700, family: F.mono, color: a.ink, letter: 3
      });
      text(a.sub, cx + 26, cy + 58, {
        size: 20, color: a.dark ? 'rgba(233,236,241,.62)' : 'rgba(26,21,16,.55)'
      });
      // swatches
      var sw = [a.accent, a.second, a.ink];
      for (var s = 0; s < sw.length; s += 1) {
        fillRound(cx + 26 + s * 74, cy + 100, 62, 62, 12, sw[s]);
      }
      text('Aa', cx + 26, cy + 206, {
        size: 92, weight: 500, family: a.name === 'GALLERY' ? F.sans : F.serif, color: a.ink
      });
      text('字体 / 色彩 / 间距', cx + 26, cy + 320, {
        size: 20, color: a.dark ? 'rgba(233,236,241,.55)' : 'rgba(26,21,16,.55)'
      });
      ctx.restore();
    }

    var stripP = easeOutCubic(seg(t, 23.6, 24.2));
    if (stripP > 0) {
      var directions = [
        { name: 'WARM', bg: '#F7F3EA', a: '#B4552F', b: '#2F5D50', ink: '#1A1510' },
        { name: 'INK', bg: '#F1EDE3', a: '#1B1813', b: '#B4552F', ink: '#1B1813' },
        { name: 'SWISS', bg: '#FAF9F7', a: '#C8401F', b: '#1F4D3A', ink: '#141414' },
        { name: 'BRUTAL', bg: '#F2F0EB', a: '#141414', b: '#E8FF59', ink: '#141414' },
        { name: 'TERMINAL', bg: '#0B0D10', a: '#8FB8FF', b: '#6EE7C8', ink: '#E9ECF1' },
        { name: 'AURORA', bg: '#0B0D10', a: '#A78BFA', b: '#6EE7C8', ink: '#E9ECF1' },
        { name: 'HERITAGE', bg: '#F4F1E8', a: '#2F4A3D', b: '#B99A5F', ink: '#17211C' },
        { name: 'LUXE', bg: '#F4F1E8', a: '#B99A5F', b: '#2F4A3D', ink: '#17211C' },
        { name: 'SOFT', bg: '#F7F1EC', a: '#C98B7A', b: '#6F8F78', ink: '#3A2F2A' }
      ];
      ctx.save();
      ctx.globalAlpha = stripP;
      text('9 套方向样张', 72, 1256, { size: 28, weight: 600, color: C.ink, family: F.serif });
      text('6 候选 → 3 个真实方向 · 先选方向再动手', 72, 1294, {
        size: 18, family: F.mono, color: C.muted
      });
      var tw = 94;
      var gap = 9;
      var ty = 1332;
      var th = 188;
      for (var d = 0; d < directions.length; d += 1) {
        var dir = directions[d];
        var tx = 70 + d * (tw + gap);
        fillRound(tx, ty, tw, th, 14, dir.bg);
        ctx.save();
        roundPath(tx, ty, tw, th, 14);
        ctx.clip();
        ctx.fillStyle = dir.a;
        ctx.fillRect(tx, ty, tw, 58);
        ctx.fillStyle = dir.b;
        ctx.fillRect(tx, ty + 48, tw, 16);
        ctx.restore();
        strokeRound(tx, ty, tw, th, 14, dir.ink === '#E9ECF1' ? 'rgba(255,255,255,.16)' : 'rgba(26,23,18,.12)', 1);
        text('Aa', tx + 12, ty + 78, {
          size: 34, weight: 500, family: F.serif, color: dir.ink
        });
        text(dir.name, tx + 12, ty + 146, {
          size: 10, weight: 700, family: F.mono, color: dir.ink, letter: 1
        });
        text('0' + (d + 1), tx + tw - 24, ty + 150, {
          size: 9, family: F.mono, color: dir.ink === '#E9ECF1' ? 'rgba(233,236,241,.45)' : 'rgba(26,23,18,.35)'
        });
      }
      ctx.restore();
    }

    text('4 气质 · 3 密度 · 8 态', 72, 1570, {
      size: 28, color: C.muted, alpha: seg(t, 23.8, 24.2)
    });
    chip('type scale 1.25 · tokens.css', 72, 1628, {
      size: 20, bg: 'rgba(47,93,80,.08)', fg: C.moss, border: 'rgba(47,93,80,.16)',
      alpha: seg(t, 24.0, 24.4)
    });
  }

  /* ---------------------------------------------------------------------
     07 · DELIVERY
     --------------------------------------------------------------------- */
  function sceneDeliver(t) {
    bgDark(t);
    sceneHead('07', 'DELIVERY', true);

    var cardsAlpha = 1 - easeOutCubic(seg(t, 27.9, 28.35));
    text('从体检到可交付', 72, 188, {
      size: 86, weight: 500, family: F.serif, color: C.white,
      alpha: easeOutCubic(seg(t, 26.52, 26.95)) * (1 - seg(t, 27.9, 28.3))
    });
    chip('CHECK PASS · 81', 790, 214, {
      size: 18, bg: 'rgba(127,179,157,.12)', fg: C.moss2, border: 'rgba(127,179,157,.2)',
      alpha: seg(t, 27.1, 27.5) * cardsAlpha
    });

    var cases = [
      { img: images.northwind, name: 'Northwind', stat: '36 → 0', tone: C.moss2 },
      { img: images.morrow, name: 'Morrow Coffee', stat: '23 → 0', tone: C.terra2 },
      { img: images.after, name: 'Moss Mobile', stat: '42 → 0', tone: C.gold }
    ];
    for (var i = 0; i < cases.length; i += 1) {
      var c = cases[i];
      var p = easeOutCubic(seg(t, 26.7 + i * 0.12, 27.25 + i * 0.12));
      if (p <= 0) continue;
      var cx = 72 + i * 314;
      var cy = 360;
      var cw = 280;
      var ch = 440;
      ctx.save();
      ctx.globalAlpha = p * cardsAlpha;
      ctx.translate(0, (1 - p) * 40 + Math.sin(t * 0.9 + i) * 2);
      fillRound(cx, cy, cw, ch, 22, C.dark2);
      strokeRound(cx, cy, cw, ch, 22, 'rgba(244,238,228,.1)', 1);
      roundPath(cx + 14, cy + 14, cw - 28, 250, 14);
      ctx.clip();
      drawImageCover(c.img, cx + 14, cy + 14, cw - 28, 250);
      ctx.restore();
      // re-clip label area
      ctx.save();
      ctx.globalAlpha = p * cardsAlpha;
      text(c.name, cx + 20, cy + 292, { size: 24, weight: 600, color: C.white });
      text(c.stat, cx + 20, cy + 334, { size: 42, weight: 500, family: F.serif, color: c.tone });
      text('AUDIT', cx + 20, cy + 392, { size: 16, family: F.mono, color: 'rgba(244,238,228,.42)', letter: 2 });
      ctx.restore();
    }

    var chips = ['CHECK PASS', 'SMOKE 81', 'AUDIT 0', 'PDF / PNG'];
    var cx2 = 72;
    for (var j = 0; j < chips.length; j += 1) {
      var cw2 = chip(chips[j], cx2, 870, {
        size: 20, bg: 'rgba(255,255,255,.05)', fg: j === 2 ? C.moss2 : C.white,
        border: 'rgba(255,255,255,.1)', padX: 20, padY: 12,
        alpha: seg(t, 27.3 + j * 0.1, 27.7 + j * 0.1) * cardsAlpha
      });
      cx2 += cw2 + 12;
    }

    // end card
    var endP = easeOutCubic(seg(t, 28.05, 28.55));
    if (endP > 0) {
      ctx.save();
      ctx.globalAlpha = endP;
      line(72, 640, 1008, 640, 'rgba(244,238,228,.14)', 1);
      text('ui-interaction-skill', 72, 704, {
        size: 82, weight: 500, family: F.serif, color: C.white
      });
      text('设计方向 · 动效库 · 代码体检 · 可交付改版', 72, 830, {
        size: 30, color: 'rgba(244,238,228,.68)'
      });
      fillRound(72, 906, 520 * endP * (0.98 + 0.02 * Math.sin(t * 2)), 8, 4, C.moss2);
      text('github.com/herosann123/ui-interaction-skill', 72, 970, {
        size: 28, family: F.mono, color: C.moss2
      });
      text('30s · 1080×1920 · 30fps', 72, 1050, {
        size: 20, family: F.mono, color: 'rgba(244,238,228,.42)'
      });
      var cta = chip('在 GitHub 打开 ↗', 72, 1140, {
        size: 22, bg: 'rgba(127,179,157,.14)', fg: C.moss2, border: 'rgba(127,179,157,.24)',
        padX: 24, padY: 14
      });
      text('MIT · 2026', 72, 1260, {
        size: 18, family: F.mono, color: 'rgba(244,238,228,.32)'
      });
      // small echo of the hook
      text('不是不好看，是不会动。', 72, 1500, {
        size: 40, weight: 500, family: F.serif, color: 'rgba(244,238,228,.55)'
      });
      ctx.restore();
    }

    // final fade
    var fade = seg(t, 29.55, 30);
    if (fade > 0) {
      ctx.fillStyle = 'rgba(20,18,16,' + (fade * 0.55) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------------------------------------------------------------------
     frame
     --------------------------------------------------------------------- */
  function drawFrame(t) {
    t = clamp(t, 0, DURATION);
    ctx.clearRect(0, 0, W, H);
    if (t < 3) sceneHook(t);
    else if (t < 7.5) sceneAudit(t);
    else if (t < 12.5) sceneCompare(t);
    else if (t < 17.5) sceneMotion(t);
    else if (t < 22.5) sceneFlow(t);
    else if (t < 26.5) sceneDesign(t);
    else sceneDeliver(t);
    grainAndVignette(t, t >= 3 && t < 7.5 ? true : t >= 17.5 && t < 22.5 ? true : t >= 26.5);
    flash(t);
  }

  window.__duration = DURATION;
  window.__renderAt = drawFrame;
  window.__ready = false;

  if (!mode) return;

  document.body.classList.add(mode);
  loadImages();

  if (mode === 'render') {
    // markReady() paints startT when all images have settled
  }
  // preview 由 markReady() 在图片加载完成后启动
})();
