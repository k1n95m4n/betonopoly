(function (root) {
  'use strict';

  root.CHALLENGES.register('stoss_baustelle', function (scenario, api) {
    var EC2 = api.EC2;
    var rt = api.rt;
    var ctx = api.ctx;
    var canvas = api.canvas;
    var controls = api.controls;
    var drawMath = api.drawMath;

    var expectedShare = scenario.expectedShare !== undefined ? scenario.expectedShare : (scenario.isTension ? 25 : 100);
    var targetL0Res = EC2.calcL0({
      dia: scenario.dia,
      fck: scenario.fck,
      isGoodBond: scenario.isGoodBond,
      isTension: scenario.isTension,
      spliceSharePct: expectedShare,
      largeSpacing: scenario.largeSpacing,
      asRatio: scenario.asRatio,
      clearGapMm: scenario.clearGapMm
    });

    // NEUTRALE Startwerte (nicht vorausgefüllt: unversetzt 100%, alpha6=1.0, l0=650mm)
    var state = {
      staggered: false,
      alpha6: 1.0,
      l0Mm: 650,
      transverseSteel: false,
      outerBars: false
    };

    controls.innerHTML =
      '<div class="ctrl-group row-split">' +
        '<div><label>1. Stoßanordnung:</label>' +
          '<select id="ch-stagger-sel">' +
            '<option value="100" selected>Unversetzt (100 % je Schnitt &gt; 33 %)</option>' +
            '<option value="25">Versetzt (25 % je Schnitt ≤ 33 %)</option>' +
          '</select>' +
        '</div>' +
        '<div><label>2. Beiwert ' + rt('$\\alpha_6$') + ' (Tab. 6-10):</label>' +
          '<select id="ch-a6-sel">' +
            '<option value="1.0" selected>1,0</option>' +
            '<option value="1.2">1,2</option>' +
            '<option value="1.4">1,4</option>' +
            '<option value="2.0">2,0</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div class="ctrl-group">' +
        '<label>3. Übergreifungslänge ' + rt('$l_0$') + ': <strong id="ch-l0-val" class="mono">650 mm</strong></label>' +
        '<input type="range" id="ch-l0-range" min="200" max="1650" step="5" value="650" />' +
      '</div>' +
      '<div class="ctrl-group row-split">' +
        '<label class="chk-lbl"><input type="checkbox" id="ch-trans-st" /> ' + rt('Querbewehrung $\\Sigma A_{st} \\ge 1{,}0\\,A_s$ vorsehen') + '</label>' +
        '<label class="chk-lbl"><input type="checkbox" id="ch-outer-st" /> ' + rt('Druckstoß-Zusatzstäbe ($4\\,\\varnothing$ außerhalb)') + '</label>' +
      '</div>';

    controls.querySelector('#ch-stagger-sel').addEventListener('change', function () {
      state.staggered = this.value === '25';
    });
    var a6Sel = controls.querySelector('#ch-a6-sel');
    a6Sel.addEventListener('change', function () {
      state.alpha6 = parseFloat(this.value);
    });
    var l0Range = controls.querySelector('#ch-l0-range');
    var l0Lbl = controls.querySelector('#ch-l0-val');
    l0Range.addEventListener('input', function () {
      state.l0Mm = parseInt(this.value, 10);
      l0Lbl.textContent = state.l0Mm + ' mm';
    });
    controls.querySelector('#ch-trans-st').addEventListener('change', function () {
      state.transverseSteel = this.checked;
    });
    controls.querySelector('#ch-outer-st').addEventListener('change', function () {
      state.outerBars = this.checked;
    });

    function drawFrame(tick) {
      var w = canvas.width;
      var h = canvas.height;
      var damageMode = api.isDamage();
      api.drawBackdrop(ctx, w, h, 420);

      api.drawConcreteBlock(ctx, 24, 24, 380, 200, { fill: '#141D2F' });

      var lapPx = Math.round((state.l0Mm / 1650) * 140);
      var firstLapStart = 0;
      var firstLapEnd = 0;
      var pairOffset = (scenario.clearGapMm && scenario.clearGapMm > 4 * scenario.dia) ? 14 : 8;

      for (var b = 0; b < 4; b++) {
        var by = 60 + b * 39;
        var lapCenter = state.staggered ? (108 + b * 66) : 210;
        var lapStart = Math.max(44, lapCenter - lapPx / 2);
        var lapEnd = Math.min(388, lapCenter + lapPx / 2);
        if (b === 0) { firstLapStart = lapStart; firstLapEnd = lapEnd; }

        api.drawRibbedBar(ctx, 36, by, lapEnd, by, { color: '#38BDF8', highlight: '#BAE6FD', thickness: 5 });
        api.drawRibbedBar(ctx, lapStart, by + pairOffset, 392, by + pairOffset, { color: '#FACC15', highlight: '#FEF08A', thickness: 5 });

        if (state.transverseSteel) {
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2;
          for (var qx = lapStart + 6; qx <= lapEnd - 4; qx += 18) {
            ctx.beginPath();
            ctx.moveTo(qx, by - 7);
            ctx.lineTo(qx, by + pairOffset + 7);
            ctx.stroke();
          }
        }
        if (state.outerBars) {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(lapStart - 12, by - 7);
          ctx.lineTo(lapStart - 12, by + pairOffset + 7);
          ctx.moveTo(lapEnd + 12, by - 7);
          ctx.lineTo(lapEnd + 12, by + pairOffset + 7);
          ctx.stroke();
        }
      }

      // Maßlinie l_0 über dem ersten Stoß
      api.drawDimLine(ctx, firstLapStart, 42, firstLapEnd, 42, 'l_0 = ' + state.l0Mm + ' mm', {
        color: '#FACC15', labelDy: -7
      });

      if (damageMode) {
        api.drawCrackEffect(ctx, [[154, 48], [186, 102], [218, 152], [248, 206]], tick);
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LÄNGS-SPALTRISS IM STOSS!', 210, 216);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      var infoFont = 'bold 11px Consolas, monospace';
      ctx.font = infoFont;
      ctx.fillText('Beton: ' + scenario.concrete, 418, 42, 154);
      ctx.fillText('Ø ' + scenario.dia + ' mm · ' + (scenario.isTension ? 'ZUG' : 'DRUCK'), 418, 62, 154);
      ctx.fillText('Verbund: ' + (scenario.isGoodBond === false ? 'mäßig' : 'gut'), 418, 82, 154);
      drawMath(ctx, scenario.largeSpacing ? 'a ≥ 8 Ø & c_1 ≥ 4 Ø' : 'enger Abst. a < 8 Ø', 418, 102, infoFont);
      var nextY = 122;
      if (scenario.clearGapMm && scenario.clearGapMm > 4 * scenario.dia) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText('Abst. e = ' + scenario.clearGapMm + ' mm (>4Ø)', 418, nextY, 154);
        nextY += 18;
      } else if (scenario.asRatio !== undefined && scenario.asRatio < 1) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText('Ausnutzung: ' + Math.round(scenario.asRatio * 100) + ' %', 418, nextY, 154);
        nextY += 18;
      }
      ctx.fillStyle = '#FACC15';
      drawMath(ctx, 'l_0 = ' + state.l0Mm + ' mm', 418, Math.max(134, nextY + 4), infoFont);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillText('≤108% Soll: +20k € Bonus', 418, 206, 152);
      if (api.opts.spickzettelActive) {
        ctx.fillStyle = '#34D399';
        ctx.font = infoFont;
        drawMath(ctx, 'α_6=' + targetL0Res.alpha6.toFixed(1) + ', l_0≈' + Math.round(targetL0Res.l0), 418, 168, infoFont);
      }
    }

    function evaluate() {
      var chosenShare = state.staggered ? 25 : 100;
      var userRes = EC2.calcL0({
        dia: scenario.dia,
        fck: scenario.fck,
        isGoodBond: scenario.isGoodBond,
        isTension: scenario.isTension,
        spliceSharePct: chosenShare,
        largeSpacing: scenario.largeSpacing,
        asRatio: scenario.asRatio,
        clearGapMm: scenario.clearGapMm
      });
      var requireStaggered = scenario.requireStaggered !== undefined ? scenario.requireStaggered : scenario.isTension;
      if (requireStaggered && !state.staggered) {
        api.triggerDamage();
        return { ok: false, feedback: 'Für optimierte Übergreifung bitte versetzte Anordnung ($\\le 33\\,\\%$ gestoßen) wählen – das reduziert $\\alpha_6$ deutlich!' };
      }
      if (scenario.requireUnstaggered && state.staggered) {
        api.triggerDamage();
        return { ok: false, feedback: 'In diesem Szenario (Versuchsbalken) liegen $100\\,\\%$ der Stäbe unversetzt im selben Schnitt – prüfe Fußnote b) in Tab. 6-10!' };
      }
      if (Math.abs(state.alpha6 - userRes.alpha6) > 0.05) {
        api.triggerDamage();
        return { ok: false, feedback: 'Falscher Beiwert $\\alpha_6$! Nach Tab. 6-10 gilt hier $\\alpha_6 = ' + userRes.alpha6.toFixed(1).replace('.', ',') + '$.' };
      }
      if (state.l0Mm < userRes.l0 * 0.94 || state.l0Mm > userRes.l0 * 1.25) {
        api.triggerDamage();
        return { ok: false, feedback: 'Übergreifungslänge unpassend! Erforderlich: $l_0 = ' + Math.round(userRes.l0) + '\\text{ mm}$ ($l_{0,\\min} = ' + Math.round(userRes.l0Min) + '\\text{ mm}$).' };
      }
      if (userRes.needsExtraTransverse && !state.transverseSteel) {
        api.triggerDamage();
        return { ok: false, feedback: 'Querbewehrung fehlt! Bei $\\varnothing \\ge 20\\text{ mm}$ oder Stoßanteil $\\ge 25\\,\\%$ ist $\\Sigma A_{st} \\ge 1{,}0\\,A_s$ nötig (Kap. 6.8.1, S. 171).' };
      }
      if (userRes.needsCompressionOuterBars && !state.outerBars) {
        api.triggerDamage();
        return { ok: false, feedback: 'Beim Druckstoß fehlt je ein Querbewehrungsstab außerhalb des Stoßendes (Abstand $\\le 4\\,\\varnothing$, Abb. 6-22 b, S. 171)!' };
      }
      var isEfficient = state.l0Mm <= userRes.l0 * 1.08;
      return {
        ok: true,
        economyBonus: isEfficient ? 20000 : 0,
        feedback: 'Stoß perfekt ausgebildet! $\\alpha_6 = ' + userRes.alpha6.toFixed(1).replace('.', ',') + '$, $l_0 = ' + Math.round(userRes.l0) + '\\text{ mm}$ inkl. normgerechter Querbewehrung.' +
          (isEfficient ? ' 🏆 Material-Effizienz-Bonus: +20.000 € (Stahl optimal genutzt, $\\le 108\\,\\%$ Soll)!' : '')
      };
    }

    return { drawFrame: drawFrame, evaluate: evaluate };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
