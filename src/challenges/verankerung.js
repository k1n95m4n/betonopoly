(function (root) {
  'use strict';

  root.CHALLENGES.register('verankerungs_schmiede', function (scenario, api) {
    var EC2 = api.EC2;
    var rt = api.rt;
    var ctx = api.ctx;
    var canvas = api.canvas;
    var controls = api.controls;
    var drawMath = api.drawMath;

    var targetRes = EC2.calcLbd({
      dia: scenario.dia,
      fck: scenario.fck,
      isGoodBond: scenario.isGoodBond,
      isTension: scenario.isTension,
      form: scenario.requiredForm,
      cdMm: scenario.cdMm,
      bendDiaFactor: scenario.bendDiaFactor,
      isDirectSupport: scenario.isDirectSupport,
      asRatio: scenario.asRatio
    });

    var maxLen = scenario.maxLenMm || 1150;

    // Neutrale Startwerte (nicht die Lösung!)
    var state = {
      form: 'straight',
      directSupport: false,
      lengthMm: 450
    };

    controls.innerHTML =
      '<div class="ctrl-group">' +
        '<label>1. Verankerungsform wählen (' + (scenario.isTension ? 'ZUGSTAB' : 'DRUCKSTAB') + ', ' + rt('$\\varnothing\\,' + scenario.dia + '$') + '):</label>' +
        '<div class="seg-btns">' +
          '<button type="button" class="seg-btn active" data-form="straight">' + rt('Gerade ($\\alpha_1 = 1{,}0$)') + '</button>' +
          '<button type="button" class="seg-btn" data-form="hook90">Winkelhaken 90°</button>' +
          '<button type="button" class="seg-btn" data-form="hook150">Haken 150°</button>' +
          '<button type="button" class="seg-btn" data-form="loop">Schlaufe</button>' +
        '</div>' +
      '</div>' +
      '<div class="ctrl-group row-split">' +
        '<label class="chk-lbl"><input type="checkbox" id="ch-direct-sup" /> ' + rt('Direkte Auflagerung ($\\alpha_5 = \\frac{2}{3}$) ansetzen') + '</label>' +
        '<label>2. Länge ' + rt('$l_{bd}$') + ': <strong id="ch-lbd-val" class="mono">450 mm</strong></label>' +
      '</div>' +
      '<div class="ctrl-group">' +
        '<input type="range" id="ch-lbd-range" min="120" max="' + maxLen + '" step="5" value="450" />' +
      '</div>';

    var fBtns = controls.querySelectorAll('[data-form]');
    for (var j = 0; j < fBtns.length; j++) {
      fBtns[j].addEventListener('click', function () {
        state.form = this.getAttribute('data-form');
        for (var k = 0; k < fBtns.length; k++) {
          fBtns[k].classList.toggle('active', fBtns[k].getAttribute('data-form') === state.form);
        }
      });
    }
    controls.querySelector('#ch-direct-sup').addEventListener('change', function () {
      state.directSupport = this.checked;
    });
    var lbdRange = controls.querySelector('#ch-lbd-range');
    var lbdLbl = controls.querySelector('#ch-lbd-val');
    lbdRange.addEventListener('input', function () {
      state.lengthMm = parseInt(this.value, 10);
      lbdLbl.textContent = state.lengthMm + ' mm';
    });

    function drawFrame(tick) {
      var w = canvas.width;
      var h = canvas.height;
      var damageMode = api.isDamage();
      api.drawBackdrop(ctx, w, h, 434);

      // Texturierter Betonbalken + Auflagerstütze
      api.drawConcreteBlock(ctx, 36, 44, 382, 122);
      api.drawConcreteBlock(ctx, 296, 166, 122, 62, { fill: '#28364A' });

      // Auflager-Vorderkante (rechnerischer Verankerungsbeginn)
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(296, 36);
      ctx.lineTo(296, 192);
      ctx.stroke();
      ctx.setLineDash([]);

      // Querdruck-Pfeile bei direkter Auflagerung
      if (state.directSupport) {
        ctx.fillStyle = '#34D399';
        for (var ax = 314; ax <= 394; ax += 26) {
          ctx.fillRect(ax - 2, 174, 4, 20);
          ctx.beginPath();
          ctx.moveTo(ax, 168);
          ctx.lineTo(ax - 5, 176);
          ctx.lineTo(ax + 5, 176);
          ctx.closePath();
          ctx.fill();
        }
      }

      var barY = 142;
      var pxLen = Math.round((state.lengthMm / maxLen) * 184);
      var startX = 46;
      var anchorStart = 228;
      var endX = Math.min(406, anchorStart + pxLen);

      var barCol = damageMode ? '#EF4444' : (scenario.isTension ? '#38BDF8' : '#F59E0B');
      var barHi = damageMode ? '#FCA5A5' : (scenario.isTension ? '#BAE6FD' : '#FEF3C7');
      api.drawRibbedBar(ctx, startX, barY, endX, barY, { color: barCol, highlight: barHi, thickness: 7 });

      if (state.form === 'hook90') {
        api.drawRibbedBar(ctx, endX, barY, endX, barY - 48, { color: barCol, highlight: barHi, thickness: 7 });
      } else if (state.form === 'hook150') {
        api.drawRibbedBar(ctx, endX, barY, endX, barY - 38, { color: barCol, highlight: barHi, thickness: 7 });
        api.drawRibbedBar(ctx, endX, barY - 38, endX - 24, barY - 22, { color: barCol, highlight: barHi, thickness: 6 });
      } else if (state.form === 'loop') {
        api.drawRibbedBar(ctx, endX, barY, endX, barY - 52, { color: barCol, highlight: barHi, thickness: 7 });
        api.drawRibbedBar(ctx, endX, barY - 52, endX - 64, barY - 52, { color: barCol, highlight: barHi, thickness: 7 });
      }

      // Maßlinie l_bd
      api.drawDimLine(ctx, anchorStart, 28, endX, 28, 'l_bd = ' + state.lengthMm + ' mm', {
        color: '#FACC15', labelDy: -8
      });

      if (damageMode) {
        api.drawCrackEffect(ctx, [[endX - 18, barY - 46], [endX - 4, barY - 18], [endX + 10, barY + 12], [endX + 18, barY + 26]], tick);
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(!scenario.isTension && state.form !== 'straight' ? 'BETONDECKUNG ABGESPRENGT!' : 'VERANKERUNGSBRUCH!', 215, 224);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      var infoFont = 'bold 12px Consolas, monospace';
      ctx.font = infoFont;
      ctx.fillText('Beton: ' + scenario.concrete, 434, 48);
      ctx.fillText('Stab: Ø ' + scenario.dia + ' mm', 434, 68);
      ctx.fillText(scenario.isTension ? 'Beanspr.: ZUG' : 'Beanspr.: DRUCK', 434, 88);
      drawMath(ctx, 'c_d = ' + scenario.cdMm + ' mm', 434, 108, infoFont);
      ctx.fillText('Verbund: ' + (scenario.isGoodBond ? 'gut' : 'mäßig'), 434, 128);
      if (scenario.asRatio !== undefined && scenario.asRatio < 1) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText('Ausnutzung: ' + Math.round(scenario.asRatio * 100) + ' %', 434, 148);
      }
      ctx.fillStyle = '#FACC15';
      drawMath(ctx, 'l_bd = ' + state.lengthMm + ' mm', 434, 170, infoFont);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillText('≤108% Soll: +20k € Bonus', 434, 214, 140);
      if (api.opts.spickzettelActive) {
        ctx.fillStyle = '#34D399';
        ctx.font = infoFont;
        ctx.fillText('Ziel ≈ ' + Math.round(targetRes.lbd) + ' mm', 434, 192);
      }
    }

    function evaluate() {
      var userRes = EC2.calcLbd({
        dia: scenario.dia,
        fck: scenario.fck,
        isGoodBond: scenario.isGoodBond,
        isTension: scenario.isTension,
        form: state.form,
        cdMm: scenario.cdMm,
        bendDiaFactor: scenario.bendDiaFactor,
        isDirectSupport: state.directSupport,
        asRatio: scenario.asRatio
      });

      if (!userRes.valid) {
        api.triggerDamage();
        return { ok: false, feedback: userRes.reason };
      }
      if (scenario.requiredForm === 'loop' && state.form !== 'loop') {
        api.triggerDamage();
        return { ok: false, feedback: 'Hier ist die Schlaufenverankerung ($\\alpha_1 = 0{,}5$ bei $D \\ge 15\\,\\varnothing$, $c_d > 3\\,\\varnothing$) gefordert!' };
      }
      if (scenario.requiredForm === 'straight' && scenario.isTension && state.form !== 'straight') {
        api.triggerDamage();
        return { ok: false, feedback: 'Hier ist eine gerade Verankerung gefordert (wie am Versuchsbalken der Lernkarte)!' };
      }
      if (scenario.allowAnyBentTension && state.form === 'straight') {
        api.triggerDamage();
        return { ok: false, feedback: 'Gerade Verankerung passt hier nicht platzsparend – wähle Winkelhaken, Haken oder Schlaufe!' };
      }
      if (scenario.isDirectSupport && !state.directSupport) {
        api.triggerDamage();
        return { ok: false, feedback: 'Direkte Auflagerung vergessen! Bei direkter Lagerung darf $\\alpha_5 = \\frac{2}{3}$ angesetzt werden (Skript S. 166).' };
      }
      if (!scenario.isDirectSupport && state.directSupport) {
        api.triggerDamage();
        return { ok: false, feedback: 'Hier liegt KEINE direkte Auflagerung vor – $\\alpha_5 = \\frac{2}{3}$ wäre unsicher/unzulässig!' };
      }

      var isVertiefung = scenario.difficulty === 'vertiefung';
      var minAllowed = Math.max(targetRes.lbMin, targetRes.lbd * (isVertiefung ? 0.95 : 0.93));
      var maxAllowed = targetRes.lbd * (isVertiefung ? 1.18 : 1.28);
      if (state.lengthMm < minAllowed) {
        api.triggerDamage();
        if (scenario.isTension && (state.form === 'hook90' || state.form === 'hook150' || state.form === 'loop') && scenario.cdMm < 3 * scenario.dia) {
          return {
            ok: false,
            feedback: 'Zu kurz! Weil $c_d = ' + scenario.cdMm + '\\text{ mm} < 3\\,\\varnothing = ' + (3 * scenario.dia) + '\\text{ mm}$, entfällt die Haken-Abminderung ($\\alpha_1 = 1{,}0$ statt $0{,}7$)! Erforderlich: $l_{bd} = ' + Math.round(targetRes.lbd) + '\\text{ mm}$.'
          };
        }
        return {
          ok: false,
          feedback: 'Zu kurz! Mit $' + state.lengthMm + '\\text{ mm}$ versagt der Verbund. Erforderlich: $l_{bd} = ' + Math.round(targetRes.lbd) + '\\text{ mm}$ ($l_{b,\\min} = ' + Math.round(targetRes.lbMin) + '\\text{ mm}$).'
        };
      }
      if (state.lengthMm > maxAllowed) {
        return {
          ok: false,
          feedback: 'Statisch zwar sicher, aber stark unwirtschaftlich! Sollwert ist $l_{bd} \\approx ' + Math.round(targetRes.lbd) + '\\text{ mm}$ (deine Wahl: $' + state.lengthMm + '\\text{ mm}$).'
        };
      }
      var isEfficient = state.lengthMm <= targetRes.lbd * 1.08;
      return {
        ok: true,
        economyBonus: isEfficient ? 20000 : 0,
        feedback: 'Normgerecht & wirtschaftlich verankert! $l_{b,\\mathrm{rqd}} = ' + Math.round(targetRes.lbRqd) + '\\text{ mm} \\Rightarrow l_{bd} = ' + Math.round(targetRes.lbd) + '\\text{ mm}$ ($l_{b,\\min} = ' + Math.round(targetRes.lbMin) + '\\text{ mm}$).' +
          (isEfficient ? ' 🏆 Material-Effizienz-Bonus: +20.000 € (Stahl optimal genutzt, $\\le 108\\,\\%$ Soll)!' : '')
      };
    }

    return { drawFrame: drawFrame, evaluate: evaluate };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
