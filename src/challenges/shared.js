(function (root) {
  'use strict';

  var registry = {};

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function prefersReducedMotion() {
    try {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  // Deterministische 32-Bit Betontextur mit Zuschlagskörnung & Bevel-Kante
  function drawConcreteBlock(ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    ctx.fillStyle = opts.fill || '#1E293B';
    ctx.fillRect(x, y, w, h);

    // Subtile Ober-/Unterkante (32-Bit Shading)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x, y + h - 3, w, 3);

    // Zuschlagskörner (deterministisch, kein Flackern)
    var step = opts.grainStep || 16;
    for (var gy = y + 6; gy < y + h - 6; gy += step) {
      for (var gx = x + 6; gx < x + w - 6; gx += step) {
        var hash = ((gx * 37 + gy * 17) & 31);
        var ox = (hash % 7) - 3;
        var oy = ((hash >> 2) % 5) - 2;
        ctx.fillStyle = (hash % 3 === 0) ? 'rgba(148, 163, 184, 0.17)' : 'rgba(15, 23, 42, 0.34)';
        ctx.fillRect(Math.round(gx + ox), Math.round(gy + oy), hash % 4 === 0 ? 3 : 2, 2);
      }
    }

    ctx.strokeStyle = opts.border || '#64748B';
    ctx.lineWidth = opts.lineWidth || 2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  // Gerippter B500B-Bewehrungsstab (horizontal oder vertikal)
  function drawRibbedBar(ctx, x1, y1, x2, y2, opts) {
    opts = opts || {};
    var color = opts.color || '#38BDF8';
    var hi = opts.highlight || '#BAE6FD';
    var rib = opts.ribColor || '#0F172A';
    var thickness = opts.thickness || 7;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;
    var angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    // Schattenkontur
    ctx.fillStyle = '#090E17';
    ctx.fillRect(0, -thickness / 2 - 1, len, thickness + 2);
    // Hauptkörper
    ctx.fillStyle = color;
    ctx.fillRect(0, -thickness / 2, len, thickness);
    // Metallischer Lichtstreifen
    ctx.fillStyle = hi;
    ctx.fillRect(0, -thickness / 2 + 1, len, Math.max(1.5, thickness * 0.25));

    // Schrägrippen (B500B)
    ctx.fillStyle = rib;
    for (var rx = 5; rx < len - 3; rx += 8) {
      ctx.fillRect(rx, -thickness / 2, 2, thickness);
    }
    ctx.restore();
  }

  // Maßlinie mit Endpfeilen und Beschriftung
  function drawDimLine(ctx, x1, y1, x2, y2, label, opts) {
    opts = opts || {};
    var color = opts.color || '#FACC15';
    var MR = root.MATH_RENDER;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 4) return;
    var ux = dx / len;
    var uy = dy / len;
    var px = -uy;
    var py = ux;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    // Begrenzungsstriche
    ctx.moveTo(x1 - px * 5, y1 - py * 5);
    ctx.lineTo(x1 + px * 5, y1 + py * 5);
    ctx.moveTo(x2 - px * 5, y2 - py * 5);
    ctx.lineTo(x2 + px * 5, y2 + py * 5);
    ctx.stroke();

    // Pfeilspitzen
    var ah = 6;
    var aw = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + ux * ah + px * aw, y1 + uy * ah + py * aw);
    ctx.lineTo(x1 + ux * ah - px * aw, y1 + uy * ah - py * aw);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * ah + px * aw, y2 - uy * ah + py * aw);
    ctx.lineTo(x2 - ux * ah - px * aw, y2 - uy * ah - py * aw);
    ctx.closePath();
    ctx.fill();

    if (label) {
      var mx = (x1 + x2) / 2 + (opts.labelDx || 0);
      var my = (y1 + y2) / 2 + (opts.labelDy || -7);
      var fontStr = opts.font || 'bold 11px Consolas, monospace';
      ctx.font = fontStr;
      ctx.textAlign = opts.align || 'center';
      if (MR && MR.drawMathCanvas) {
        MR.drawMathCanvas(ctx, label, mx, my, { font: fontStr, align: ctx.textAlign });
      } else {
        ctx.fillText(label, mx, my);
      }
    }
    ctx.restore();
  }

  // Animierter Betonriss + abplatzende Betonsplitter
  function drawCrackEffect(ctx, pts, tick, opts) {
    opts = opts || {};
    if (!pts || pts.length < 2) return;
    var progress = prefersReducedMotion() ? 1 : Math.min(1, (tick || 1) / 14);
    ctx.save();
    ctx.strokeStyle = '#090E17';
    ctx.lineWidth = (opts.width || 3) + 2;
    ctx.beginPath();
    var segs = pts.length - 1;
    var totalReach = progress * segs;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 0; i < segs; i++) {
      var frac = Math.max(0, Math.min(1, totalReach - i));
      if (frac <= 0) break;
      var nx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * frac;
      var ny = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * frac;
      ctx.lineTo(nx, ny);
    }
    ctx.stroke();

    ctx.strokeStyle = opts.color || '#EF4444';
    ctx.lineWidth = opts.width || 2.5;
    ctx.stroke();

    // Beton-Abplatzungs-Splitter
    if (!prefersReducedMotion()) {
      var anchor = pts[Math.floor(pts.length / 2)];
      for (var s = 0; s < 6; s++) {
        var age = ((tick + s * 7) % 28);
        var sx = anchor[0] + Math.cos(s * 1.4) * (4 + age * 0.7);
        var sy = anchor[1] + age * 0.8 + (s % 2) * 3;
        ctx.globalAlpha = Math.max(0, 1 - age / 28);
        ctx.fillStyle = s % 2 === 0 ? '#94A3B8' : '#FCA5A5';
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
    }
    ctx.restore();
  }

  function register(type, factory) {
    registry[type] = factory;
  }

  function mountInteractiveChallenge(container, challengeType, scenario, opts) {
    opts = opts || {};
    var EC2 = root.EC2_ENGINE;
    var MR = root.MATH_RENDER;
    var destroyed = false;
    var damageMode = false;
    var damageStartMs = 0;
    var damageTick = 0;
    var rafId = null;

    function rt(str) {
      return MR ? MR.renderRichText(str) : String(str || '');
    }

    function drawMath(ctx, txt, x, y, fontStr) {
      if (MR && MR.drawMathCanvas) {
        MR.drawMathCanvas(ctx, txt, x, y, { font: fontStr || ctx.font, align: ctx.textAlign });
      } else {
        ctx.fillText(txt, x, y);
      }
    }

    container.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'challenge-interactive-wrap';

    var canvas = document.createElement('canvas');
    canvas.width = 580;
    canvas.height = 250;
    canvas.className = 'challenge-canvas';
    wrap.appendChild(canvas);

    var controls = document.createElement('div');
    controls.className = 'challenge-controls';
    wrap.appendChild(controls);

    var hintBox = document.createElement('div');
    hintBox.className = 'challenge-hint-box hidden';
    wrap.appendChild(hintBox);

    var btnRow = document.createElement('div');
    btnRow.className = 'challenge-btn-row';
    wrap.appendChild(btnRow);

    container.appendChild(wrap);

    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    function showHint(text) {
      hintBox.innerHTML = '💡 Hinweis: ' + rt(text);
      hintBox.classList.remove('hidden');
    }

    function triggerDamage() {
      damageMode = true;
      damageStartMs = Date.now();
      damageTick = 0;
    }

    if (opts.spickzettelActive) {
      showHint(scenario.hint);
    }

    var helperApi = {
      EC2: EC2,
      rt: rt,
      drawMath: drawMath,
      round1: round1,
      round2: round2,
      canvas: canvas,
      ctx: ctx,
      controls: controls,
      opts: opts,
      isDamage: function () { return damageMode; },
      getDamageTick: function () { return damageTick; },
      triggerDamage: triggerDamage,
      drawConcreteBlock: drawConcreteBlock,
      drawRibbedBar: drawRibbedBar,
      drawDimLine: drawDimLine,
      drawCrackEffect: drawCrackEffect
    };

    var factory = registry[challengeType] || registry.sonderstoss_pruefstand;
    var impl = factory ? factory(scenario, helperApi) : {
      drawFrame: function () {},
      evaluate: function () { return { ok: false, feedback: 'Challenge nicht gefunden.' }; }
    };

    function loop() {
      if (destroyed) return;
      if (damageMode) damageTick++;
      ctx.save();
      // 250 ms Screen-Shake bei Schadensauslösung (deaktiviert bei prefers-reduced-motion)
      if (damageMode && damageStartMs && !prefersReducedMotion()) {
        var dt = Date.now() - damageStartMs;
        if (dt < 250) {
          var amp = (1 - dt / 250) * 4.5;
          var ox = Math.round((Math.random() - 0.5) * 2 * amp);
          var oy = Math.round((Math.random() - 0.5) * 2 * amp);
          ctx.translate(ox, oy);
        }
      }
      impl.drawFrame(damageTick);
      ctx.restore();
      rafId = root.requestAnimationFrame ? root.requestAnimationFrame(loop) : null;
    }
    loop();

    if (opts.learningMode && !opts.spickzettelActive) {
      var hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'btn btn-secondary btn-sm';
      hintBtn.textContent = '💡 Skript-Tipp zeigen';
      hintBtn.addEventListener('click', function () {
        showHint(scenario.hint);
      });
      btnRow.appendChild(hintBtn);
    }

    var submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.id = 'btn-challenge-submit';
    submitBtn.className = 'btn btn-primary';
    submitBtn.textContent = '✓ Bauausführung prüfen';
    submitBtn.addEventListener('click', function () {
      var res = impl.evaluate();
      if (res.incomplete) {
        showHint(res.feedback);
        return;
      }
      if (!res.ok) triggerDamage();
      if (opts.onResult) opts.onResult(res);
    });
    btnRow.appendChild(submitBtn);

    return {
      destroy: function () {
        destroyed = true;
        if (rafId && root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
      },
      revealHint: function () {
        showHint(scenario.hint);
      }
    };
  }

  root.CHALLENGES = {
    register: register,
    mountInteractiveChallenge: mountInteractiveChallenge,
    drawConcreteBlock: drawConcreteBlock,
    drawRibbedBar: drawRibbedBar,
    drawDimLine: drawDimLine,
    drawCrackEffect: drawCrackEffect
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
