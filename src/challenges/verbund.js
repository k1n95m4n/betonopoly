(function (root) {
  'use strict';

  root.CHALLENGES.register('verbund_werkstatt', function (scenario, api) {
    var EC2 = api.EC2;
    var rt = api.rt;
    var ctx = api.ctx;
    var canvas = api.canvas;
    var controls = api.controls;
    var drawMath = api.drawMath;

    var expectedBond = EC2.classifyBondZone({
      hMm: scenario.hMm,
      distFromBottomMm: scenario.barDistFromBottomMm,
      angleDeg: scenario.angleDeg,
      isSlipform: scenario.isSlipform
    });
    var expectedFbd = EC2.calcFbd(scenario.fck, expectedBond.good, 16);

    var state = {
      selectedZone: null,
      fbdVal: 2.80
    };

    controls.innerHTML =
      '<div class="ctrl-group">' +
        '<label>1. Verbundbereich des Stabes wählen (oder im Querschnitt antippen):</label>' +
        '<div class="seg-btns">' +
          '<button type="button" class="seg-btn" data-zone="good">' + rt('Guter Verbund ($\\eta_1 = 1{,}0$)') + '</button>' +
          '<button type="button" class="seg-btn" data-zone="moderate">' + rt('Mäßiger Verbund ($\\eta_1 = 0{,}7$)') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ctrl-group">' +
        '<label>2. Bemessungswert ' + rt('$f_{bd}$') + ' einstellen (' + scenario.concrete + '): <strong id="ch-fbd-val" class="mono">2,80 N/mm²</strong></label>' +
        '<input type="range" id="ch-fbd-range" min="1.50" max="4.50" step="0.01" value="2.80" />' +
      '</div>';

    var zBtns = controls.querySelectorAll('[data-zone]');
    function setZone(z) {
      state.selectedZone = z;
      for (var i = 0; i < zBtns.length; i++) {
        zBtns[i].classList.toggle('active', zBtns[i].getAttribute('data-zone') === z);
      }
    }
    for (var i = 0; i < zBtns.length; i++) {
      zBtns[i].addEventListener('click', function () {
        setZone(this.getAttribute('data-zone'));
      });
    }

    var fbdRange = controls.querySelector('#ch-fbd-range');
    var fbdLbl = controls.querySelector('#ch-fbd-val');
    fbdRange.addEventListener('input', function () {
      state.fbdVal = parseFloat(this.value);
      fbdLbl.textContent = state.fbdVal.toFixed(2).replace('.', ',') + ' N/mm²';
    });

    canvas.addEventListener('pointerdown', function (e) {
      var rect = canvas.getBoundingClientRect();
      var cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      var secTop = 34;
      var secH = 182;
      var h = scenario.hMm;
      if (h <= 300) {
        setZone('good');
      } else {
        var modHeightPx = h > 600 ? (300 / h) * secH : ((h - 300) / h) * secH;
        setZone(cy < secTop + modHeightPx ? 'moderate' : 'good');
      }
    });

    function drawFrame(tick) {
      var w = canvas.width;
      var h = canvas.height;
      var damageMode = api.isDamage();
      ctx.fillStyle = '#090E17';
      ctx.fillRect(0, 0, w, h);

      var secX = 166;
      var secY = 34;
      var secW = 204;
      var secH = 182;
      var mmToPx = secH / scenario.hMm;
      var modTopMm = scenario.hMm <= 300 ? 0 : (scenario.hMm <= 600 ? (scenario.hMm - 300) : 300);
      var modPx = modTopMm * mmToPx;

      api.drawConcreteBlock(ctx, secX, secY, secW, secH);

      if (modPx > 0) {
        ctx.fillStyle = state.selectedZone === 'moderate' ? 'rgba(245, 158, 11, 0.34)' : 'rgba(245, 158, 11, 0.14)';
        ctx.fillRect(secX + 1, secY + 1, secW - 2, modPx - 1);
      }
      ctx.fillStyle = state.selectedZone === 'good' ? 'rgba(46, 196, 182, 0.32)' : 'rgba(46, 196, 182, 0.14)';
      ctx.fillRect(secX + 1, secY + modPx, secW - 2, secH - modPx - 1);

      if (modPx > 0) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(secX, secY + modPx);
        ctx.lineTo(secX + secW, secY + modPx);
        ctx.stroke();
        ctx.setLineDash([]);

        // Maßlinie für die 300-mm-Grenzlinie (mäßiger/guter Verbund)
        if (scenario.hMm > 600) {
          api.drawDimLine(ctx, secX - 24, secY, secX - 24, secY + modPx, '300 mm', {
            color: '#F59E0B', align: 'right', labelDx: -8, labelDy: 4
          });
        } else {
          api.drawDimLine(ctx, secX - 24, secY + modPx, secX - 24, secY + secH, '300 mm', {
            color: '#2EC4B6', align: 'right', labelDx: -8, labelDy: 4
          });
        }
      } else {
        api.drawDimLine(ctx, secX - 24, secY, secX - 24, secY + secH, 'h≤300', {
          color: '#2EC4B6', align: 'right', labelDx: -8, labelDy: 4
        });
      }

      // Gesamthöhen-Maßlinie rechts vom Querschnitt
      api.drawDimLine(ctx, secX + secW + 18, secY, secX + secW + 18, secY + secH, 'h=' + scenario.hMm, {
        color: '#94A3B8', align: 'left', labelDx: 6, labelDy: 4
      });

      // Bewehrungsstab im Querschnitt (gerippter Kreis mit Glanzpunkt)
      var barY = secY + secH - scenario.barDistFromBottomMm * mmToPx;
      var barX = secX + secW / 2;
      var slipOff = damageMode ? Math.sin(tick * 0.35) * 4 : 0;

      ctx.save();
      ctx.beginPath();
      ctx.arc(barX + slipOff, barY, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#090E17';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(barX + slipOff, barY, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#E05252';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(barX + slipOff - 3, barY - 3, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FCA5A5';
      ctx.fill();
      ctx.restore();

      if (damageMode) {
        // Wasser-/Setzungslunker unter dem Stab + animierter Riss
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(barX - 13, barY + 11, 26, 6);
        api.drawCrackEffect(ctx, [[barX - 18, barY + 14], [barX - 3, barY + 21], [barX + 14, barY + 15], [barX + 26, barY + 26]], tick);
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SETZUNGSLUNKER / SCHLUPF!', barX, Math.min(h - 10, barY + 34));
      }

      // Betonier-Richtungspfeil links
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Betonier-', 14, 92);
      ctx.fillText('richtung ↑', 14, 108);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(46, 118, 6, 54);
      ctx.fillRect(38, 124, 22, 5);

      // Kennwerte rechts
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      var infoFont = 'bold 12px Consolas, monospace';
      ctx.font = infoFont;
      ctx.fillText('Beton: ' + scenario.concrete, 444, 54);
      ctx.fillText('Höhe h = ' + scenario.hMm + ' mm', 444, 76);
      ctx.fillText('Stab y = ' + scenario.barDistFromBottomMm + ' mm', 444, 98);
      if (modTopMm > 0) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillText('oben ' + modTopMm + ' mm (mäßig)', 444, 130);
      }
      ctx.fillStyle = '#2EC4B6';
      ctx.fillText('unten ' + (scenario.hMm - modTopMm) + ' mm (gut)', 444, 152);

      if (api.opts.spickzettelActive) {
        ctx.fillStyle = '#FACC15';
        drawMath(ctx, 'Ziel f_bd ≈ ' + expectedFbd.toFixed(2), 444, 192, infoFont);
      }
    }

    function evaluate() {
      if (!state.selectedZone) {
        return { ok: false, incomplete: true, feedback: 'Bitte wähle zuerst die Verbundzone (gut oder mäßig)!' };
      }
      var zoneOk = (state.selectedZone === 'good') === expectedBond.good;
      var fbdOk = Math.abs(state.fbdVal - expectedFbd) <= 0.14;
      if (zoneOk && fbdOk) {
        return {
          ok: true,
          feedback: 'Perfekt! ' + expectedBond.label + ', $f_{bd} = ' + expectedFbd.toFixed(2).replace('.', ',') + '\\text{ N/mm}^2$. ' + expectedBond.reason
        };
      }
      api.triggerDamage();
      return {
        ok: false,
        feedback: 'Verbundfehler! Richtig ist: ' + expectedBond.label + ' mit $f_{bd} = ' + expectedFbd.toFixed(2).replace('.', ',') + '\\text{ N/mm}^2$. ' + expectedBond.reason
      };
    }

    return { drawFrame: drawFrame, evaluate: evaluate };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
