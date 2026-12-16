(function (root) {
  'use strict';

  root.CHALLENGES.register('sonderstoss_pruefstand', function (scenario, api) {
    var EC2 = api.EC2;
    var rt = api.rt;
    var ctx = api.ctx;
    var canvas = api.canvas;
    var controls = api.controls;
    var drawMath = api.drawMath;

    // SUBTYPE 1: Stabbündel
    if (scenario.subtype === 'bundle') {
      var bRes = EC2.calcBundleDia(scenario.dia, scenario.nb, false);
      // NEUTRALER Startwert (28.0 statt 34.6!)
      var bState = { diaN: 28.0, fixChoice: '' };

      controls.innerHTML =
        '<div class="ctrl-group row-split">' +
          '<div><label>1. Vergleichsdurchmesser ' + rt('$\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b}$') + ' [mm]:</label>' +
            '<input type="number" id="ch-dian-inp" step="0.1" value="28.0" />' +
          '</div>' +
          '<div><label>2. Normgerechte Korrektur wählen:</label>' +
            '<select id="ch-bundle-fix">' +
              '<option value="">-- Bitte wählen --</option>' +
              '<option value="hook">Gemeinsamer 15 Ø-Haken + cₙₒₘ = 28 mm lassen</option>' +
              '<option value="ok">Gerade Einzelstab-Verankerung + Betondeckung cₙₒₘ &gt; 35 mm</option>' +
              '<option value="weld">Bündelenden komplett verschweißen</option>' +
            '</select>' +
          '</div>' +
        '</div>';

      controls.querySelector('#ch-dian-inp').addEventListener('input', function () {
        bState.diaN = parseFloat(this.value) || 0;
      });
      controls.querySelector('#ch-bundle-fix').addEventListener('change', function () {
        bState.fixChoice = this.value;
      });

      return {
        drawFrame: function (tick) {
          var w = canvas.width, h = canvas.height;
          var damageMode = api.isDamage();
          ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
          api.drawConcreteBlock(ctx, 36, 30, 344, 188);

          // Kreisförmiges 3er-Stabbündel + gestrichelter Vergleichskreis Ø_n
          var cx = 132;
          var cy = 132;
          var r = 15;
          var bars = [
            [cx - r, cy + r * 0.62],
            [cx + r, cy + r * 0.62],
            [cx, cy - r * 1.1]
          ];
          for (var i = 0; i < bars.length; i++) {
            var bx = bars[i][0];
            var by = bars[i][1];
            ctx.beginPath();
            ctx.arc(bx, by, r + 1.5, 0, Math.PI * 2);
            ctx.fillStyle = '#090E17';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fillStyle = '#F59E0B';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(bx - 4, by - 4, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#FEF3C7';
            ctx.fill();
          }

          // Gestrichelter Vergleichsdurchmesser-Kreis Ø_n
          var eqR = Math.round(r * Math.sqrt(scenario.nb || 3));
          ctx.save();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(cx, cy + 2, eqR + 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          api.drawDimLine(ctx, cx - eqR - 5, 192, cx + eqR + 5, 192, 'Ø_n', {
            color: '#38BDF8', labelDy: -7
          });

          // Rechts im Querschnitt: Plan-Fehler Haken vs. korrigierte Gerade
          if (bState.fixChoice === 'ok') {
            api.drawRibbedBar(ctx, 220, 140, 356, 140, { color: '#34D399', highlight: '#A7F3D0', thickness: 7 });
            api.drawRibbedBar(ctx, 220, 152, 332, 152, { color: '#34D399', highlight: '#A7F3D0', thickness: 7 });
          } else {
            api.drawRibbedBar(ctx, 220, 145, 338, 145, { color: '#EF4444', highlight: '#FCA5A5', thickness: 7 });
            api.drawRibbedBar(ctx, 338, 145, 338, 92, { color: '#EF4444', highlight: '#FCA5A5', thickness: 7 });
          }

          ctx.textAlign = 'left';
          ctx.fillStyle = bState.fixChoice === 'ok' ? '#34D399' : '#EF4444';
          var fBold = 'bold 11px Consolas, monospace';
          drawMath(ctx, bState.fixChoice === 'ok' ? 'KORRIGIERT: Gerade Einzelstäbe, c_nom > 35 mm' : 'PLAN-FEHLER: c_nom = 28 mm & Winkelhaken!', 52, 52, fBold);

          if (damageMode) {
            api.drawCrackEffect(ctx, [[316, 86], [334, 118], [352, 154], [364, 188]], tick);
            ctx.fillStyle = '#EF4444';
            ctx.fillText('BETONDECKUNG ABGESPRENGT!', 195, 206);
          }

          ctx.fillStyle = '#CBD5E1';
          var infoFont = 'bold 12px Consolas, monospace';
          ctx.font = infoFont;
          ctx.fillText('Bündel: ' + scenario.nb + ' × Ø ' + scenario.dia + ' mm', 398, 68);
          drawMath(ctx, 'geplant: c_nom = ' + scenario.proposedCoverMm + ' mm', 398, 90, infoFont);
          drawMath(ctx, 'Eingabe: Ø_n = ' + api.round1(bState.diaN) + ' mm', 398, 112, infoFont);
          if (api.opts.spickzettelActive) {
            ctx.fillStyle = '#34D399';
            drawMath(ctx, 'Ziel: Ø_n = ' + api.round1(bRes.diaN) + ' mm', 398, 142, infoFont);
          }
        },
        evaluate: function () {
          var diaOk = Math.abs(bState.diaN - bRes.diaN) <= 1.0;
          var fixOk = bState.fixChoice === 'ok';
          if (diaOk && fixOk) {
            return { ok: true, feedback: 'Richtig! $\\varnothing_n = 20 \\cdot \\sqrt{3} = 34{,}6\\text{ mm}$ ($\\le 55\\text{ mm}$), $c_{\\mathrm{nom}} > \\varnothing_n$ und nur gerade Einzelstab-Verankerung (Skript S. 183).' };
          }
          api.triggerDamage();
          return { ok: false, feedback: 'Fehler! $\\varnothing_n = ' + api.round1(bRes.diaN) + '\\text{ mm} \\Rightarrow$ es sind nur gerade Einzelstab-Verankerungen zulässig und $c_{\\mathrm{nom}} > 35\\text{ mm}$ nötig (S. 183).' };
        }
      };
    }

    // SUBTYPE 2: 2-Ebenen-Mattenstoß
    if (scenario.subtype === 'mesh') {
      var mRes = EC2.calcMeshL0(scenario.asVorhCm2m, scenario.sqMm, scenario.dia, scenario.fck, true);
      var transMin = EC2.getMeshTransverseMinLap(scenario.dia);
      // NEUTRALE Startwerte (alpha7 = 1.0, l0Mm = 320 statt Ziel 1.20 / 484!)
      var mState = { alpha7: 1.0, l0Mm: 320, transRule: '' };

      controls.innerHTML =
        '<div class="ctrl-group row-split">' +
          '<div><label>1. ' + rt('$\\alpha_7 = 0{,}4 + \\frac{a_{s,\\mathrm{vorh}}}{8}$') + ':</label>' +
            '<input type="number" id="ch-a7-inp" step="0.1" value="1.0" />' +
          '</div>' +
          '<div><label>2. Querstoß Tab. 6-11 (' + rt('$\\varnothing\\,' + scenario.dia + '$') + '):</label>' +
            '<select id="ch-mesh-trans">' +
              '<option value="">-- wählen --</option>' +
              '<option value="150">≥ 150 mm, 1 Masche</option>' +
              '<option value="250">≥ 250 mm, 2 Maschen</option>' +
              '<option value="350">≥ 350 mm, 2 Maschen</option>' +
              '<option value="500">≥ 500 mm, 2 Maschen</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="ctrl-group">' +
          '<label>3. Längs-Übergreifung ' + rt('$l_0$') + ': <strong id="ch-ml0-val" class="mono">320 mm</strong></label>' +
          '<input type="range" id="ch-ml0-range" min="200" max="850" step="5" value="320" />' +
        '</div>';

      controls.querySelector('#ch-a7-inp').addEventListener('input', function () {
        mState.alpha7 = parseFloat(this.value) || 0;
      });
      controls.querySelector('#ch-mesh-trans').addEventListener('change', function () {
        mState.transRule = this.value;
      });
      var ml0R = controls.querySelector('#ch-ml0-range');
      var ml0L = controls.querySelector('#ch-ml0-val');
      ml0R.addEventListener('input', function () {
        mState.l0Mm = parseInt(this.value, 10);
        ml0L.textContent = mState.l0Mm + ' mm';
      });

      return {
        drawFrame: function (tick) {
          var w = canvas.width, h = canvas.height;
          var damageMode = api.isDamage();
          ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
          api.drawConcreteBlock(ctx, 28, 30, 355, 185, { fill: '#141D2F' });

          var lapPx = Math.round((mState.l0Mm / 850) * 160);
          var midX = 205;
          var lapStart = Math.round(midX - lapPx / 2);
          var lapEnd = Math.round(midX + lapPx / 2);

          api.drawRibbedBar(ctx, 42, 134, lapEnd, 134, { color: '#38BDF8', highlight: '#BAE6FD', thickness: 5 });
          api.drawRibbedBar(ctx, lapStart, 118, 368, 118, { color: '#FACC15', highlight: '#FEF08A', thickness: 5 });

          // Angeschweißte Querstäbe als kreisförmige Schweißpunkte
          ctx.fillStyle = '#CBD5E1';
          for (var qx = 56; qx <= lapEnd - 6; qx += 34) {
            ctx.beginPath(); ctx.arc(qx, 127, 3.5, 0, Math.PI * 2); ctx.fill();
          }
          for (var qx2 = lapStart + 8; qx2 <= 356; qx2 += 34) {
            ctx.beginPath(); ctx.arc(qx2, 111, 3.5, 0, Math.PI * 2); ctx.fill();
          }

          api.drawDimLine(ctx, lapStart, 78, lapEnd, 78, 'l_0 = ' + mState.l0Mm + ' mm', {
            color: '#FACC15', labelDy: -8
          });

          if (damageMode) {
            api.drawCrackEffect(ctx, [[lapStart + 10, 96], [midX, 128], [lapEnd - 6, 168]], tick);
            ctx.fillStyle = '#EF4444'; ctx.font = 'bold 11px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('MATTENSTOSS ZU KURZ / RISS!', 205, 198);
          }

          ctx.textAlign = 'left';
          ctx.fillStyle = '#CBD5E1';
          var infoFont = 'bold 12px Consolas, monospace';
          ctx.font = infoFont;
          ctx.fillText('2-Ebenen-Mattenstoß', 398, 56);
          drawMath(ctx, 'a_s,vorh = ' + scenario.asVorhCm2m + ' cm²/m', 398, 78, infoFont);
          ctx.fillText('Ø ' + scenario.dia + ' · ' + scenario.concrete, 398, 98);
          drawMath(ctx, 'l_b,rqd = ' + Math.round(mRes.lbRqd) + ' mm', 398, 118, infoFont);
          if (api.opts.spickzettelActive) {
            ctx.fillStyle = '#34D399';
            drawMath(ctx, 'α_7=' + api.round2(mRes.alpha7) + ', l_0≈' + Math.round(mRes.l0), 398, 148, infoFont);
          }
        },
        evaluate: function () {
          var a7Ok = Math.abs(mState.alpha7 - mRes.alpha7) <= 0.08;
          var l0Ok = mState.l0Mm >= mRes.l0 * 0.94 && mState.l0Mm <= mRes.l0 * 1.25;
          var trOk = mState.transRule === String(transMin.minMm);
          if (a7Ok && l0Ok && trOk) {
            return { ok: true, feedback: 'Mattenstoß normgerecht! $\\alpha_7 = ' + api.round2(mRes.alpha7) + '$, $l_0 = ' + Math.round(mRes.l0) + '\\text{ mm}$, Querstoß $\\ge ' + transMin.minMm + '\\text{ mm}$ / ' + transMin.minMeshes + ' Maschen.' };
          }
          api.triggerDamage();
          return { ok: false, feedback: 'Nicht bestanden! Soll: $\\alpha_7 = ' + api.round2(mRes.alpha7) + '$, $l_0 = ' + Math.round(mRes.l0) + '\\text{ mm}$ und Querstoß $\\ge ' + transMin.minMm + '\\text{ mm}$ (Tab. 6-11, S. 183).' };
        }
      };
    }

    // SUBTYPE 3: Schweißen / Mechanische Kupplung
    var wState = { choice: '' };
    controls.innerHTML =
      '<div class="ctrl-group">' +
        '<label>Welche fachliche Entscheidung rettet den dynamisch belasteten Anschluss ' + rt('$\\varnothing\\,28$') + '?</label>' +
        '<div class="seg-btns">' +
          '<button type="button" class="seg-btn" data-c="weld_in">Schweißnaht auf die Krümmungs-Innenseite verlegen</button>' +
          '<button type="button" class="seg-btn" data-c="muffe">Schraubmuffe / Klemmanschluss (mit abZ) statt Schweißen in der Krümmung</button>' +
          '<button type="button" class="seg-btn" data-c="warm">Stab mit Brenner (&gt; 500 °C) warm biegen und ohne Muffe stoßen</button>' +
        '</div>' +
      '</div>';

    var cBtns = controls.querySelectorAll('[data-c]');
    for (var m = 0; m < cBtns.length; m++) {
      cBtns[m].addEventListener('click', function () {
        wState.choice = this.getAttribute('data-c');
        for (var n = 0; n < cBtns.length; n++) {
          cBtns[n].classList.toggle('active', cBtns[n].getAttribute('data-c') === wState.choice);
        }
      });
    }

    return {
      drawFrame: function (tick) {
        var w = canvas.width, h = canvas.height;
        var damageMode = api.isDamage();
        ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
        api.drawConcreteBlock(ctx, 40, 34, 340, 180);

        api.drawRibbedBar(ctx, 70, 90, 260, 90, { color: '#38BDF8', highlight: '#BAE6FD', thickness: 7 });
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(260, 120, 30, -Math.PI / 2, 0); ctx.stroke();
        api.drawRibbedBar(ctx, 290, 120, 290, 188, { color: '#38BDF8', highlight: '#BAE6FD', thickness: 7 });

        // Muffe oder fehlerhafte Schweißzone
        if (wState.choice === 'muffe') {
          ctx.fillStyle = '#065F46';
          ctx.fillRect(156, 78, 44, 24);
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2;
          ctx.strokeRect(156, 78, 44, 24);
          api.drawDimLine(ctx, 200, 62, 260, 62, 'a ≥ 4 Ø', { color: '#34D399', labelDy: -6 });
        } else {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(246, 78, 28, 22);
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1'; ctx.font = 'bold 12px Consolas, monospace';
        ctx.fillText(wState.choice === 'muffe' ? 'Schraubmuffe (abZ)' : 'Schweißung a < 4 Ø!', 400, 84);
        ctx.fillStyle = '#94A3B8'; ctx.font = '11px Consolas, monospace';
        ctx.fillText('Dynamisch · Ø 28 mm', 400, 108);

        if (damageMode) {
          api.drawCrackEffect(ctx, [[252, 74], [268, 108], [282, 136], [264, 174]], tick);
          ctx.fillStyle = '#EF4444'; ctx.font = 'bold 11px Consolas, monospace';
          ctx.fillText('SPRÖDBRUCH IN WÄRMEZONE!', 95, 198);
        }
      },
      evaluate: function () {
        if (!wState.choice) {
          return { ok: false, incomplete: true, feedback: 'Bitte wähle zuerst eine fachliche Maßnahme aus!' };
        }
        if (wState.choice === 'muffe') {
          return { ok: true, feedback: 'Korrekt! Schweißen im Biegebereich unter dynamischer Last ($D$ bis $500\\,\\varnothing$ / Versprödung) wird durch mechanische Kupplung (abZ) sauber vermieden (S. 161, 174–178).' };
        }
        api.triggerDamage();
        return { ok: false, feedback: 'Unzulässig! Schweißen im Biegebereich (Innenseite sogar $D \\ge 500\\,\\varnothing$!) bzw. Warmbiegen $\\ge 500\\,^\\circ\\text{C}$ ($f_{yk}$ sinkt auf $250\\text{ N/mm}^2$) schwächt das Bauteil massiv.' };
      }
    };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
