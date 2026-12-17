(function (root) {
  'use strict';

  root.CHALLENGES.register('zugkraft_kran', function (scenario, api) {
    var EC2 = api.EC2;
    var rt = api.rt;
    var ctx = api.ctx;
    var canvas = api.canvas;
    var controls = api.controls;
    var drawMath = api.drawMath;

    var targetShift = EC2.calcShiftAndSupport({
      zMm: scenario.zMm,
      dMm: scenario.dMm,
      cotTheta: scenario.cotTheta,
      cotAlpha: scenario.cotAlpha,
      vEdKn: scenario.vEdKn,
      nEdKn: scenario.nEdKn,
      isSlab: scenario.isSlab
    });

    // NEUTRALE Startwerte (nie die Lösung: F_sd >= 0.5*V_Ed, Startwert 0.35*V_Ed & 0% bis Auflager!)
    var neutralFsd = Math.round(scenario.vEdKn * 0.35);
    var state = {
      alMm: 150,
      supportSharePct: 0,
      fsdKn: neutralFsd
    };

    controls.innerHTML =
      '<div class="ctrl-group">' +
        '<label>1. Versatzmaß ' + rt('$a_l$') + ' einstellen: <strong id="ch-al-val" class="mono">150 mm</strong></label>' +
        '<input type="range" id="ch-al-range" min="0" max="800" step="10" value="150" />' +
      '</div>' +
      '<div class="ctrl-group row-split">' +
        '<div><label>2. Feldbewehrung bis Auflager:</label>' +
          '<select id="ch-share-sel">' +
            '<option value="0" selected>0 % (alle gestaffelt)</option>' +
            '<option value="25">25 % (1 von 4 Stäben)</option>' +
            '<option value="50">50 % (2 von 4 Stäben)</option>' +
            '<option value="100">100 % durchlaufend</option>' +
          '</select>' +
        '</div>' +
        '<div><label>3. Endauflager-Zugkraft ' + rt('$F_{sd}$') + ' [kN]:</label>' +
          '<input type="number" id="ch-fsd-inp" step="0.5" value="' + neutralFsd + '" />' +
        '</div>' +
      '</div>';

    var alRange = controls.querySelector('#ch-al-range');
    var alLbl = controls.querySelector('#ch-al-val');
    alRange.addEventListener('input', function () {
      state.alMm = parseInt(this.value, 10);
      alLbl.textContent = state.alMm + ' mm';
    });
    controls.querySelector('#ch-share-sel').addEventListener('change', function () {
      state.supportSharePct = parseInt(this.value, 10);
    });
    controls.querySelector('#ch-fsd-inp').addEventListener('input', function () {
      state.fsdKn = parseFloat(this.value) || 0;
    });

    function drawFrame(tick) {
      var w = canvas.width;
      var h = canvas.height;
      var damageMode = api.isDamage();
      api.drawBackdrop(ctx, w, h, 415);

      // Betonbalken mit Fachwerkmodell
      api.drawConcreteBlock(ctx, 36, 26, 360, 74);

      // Auflager-Dreiecke links & rechts
      ctx.fillStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(46, 100); ctx.lineTo(36, 114); ctx.lineTo(56, 114); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(386, 100); ctx.lineTo(376, 114); ctx.lineTo(396, 114); ctx.closePath(); ctx.fill();

      // Fachwerk-Druckstreben & Bügel
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var tx = 56; tx < 340; tx += 70) {
        ctx.moveTo(tx, 92);
        ctx.lineTo(tx + 44, 34);
        ctx.lineTo(tx + 44, 92);
      }
      ctx.stroke();

      var reqShare = scenario.requiredSharePct || 25;

      // Gerippte Längsbewehrung bis Auflager
      var barCol = state.supportSharePct >= reqShare ? '#FACC15' : '#EF4444';
      var barHi = state.supportSharePct >= reqShare ? '#FEF08A' : '#FCA5A5';
      if (state.supportSharePct > 0) {
        api.drawRibbedBar(ctx, 42, 92, 390, 92, { color: barCol, highlight: barHi, thickness: 5 });
      } else {
        api.drawRibbedBar(ctx, 106, 92, 326, 92, { color: barCol, highlight: barHi, thickness: 5 });
      }

      // Zugkraft-Diagramm (M_Ed/z vs. verschobene F_s)
      var baseLineY = 124;
      var maxDepth = 84;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(46, baseLineY);
      ctx.lineTo(386, baseLineY);
      ctx.stroke();

      // M_Ed/z Parabel
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var px = 0; px <= 340; px += 10) {
        var u = (px - 170) / 170;
        var py = baseLineY + (1 - u * u) * maxDepth;
        if (px === 0) ctx.moveTo(46 + px, py);
        else ctx.lineTo(46 + px, py);
      }
      ctx.stroke();

      // Verschobene Zugkraftlinie F_s um a_l
      var shiftPx = Math.round((state.alMm / 800) * 62);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var px2 = 0; px2 <= 340; px2 += 10) {
        var distCenter = Math.max(0, Math.abs(px2 - 170) - shiftPx);
        var u2 = Math.min(1, distCenter / 170);
        var py2 = baseLineY + (1 - u2 * u2) * maxDepth;
        if (px2 === 0) ctx.moveTo(46 + px2, py2);
        else ctx.lineTo(46 + px2, py2);
      }
      ctx.stroke();

      // Maßpfeil für Versatzmaß a_l zwischen M_Ed/z und F_s
      if (shiftPx >= 8) {
        var refY = baseLineY + maxDepth * 0.52;
        var baseX = 46 + 170 - Math.round(170 * Math.sqrt(1 - 0.52));
        api.drawDimLine(ctx, Math.max(46, baseX - shiftPx), refY, baseX, refY, 'a_l', {
          color: '#FACC15', labelDy: -7
        });
      }

      if (damageMode) {
        api.drawCrackEffect(ctx, [[56, 98], [78, 72], [94, 52], [116, 30]], tick);
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SCHUB-BIEGERISS AM AUFLAGER!', 215, 228);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      var infoFont = 'bold 11px Consolas, monospace';
      ctx.font = infoFont;
      ctx.fillText(scenario.isSlab ? 'Bauteil: PLATTE' : 'Bauteil: BALKEN', 415, 38, 158);
      ctx.fillText('z = ' + scenario.zMm + ' · d = ' + scenario.dMm + ' mm', 415, 56, 158);
      ctx.fillText('cot θ = ' + scenario.cotTheta.toFixed(1) + (scenario.cotAlpha ? (' · cot α = ' + scenario.cotAlpha.toFixed(1)) : ''), 415, 74, 158);
      drawMath(ctx, 'V_Ed = ' + scenario.vEdKn + ' kN', 415, 92, infoFont);
      var nextY = 110;
      if (scenario.nEdKn) {
        ctx.fillStyle = '#F59E0B';
        drawMath(ctx, 'N_Ed = +' + scenario.nEdKn + ' kN (Zug)', 415, nextY, infoFont);
        nextY += 18;
      }
      if (reqShare > 25) {
        ctx.fillStyle = '#34D399';
        ctx.fillText('100 kN/Stab · ≥' + reqShare + '%', 415, nextY, 158);
      }
      ctx.fillStyle = '#38BDF8';
      drawMath(ctx, '— M_Ed / z', 415, 160, infoFont);
      ctx.fillStyle = '#FACC15';
      drawMath(ctx, '— F_s (a_l=' + state.alMm + ')', 415, 180, infoFont);
      if (api.opts.spickzettelActive) {
        ctx.fillStyle = '#34D399';
        drawMath(ctx, 'Ziel a_l=' + Math.round(targetShift.alMm) + ', F_sd=' + api.round1(targetShift.fsdKn), 415, 206, infoFont);
      }
    }

    function evaluate() {
      var reqShare = scenario.requiredSharePct || 25;
      var alOk = Math.abs(state.alMm - targetShift.alMm) <= Math.max(25, targetShift.alMm * 0.06);
      var shareOk = state.supportSharePct >= reqShare;
      var fsdOk = Math.abs(state.fsdKn - targetShift.fsdKn) <= Math.max(6, targetShift.fsdKn * 0.04);
      if (alOk && shareOk && fsdOk) {
        return {
          ok: true,
          feedback: 'Saubere Zugkraftdeckung! $a_l = ' + Math.round(targetShift.alMm) + '\\text{ mm}$, $F_{sd} = ' + api.round1(targetShift.fsdKn) + '\\text{ kN}$ ($\\ge 0{,}5 \\cdot V_{Ed} = ' + api.round1(targetShift.fsdMinKn) + '\\text{ kN}$) und $\\ge ' + reqShare + '\\,\\%$ zum Auflager.'
        };
      }
      api.triggerDamage();
      var reasons = [];
      if (!alOk) reasons.push('Versatzmaß $a_l = ' + Math.round(targetShift.alMm) + '\\text{ mm}$');
      if (!shareOk) reasons.push('mind. $' + reqShare + '\\,\\%$ der Feldbewehrung bis Auflager führen');
      if (!fsdOk) reasons.push('$F_{sd} = ' + api.round1(targetShift.fsdKn) + '\\text{ kN}$');
      return {
        ok: false,
        feedback: 'Zugkraftdeckung unzureichend! Gefordert: ' + reasons.join(' · ') + '.'
      };
    }

    return { drawFrame: drawFrame, evaluate: evaluate };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
