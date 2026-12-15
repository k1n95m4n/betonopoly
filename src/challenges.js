(function (root) {
  'use strict';

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  /**
   * Erzeugt und steuert eine der 5 interaktiven 32-Bit Canvas-Challenges in einem Container.
   * @param {HTMLElement} container
   * @param {string} challengeType
   * @param {object} scenario
   * @param {object} opts { spickzettelActive: boolean, learningMode: boolean, onResult: fn }
   */
  function mountInteractiveChallenge(container, challengeType, scenario, opts) {
    opts = opts || {};
    var EC2 = root.EC2_ENGINE;
    var destroyed = false;
    var damageMode = false;
    var damageTick = 0;
    var rafId = null;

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
      hintBox.textContent = '💡 Hinweis: ' + text;
      hintBox.classList.remove('hidden');
    }

    if (opts.spickzettelActive) {
      showHint(scenario.hint);
    }

    var state = {};
    var drawFrame = function () {};
    var evaluate = function () { return { ok: false, feedback: '' }; };

    // =========================================================================
    // 1. VERBUND-WERKSTATT (Bezirk 1)
    // =========================================================================
    if (challengeType === 'verbund_werkstatt') {
      var expectedBond = EC2.classifyBondZone({
        hMm: scenario.hMm,
        distFromBottomMm: scenario.barDistFromBottomMm,
        angleDeg: scenario.angleDeg,
        isSlipform: scenario.isSlipform
      });
      var expectedFbd = EC2.calcFbd(scenario.fck, expectedBond.good, 16);

      state = {
        selectedZone: null, // 'good' | 'moderate'
        fbdVal: 2.80
      };

      controls.innerHTML =
        '<div class="ctrl-group">' +
          '<label>1. Verbundbereich des Stabes wählen (oder im Querschnitt anklicken):</label>' +
          '<div class="seg-btns">' +
            '<button type="button" class="seg-btn" data-zone="good">Guter Verbund (η₁ = 1,0)</button>' +
            '<button type="button" class="seg-btn" data-zone="moderate">Mäßiger Verbund (η₁ = 0,7)</button>' +
          '</div>' +
        '</div>' +
        '<div class="ctrl-group">' +
          '<label>2. Bemessungswert f<sub>bd</sub> einstellen (' + scenario.concrete + '): <strong id="ch-fbd-val" class="mono">2,80 N/mm²</strong></label>' +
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

      canvas.addEventListener('click', function (e) {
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

      drawFrame = function (tick) {
        var w = canvas.width;
        var h = canvas.height;
        ctx.fillStyle = '#090E17';
        ctx.fillRect(0, 0, w, h);

        // Querschnitt rechts/mitte
        var secX = 180;
        var secY = 34;
        var secW = 210;
        var secH = 182;
        var mmToPx = secH / scenario.hMm;

        // Gute / Mäßige Zonen
        var modTopMm = scenario.hMm <= 300 ? 0 : (scenario.hMm <= 600 ? (scenario.hMm - 300) : 300);
        var modPx = modTopMm * mmToPx;

        // Betonhintergrund + Körnung
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(secX, secY, secW, secH);

        if (modPx > 0) {
          ctx.fillStyle = state.selectedZone === 'moderate' ? 'rgba(245, 158, 11, 0.34)' : 'rgba(245, 158, 11, 0.14)';
          ctx.fillRect(secX, secY, secW, modPx);
        }
        ctx.fillStyle = state.selectedZone === 'good' ? 'rgba(46, 196, 182, 0.32)' : 'rgba(46, 196, 182, 0.14)';
        ctx.fillRect(secX, secY + modPx, secW, secH - modPx);

        // Umriss + Trennlinie
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.strokeRect(secX, secY, secW, secH);
        if (modPx > 0) {
          ctx.strokeStyle = '#F59E0B';
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(secX, secY + modPx);
          ctx.lineTo(secX + secW, secY + modPx);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Bewehrungsstab
        var barY = secY + secH - scenario.barDistFromBottomMm * mmToPx;
        var barX = secX + secW / 2;
        var slipOff = damageMode ? Math.sin(damageTick * 0.25) * 4 : 0;
        ctx.fillStyle = '#E05252';
        ctx.fillRect(barX - 10 + slipOff, barY - 10, 20, 20);
        ctx.fillStyle = '#FCA5A5';
        ctx.fillRect(barX - 7 + slipOff, barY - 7, 6, 6);

        // Schadensbild: Setzungstasche unter dem Stab bei Fehler
        if (damageMode) {
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(barX - 12, barY + 11, 24, 6);
          ctx.fillStyle = '#EF4444';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('SETZUNGSLUNKER / SCHLUPF!', barX, barY + 30);
        }

        // Betonierrichtung links
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Betonier-', 24, 96);
        ctx.fillText('richtung ↑', 24, 112);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(58, 122, 6, 54);
        ctx.fillRect(50, 128, 22, 5);

        // Maße rechts (sauber getrennt ohne Überlappung)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.fillText('Beton: ' + scenario.concrete, 412, 54);
        ctx.fillText('Höhe h = ' + scenario.hMm + ' mm', 412, 76);
        ctx.fillText('Stab y = ' + scenario.barDistFromBottomMm + ' mm', 412, 98);
        if (modTopMm > 0) {
          ctx.fillStyle = '#F59E0B';
          ctx.fillText('oben ' + modTopMm + ' mm (mäßig)', 412, 132);
        }
        ctx.fillStyle = '#2EC4B6';
        ctx.fillText('unten ' + (scenario.hMm - modTopMm) + ' mm (gut)', 412, 154);

        if (opts.spickzettelActive) {
          ctx.fillStyle = '#FACC15';
          ctx.fillText('Ziel f_bd ≈ ' + expectedFbd.toFixed(2), 412, 192);
        }
      };

      evaluate = function () {
        if (!state.selectedZone) {
          return { ok: false, incomplete: true, feedback: 'Bitte wähle zuerst die Verbundzone (gut oder mäßig)!' };
        }
        var zoneOk = (state.selectedZone === 'good') === expectedBond.good;
        var fbdOk = Math.abs(state.fbdVal - expectedFbd) <= 0.14;
        if (zoneOk && fbdOk) {
          return {
            ok: true,
            feedback: 'Perfekt! ' + expectedBond.label + ', f_bd = ' + expectedFbd.toFixed(2).replace('.', ',') + ' N/mm². ' + expectedBond.reason
          };
        }
        damageMode = true;
        return {
          ok: false,
          feedback: 'Verbundfehler! Richtig ist: ' + expectedBond.label + ' mit f_bd = ' + expectedFbd.toFixed(2).replace('.', ',') + ' N/mm². ' + expectedBond.reason
        };
      };
    }

    // =========================================================================
    // 2. VERANKERUNGS-SCHMIEDE (Bezirk 2)
    // =========================================================================
    else if (challengeType === 'verankerungs_schmiede') {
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

      state = {
        form: 'straight',
        directSupport: false,
        lengthMm: 450
      };

      controls.innerHTML =
        '<div class="ctrl-group">' +
          '<label>1. Verankerungsform wählen (' + (scenario.isTension ? 'ZUGSTAB' : 'DRUCKSTAB') + ', Ø ' + scenario.dia + '):</label>' +
          '<div class="seg-btns">' +
            '<button type="button" class="seg-btn active" data-form="straight">Gerade (α₁=1,0)</button>' +
            '<button type="button" class="seg-btn" data-form="hook90">Winkelhaken 90°</button>' +
            '<button type="button" class="seg-btn" data-form="hook150">Haken 150°</button>' +
            '<button type="button" class="seg-btn" data-form="loop">Schlaufe</button>' +
          '</div>' +
        '</div>' +
        '<div class="ctrl-group row-split">' +
          '<label class="chk-lbl"><input type="checkbox" id="ch-direct-sup" /> Direkte Auflagerung (α₅ = 2/3) ansetzen</label>' +
          '<label>2. Länge l<sub>bd</sub>: <strong id="ch-lbd-val" class="mono">450 mm</strong></label>' +
        '</div>' +
        '<div class="ctrl-group">' +
          '<input type="range" id="ch-lbd-range" min="120" max="1150" step="5" value="450" />' +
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

      drawFrame = function () {
        var w = canvas.width;
        var h = canvas.height;
        ctx.fillStyle = '#090E17';
        ctx.fillRect(0, 0, w, h);

        // Balken + Endauflager
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(40, 46, 380, 120);
        ctx.fillStyle = '#334155';
        ctx.fillRect(300, 166, 120, 62);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.strokeRect(40, 46, 380, 120);

        // Auflagerlinie
        ctx.strokeStyle = '#FACC15';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(300, 40);
        ctx.lineTo(300, 190);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bewehrungsstab
        var barY = 144;
        var pxLen = Math.round((state.lengthMm / 1150) * 185);
        var startX = 48;
        var endX = Math.min(410, 240 + pxLen);

        ctx.strokeStyle = damageMode ? '#EF4444' : (scenario.isTension ? '#38BDF8' : '#F59E0B');
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(startX, barY);
        ctx.lineTo(endX, barY);
        if (state.form === 'hook90') {
          ctx.lineTo(endX, barY - 46);
        } else if (state.form === 'hook150') {
          ctx.lineTo(endX, barY - 38);
          ctx.lineTo(endX - 24, barY - 22);
        } else if (state.form === 'loop') {
          ctx.lineTo(endX, barY - 52);
          ctx.lineTo(endX - 60, barY - 52);
        }
        ctx.stroke();

        // Schadensbild: Absprengung oder Herausziehen
        if (damageMode) {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(endX - 18, barY - 50);
          ctx.lineTo(endX + 12, barY + 18);
          ctx.moveTo(endX - 8, barY - 12);
          ctx.lineTo(endX + 18, barY - 36);
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.fillText(!scenario.isTension && state.form !== 'straight' ? 'BETONABDECKUNG ABGESPRENGT!' : 'VERANKERUNGSBRUCH!', 180, 32);
        }

        // Info rechts
        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.fillText('Beton: ' + scenario.concrete, 434, 60);
        ctx.fillText('Stab: Ø ' + scenario.dia + ' mm', 434, 80);
        ctx.fillText(scenario.isTension ? 'Beanspr.: ZUG' : 'Beanspr.: DRUCK', 434, 100);
        ctx.fillText('c_d = ' + scenario.cdMm + ' mm', 434, 120);
        ctx.fillText('Verbund: ' + (scenario.isGoodBond ? 'gut' : 'mäßig'), 434, 140);
        ctx.fillStyle = '#FACC15';
        ctx.fillText('l_bd = ' + state.lengthMm + ' mm', 434, 170);
        if (opts.spickzettelActive) {
          ctx.fillStyle = '#34D399';
          ctx.fillText('Ziel ≈ ' + Math.round(targetRes.lbd) + ' mm', 434, 195);
        }
      };

      evaluate = function () {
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
          damageMode = true;
          return { ok: false, feedback: userRes.reason };
        }
        if (scenario.requiredForm === 'loop' && state.form !== 'loop') {
          damageMode = true;
          return { ok: false, feedback: 'Hier ist die Schlaufenverankerung (α₁ = 0,5 bei D ≥ 15 Ø, c_d > 3 Ø) gefordert!' };
        }
        if (scenario.allowAnyBentTension && state.form === 'straight') {
          damageMode = true;
          return { ok: false, feedback: 'Gerade Verankerung passt hier nicht platzsparend – wähle Winkelhaken, Haken oder Schlaufe (α₁ = 0,7)!' };
        }
        if (scenario.isDirectSupport && !state.directSupport) {
          damageMode = true;
          return { ok: false, feedback: 'Direkte Auflagerung vergessen! Bei direkter Lagerung darf α₅ = 2/3 angesetzt werden (Skript S. 166).' };
        }
        if (!scenario.isDirectSupport && state.directSupport) {
          damageMode = true;
          return { ok: false, feedback: 'Hier liegt KEINE direkte Auflagerung vor – α₅ = 2/3 wäre unsicher/unzulässig!' };
        }

        var minAllowed = Math.max(targetRes.lbMin, targetRes.lbd * 0.93);
        var maxAllowed = targetRes.lbd * 1.28;
        if (state.lengthMm < minAllowed) {
          damageMode = true;
          return {
            ok: false,
            feedback: 'Zu kurz! Mit ' + state.lengthMm + ' mm versagt der Verbund. Erforderlich: l_bd = ' + Math.round(targetRes.lbd) + ' mm (l_b,min = ' + Math.round(targetRes.lbMin) + ' mm).'
          };
        }
        if (state.lengthMm > maxAllowed) {
          return {
            ok: false,
            feedback: 'Statisch zwar sicher, aber stark unwirtschaftlich! Sollwert ist l_bd ≈ ' + Math.round(targetRes.lbd) + ' mm (deine Wahl: ' + state.lengthMm + ' mm).'
          };
        }
        return {
          ok: true,
          feedback: 'Normgerecht & wirtschaftlich verankert! l_b,rqd = ' + Math.round(targetRes.lbRqd) + ' mm → l_bd = ' + Math.round(targetRes.lbd) + ' mm (l_b,min = ' + Math.round(targetRes.lbMin) + ' mm).'
        };
      };
    }

    // =========================================================================
    // 3. ZUGKRAFTDECKUNGS-KRAN (Bezirk 3)
    // =========================================================================
    else if (challengeType === 'zugkraft_kran') {
      var targetShift = EC2.calcShiftAndSupport({
        zMm: scenario.zMm,
        dMm: scenario.dMm,
        cotTheta: scenario.cotTheta,
        cotAlpha: scenario.cotAlpha,
        vEdKn: scenario.vEdKn,
        nEdKn: scenario.nEdKn,
        isSlab: scenario.isSlab
      });

      state = {
        alMm: 200,
        supportSharePct: 25,
        fsdKn: Math.round(targetShift.fsdKn)
      };

      controls.innerHTML =
        '<div class="ctrl-group">' +
          '<label>1. Versatzmaß a<sub>l</sub> einstellen: <strong id="ch-al-val" class="mono">200 mm</strong></label>' +
          '<input type="range" id="ch-al-range" min="0" max="800" step="10" value="200" />' +
        '</div>' +
        '<div class="ctrl-group row-split">' +
          '<div><label>2. Feldbewehrung bis Auflager:</label>' +
            '<select id="ch-share-sel">' +
              '<option value="0">0 % (alle gestaffelt)</option>' +
              '<option value="25" selected>25 % (1 von 4 Stäben)</option>' +
              '<option value="50">50 % (2 von 4 Stäben)</option>' +
              '<option value="100">100 % durchlaufend</option>' +
            '</select>' +
          '</div>' +
          '<div><label>3. Endauflager-Zugkraft F<sub>sd</sub> [kN]:</label>' +
            '<input type="number" id="ch-fsd-inp" step="0.5" value="' + Math.round(targetShift.fsdKn) + '" />' +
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

      drawFrame = function () {
        var w = canvas.width;
        var h = canvas.height;
        ctx.fillStyle = '#090E17';
        ctx.fillRect(0, 0, w, h);

        // Balkenansicht
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(36, 26, 360, 74);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.strokeRect(36, 26, 360, 74);

        // Fachwerkstreben im Balken
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (var tx = 56; tx < 340; tx += 70) {
          ctx.moveTo(tx, 92);
          ctx.lineTo(tx + 44, 34);
          ctx.lineTo(tx + 44, 92);
        }
        ctx.stroke();

        // Durchlaufende Stäbe unten
        ctx.strokeStyle = state.supportSharePct >= 25 ? '#FACC15' : '#EF4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (state.supportSharePct > 0) {
          ctx.moveTo(40, 94);
          ctx.lineTo(392, 94);
        } else {
          ctx.moveTo(100, 94);
          ctx.lineTo(332, 94);
        }
        ctx.stroke();

        // M/z Diagramm + verschobene F_s Linie
        var baseLineY = 122;
        var maxDepth = 88;
        ctx.strokeStyle = '#64748B';
        ctx.beginPath();
        ctx.moveTo(46, baseLineY);
        ctx.lineTo(386, baseLineY);
        ctx.stroke();

        // M/z Parabel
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

        // Verschobene F_s Linie (Versatzmaß a_l)
        var shiftPx = Math.round((state.alMm / 800) * 60);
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

        if (damageMode) {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(58, 98);
          ctx.lineTo(116, 32);
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.fillText('SCHUB-BIEGERISS AM AUFLAGER!', 90, 224);
        }

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '11px Consolas, monospace';
        ctx.fillText(scenario.isSlab ? 'Bauteil: PLATTE' : 'Bauteil: BALKEN', 415, 50);
        ctx.fillText('z = ' + scenario.zMm + ' mm', 415, 72);
        ctx.fillText('d = ' + scenario.dMm + ' mm', 415, 92);
        ctx.fillText('cot θ = ' + scenario.cotTheta.toFixed(1), 415, 112);
        ctx.fillText('V_Ed = ' + scenario.vEdKn + ' kN', 415, 132);
        ctx.fillStyle = '#38BDF8';
        ctx.fillText('— M_Ed / z', 415, 162);
        ctx.fillStyle = '#FACC15';
        ctx.fillText('— F_s (a_l=' + state.alMm + ')', 415, 182);
        if (opts.spickzettelActive) {
          ctx.fillStyle = '#34D399';
          ctx.fillText('Ziel a_l=' + Math.round(targetShift.alMm) + ', F_sd=' + round1(targetShift.fsdKn), 415, 206);
        }
      };

      evaluate = function () {
        var alOk = Math.abs(state.alMm - targetShift.alMm) <= Math.max(25, targetShift.alMm * 0.06);
        var shareOk = state.supportSharePct >= 25;
        var fsdOk = Math.abs(state.fsdKn - targetShift.fsdKn) <= Math.max(6, targetShift.fsdKn * 0.04);
        if (alOk && shareOk && fsdOk) {
          return {
            ok: true,
            feedback: 'Saubere Zugkraftdeckung! a_l = ' + Math.round(targetShift.alMm) + ' mm, F_sd = ' + round1(targetShift.fsdKn) + ' kN (≥ 0,5·V_Ed = ' + round1(targetShift.fsdMinKn) + ' kN) und ≥ 25 % zum Auflager.'
          };
        }
        damageMode = true;
        var reasons = [];
        if (!alOk) reasons.push('Versatzmaß a_l = ' + Math.round(targetShift.alMm) + ' mm');
        if (!shareOk) reasons.push('mind. 25 % der Feldbewehrung bis Auflager führen');
        if (!fsdOk) reasons.push('F_sd = ' + round1(targetShift.fsdKn) + ' kN');
        return {
          ok: false,
          feedback: 'Zugkraftdeckung unzureichend! Gefordert: ' + reasons.join(' · ') + '.'
        };
      };
    }

    // =========================================================================
    // 4. STOSS-BAUSTELLE (Bezirk 4)
    // =========================================================================
    else if (challengeType === 'stoss_baustelle') {
      var expectedShare = scenario.isTension ? 25 : 100;
      var targetL0Res = EC2.calcL0({
        dia: scenario.dia,
        fck: scenario.fck,
        isGoodBond: scenario.isGoodBond,
        isTension: scenario.isTension,
        spliceSharePct: expectedShare,
        largeSpacing: scenario.largeSpacing
      });

      state = {
        staggered: true, // true = 25% (<=33%), false = 100% (>33%)
        alpha6: targetL0Res.alpha6,
        l0Mm: 700,
        transverseSteel: false,
        outerBars: false
      };

      controls.innerHTML =
        '<div class="ctrl-group row-split">' +
          '<div><label>1. Stoßanordnung:</label>' +
            '<select id="ch-stagger-sel">' +
              '<option value="25" selected>Versetzt (25 % je Schnitt ≤ 33 %)</option>' +
              '<option value="100">Unversetzt (100 % je Schnitt &gt; 33 %)</option>' +
            '</select>' +
          '</div>' +
          '<div><label>2. Beiwert α₆ (Tab. 6-10):</label>' +
            '<select id="ch-a6-sel">' +
              '<option value="1.0">1,0</option>' +
              '<option value="1.2">1,2</option>' +
              '<option value="1.4" selected>1,4</option>' +
              '<option value="2.0">2,0</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="ctrl-group">' +
          '<label>3. Übergreifungslänge l<sub>0</sub>: <strong id="ch-l0-val" class="mono">700 mm</strong></label>' +
          '<input type="range" id="ch-l0-range" min="200" max="1650" step="5" value="700" />' +
        '</div>' +
        '<div class="ctrl-group row-split">' +
          '<label class="chk-lbl"><input type="checkbox" id="ch-trans-st" /> Querbewehrung ΣA<sub>st</sub> ≥ 1,0 A<sub>s</sub> vorsehen</label>' +
          '<label class="chk-lbl"><input type="checkbox" id="ch-outer-st" /> Druckstoß-Zusatzstäbe (4 Ø außerhalb)</label>' +
        '</div>';

      controls.querySelector('#ch-stagger-sel').addEventListener('change', function () {
        state.staggered = this.value === '25';
      });
      var a6Sel = controls.querySelector('#ch-a6-sel');
      a6Sel.value = targetL0Res.alpha6.toFixed(1);
      state.alpha6 = parseFloat(a6Sel.value);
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

      drawFrame = function () {
        var w = canvas.width;
        var h = canvas.height;
        ctx.fillStyle = '#090E17';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#141D2F';
        ctx.fillRect(24, 24, 380, 200);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(24, 24, 380, 200);

        // 4 Bewehrungsstäbe in Draufsicht
        var lapPx = Math.round((state.l0Mm / 1650) * 140);
        for (var b = 0; b < 4; b++) {
          var by = 58 + b * 40;
          var lapCenter = state.staggered ? (105 + b * 68) : 210;
          var lapStart = lapCenter - lapPx / 2;
          var lapEnd = lapCenter + lapPx / 2;

          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(36, by);
          ctx.lineTo(lapEnd, by);
          ctx.stroke();

          ctx.strokeStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(lapStart, by + 7);
          ctx.lineTo(392, by + 7);
          ctx.stroke();

          // Querbewehrung im Stoßbereich
          if (state.transverseSteel) {
            ctx.strokeStyle = '#34D399';
            ctx.lineWidth = 2;
            for (var qx = lapStart + 6; qx <= lapEnd - 4; qx += 18) {
              ctx.beginPath();
              ctx.moveTo(qx, by - 6);
              ctx.lineTo(qx, by + 13);
              ctx.stroke();
            }
          }
          if (state.outerBars) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(lapStart - 12, by - 6);
            ctx.lineTo(lapStart - 12, by + 13);
            ctx.moveTo(lapEnd + 12, by - 6);
            ctx.lineTo(lapEnd + 12, by + 13);
            ctx.stroke();
          }
        }

        if (damageMode) {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(150, 44);
          ctx.lineTo(250, 208);
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.fillText('LÄNGS-SPALTRISS IM STOSS!', 120, 214);
        }

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '11px Consolas, monospace';
        ctx.fillText('Beton: ' + scenario.concrete, 420, 50);
        ctx.fillText('Ø ' + scenario.dia + ' mm · ' + (scenario.isTension ? 'ZUG' : 'DRUCK'), 420, 72);
        ctx.fillText(scenario.largeSpacing ? 'a ≥ 8 Ø & c₁ ≥ 4 Ø' : 'enger Abstand a < 8 Ø', 420, 94);
        ctx.fillStyle = '#FACC15';
        ctx.fillText('l_0 = ' + state.l0Mm + ' mm', 420, 126);
        if (opts.spickzettelActive) {
          ctx.fillStyle = '#34D399';
          ctx.fillText('α₆=' + targetL0Res.alpha6.toFixed(1) + ', l_0≈' + Math.round(targetL0Res.l0), 420, 152);
        }
      };

      evaluate = function () {
        var chosenShare = state.staggered ? 25 : 100;
        var userRes = EC2.calcL0({
          dia: scenario.dia,
          fck: scenario.fck,
          isGoodBond: scenario.isGoodBond,
          isTension: scenario.isTension,
          spliceSharePct: chosenShare,
          largeSpacing: scenario.largeSpacing
        });
        if (scenario.isTension && !state.staggered) {
          return { ok: false, feedback: 'Für optimierte Übergreifung bitte versetzte Anordnung (≤ 33 % gestoßen) wählen – das reduziert α₆ deutlich!' };
        }
        if (Math.abs(state.alpha6 - userRes.alpha6) > 0.05) {
          damageMode = true;
          return { ok: false, feedback: 'Falscher Beiwert α₆! Nach Tab. 6-10 gilt hier α₆ = ' + userRes.alpha6.toFixed(1).replace('.', ',') + '.' };
        }
        if (state.l0Mm < userRes.l0 * 0.94 || state.l0Mm > userRes.l0 * 1.25) {
          damageMode = true;
          return { ok: false, feedback: 'Übergreifungslänge unpassend! Erforderlich: l_0 = ' + Math.round(userRes.l0) + ' mm (l_0,min = ' + Math.round(userRes.l0Min) + ' mm).' };
        }
        if (userRes.needsExtraTransverse && !state.transverseSteel) {
          damageMode = true;
          return { ok: false, feedback: 'Querbewehrung fehlt! Bei Ø ≥ 20 mm oder Stoßanteil ≥ 25 % ist ΣA_st ≥ 1,0 A_s nötig (Kap. 6.8.1, S. 171).' };
        }
        if (userRes.needsCompressionOuterBars && !state.outerBars) {
          damageMode = true;
          return { ok: false, feedback: 'Beim Druckstoß fehlt je ein Querbewehrungsstab außerhalb des Stoßendes (Abstand ≤ 4 Ø, Abb. 6-22 b, S. 171)!' };
        }
        return {
          ok: true,
          feedback: 'Stoß perfekt ausgebildet! α₆ = ' + userRes.alpha6.toFixed(1).replace('.', ',') + ', l_0 = ' + Math.round(userRes.l0) + ' mm inkl. normgerechter Querbewehrung.'
        };
      };
    }

    // =========================================================================
    // 5. SONDERSTOSS-PRÜFSTAND (Bezirk 5)
    // =========================================================================
    else {
      if (scenario.subtype === 'bundle') {
        var bRes = EC2.calcBundleDia(scenario.dia, scenario.nb, false);
        state = { diaN: 34.6, fixChoice: '' };
        controls.innerHTML =
          '<div class="ctrl-group row-split">' +
            '<div><label>1. Vergleichsdurchmesser Ø<sub>n</sub> = Ø·√n<sub>b</sub> [mm]:</label>' +
              '<input type="number" id="ch-dian-inp" step="0.1" value="30.0" />' +
            '</div>' +
            '<div><label>2. Normgerechte Korrektur wählen:</label>' +
              '<select id="ch-bundle-fix">' +
                '<option value="">-- Bitte wählen --</option>' +
                '<option value="ok">Gerade Einzelstab-Verankerung + c_nom &gt; 35 mm</option>' +
                '<option value="hook">Gemeinsamer 15 Ø-Haken + c_nom = 28 mm lassen</option>' +
                '<option value="weld">Bündelenden komplett verschweißen</option>' +
              '</select>' +
            '</div>' +
          '</div>';
        controls.querySelector('#ch-dian-inp').addEventListener('input', function () {
          state.diaN = parseFloat(this.value) || 0;
        });
        controls.querySelector('#ch-bundle-fix').addEventListener('change', function () {
          state.fixChoice = this.value;
        });
        drawFrame = function () {
          var w = canvas.width, h = canvas.height;
          ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1E293B'; ctx.fillRect(40, 34, 340, 180);
          ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2; ctx.strokeRect(40, 34, 340, 180);
          // 3 Stäbe Bündel + gebogener Fehler
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(105, 118, 28, 28);
          ctx.fillRect(135, 118, 28, 28);
          ctx.fillRect(120, 90, 28, 28);
          ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(220, 145); ctx.lineTo(340, 145); ctx.lineTo(340, 90); ctx.stroke();
          ctx.fillStyle = '#EF4444'; ctx.font = 'bold 11px Consolas, monospace';
          ctx.fillText('PLAN-FEHLER: c_nom=28mm & Winkelhaken!', 70, 56);
          if (damageMode) ctx.fillText('BETONDECKUNG ABGESPRENGT!', 100, 198);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillText('Bündel: ' + scenario.nb + ' × Ø ' + scenario.dia + ' mm', 402, 70);
          ctx.fillText('geplant: c_nom = ' + scenario.proposedCoverMm + ' mm', 402, 92);
          if (opts.spickzettelActive) {
            ctx.fillStyle = '#34D399';
            ctx.fillText('Ø_n = ' + round1(bRes.diaN) + ' mm', 402, 124);
          }
        };
        evaluate = function () {
          var diaOk = Math.abs(state.diaN - bRes.diaN) <= 1.0;
          var fixOk = state.fixChoice === 'ok';
          if (diaOk && fixOk) {
            return { ok: true, feedback: 'Richtig! Ø_n = 20·√3 = 34,6 mm (≤ 55 mm), c_nom > Ø_n und nur gerade Einzelstab-Verankerung (Skript S. 183).' };
          }
          damageMode = true;
          return { ok: false, feedback: 'Fehler! Ø_n = ' + round1(bRes.diaN) + ' mm → es sind nur gerade Einzelstab-Verankerungen zulässig und c_nom > 35 mm nötig (S. 183).' };
        };
      } else if (scenario.subtype === 'mesh') {
        var mRes = EC2.calcMeshL0(scenario.asVorhCm2m, scenario.sqMm, scenario.dia, scenario.fck, true);
        var transMin = EC2.getMeshTransverseMinLap(scenario.dia);
        state = { alpha7: 1.2, l0Mm: 480, transRule: '' };
        controls.innerHTML =
          '<div class="ctrl-group row-split">' +
            '<div><label>1. α₇ = 0,4 + a<sub>s,vorh</sub>/8:</label>' +
              '<input type="number" id="ch-a7-inp" step="0.1" value="1.2" />' +
            '</div>' +
            '<div><label>2. Querstoß Tab. 6-11 (Ø ' + scenario.dia + '):</label>' +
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
            '<label>3. Längs-Übergreifung l<sub>0</sub>: <strong id="ch-ml0-val" class="mono">480 mm</strong></label>' +
            '<input type="range" id="ch-ml0-range" min="200" max="850" step="5" value="480" />' +
          '</div>';
        controls.querySelector('#ch-a7-inp').addEventListener('input', function () {
          state.alpha7 = parseFloat(this.value) || 0;
        });
        controls.querySelector('#ch-mesh-trans').addEventListener('change', function () {
          state.transRule = this.value;
        });
        var ml0R = controls.querySelector('#ch-ml0-range');
        var ml0L = controls.querySelector('#ch-ml0-val');
        ml0R.addEventListener('input', function () {
          state.l0Mm = parseInt(this.value, 10);
          ml0L.textContent = state.l0Mm + ' mm';
        });
        drawFrame = function () {
          var w = canvas.width, h = canvas.height;
          ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#141D2F'; ctx.fillRect(28, 30, 355, 185);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(28, 30, 355, 185);
          // 2-Ebenen-Mattenstoß Längsschnitt (Abb. 6-23 b)
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(42, 128); ctx.lineTo(260, 128); ctx.stroke();
          ctx.strokeStyle = '#FACC15';
          ctx.beginPath(); ctx.moveTo(150, 114); ctx.lineTo(368, 114); ctx.stroke();
          // Querstäbe als Punkte
          ctx.fillStyle = '#CBD5E1';
          for (var qx = 60; qx <= 240; qx += 40) ctx.fillRect(qx - 3, 121, 6, 6);
          for (var qx2 = 165; qx2 <= 350; qx2 += 40) ctx.fillRect(qx2 - 3, 107, 6, 6);
          if (damageMode) {
            ctx.fillStyle = '#EF4444'; ctx.font = 'bold 11px Consolas, monospace';
            ctx.fillText('MATTENSTOSS ZU KURZ / RISS!', 105, 195);
          }
          ctx.fillStyle = '#CBD5E1'; ctx.font = '11px Consolas, monospace';
          ctx.fillText('2-Ebenen-Mattenstoß', 402, 56);
          ctx.fillText('a_s,vorh = ' + scenario.asVorhCm2m + ' cm²/m', 402, 78);
          ctx.fillText('Ø ' + scenario.dia + ' · ' + scenario.concrete, 402, 98);
          ctx.fillText('l_b,rqd = ' + Math.round(mRes.lbRqd) + ' mm', 402, 118);
          if (opts.spickzettelActive) {
            ctx.fillStyle = '#34D399';
            ctx.fillText('α₇=' + round2(mRes.alpha7) + ', l_0≈' + Math.round(mRes.l0), 402, 148);
          }
        };
        evaluate = function () {
          var a7Ok = Math.abs(state.alpha7 - mRes.alpha7) <= 0.08;
          var l0Ok = state.l0Mm >= mRes.l0 * 0.94 && state.l0Mm <= mRes.l0 * 1.25;
          var trOk = state.transRule === String(transMin.minMm);
          if (a7Ok && l0Ok && trOk) {
            return { ok: true, feedback: 'Mattenstoß normgerecht! α₇ = ' + round2(mRes.alpha7) + ', l_0 = ' + Math.round(mRes.l0) + ' mm, Querstoß ≥ ' + transMin.minMm + ' mm / ' + transMin.minMeshes + ' Maschen.' };
          }
          damageMode = true;
          return { ok: false, feedback: 'Nicht bestanden! Soll: α₇ = ' + round2(mRes.alpha7) + ', l_0 = ' + Math.round(mRes.l0) + ' mm und Querstoß ≥ ' + transMin.minMm + ' mm (Tab. 6-11, S. 183).' };
        };
      } else {
        // coupler vs weld
        state = { choice: '' };
        controls.innerHTML =
          '<div class="ctrl-group">' +
            '<label>Welche fachliche Entscheidung rettet den dynamisch belasteten Anschluss Ø 28?</label>' +
            '<div class="seg-btns">' +
              '<button type="button" class="seg-btn" data-c="muffe">Schraubmuffe / Klemmanschluss (mit abZ) statt Schweißen in der Krümmung</button>' +
              '<button type="button" class="seg-btn" data-c="weld_in">Schweißnaht auf die Krümmungs-Innenseite verlegen</button>' +
              '<button type="button" class="seg-btn" data-c="warm">Stab mit Brenner (&gt; 500 °C) warm biegen und ohne Muffe stoßen</button>' +
            '</div>' +
          '</div>';
        var cBtns = controls.querySelectorAll('[data-c]');
        for (var m = 0; m < cBtns.length; m++) {
          cBtns[m].addEventListener('click', function () {
            state.choice = this.getAttribute('data-c');
            for (var n = 0; n < cBtns.length; n++) {
              cBtns[n].classList.toggle('active', cBtns[n].getAttribute('data-c') === state.choice);
            }
          });
        }
        drawFrame = function () {
          var w = canvas.width, h = canvas.height;
          ctx.fillStyle = '#090E17'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1E293B'; ctx.fillRect(40, 34, 340, 180);
          ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2; ctx.strokeRect(40, 34, 340, 180);
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(70, 90); ctx.lineTo(260, 90); ctx.arc(260, 120, 30, -Math.PI / 2, 0); ctx.lineTo(290, 185); ctx.stroke();
          ctx.fillStyle = state.choice === 'muffe' ? '#34D399' : '#EF4444';
          ctx.fillRect(246, 78, 28, 22);
          ctx.fillStyle = '#CBD5E1'; ctx.font = '11px Consolas, monospace';
          ctx.fillText(state.choice === 'muffe' ? 'Schraubmuffe (abZ)' : 'Schweißung a < 4 Ø!', 402, 84);
          if (damageMode) {
            ctx.fillStyle = '#EF4444'; ctx.fillText('SPRÖDBRUCH IN WÄRMEZONE!', 95, 198);
          }
        };
        evaluate = function () {
          if (state.choice === 'muffe') {
            return { ok: true, feedback: 'Korrekt! Schweißen im Biegebereich unter dynamischer Last (D bis 500 Ø / Versprödung) wird durch mechanische Kupplung (abZ) sauber vermieden (S. 161, 174–178).' };
          }
          damageMode = true;
          return { ok: false, feedback: 'Unzulässig! Schweißen im Biegebereich (Innenseite sogar D ≥ 500 Ø!) bzw. Warmbiegen ≥ 500 °C (f_yk sinkt auf 250 N/mm²) schwächt das Bauteil massiv.' };
        };
      }
    }

    function loop() {
      if (destroyed) return;
      damageTick++;
      drawFrame(damageTick);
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
      var res = evaluate();
      if (res.incomplete) {
        showHint(res.feedback);
        return;
      }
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
    mountInteractiveChallenge: mountInteractiveChallenge
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
