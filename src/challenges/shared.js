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

  // 64-Bit Ingenieur-Werkbank-Hintergrund mit Blueprint-Raster & Messwert-Karte
  function drawBackdrop(ctx, w, h, panelX) {
    ctx.save();
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070C17');
    bg.addColorStop(0.55, '#0D172B');
    bg.addColorStop(1, '#08101E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Feines 64-Bit CAD-Raster
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = 16; gx < w; gx += 16) {
      ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h);
    }
    for (var gy = 16; gy < h; gy += 16) {
      ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5);
    }
    ctx.stroke();

    // Dezenter Arbeitsleuchten-Schein oben
    var glow = ctx.createRadialGradient(w * 0.34, 10, 10, w * 0.34, 10, 220);
    glow.addColorStop(0, 'rgba(46, 196, 182, 0.11)');
    glow.addColorStop(1, 'rgba(46, 196, 182, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Gerahmte 64-Bit Kennwert-Tafel rechts
    if (panelX && panelX < w - 30) {
      var px = panelX - 10;
      var py = 12;
      var pw = w - px - 4;
      var ph = h - 24;
      ctx.fillStyle = 'rgba(9, 15, 27, 0.84)';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(px + 1, py + 1, pw - 2, 2);
      ctx.strokeStyle = '#2D405E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
      // Goldene Eckmarkierungen
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px, py, 8, 2);
      ctx.fillRect(px, py, 2, 8);
    }
    ctx.restore();
  }

  // Deterministische 64-Bit Betontextur mit 2.5D-Schatten, Zuschlagskörnung & Bevel-Kante
  function drawConcreteBlock(ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();

    // 2.5D Schlagschatten hinter dem Betonbauteil
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(x + 5, y + 6, w, h);

    // Mehrstufiger 64-Bit Beton-Verlauf
    var base = opts.fill || '#233146';
    var grad = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
    grad.addColorStop(0, opts.fill ? base : '#2C3D57');
    grad.addColorStop(0.55, base);
    grad.addColorStop(1, '#151F30');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // 2.5D Ober- & Linkskante (Licht) + Unter- & Rechtskante (Schatten)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.fillRect(x + 1, y + 1, w - 2, 3);
    ctx.fillRect(x + 1, y + 1, 2.5, h - 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
    ctx.fillRect(x + w - 3.5, y + 1, 2.5, h - 2);

    // Realistische 64-Bit Zuschlagskörner (Quarz hell, Basalt dunkel, Luftporen)
    var step = opts.grainStep || 13;
    for (var gy = y + 5; gy < y + h - 5; gy += step) {
      for (var gx = x + 5; gx < x + w - 5; gx += step) {
        var hash = ((gx * 37 + gy * 17) & 63);
        var ox = (hash % 7) - 3;
        var oy = ((hash >> 2) % 5) - 2;
        var px = Math.round(gx + ox);
        var py = Math.round(gy + oy);
        if (hash % 5 === 0) {
          // Größeres Kieskorn mit Lichtkante
          ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
          ctx.fillRect(px, py, 3, 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
          ctx.fillRect(px, py, 2, 1);
        } else if (hash % 3 === 0) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
          ctx.fillRect(px, py, 2, 2);
        } else {
          ctx.fillStyle = 'rgba(9, 14, 23, 0.36)';
          ctx.fillRect(px, py, 2, 2);
        }
      }
    }

    // Feine Schalungsfugen-Struktur
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (var sx = x + 48; sx < x + w - 24; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx + 0.5, y + 2);
      ctx.lineTo(sx + 0.5, y + h - 2);
      ctx.stroke();
    }

    ctx.strokeStyle = opts.border || '#7B93B2';
    ctx.lineWidth = opts.lineWidth || 2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  // Plastisch schattierter, gerippter 64-Bit B500B-Bewehrungsstab
  function drawRibbedBar(ctx, x1, y1, x2, y2, opts) {
    opts = opts || {};
    var color = opts.color || '#38BDF8';
    var hi = opts.highlight || '#E0F2FE';
    var rib = opts.ribColor || '#090E17';
    var thickness = opts.thickness || 7;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;
    var angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    // Tiefer 2.5D-Schlagschatten im Beton
    ctx.fillStyle = 'rgba(5, 8, 15, 0.65)';
    ctx.fillRect(1, -thickness / 2 + 1.5, len, thickness + 2);
    // Äußere Kontur
    ctx.fillStyle = '#070B13';
    ctx.fillRect(-1, -thickness / 2 - 1, len + 2, thickness + 2);
    // Zylindrischer Metall-Verlauf (64-Bit Glanz)
    var barGrad = ctx.createLinearGradient(0, -thickness / 2, 0, thickness / 2);
    barGrad.addColorStop(0, hi);
    barGrad.addColorStop(0.28, color);
    barGrad.addColorStop(0.78, color);
    barGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, -thickness / 2, len, thickness);
    // Specular Kern-Reflex
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(0, -thickness / 2 + 1, len, Math.max(1.2, thickness * 0.2));

    // Schrägrippen (typische B500B Sichelrippen)
    for (var rx = 5; rx < len - 4; rx += 7) {
      ctx.strokeStyle = rib;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx - 1, -thickness / 2);
      ctx.lineTo(rx + 2, thickness / 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx - 2, -thickness / 2 + 1);
      ctx.lineTo(rx, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Maßlinie mit Endpfeilen und kontrastreicher Beschriftung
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
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x1 - px * 6, y1 - py * 6);
    ctx.lineTo(x1 + px * 6, y1 + py * 6);
    ctx.moveTo(x2 - px * 6, y2 - py * 6);
    ctx.lineTo(x2 + px * 6, y2 + py * 6);
    ctx.stroke();

    var ah = 6.5;
    var aw = 3.2;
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

  // Animierter 64-Bit Betonriss + abplatzende Betonsplitter mit Tiefen-Halo
  function drawCrackEffect(ctx, pts, tick, opts) {
    opts = opts || {};
    if (!pts || pts.length < 2) return;
    var progress = prefersReducedMotion() ? 1 : Math.min(1, (tick || 1) / 14);
    ctx.save();

    function traceCrackPath() {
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
    }

    // Roter Spannungs-Glow um den Riss
    traceCrackPath();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.lineWidth = (opts.width || 3) + 6;
    ctx.stroke();

    // Tiefe schwarze Rissflanke
    traceCrackPath();
    ctx.strokeStyle = '#070B13';
    ctx.lineWidth = (opts.width || 3) + 2;
    ctx.stroke();

    // Leuchtender Risskern
    traceCrackPath();
    ctx.strokeStyle = opts.color || '#EF4444';
    ctx.lineWidth = opts.width || 2.4;
    ctx.stroke();

    // 64-Bit Beton-Abplatzungs-Splitter mit Fallparabel
    if (!prefersReducedMotion()) {
      var anchor = pts[Math.floor(pts.length / 2)];
      for (var s = 0; s < 10; s++) {
        var age = ((tick + s * 5) % 30);
        var sx = anchor[0] + Math.cos(s * 1.15) * (4 + age * 0.85);
        var sy = anchor[1] + age * 0.5 + (age * age) * 0.03 + (s % 2) * 3;
        ctx.globalAlpha = Math.max(0, 1 - age / 30);
        ctx.fillStyle = s % 3 === 0 ? '#CBD5E1' : (s % 2 === 0 ? '#64748B' : '#FCA5A5');
        var sz = s % 3 === 0 ? 4 : 3;
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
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
      drawBackdrop: drawBackdrop,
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
    drawBackdrop: drawBackdrop,
    drawConcreteBlock: drawConcreteBlock,
    drawRibbedBar: drawRibbedBar,
    drawDimLine: drawDimLine,
    drawCrackEffect: drawCrackEffect
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
