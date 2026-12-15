(function (root) {
  'use strict';

  var CB = null;
  var EC2 = null;
  var PA = null;
  var SFX = null;
  var GE = null;
  var CH = null;
  var MR = null;
  var SKIP_INTRO_KEY = 'betonopoly_skip_intro';

  var engine = null;
  var renderer = null;
  var animTick = 0;
  var boardRaf = null;
  var podiumRaf = null;
  var activeChallengeHandle = null;
  var activeTimerId = null;
  var autoMoveTimerId = null;
  var activeNumericInput = null;
  var checkVerifiedState = {};

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function rt(str) {
    return MR ? MR.renderRichText(str) : escapeHtml(str);
  }

  function clearTimer() {
    if (activeTimerId) {
      clearInterval(activeTimerId);
      activeTimerId = null;
    }
  }

  function clearUiTimers() {
    if (autoMoveTimerId) {
      clearTimeout(autoMoveTimerId);
      autoMoveTimerId = null;
    }
  }

  function closeModal() {
    clearTimer();
    if (activeChallengeHandle) {
      activeChallengeHandle.destroy();
      activeChallengeHandle = null;
    }
    activeNumericInput = null;
    var modal = $('modal-backdrop');
    if (modal) modal.classList.add('hidden');
    var body = $('modal-body');
    if (body) body.innerHTML = '';
  }

  function openModal(title, badgeHtml, bodyHtml, wide) {
    closeModal();
    var box = $('modal-box');
    box.className = 'modal-box' + (wide ? ' modal-wide' : '');
    $('modal-title').textContent = title;
    $('modal-badge').innerHTML = badgeHtml || '';
    $('modal-body').innerHTML = bodyHtml;
    $('modal-backdrop').classList.remove('hidden');
    return $('modal-body');
  }

  // =========================================================================
  // STARTBILDSCHIRM
  // =========================================================================
  function initStartScreen() {
    var titleCanvas = $('title-trophy-canvas');
    if (titleCanvas && PA) {
      var tctx = titleCanvas.getContext('2d');
      var sprites = PA.getSprites();
      tctx.imageSmoothingEnabled = false;
      tctx.fillStyle = '#090E17';
      tctx.fillRect(0, 0, titleCanvas.width, titleCanvas.height);
      if (sprites && sprites.helmet && sprites.vest) {
        tctx.drawImage(sprites.helmet, 18, 12, 56, 48);
        tctx.drawImage(sprites.vest, 92, 10, 52, 52);
      }
    }

    var modeRadios = document.querySelectorAll('input[name="game-mode"]');
    function refreshPlayerInputs() {
      var mode = document.querySelector('input[name="game-mode"]:checked').value;
      var hsBox = $('cfg-hotseat-box');
      var aiBox = $('cfg-ai-box');
      var soloHint = $('cfg-solo-box');
      hsBox.classList.toggle('hidden', mode !== 'hotseat');
      aiBox.classList.toggle('hidden', mode !== 'ai');
      soloHint.classList.toggle('hidden', mode !== 'solo');
    }
    for (var i = 0; i < modeRadios.length; i++) {
      modeRadios[i].addEventListener('change', refreshPlayerInputs);
    }
    refreshPlayerInputs();

    $('hs-count').addEventListener('change', function () {
      var n = parseInt(this.value, 10);
      for (var k = 1; k <= 4; k++) {
        $('hs-p' + k + '-row').classList.toggle('hidden', k > n);
      }
    });

    $('btn-start-game').addEventListener('click', function () {
      SFX.playClick();
      var mode = document.querySelector('input[name="game-mode"]:checked').value;
      var maxRounds = parseInt(document.querySelector('input[name="round-limit"]:checked').value, 10);
      var learningMode = document.querySelector('input[name="didactic-mode"]:checked').value === 'learn';
      var players = [];
      var aiLevel = $('ai-level').value;

      if (mode === 'hotseat') {
        var count = parseInt($('hs-count').value, 10);
        for (var i = 1; i <= count; i++) {
          var nm = $('hs-p' + i + '-name').value.trim() || ('Team ' + i);
          players.push({ name: nm, isAI: false, colorIdx: i - 1 });
        }
      } else if (mode === 'ai') {
        var humanName = $('ai-human-name').value.trim() || 'Bauleiter:in';
        players.push({ name: humanName, isAI: false, colorIdx: 0 });
        var botCount = parseInt($('ai-bot-count').value, 10);
        var botNames = ['TUHH-Bot Elbe', 'Alster-Statik KI', 'Harburg-Bau AG'];
        for (var b = 0; b < botCount; b++) {
          players.push({
            name: botNames[b] + ' (' + GE.AI_PROFILES[aiLevel].label + ')',
            isAI: true,
            aiAccuracy: GE.AI_PROFILES[aiLevel].accuracy,
            colorIdx: b + 1
          });
        }
      } else {
        var soloName = $('solo-name').value.trim() || 'Solo-Bauleiter:in';
        players.push({ name: soloName, isAI: false, colorIdx: 0 });
      }

      startSession({
        mode: mode,
        maxRounds: maxRounds,
        learningMode: learningMode,
        aiLevel: aiLevel,
        players: players
      });
    });

    $('btn-title-help').addEventListener('click', function () { SFX.playClick(); openQuickGuideModal({ isStartBriefing: false }); });
    $('btn-title-training').addEventListener('click', function () { SFX.playClick(); openTrainingMenu(); });
    $('btn-title-handbook').addEventListener('click', function () { SFX.playClick(); openHandbookModal(); });
    $('btn-title-review').addEventListener('click', function () { SFX.playClick(); openReviewModal(); });
  }

  function triggerRollDice() {
    if (!engine) return;
    var st = engine.getState();
    var cur = engine.getCurrentPlayer();
    if (!st || !cur || cur.isAI || st.phase !== 'ready') return;
    clearUiTimers();
    engine.rollDice(function () {
      if (!engine) return;
      var curNow = engine.getCurrentPlayer();
      if (curNow && !engine.hasStepModTool(curNow)) {
        autoMoveTimerId = setTimeout(function () {
          autoMoveTimerId = null;
          if (!engine) return;
          var s = engine.getState();
          if (s && s.phase === 'rolled') {
            triggerExecuteMove();
          }
        }, 550);
      }
    });
  }

  function triggerExecuteMove() {
    clearUiTimers();
    if (!engine) return;
    var st = engine.getState();
    var cur = engine.getCurrentPlayer();
    if (!st || !cur || cur.isAI || st.phase !== 'rolled') return;
    SFX.playClick();
    engine.executeMove(handleTileArrival);
  }

  function startSession(config) {
    clearUiTimers();
    $('screen-title').classList.add('hidden');
    $('screen-game').classList.remove('hidden');

    if (podiumRaf) { cancelAnimationFrame(podiumRaf); podiumRaf = null; }

    engine = GE.createGameEngine({
      onUpdate: function (state, ev) {
        renderHUD();
        if (ev === 'ended') {
          showVictoryScreen();
        }
      },
      onPopup: function (tileIdx, text, color) {
        if (renderer) renderer.addPopup(tileIdx, text, color);
      }
    });

    var canvas = $('board-canvas');
    renderer = new PA.BoardRenderer(canvas, function (tileIdx) {
      SFX.playClick();
      openTileInspector(tileIdx);
    }, {
      onCenterRoll: triggerRollDice,
      onCenterMove: triggerExecuteMove
    });

    engine.initGame(config);
    fitBoardCanvas();
    startBoardLoop();
    renderHUD();

    var skipIntro = false;
    try { skipIntro = root.localStorage && root.localStorage.getItem(SKIP_INTRO_KEY) === '1'; } catch (e) {}
    if (!skipIntro) {
      openQuickGuideModal({ isStartBriefing: true, onClose: checkTurnStart });
    } else {
      checkTurnStart();
    }
  }

  function fitBoardCanvas() {
    if (!renderer) return;
    var stage = $('board-stage');
    if (!stage) return;
    var r = stage.getBoundingClientRect();
    var size = Math.min(r.width - 12, r.height - 12);
    renderer.resize(Math.max(460, size));
  }

  function startBoardLoop() {
    if (boardRaf) cancelAnimationFrame(boardRaf);
    function frame() {
      animTick++;
      if (renderer && engine) {
        renderer.render(engine.getState(), animTick);
      }
      boardRaf = requestAnimationFrame(frame);
    }
    frame();
  }

  // =========================================================================
  // HUD & AKTIONEN
  // =========================================================================
  function renderHUD() {
    if (!engine) return;
    var st = engine.getState();
    var cur = engine.getCurrentPlayer();
    $('hud-round').textContent = 'Runde ' + st.round + ' / ' + st.maxRounds;
    $('hud-mode-pill').textContent = st.learningMode ? 'Lern-Modus (Kein Timer)' : 'Wettkampf-Modus';
    $('hud-mode-pill').className = 'pill ' + (st.learningMode ? 'pill-teal' : 'pill-amber');

    // Rangliste / Spieler-Karten
    var listEl = $('hud-players');
    listEl.innerHTML = st.players.map(function (p) {
      var pc = PA.PLAYER_COLORS[p.colorIdx];
      var isCur = p.id === cur.id;
      var nw = engine.calcNetWorth(p);
      var s3 = engine.countCompletedStage3(p.id);
      var acc = p.stats.answered > 0 ? Math.round((p.stats.correct / p.stats.answered) * 100) + '%' : '—';
      return '<div class="player-card' + (isCur ? ' active' : '') + '" style="border-left:4px solid ' + pc.hex + '">' +
        '<div class="pc-head">' +
          '<span class="pc-name">' + escapeHtml(p.name) + (p.detained ? ' <em class="tag-warn">BIB</em>' : '') + (p.skipTurns > 0 ? ' <em class="tag-warn">PAUSE</em>' : '') + '</span>' +
          '<span class="pc-cash mono">' + PA.formatEuro(p.budget) + '</span>' +
        '</div>' +
        '<div class="pc-meta">' +
          '<span>Bauwert: <b>' + PA.formatEuroShort(nw) + '</b></span>' +
          '<span>★ Großbau: <b>' + s3 + '/3</b></span>' +
          '<span>EC2: <b>' + acc + '</b></span>' +
        '</div>' +
      '</div>';
    }).join('');

    // Aktiver Spieler Werkzeuge
    var toolEl = $('hud-tools');
    if (cur.tools.length === 0) {
      toolEl.innerHTML = '<div class="muted-small">Keine Werkzeuge im Bauzug (gibt es bei START oder im Stahlhandel).</div>';
    } else {
      toolEl.innerHTML = cur.tools.map(function (tid, idx) {
        var tool = CB.TOOLS[tid];
        var usableNow = !cur.isAI && (
          (st.phase === 'ready' && tid === 'muffe') ||
          (st.phase === 'rolled' && (tid === 'feinvermessung' || tid === 'schnellbeton'))
        );
        return '<div class="tool-chip">' +
          '<div><strong>[' + tool.badge + '] ' + escapeHtml(tool.name) + '</strong><div class="muted-small">' + escapeHtml(tool.desc) + '</div></div>' +
          (usableNow ? '<button type="button" class="btn btn-xs btn-amber" data-use-tool="' + tid + '" data-idx="' + idx + '">Einsetzen</button>' : '') +
        '</div>';
      }).join('');

      var uBtns = toolEl.querySelectorAll('[data-use-tool]');
      for (var u = 0; u < uBtns.length; u++) {
        uBtns[u].addEventListener('click', function () {
          var tid = this.getAttribute('data-use-tool');
          SFX.playClick();
          if (tid === 'muffe') {
            openRemoteUpgradeModal(cur, true);
          } else if (tid === 'feinvermessung') {
            openStepModModal('feinvermessung', [-1, 1]);
          } else if (tid === 'schnellbeton') {
            openStepModModal('schnellbeton', [1, 2, 3]);
          }
        });
      }
    }

    // Hauptaktionsfeld
    var actBox = $('hud-action');
    var tile = CB.BOARD_TILES[cur.pos];
    if (cur.isAI) {
      actBox.innerHTML = '<div class="turn-banner">🤖 <b>' + escapeHtml(cur.name) + '</b> plant den nächsten Bauabschnitt …</div>';
    } else if (st.phase === 'ready') {
      actBox.innerHTML =
        '<div class="turn-banner">Am Zug: <b>' + escapeHtml(cur.name) + '</b> · Feld: <b>' + escapeHtml(tile.name) + '</b></div>' +
        '<button type="button" id="btn-roll-dice" class="btn btn-primary btn-lg full-w">🎲 Würfeln &amp; Bauen! (Leertaste)</button>';
      $('btn-roll-dice').addEventListener('click', triggerRollDice);
    } else if (st.phase === 'rolling') {
      actBox.innerHTML = '<div class="turn-banner">🎲 32-Bit Würfel rollt in der Arena …</div>';
    } else if (st.phase === 'rolled') {
      var hasToolPause = engine.hasStepModTool(cur);
      actBox.innerHTML =
        '<div class="turn-banner">Würfel: <b class="dice-num">' + st.lastRoll + '</b> → Zugweite: <b class="mono">' + st.pendingSteps + ' Felder</b>' +
        (hasToolPause ? ' <span class="muted-small">(Werkzeug unten nutzbar)</span>' : '') + '</div>' +
        '<button type="button" id="btn-execute-move" class="btn btn-gold btn-lg full-w">▶ ' + st.pendingSteps + ' Felder vorrücken</button>';
      $('btn-execute-move').addEventListener('click', triggerExecuteMove);
    } else if (st.phase === 'moving') {
      actBox.innerHTML = '<div class="turn-banner">🎥 BAU-CAM verfolgt Zug (' + st.pendingSteps + ' Schritte) …</div>';
    } else {
      actBox.innerHTML = '<div class="turn-banner">Baustellen-Entscheidung offen …</div>';
    }

    // Log
    var logEl = $('hud-log');
    logEl.innerHTML = st.logs.slice(0, 12).map(function (item) {
      return '<div class="log-item log-' + item.tone + '"><span class="mono">R' + item.round + '</span> ' + escapeHtml(item.msg) + '</div>';
    }).join('');
  }

  function openStepModModal(toolId, options) {
    var tool = CB.TOOLS[toolId];
    var html = '<p>' + escapeHtml(tool.desc) + '</p><div class="mod-btn-grid">' +
      options.map(function (d) {
        return '<button type="button" class="btn btn-amber" data-delta="' + d + '">' + (d >= 0 ? '+' + d : d) + ' Feld(er)</button>';
      }).join('') +
      '</div>';
    var body = openModal(tool.name, '<span class="pill pill-amber">Werkzeug</span>', html);
    var btns = body.querySelectorAll('[data-delta]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var delta = parseInt(this.getAttribute('data-delta'), 10);
        engine.modifyPendingSteps(toolId, delta);
        closeModal();
        renderHUD();
      });
    }
  }

  function checkTurnStart() {
    if (!engine) return;
    var st = engine.getState();
    if (st.phase === 'ended') return;
    var cur = engine.getCurrentPlayer();
    renderHUD();

    if (cur.skipTurns > 0) {
      if (cur.isAI) {
        setTimeout(function () {
          cur.skipTurns--;
          engine.log(cur.name + ' setzt 1 Runde aus (Moodle down).', 'warn');
          engine.endTurn();
          checkTurnStart();
        }, 650);
      } else {
        openModal('Moodle-Ausfall – Pause', '<span class="pill pill-warn">TUHH-Ereignis</span>',
          '<p><b>' + escapeHtml(cur.name) + '</b> muss diese Runde wegen Moodle-Störung aussetzen.</p>' +
          '<button type="button" id="btn-skip-ok" class="btn btn-primary">Verstanden</button>');
        $('btn-skip-ok').addEventListener('click', function () {
          cur.skipTurns--;
          closeModal();
          engine.endTurn();
          checkTurnStart();
        });
      }
      return;
    }

    if (cur.detained) {
      if (cur.isAI) {
        setTimeout(function () {
          cur.detained = false;
          engine.adjustBudget(cur, -80000, cur.pos);
          engine.log(cur.name + ' zahlt 80.000 € Nachbesserungsgebühr am Prüfungsamt.', 'warn');
          runAITurn();
        }, 650);
      } else {
        openDetentionModal(cur);
      }
      return;
    }

    if (cur.isAI) {
      setTimeout(runAITurn, 650);
    }
  }

  function openDetentionModal(player) {
    var html =
      '<p>Du sitzt in der <b>TUHH-Bibliothek / Prüfungsamt</b> („Dein zweites Zuhause“).</p>' +
      '<p>Wähle, wie du den Baustopp für diesen Zug aufhebst:</p>' +
      '<div class="stack-btns">' +
        '<button type="button" id="btn-det-ec2" class="btn btn-primary">📐 EC2-Freigabefrage lösen (0 € → sofort weiter!)</button>' +
        '<button type="button" id="btn-det-pay" class="btn btn-amber">💶 80.000 € Gebühr zahlen &amp; sofort weiter</button>' +
        '<button type="button" id="btn-det-wait" class="btn btn-secondary">⏳ 1 Runde in der Bib warten</button>' +
      '</div>';
    openModal('TUHH-Bibliothek / Prüfungsamt', '<span class="pill pill-warn">Baustopp</span>', html);
    $('btn-det-ec2').addEventListener('click', function () {
      var ev = engine.pickRescueOrEc2Event(player);
      presentChoiceTask(ev, player, null, 'Befreiung Prüfungsamt', function (ok) {
        if (ok) {
          player.detained = false;
          engine.log(player.name + ' besteht EC2-Freigabe an der TUHH-Bib!', 'ok');
          renderHUD();
        } else {
          engine.log(player.name + ' scheitert an der Freigabe und bleibt 1 Runde in der Bib.', 'warn');
          engine.endTurn();
          checkTurnStart();
        }
      });
    });
    $('btn-det-pay').addEventListener('click', function () {
      player.detained = false;
      engine.adjustBudget(player, -80000, player.pos);
      engine.log(player.name + ' zahlt 80.000 € Prüfungsamt-Freigabe.', 'warn');
      closeModal();
      renderHUD();
    });
    $('btn-det-wait').addEventListener('click', function () {
      player.detained = false;
      engine.log(player.name + ' paukt 1 Runde in der TUHH-Bib.', 'info');
      closeModal();
      engine.endTurn();
      checkTurnStart();
    });
  }

  // =========================================================================
  // KI-ZUGLOGIK
  // =========================================================================
  function runAITurn() {
    if (!engine) return;
    var st = engine.getState();
    var ai = engine.getCurrentPlayer();
    if (!ai || !ai.isAI || st.phase === 'ended') return;

    clearUiTimers();
    engine.rollDice(function () {
      autoMoveTimerId = setTimeout(function () {
        autoMoveTimerId = null;
        if (!engine) return;
        var curSt = engine.getState();
        if (curSt && curSt.phase === 'rolled') {
          engine.executeMove(function (tile, player) {
            resolveAITile(tile, player);
          });
        }
      }, 520);
    });
  }

  function resolveAITile(tile, ai) {
    var st = engine.getState();
    if (tile.type === 'start') {
      engine.adjustBudget(ai, 300000, 0);
      engine.giveTool(ai);
      engine.log(ai.name + ' landet direkt auf START: +300.000 €.', 'gold');
    } else if (tile.type === 'site') {
      var site = st.sites[tile.idx];
      if (site.ownerId === null && ai.budget >= tile.buy) {
        var task = engine.pickTask(tile.district, 1, ai);
        var ok = Math.random() < ai.aiAccuracy;
        engine.recordAnswer(ai, tile.district, ok, task);
        engine.adjustBudget(ai, -tile.buy, tile.idx);
        site.ownerId = ai.id;
        site.level = 1;
        if (ok) engine.adjustBudget(ai, 30000, tile.idx);
        engine.log(ai.name + ' kauft ' + tile.name + (ok ? ' (EC2 ✓)' : ' (mit Nachbesserung)') + '.', 'info');
      } else if (site.ownerId === ai.id && site.level < 3 && ai.budget >= tile.upgrade) {
        var nextLvl = site.level + 1;
        var uTask = engine.pickTask(tile.district, nextLvl, ai);
        var uOk = Math.random() < ai.aiAccuracy;
        engine.recordAnswer(ai, tile.district, uOk, uTask);
        if (uOk) {
          engine.adjustBudget(ai, -tile.upgrade, tile.idx);
          site.level = nextLvl;
          engine.log(ai.name + ' baut ' + tile.name + ' auf Stufe ' + nextLvl + ' aus!', nextLvl === 3 ? 'gold' : 'ok');
          if (nextLvl === 3 && renderer) renderer.spawnBurst(0.5, 0.5, '#FACC15');
        } else {
          engine.log(ai.name + ' scheitert beim Ausbau von ' + tile.name + '.', 'warn');
        }
      } else if (site.ownerId !== null && site.ownerId !== ai.id) {
        var owner = st.players[site.ownerId];
        var rent = tile.rent[site.level - 1] * (engine.hasDistrictMonopoly(owner.id, tile.district) ? 1.5 : 1);
        engine.adjustBudget(ai, -rent, tile.idx);
        engine.adjustBudget(owner, rent, tile.idx);
        engine.log(ai.name + ' zahlt ' + PA.formatEuro(rent) + ' Honorar an ' + owner.name + '.', 'warn');
      }
    } else if (tile.type === 'tuhh_event') {
      var card = engine.drawTuhhEvent();
      if (card.delta) engine.adjustBudget(ai, card.delta, tile.idx);
      if (card.kind === 'skip') ai.skipTurns += 1;
      if (card.kind === 'detention' || card.targetIdx === 6) {
        engine.moveToTile(ai, 6, false);
        if (card.kind === 'detention') ai.detained = true;
      }
      engine.log(ai.name + ' zieht TUHH-Karte: „' + card.title + '“.', 'info');
    } else if (tile.type === 'ec2_event') {
      var ev = engine.pickRescueOrEc2Event(ai);
      var evOk = Math.random() < ai.aiAccuracy;
      engine.recordAnswer(ai, ev.district, evOk, ev);
      engine.adjustBudget(ai, evOk ? 120000 : -70000, tile.idx);
      if (!evOk) st.richtfestPot += 70000;
      engine.log(ai.name + ' beim EC2-Check: ' + (evOk ? '+120.000 €' : '−70.000 €'), evOk ? 'ok' : 'warn');
    } else if (tile.type === 'richtfest') {
      engine.adjustBudget(ai, st.richtfestPot, tile.idx);
      engine.log(ai.name + ' räumt die Richtfest-Kasse ab: +' + PA.formatEuro(st.richtfestPot), 'gold');
      st.richtfestPot = 100000;
    } else if (tile.type === 'baustopp') {
      engine.moveToTile(ai, 6, false);
      ai.detained = true;
      engine.log(ai.name + ' erhält Baustopp und muss in die TUHH-Bib!', 'warn');
    }

    setTimeout(function () {
      engine.endTurn();
      checkTurnStart();
    }, 650);
  }

  // =========================================================================
  // ANKUNFT MENSCHLICHE SPIELER:INNEN
  // =========================================================================
  function handleTileArrival(tile, player) {
    var st = engine.getState();

    function done() {
      closeModal();
      engine.endTurn();
      checkTurnStart();
    }

    if (tile.type === 'start') {
      engine.adjustBudget(player, 300000, 0);
      var newTool = engine.giveTool(player);
      SFX.playSuccess();
      engine.log(player.name + ' landet direkt auf START: +300.000 €' + (newTool ? ' + ' + CB.TOOLS[newTool].name : '') + '.', 'gold');
      openModal('START / Hamburger Baukasse', '<span class="pill pill-gold">LOS-Bonus</span>',
        '<p>Direkte Landung auf der Hamburger Baukasse! Du erhältst <b>+300.000 €</b>' +
        (newTool ? ' und das Werkzeug <b>' + escapeHtml(CB.TOOLS[newTool].name) + '</b>' : '') + '.</p>' +
        '<button type="button" id="btn-tile-done" class="btn btn-primary">Zug beenden</button>');
      $('btn-tile-done').addEventListener('click', done);
      return;
    }

    if (tile.type === 'bib') {
      openModal('TUHH-Bibliothek', '<span class="pill">Zu Besuch</span>',
        '<p>„Dein zweites Zuhause“ – heute bist du nur zum Kaffeetrinken &amp; Skriptlesen hier.</p>' +
        '<button type="button" id="btn-tile-done" class="btn btn-primary">Zug beenden</button>');
      $('btn-tile-done').addEventListener('click', done);
      return;
    }

    if (tile.type === 'depot') {
      openDepotModal(player, done);
      return;
    }

    if (tile.type === 'richtfest') {
      var pot = st.richtfestPot;
      engine.adjustBudget(player, pot, tile.idx);
      st.richtfestPot = 100000;
      SFX.playSuccess();
      engine.log(player.name + ' feiert Richtfest an den Landungsbrücken: +' + PA.formatEuro(pot) + '!', 'gold');
      var hasUpgradable = Object.keys(st.sites).some(function (idx) {
        return st.sites[idx].ownerId === player.id && st.sites[idx].level < 3 && player.budget >= CB.BOARD_TILES[idx].upgrade;
      });
      openModal('Landungsbrücken / Freies Richtfest', '<span class="pill pill-gold">Jackpot</span>',
        '<p>Die Prüfkasse wird ausgeschüttet! Du erhältst <strong class="mono">' + PA.formatEuro(pot) + '</strong>.</p>' +
        '<div class="btn-row">' +
          (hasUpgradable ? '<button type="button" id="btn-rf-up" class="btn btn-gold">🏗️ Eigene Baustelle per Fern-Ausbau erweitern</button>' : '') +
          '<button type="button" id="btn-tile-done" class="btn btn-primary">Zug beenden</button>' +
        '</div>');
      if (hasUpgradable) {
        $('btn-rf-up').addEventListener('click', function () {
          openRemoteUpgradeModal(player, false, done);
        });
      }
      $('btn-tile-done').addEventListener('click', done);
      return;
    }

    if (tile.type === 'baustopp') {
      SFX.playError();
      var hasShield = player.tools.indexOf('einspruch') !== -1;
      openModal('PRÜFUNGSAMT / BAUSTOPP!', '<span class="pill pill-warn">Alarm</span>',
        '<p>Das Prüfungsamt verhängt einen Baustopp! Du musst direkt in die <b>TUHH-Bibliothek (Feld 6)</b> – nicht über Los!</p>' +
        '<div class="stack-btns">' +
          (hasShield ? '<button type="button" id="btn-bs-shield" class="btn btn-gold">🛡️ Prüfstatiker-Einspruch einsetzen (Baustopp abwehren!)</button>' : '') +
          '<button type="button" id="btn-bs-ec2" class="btn btn-primary">📐 Notfall-EC2-Prüfung bestehen (Baustopp abwehren!)</button>' +
          '<button type="button" id="btn-bs-go" class="btn btn-secondary">Ab in die TUHH-Bibliothek</button>' +
        '</div>');
      if (hasShield) {
        $('btn-bs-shield').addEventListener('click', function () {
          player.tools.splice(player.tools.indexOf('einspruch'), 1);
          engine.log(player.name + ' wehrt Baustopp mit Prüfstatiker-Einspruch ab!', 'ok');
          done();
        });
      }
      $('btn-bs-ec2').addEventListener('click', function () {
        var ev = engine.pickRescueOrEc2Event(player);
        presentChoiceTask(ev, player, null, 'Baustopp-Abwehr', function (ok) {
          if (ok) {
            engine.log(player.name + ' wehrt Baustopp durch Fachwissen ab!', 'ok');
            done();
          } else {
            engine.moveToTile(player, 6, false);
            player.detained = true;
            engine.log(player.name + ' geht in die TUHH-Bib (Prüfungsamt).', 'warn');
            done();
          }
        });
      });
      $('btn-bs-go').addEventListener('click', function () {
        engine.moveToTile(player, 6, false);
        player.detained = true;
        engine.log(player.name + ' geht in die TUHH-Bib (Prüfungsamt).', 'warn');
        done();
      });
      return;
    }

    if (tile.type === 'tuhh_event') {
      SFX.playEvent();
      var card = engine.drawTuhhEvent();
      openTuhhEventModal(card, player, tile, done);
      return;
    }

    if (tile.type === 'ec2_event') {
      SFX.playEvent();
      var evCard = engine.pickRescueOrEc2Event(player);
      presentChoiceTask(evCard, player, tile, 'EC2-Baustellen-Check', function (ok) {
        if (ok) {
          engine.adjustBudget(player, 120000, tile.idx);
          engine.log(player.name + ' besteht EC2-Check: +120.000 € Prämie!', 'ok');
        } else {
          engine.adjustBudget(player, -70000, tile.idx);
          st.richtfestPot += 70000;
          engine.log(player.name + ' erhält Mängelrüge: −70.000 € (in Richtfest-Kasse).', 'warn');
        }
        done();
      });
      return;
    }

    if (tile.type === 'site') {
      handleSiteLanding(tile, player, done);
    }
  }

  function handleSiteLanding(tile, player, done) {
    var st = engine.getState();
    var site = st.sites[tile.idx];
    var dist = CB.DISTRICTS[tile.district];

    // Freie Baustelle
    if (site.ownerId === null) {
      var canBuy = player.budget >= tile.buy;
      var html =
        '<div class="site-banner" style="border-left:5px solid ' + dist.color + '">' +
          '<div><strong>' + escapeHtml(dist.name) + '</strong> · ' + rt(dist.topic) + '</div>' +
          '<div class="muted-small">' + rt(dist.skriptRef) + '</div>' +
        '</div>' +
        '<p>Kaufpreis (Stufe 1 – Fundament): <strong class="mono">' + PA.formatEuro(tile.buy) + '</strong> · Dein Budget: <strong class="mono">' + PA.formatEuro(player.budget) + '</strong></p>' +
        '<p class="muted-small">Bestehe die Sichtprüfungs-Aufgabe für +30.000 € Effizienz-Bonus!</p>' +
        '<div class="btn-row">' +
          '<button type="button" id="btn-site-buy" class="btn btn-primary"' + (canBuy ? '' : ' disabled') + '>🏗️ Grundstück kaufen &amp; Stufe 1 prüfen</button>' +
          '<button type="button" id="btn-site-skip" class="btn btn-secondary">Nicht kaufen</button>' +
        '</div>';
      openModal(tile.name, '<span class="pill" style="background:' + dist.color + ';color:#090E17">Freie Baustelle</span>', html);
      $('btn-site-skip').addEventListener('click', done);
      if (canBuy) {
        $('btn-site-buy').addEventListener('click', function () {
          var task = engine.pickTask(tile.district, 1, player);
          presentChoiceTask(task, player, tile, 'Stufe 1 · Fundament: ' + tile.name, function (ok) {
            if (ok) {
              engine.adjustBudget(player, -tile.buy + 30000, tile.idx);
              site.ownerId = player.id;
              site.level = 1;
              engine.log(player.name + ' sichert ' + tile.name + ' (Stufe 1 + 30.000 € Bonus)!', 'ok');
              done();
            } else {
              // Faire Nachbesserung
              openModal('Nachbesserung erforderlich', '<span class="pill pill-warn">Stufe 1</span>',
                '<p>Das Fundament muss nachgebessert werden. Möchtest du das Grundstück trotzdem gegen <b>50.000 €</b> Nachbesserung übernehmen?</p>' +
                '<div class="btn-row">' +
                  '<button type="button" id="btn-rework-buy" class="btn btn-amber">Nachbessern &amp; Kaufen (' + PA.formatEuro(tile.buy + 50000) + ')</button>' +
                  '<button type="button" id="btn-rework-skip" class="btn btn-secondary">Verzichten</button>' +
                '</div>');
              $('btn-rework-buy').addEventListener('click', function () {
                engine.adjustBudget(player, -(tile.buy + 50000), tile.idx);
                site.ownerId = player.id;
                site.level = 1;
                engine.log(player.name + ' erwirbt ' + tile.name + ' nach Nachbesserung.', 'info');
                done();
              });
              $('btn-rework-skip').addEventListener('click', done);
            }
          });
        });
      }
      return;
    }

    // Eigene Baustelle -> Ausbau auf Stufe 2 oder 3
    if (site.ownerId === player.id) {
      if (site.level >= 3) {
        openModal(tile.name, '<span class="pill pill-gold">★ Großbaustelle fertig</span>',
          '<p>Dieses Bauwerk ist bereits vollständig abgenommen (Stufe 3 ★).</p>' +
          '<button type="button" id="btn-tile-done" class="btn btn-primary">Weiter</button>');
        $('btn-tile-done').addEventListener('click', done);
        return;
      }
      var nextLvl = site.level + 1;
      var canUp = player.budget >= tile.upgrade;
      var stageLabel = nextLvl === 2 ? 'Stufe 2 · Interaktive 32-Bit-Challenge' : 'Stufe 3 · Bauabnahme ★';
      openModal(tile.name + ' ausbauen', '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + stageLabel + '</span>',
        '<p>Ausbaukosten auf Stufe ' + nextLvl + ': <strong class="mono">' + PA.formatEuro(tile.upgrade) + '</strong> · Dein Budget: <strong class="mono">' + PA.formatEuro(player.budget) + '</strong></p>' +
        '<p class="muted-small">Nach Ausbau steigt das Honorar auf <b class="mono">' + PA.formatEuro(tile.rent[nextLvl - 1]) + '</b>.</p>' +
        '<div class="btn-row">' +
          '<button type="button" id="btn-site-up" class="btn btn-gold"' + (canUp ? '' : ' disabled') + '>⚡ Ausbau starten (' + stageLabel + ')</button>' +
          '<button type="button" id="btn-site-skip" class="btn btn-secondary">Später</button>' +
        '</div>');
      $('btn-site-skip').addEventListener('click', done);
      if (canUp) {
        $('btn-site-up').addEventListener('click', function () {
          launchSiteUpgrade(tile, player, nextLvl, done);
        });
      }
      return;
    }

    // Gegnerische Baustelle -> Bauherren-Honorar + Gegenprüfung / Einspruch
    var owner = st.players[site.ownerId];
    var monopoly = engine.hasDistrictMonopoly(owner.id, tile.district);
    var baseRent = tile.rent[site.level - 1];
    var totalRent = Math.round(baseRent * (monopoly ? 1.5 : 1));
    var hasShield = player.tools.indexOf('einspruch') !== -1;

    openModal('Fremde Baustelle: ' + tile.name, '<span class="pill pill-warn">Honorar fällig</span>',
      '<p>Bauherr ist <b>' + escapeHtml(owner.name) + '</b> (Stufe ' + site.level + (monopoly ? ', Bezirk komplett ×1,5!' : '') + ').</p>' +
      '<p>Fälliges Bauherren-Honorar: <strong class="mono text-red">' + PA.formatEuro(totalRent) + '</strong></p>' +
      '<div class="stack-btns">' +
        (hasShield ? '<button type="button" id="btn-rent-shield" class="btn btn-gold">🛡️ Prüfstatiker-Einspruch (0 € Honorar!)</button>' : '') +
        '<button type="button" id="btn-rent-counter" class="btn btn-primary">📐 EC2-Gegenprüfung wagen (Honorar auf 50 % halbieren!)</button>' +
        '<button type="button" id="btn-rent-pay" class="btn btn-secondary">Honorar direkt zahlen (' + PA.formatEuro(totalRent) + ')</button>' +
      '</div>');

    if (hasShield) {
      $('btn-rent-shield').addEventListener('click', function () {
        player.tools.splice(player.tools.indexOf('einspruch'), 1);
        engine.log(player.name + ' wehrt Honorar auf ' + tile.name + ' mit Einspruch ab!', 'ok');
        done();
      });
    }
    $('btn-rent-counter').addEventListener('click', function () {
      var ev = engine.pickRescueOrEc2Event(player);
      presentChoiceTask(ev, player, tile, 'Gegenprüfung: ' + tile.name, function (ok) {
        var finalRent = ok ? Math.round(totalRent * 0.5) : totalRent;
        engine.adjustBudget(player, -finalRent, tile.idx);
        engine.adjustBudget(owner, finalRent, tile.idx);
        engine.log(player.name + ' zahlt ' + PA.formatEuro(finalRent) + ' an ' + owner.name + (ok ? ' (halbiert durch Gegenprüfung!)' : '') + '.', ok ? 'info' : 'warn');
        done();
      });
    });
    $('btn-rent-pay').addEventListener('click', function () {
      engine.adjustBudget(player, -totalRent, tile.idx);
      engine.adjustBudget(owner, totalRent, tile.idx);
      engine.log(player.name + ' zahlt ' + PA.formatEuro(totalRent) + ' Honorar an ' + owner.name + '.', 'warn');
      done();
    });
  }

  function launchSiteUpgrade(tile, player, nextLvl, done) {
    var task = engine.pickTask(tile.district, nextLvl, player);
    if (nextLvl === 2) {
      presentStage2Challenge(tile.district, task, player, tile, function (ok) {
        if (ok) {
          engine.adjustBudget(player, -tile.upgrade, tile.idx);
          engine.getState().sites[tile.idx].level = 2;
          engine.log(player.name + ' baut Bewehrung bei ' + tile.name + ' ein (Stufe 2 ✓)!', 'ok');
        } else {
          engine.log(player.name + ' muss Bewehrung bei ' + tile.name + ' nacharbeiten.', 'warn');
        }
        done();
      });
    } else {
      presentStage3Task(tile.district, task, player, tile, function (ok) {
        if (ok) {
          engine.adjustBudget(player, -tile.upgrade, tile.idx);
          engine.getState().sites[tile.idx].level = 3;
          if (renderer) renderer.spawnBurst(0.5, 0.5, '#FACC15');
          engine.log('★ ' + player.name + ' schließt Großbaustelle ' + tile.name + ' (Stufe 3) ab!', 'gold');
        } else {
          engine.log(player.name + ' scheitert bei der Bauabnahme von ' + tile.name + '.', 'warn');
        }
        done();
      });
    }
  }

  function openRemoteUpgradeModal(player, consumeMuffe, customDone) {
    var st = engine.getState();
    var upgradable = CB.BOARD_TILES.filter(function (t) {
      return t.type === 'site' && st.sites[t.idx].ownerId === player.id && st.sites[t.idx].level < 3;
    });
    if (!upgradable.length) {
      openModal('Fern-Ausbau nicht möglich', '', '<p>Keine ausbaufähigen eigenen Baustellen vorhanden.</p><button type="button" id="btn-rm-close" class="btn btn-primary">OK</button>');
      $('btn-rm-close').addEventListener('click', function () { closeModal(); if (customDone) customDone(); });
      return;
    }
    var html = '<p>Wähle eine eigene Baustelle für den direkten Ausbau:</p><div class="stack-btns">' +
      upgradable.map(function (t) {
        var lvl = st.sites[t.idx].level;
        var canPay = player.budget >= t.upgrade;
        return '<button type="button" class="btn btn-secondary" data-rm-idx="' + t.idx + '"' + (canPay ? '' : ' disabled') + '>' +
          escapeHtml(t.name) + ' (Stufe ' + lvl + ' → ' + (lvl + 1) + ' · Kosten: ' + PA.formatEuro(t.upgrade) + ')</button>';
      }).join('') + '</div>';
    var body = openModal('Fern-Ausbau wählen', '<span class="pill pill-amber">Ausbau</span>', html);
    var btns = body.querySelectorAll('[data-rm-idx]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-rm-idx'), 10);
        if (consumeMuffe) {
          var mIdx = player.tools.indexOf('muffe');
          if (mIdx !== -1) player.tools.splice(mIdx, 1);
        }
        var tile = CB.BOARD_TILES[idx];
        var nextLvl = st.sites[idx].level + 1;
        launchSiteUpgrade(tile, player, nextLvl, function () {
          closeModal();
          if (customDone) customDone();
          else renderHUD();
        });
      });
    }
  }

  // =========================================================================
  // TUHH-EREIGNISKARTEN & STAHLHANDEL
  // =========================================================================
  function openTuhhEventModal(card, player, tile, done) {
    var html =
      '<div class="event-card-box">' +
        '<div class="ev-tag">' + escapeHtml(card.tag) + '</div>' +
        '<h3>' + rt(card.title) + '</h3>' +
        '<p>' + rt(card.text) + '</p>' +
      '</div>' +
      '<div class="stack-btns">' +
        (card.rescuable ? '<button type="button" id="btn-ev-rescue" class="btn btn-gold">🛡️ ' + rt(card.rescueLabel || 'EC2-Rettungsfrage wagen!') + '</button>' : '') +
        '<button type="button" id="btn-ev-apply" class="btn btn-primary">' + (card.rescuable ? 'Ereignis direkt ausführen' : 'Weiter') + '</button>' +
      '</div>';

    openModal('TUHH-Ereigniskarte', '<span class="pill pill-amber">' + escapeHtml(card.tag) + '</span>', html);

    if (card.rescuable) {
      $('btn-ev-rescue').addEventListener('click', function () {
        var q = engine.pickRescueOrEc2Event(player);
        presentChoiceTask(q, player, tile, 'TUHH-Rettungsfrage', function (ok) {
          if (ok) {
            engine.log(player.name + ' wendet „' + card.title + '“ durch EC2-Wissen ab!', 'ok');
            done();
          } else {
            applyTuhhCardEffect(card, player, tile, done);
          }
        });
      });
    }
    $('btn-ev-apply').addEventListener('click', function () {
      applyTuhhCardEffect(card, player, tile, done);
    });
  }

  function applyTuhhCardEffect(card, player, tile, done) {
    var st = engine.getState();
    if (card.kind === 'money') {
      engine.adjustBudget(player, card.delta, tile.idx);
      if (card.delta < 0) st.richtfestPot += Math.abs(card.delta);
    } else if (card.kind === 'money_tool') {
      engine.adjustBudget(player, card.delta, tile.idx);
      engine.giveTool(player);
    } else if (card.kind === 'money_move') {
      if (card.delta) engine.adjustBudget(player, card.delta, tile.idx);
      engine.moveByOffset(player, card.steps, true);
    } else if (card.kind === 'move') {
      engine.moveByOffset(player, card.steps, false);
    } else if (card.kind === 'skip') {
      player.skipTurns += card.turns || 1;
    } else if (card.kind === 'goto') {
      if (card.bonus) engine.adjustBudget(player, card.bonus, tile.idx);
      engine.moveToTile(player, card.targetIdx, !!card.passGo);
    } else if (card.kind === 'detention') {
      engine.moveToTile(player, 6, false);
      player.detained = true;
    } else if (card.kind === 'asta') {
      engine.adjustBudget(player, card.delta, tile.idx);
      engine.giveTool(player, card.toolId);
    } else if (card.kind === 'mensa') {
      var good = Math.random() > 0.45;
      engine.adjustBudget(player, good ? 40000 : -20000, tile.idx);
      engine.log('Mensa-Experiment für ' + player.name + ': ' + (good ? '+40.000 €' : '−20.000 €'), good ? 'ok' : 'warn');
    } else if (card.kind === 'sturmflut') {
      var d1Count = 0;
      [1, 3, 5].forEach(function (idx) {
        if (st.sites[idx] && st.sites[idx].ownerId === player.id) d1Count++;
      });
      var d = d1Count > 0 ? d1Count * 50000 : -30000;
      engine.adjustBudget(player, d, tile.idx);
    }
    engine.log(player.name + ' zieht TUHH-Karte: „' + card.title + '“.', 'info');
    done();
  }

  function openDepotModal(player, done) {
    var keys = Object.keys(CB.TOOLS);
    var html = '<p>Dein Budget: <strong class="mono">' + PA.formatEuro(player.budget) + '</strong> · Inventar: <b>' + player.tools.length + '/3</b></p><div class="depot-grid">' +
      keys.map(function (k) {
        var t = CB.TOOLS[k];
        var canBuy = player.tools.length < 3 && player.budget >= t.cost;
        return '<div class="depot-card">' +
          '<div class="depot-head"><strong>[' + t.badge + '] ' + escapeHtml(t.name) + '</strong><span class="mono">' + PA.formatEuro(t.cost) + '</span></div>' +
          '<p class="muted-small">' + escapeHtml(t.desc) + '</p>' +
          '<button type="button" class="btn btn-sm btn-primary" data-buy-tool="' + k + '"' + (canBuy ? '' : ' disabled') + '>Kaufen</button>' +
        '</div>';
      }).join('') +
      '</div><div class="btn-row" style="margin-top:12px"><button type="button" id="btn-depot-done" class="btn btn-secondary">Stahlhandel verlassen</button></div>';

    var body = openModal('Hamburger Stahlhandel – Werkzeug-Depot', '<span class="pill">Depot</span>', html, true);
    var btns = body.querySelectorAll('[data-buy-tool]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var tid = this.getAttribute('data-buy-tool');
        var tool = CB.TOOLS[tid];
        if (player.tools.length < 3 && player.budget >= tool.cost) {
          engine.adjustBudget(player, -tool.cost, player.pos);
          player.tools.push(tid);
          SFX.playSuccess();
          engine.log(player.name + ' kauft ' + tool.name + '.', 'info');
          openDepotModal(player, done);
        }
      });
    }
    $('btn-depot-done').addEventListener('click', done);
  }

  // =========================================================================
  // AUFGABEN- & CHALLENGE-DIALOGE (MIT TIMER, SPICKZETTEL & FEEDBACK)
  // =========================================================================
  function startModalTimer(seconds, onExpire) {
    var st = engine ? engine.getState() : null;
    if (!st || st.learningMode) return;
    var badge = $('modal-badge');
    var left = seconds;
    var timerSpan = document.createElement('span');
    timerSpan.className = 'pill pill-amber mono';
    timerSpan.id = 'modal-timer-pill';
    timerSpan.textContent = '⏱ ' + left + 's';
    badge.appendChild(timerSpan);

    activeTimerId = setInterval(function () {
      left--;
      if (timerSpan) timerSpan.textContent = '⏱ ' + Math.max(0, left) + 's';
      if (left <= 0) {
        clearTimer();
        onExpire();
      }
    }, 1000);
  }

  function renderSpickzettelBtn(player, onUse) {
    if (!player) return '';
    var idx = player.tools.indexOf('spickzettel');
    if (idx === -1) return '';
    return '<button type="button" id="btn-use-spick" class="btn btn-sm btn-amber">📄 EC2-Spickzettel einsetzen</button>';
  }

  function presentChoiceTask(task, player, tile, headerTitle, onComplete) {
    var st = engine ? engine.getState() : { learningMode: true };
    var dist = task.district && CB.DISTRICTS[task.district] ? CB.DISTRICTS[task.district] : null;
    var badge = dist ? '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + escapeHtml(dist.name) + '</span>' : '<span class="pill pill-amber">EC2-Prüfung</span>';

    var html =
      '<div class="task-q-box">' +
        '<h4>' + rt(task.title) + '</h4>' +
        '<p class="task-prompt">' + rt(task.prompt) + '</p>' +
        '<div id="task-hint-area" class="challenge-hint-box hidden"></div>' +
        '<div class="choice-list" id="choice-list">' +
          task.options.map(function (opt, idx) {
            return '<button type="button" class="choice-btn" data-opt="' + idx + '"><span class="opt-key">' + String.fromCharCode(65 + idx) + '</span><span>' + rt(opt) + '</span></button>';
          }).join('') +
        '</div>' +
        '<div class="btn-row" id="task-tools-row" style="margin-top:10px">' +
          (st.learningMode && task.hint ? '<button type="button" id="btn-show-hint" class="btn btn-sm btn-secondary">💡 Skript-Tipp</button>' : '') +
          renderSpickzettelBtn(player) +
        '</div>' +
        '<div id="task-feedback-area" class="hidden"></div>' +
      '</div>';

    var body = openModal(headerTitle, badge, html);
    var resolved = false;

    function finishWith(chosenIdx, timedOut) {
      if (resolved) return;
      resolved = true;
      clearTimer();
      var ok = !timedOut && chosenIdx === task.answerIdx;
      if (player && engine) engine.recordAnswer(player, task.district || (tile && tile.district), ok, task);
      if (ok) SFX.playSuccess(); else SFX.playError();

      var btns = body.querySelectorAll('.choice-btn');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        if (i === task.answerIdx) btns[i].classList.add('correct');
        else if (i === chosenIdx) btns[i].classList.add('wrong');
      }

      var fb = $('task-feedback-area');
      fb.className = 'feedback-box ' + (ok ? 'fb-ok' : 'fb-err');
      fb.innerHTML =
        '<div class="fb-head">' + (ok ? '✓ Normgerecht gelöst!' : (timedOut ? '⏱ Zeit abgelaufen!' : '✕ Fachlicher Fehler!')) + '</div>' +
        '<p>' + rt(task.explanation) + '</p>' +
        '<div class="fb-meta"><span class="formula-box">' + rt(task.formula) + '</span><span>' + rt(task.skriptRef) + '</span></div>' +
        '<button type="button" id="btn-fb-continue" class="btn btn-primary" style="margin-top:10px">Weiter</button>';
      fb.classList.remove('hidden');
      $('btn-fb-continue').addEventListener('click', function () {
        onComplete(ok);
      });
    }

    var oBtns = body.querySelectorAll('.choice-btn');
    for (var i = 0; i < oBtns.length; i++) {
      oBtns[i].addEventListener('click', function () {
        finishWith(parseInt(this.getAttribute('data-opt'), 10), false);
      });
    }

    var hBtn = $('btn-show-hint');
    if (hBtn) {
      hBtn.addEventListener('click', function () {
        $('task-hint-area').innerHTML = rt('💡 Hinweis: ' + task.hint);
        $('task-hint-area').classList.remove('hidden');
      });
    }
    var spBtn = $('btn-use-spick');
    if (spBtn && player) {
      spBtn.addEventListener('click', function () {
        var idx = player.tools.indexOf('spickzettel');
        if (idx !== -1) player.tools.splice(idx, 1);
        this.remove();
        // 50/50 zwei falsche Optionen deaktivieren
        var disabled = 0;
        for (var j = 0; j < oBtns.length && disabled < 2; j++) {
          if (j !== task.answerIdx) {
            oBtns[j].disabled = true;
            oBtns[j].style.opacity = '0.35';
            disabled++;
          }
        }
        if (task.hint) {
          $('task-hint-area').innerHTML = rt('📄 Spickzettel (50/50): ' + task.hint);
          $('task-hint-area').classList.remove('hidden');
        }
      });
    }

    startModalTimer(45, function () { finishWith(-1, true); });
  }

  function presentStage2Challenge(districtId, scenario, player, tile, onComplete, isTraining) {
    var st = engine ? engine.getState() : { learningMode: true };
    var dist = CB.DISTRICTS[districtId];
    var badge = '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + escapeHtml(dist.challengeName) + '</span>';

    var html =
      '<div class="task-q-box">' +
        '<h4>' + rt(scenario.title) + '</h4>' +
        '<p class="task-prompt">' + rt(scenario.prompt) + '</p>' +
        '<div id="stage2-mount"></div>' +
        '<div id="stage2-tools" style="margin-top:8px">' + (player ? renderSpickzettelBtn(player) : '') + '</div>' +
        '<div id="stage2-feedback" class="hidden"></div>' +
      '</div>';

    openModal((isTraining ? 'Training · ' : 'Stufe 2 · Bewehrung: ') + dist.challengeName, badge, html, true);

    var mountEl = $('stage2-mount');
    var handle = CH.mountInteractiveChallenge(mountEl, dist.challengeType, scenario, {
      learningMode: st.learningMode || isTraining,
      spickzettelActive: false,
      onResult: function (res) {
        clearTimer();
        if (player && engine) {
          engine.recordAnswer(player, districtId, res.ok, {
            title: scenario.title,
            formula: dist.challengeName,
            skriptRef: scenario.skriptRef
          });
        }
        if (res.ok) SFX.playSuccess(); else SFX.playError();
        var subBtn = $('btn-challenge-submit');
        if (subBtn) subBtn.disabled = true;

        var fb = $('stage2-feedback');
        fb.className = 'feedback-box ' + (res.ok ? 'fb-ok' : 'fb-err');
        fb.innerHTML =
          '<div class="fb-head">' + (res.ok ? '✓ Bewehrungs-Challenge bestanden!' : '✕ Schadensbild ausgelöst!') + '</div>' +
          '<p>' + rt(res.feedback) + '</p>' +
          '<div class="fb-meta"><span>Quelle: ' + rt(scenario.skriptRef) + '</span></div>' +
          '<div class="btn-row" style="margin-top:10px">' +
            ((!res.ok && (st.learningMode || isTraining)) ? '<button type="button" id="btn-s2-retry" class="btn btn-amber">↻ Noch einmal versuchen</button>' : '') +
            '<button type="button" id="btn-s2-done" class="btn btn-primary">' + (isTraining ? 'Zurück zur Auswahl' : 'Weiter') + '</button>' +
          '</div>';
        fb.classList.remove('hidden');

        if ($('btn-s2-retry')) {
          $('btn-s2-retry').addEventListener('click', function () {
            presentStage2Challenge(districtId, scenario, player, tile, onComplete, isTraining);
          });
        }
        $('btn-s2-done').addEventListener('click', function () {
          onComplete(res.ok);
        });
      }
    });
    activeChallengeHandle = handle;

    var spBtn = $('btn-use-spick');
    if (spBtn && player) {
      spBtn.addEventListener('click', function () {
        var idx = player.tools.indexOf('spickzettel');
        if (idx !== -1) player.tools.splice(idx, 1);
        this.remove();
        handle.revealHint();
      });
    }

    if (!isTraining) {
      startModalTimer(75, function () {
        var fb = $('stage2-feedback');
        if (!fb || !fb.classList.contains('hidden')) return;
        SFX.playError();
        if (player && engine) engine.recordAnswer(player, districtId, false, { title: scenario.title, formula: dist.challengeName, skriptRef: scenario.skriptRef });
        fb.className = 'feedback-box fb-err';
        fb.innerHTML = '<div class="fb-head">⏱ Zeit abgelaufen!</div><p>' + rt(scenario.hint) + '</p>' +
          '<button type="button" id="btn-s2-done" class="btn btn-primary" style="margin-top:8px">Weiter</button>';
        fb.classList.remove('hidden');
        $('btn-s2-done').addEventListener('click', function () { onComplete(false); });
      });
    }
  }

  function presentStage3Task(districtId, task, player, tile, onComplete) {
    if (task.type === 'choice') {
      task.district = districtId;
      presentChoiceTask(task, player, tile, 'Stufe 3 · Bauabnahme ★: ' + tile.name, onComplete);
      return;
    }

    var st = engine.getState();
    var dist = CB.DISTRICTS[districtId];
    var badge = '<span class="pill" style="background:' + dist.color + ';color:#090E17">Bauabnahme ★</span>';

    var html =
      '<div class="task-q-box">' +
        '<h4>' + rt(task.title) + '</h4>' +
        '<p class="task-prompt">' + rt(task.prompt) + '</p>' +
        '<div id="task-hint-area" class="challenge-hint-box hidden"></div>' +
        '<div class="num-input-row">' +
          '<input type="number" id="s3-num-input" step="0.01" placeholder="Ergebnis eingeben …" />' +
          '<span class="unit-tag mono">' + rt(task.unit) + '</span>' +
          '<button type="button" id="s3-submit-btn" class="btn btn-gold">✓ Abnahme prüfen</button>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:10px">' +
          '<button type="button" id="btn-open-calc-inline" class="btn btn-sm btn-secondary">🧮 Rechner (C)</button>' +
          '<button type="button" id="btn-open-book-inline" class="btn btn-sm btn-secondary">📖 EC2-Taschenbuch (T)</button>' +
          (st.learningMode && task.hint ? '<button type="button" id="btn-show-hint" class="btn btn-sm btn-secondary">💡 Skript-Tipp</button>' : '') +
          renderSpickzettelBtn(player) +
        '</div>' +
        '<div id="task-feedback-area" class="hidden"></div>' +
      '</div>';

    openModal('Stufe 3 · Bauabnahme ★: ' + tile.name, badge, html);
    activeNumericInput = $('s3-num-input');
    activeNumericInput.focus();

    $('btn-open-calc-inline').addEventListener('click', toggleCalculator);
    $('btn-open-book-inline').addEventListener('click', openHandbookModal);

    var resolved = false;
    function submitNum(timedOut) {
      if (resolved) return;
      var raw = activeNumericInput.value.replace(',', '.');
      var val = parseFloat(raw);
      if (!timedOut && isNaN(val)) {
        $('task-hint-area').innerHTML = rt('Bitte eine gültige Zahl in ' + task.unit + ' eingeben.');
        $('task-hint-area').classList.remove('hidden');
        return;
      }
      resolved = true;
      clearTimer();
      var tol = Math.max(0.05, Math.abs(task.expected) * ((task.tolPct || 2.5) / 100));
      var ok = !timedOut && Math.abs(val - task.expected) <= tol;
      engine.recordAnswer(player, districtId, ok, task);
      if (ok) SFX.playSuccess(); else SFX.playError();

      activeNumericInput.disabled = true;
      $('s3-submit-btn').disabled = true;

      var fb = $('task-feedback-area');
      fb.className = 'feedback-box ' + (ok ? 'fb-ok' : 'fb-err');
      fb.innerHTML =
        '<div class="fb-head">' + (ok ? '✓ Bauabnahme bestanden! (' + task.expected + ' ' + escapeHtml(task.unit) + ')' : (timedOut ? '⏱ Zeit abgelaufen!' : '✕ Mängel bei der Abnahme! Sollwert: ' + task.expected + ' ' + escapeHtml(task.unit))) + '</div>' +
        '<p>' + rt(task.explanation) + '</p>' +
        '<div class="fb-meta"><span class="formula-box">' + rt(task.formula) + '</span><span>' + rt(task.skriptRef) + '</span></div>' +
        '<button type="button" id="btn-fb-continue" class="btn btn-primary" style="margin-top:10px">Weiter</button>';
      fb.classList.remove('hidden');
      $('btn-fb-continue').addEventListener('click', function () { onComplete(ok); });
    }

    $('s3-submit-btn').addEventListener('click', function () { submitNum(false); });
    activeNumericInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submitNum(false);
    });

    if ($('btn-show-hint')) {
      $('btn-show-hint').addEventListener('click', function () {
        $('task-hint-area').innerHTML = rt('💡 Hinweis: ' + task.hint);
        $('task-hint-area').classList.remove('hidden');
      });
    }
    var spBtn = $('btn-use-spick');
    if (spBtn) {
      spBtn.addEventListener('click', function () {
        var idx = player.tools.indexOf('spickzettel');
        if (idx !== -1) player.tools.splice(idx, 1);
        this.remove();
        $('task-hint-area').innerHTML = rt('📄 Spickzettel: ' + task.hint + ' (Größenordnung: ' + Math.round(task.expected * 0.85) + '–' + Math.round(task.expected * 1.15) + ' ' + task.unit + ')');
        $('task-hint-area').classList.remove('hidden');
      });
    }

    startModalTimer(75, function () { submitNum(true); });
  }

  // =========================================================================
  // FELD-INSPEKTOR, TRAINING, EC2-TASCHENBUCH, RECHNER & PRÜFMODUS
  // =========================================================================
  function openTileInspector(tileIdx) {
    var tile = CB.BOARD_TILES[tileIdx];
    var st = engine ? engine.getState() : null;
    if (!tile) return;

    if (tile.type !== 'site') {
      openOverlayDrawer(tile.name, '<p>' + rt(tile.desc) + '</p>');
      return;
    }
    var dist = CB.DISTRICTS[tile.district];
    var site = st ? st.sites[tileIdx] : { ownerId: null, level: 0 };
    var ownerName = (st && site.ownerId !== null) ? st.players[site.ownerId].name : 'Noch frei (Städtisches Baugrundstück)';
    var html =
      '<p><span class="pill" style="background:' + dist.color + ';color:#090E17">' + escapeHtml(dist.name) + '</span></p>' +
      '<p><b>Fachthema:</b> ' + rt(dist.topic) + '<br/><span class="muted-small">' + rt(dist.skriptRef) + '</span></p>' +
      '<table class="ec2-tbl"><tr><th>Bauherr</th><td>' + escapeHtml(ownerName) + ' (Stufe ' + site.level + '/3)</td></tr>' +
      '<tr><th>Kaufpreis (St. 1)</th><td class="mono">' + PA.formatEuro(tile.buy) + '</td></tr>' +
      '<tr><th>Ausbau je Stufe</th><td class="mono">' + PA.formatEuro(tile.upgrade) + '</td></tr>' +
      '<tr><th>Honorar (St. 1 / 2 / 3)</th><td class="mono">' + tile.rent.map(PA.formatEuroShort).join(' / ') + '</td></tr></table>';
    openOverlayDrawer(tile.name, html);
  }

  function openTrainingMenu() {
    var html = '<p>Starte jede der 5 interaktiven 32-Bit-Bau-Challenges direkt zum Üben oder Vorführen im Seminar (ohne Würfeln):</p><div class="depot-grid">';
    var dKeys = ['d1', 'd2', 'd3', 'd4', 'd5'];
    dKeys.forEach(function (dk) {
      var d = CB.DISTRICTS[dk];
      var scenarios = CB.CHALLENGES_STAGE2[dk];
      html += '<div class="depot-card" style="border-top:3px solid ' + d.color + '">' +
        '<strong>' + rt(d.challengeName) + '</strong>' +
        '<div class="muted-small">' + rt(d.topic) + '</div>' +
        '<div class="stack-btns" style="margin-top:8px">' +
        scenarios.map(function (sc, idx) {
          return '<button type="button" class="btn btn-xs btn-secondary" data-tr-d="' + dk + '" data-tr-i="' + idx + '">' + (idx + 1) + '. ' + rt(sc.title) + '</button>';
        }).join('') +
        '</div></div>';
    });
    html += '</div><div class="btn-row" style="margin-top:12px"><button type="button" id="btn-train-close" class="btn btn-secondary">✕ Training schließen</button></div>';
    var body = openModal('🎯 Challenge-Training (Direktstart)', '<span class="pill pill-teal">5 Bau-Challenges</span>', html, true);
    $('btn-train-close').addEventListener('click', closeModal);
    var btns = body.querySelectorAll('[data-tr-d]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var dk = this.getAttribute('data-tr-d');
        var idx = parseInt(this.getAttribute('data-tr-i'), 10);
        presentStage2Challenge(dk, CB.CHALLENGES_STAGE2[dk][idx], null, null, function () {
          openTrainingMenu();
        }, true);
      });
    }
  }

  function closeOverlayDrawer() {
    var backdrop = $('drawer-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
    var body = $('drawer-body');
    if (body) body.innerHTML = '';
  }

  function openOverlayDrawer(title, bodyHtml) {
    $('drawer-title').textContent = title;
    $('drawer-body').innerHTML = bodyHtml;
    $('drawer-backdrop').classList.remove('hidden');
    return $('drawer-body');
  }

  function openQuickGuideModal(opts) {
    opts = opts || {};
    var isStart = !!opts.isStartBriefing;
    var savedSkip = false;
    try { savedSkip = root.localStorage && root.localStorage.getItem(SKIP_INTRO_KEY) === '1'; } catch (e) {}

    var html =
      '<div class="guide-hero">' +
        '<strong>🎯 Spielziel:</strong> Sichert Baustellen in den 5 Hamburger EC2-Stadtbezirken, baut sie über 3 Prüfungsstufen zur <b>Großbaustelle ★</b> aus und holt euch den <b>🏆 Goldenen Bauhelm</b> (Sofortsieg ab 3 Großbaustellen ★ oder höchster Bauwert) sowie die <b>🦺 Goldene Warnweste</b> (≥ 55 % EC2-Quote).' +
      '</div>' +
      '<div class="guide-grid">' +
        '<div class="guide-card guide-card-gold">' +
          '<h4>🎲 1. Zug &amp; 3 Baustufen</h4>' +
          '<ul>' +
            '<li><b>Würfeln (1–6):</b> Zieht übers Brett oder nutzt eine Taktikkarte vor dem Zug.</li>' +
            '<li><b>Stufe 1 · Fundament:</b> Grundstück über eine EC2-Kurzfrage kaufen (+30.000 € Bonus).</li>' +
            '<li><b>Stufe 2 · Bewehrung:</b> Interaktive 32-Bit Bau-Challenge direkt am Detail lösen.</li>' +
            '<li><b>Stufe 3 · Abnahme ★:</b> ' + rt('Norm-Rechnung (z. B. $l_{b,\\mathrm{rqd}}$, $l_{bd}$, $l_0$)') + ' für doppelte Miete &amp; Stern!</li>' +
          '</ul>' +
        '</div>' +
        '<div class="guide-card">' +
          '<h4>⚡ 2. Karten &amp; Ereignisse</h4>' +
          '<ul>' +
            '<li><b>TUHH-Ereigniskarten:</b> Reale Campus-Szenarien (Hörsaal, S3/S5, Audimax) – negative Effekte sind per <b>EC2-Rettungsfrage</b> abwehrbar!</li>' +
            '<li><b>Taktik-Werkzeuge:</b> <b>Spickzettel</b> (50/50 bzw. Hinweis), <b>Schalungs-Schild</b>, <b>Steuerkarte</b> &amp; <b>Muffenstoß</b>.</li>' +
            '<li><b>Baubüro &amp; Depot:</b> Werkzeuge nachrüsten oder eigene Felder fernausbauen.</li>' +
          '</ul>' +
        '</div>' +
        '<div class="guide-card guide-card-emerald">' +
          '<h4>📖 3. EC2-Hilfe &amp; Tasten</h4>' +
          '<ul>' +
            '<li><b>Nichts auswendig lernen:</b> Alle Formeln &amp; Tabellen (Tab. 3.5, 6-8 bis 6-11) stehen im Spiel bereit.</li>' +
            '<li><b>Klick aufs Brett:</b> Inspektor zeigt Thema, Mieten &amp; Eigentümer jedes Felds.</li>' +
            '<li><b>Schnellwerkzeuge:</b> ' + rt('Rechner mit $f_{yd}$ und $x^{2/3}$ sowie Spickzettel') + '.</li>' +
          '</ul>' +
          '<div class="guide-shortcut-row">' +
            '<span class="guide-key">T = EC2-Taschenbuch</span>' +
            '<span class="guide-key">C = Rechner</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="guide-footer">' +
        '<label class="guide-skip-lbl">' +
          '<input type="checkbox" id="chk-skip-intro"' + (savedSkip ? ' checked' : '') + ' />' +
          '<span>Kurzanleitung beim nächsten Spielstart überspringen</span>' +
        '</label>' +
        '<button type="button" id="btn-guide-go" class="btn btn-gold">' +
          (isStart ? '🚀 Alles klar – Losbauen!' : '✓ Verstanden &amp; Schließen') +
        '</button>' +
      '</div>';

    var container = isStart
      ? openModal('👷 Kurzanleitung · So funktioniert BETONOPOLY', '<span class="pill pill-gold">Ziel &amp; Ablauf</span>', html, true)
      : openOverlayDrawer('👷 Kurzanleitung · So funktioniert BETONOPOLY', html);

    var chk = container.querySelector('#chk-skip-intro');
    if (chk) {
      chk.addEventListener('change', function () {
        try {
          if (root.localStorage) root.localStorage.setItem(SKIP_INTRO_KEY, this.checked ? '1' : '0');
        } catch (e) {}
      });
    }

    container.querySelector('#btn-guide-go').addEventListener('click', function () {
      SFX.playClick();
      if (isStart) {
        closeModal();
        if (typeof opts.onClose === 'function') opts.onClose();
      } else {
        closeOverlayDrawer();
      }
    });
  }

  function openHandbookModal() {
    var hb = CB.EC2_HANDBOOK_DATA;
    var tab69Rows = hb.tab35.map(function (r) {
      var gutCells = hb.tab69Dias.map(function (d) { return '<td>' + Math.round(EC2.calcLbRqd(d, r.fck, true)) + '</td>'; }).join('');
      var modCells = hb.tab69Dias.map(function (d) { return '<td>' + Math.round(EC2.calcLbRqd(d, r.fck, false)) + '</td>'; }).join('');
      return '<tr><th rowspan="2">' + escapeHtml(r.cls) + '</th><td>gut</td>' + gutCells + '</tr>' +
             '<tr class="row-mod"><td>mäßig</td>' + modCells + '</tr>';
    }).join('');

    var html =
      '<div class="tabs-bar" id="hb-tabs">' +
        '<button type="button" class="tab-btn active" data-tab="hb-formulas">Formeln Gl. 6.8–6.26</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-tab35">' + rt('Tab. 3.5 & 6-9 ($l_{b,\\mathrm{rqd}}$)') + '</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-bond">' + rt('Verbund & $\\alpha$-Beiwerte') + '</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-splice">Stöße (Tab. 6-10 / 6-11)</button>' +
        '<button type="button" id="btn-hb-calc" class="btn btn-sm btn-amber" style="margin-left:auto">🧮 Rechner (C)</button>' +
      '</div>' +
      '<div class="tab-pane" id="hb-formulas">' +
        '<table class="ec2-tbl"><thead><tr><th>Größe</th><th>EC2 + NA(D) Gleichung</th><th>Skript</th></tr></thead><tbody>' +
          hb.formulas.map(function (f) {
            return '<tr><td><b>' + rt(f.name) + '</b></td><td><span class="formula-box">' + rt(f.eq) + '</span></td><td>' + rt(f.ref) + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-tab35">' +
        '<h4>' + rt('Tab. 3.5 ($f_{bd}$) & Tab. 6-8 ($l_{b,\\mathrm{rqd}} / \\varnothing$)') + '</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Beton</th><th>' + rt('$f_{bd}$ gut [N/mm²]') + '</th><th>' + rt('$l_{b,\\mathrm{rqd}}/\\varnothing$ gut') + '</th><th>' + rt('$l_{b,\\mathrm{rqd}}/\\varnothing$ mäßig') + '</th></tr></thead><tbody>' +
          hb.tab35.map(function (r) {
            return '<tr><td><b>' + escapeHtml(r.cls) + '</b></td><td class="mono">' + r.fbd + '</td><td class="mono">' + r.ratioGut + '</td><td class="mono">' + r.ratioMaessig + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
        '<h4 style="margin-top:12px">' + rt('Tab. 6-9: $l_{b,\\mathrm{rqd}}$ [mm] mit $\\sigma_{sd} = f_{yd} = 500/1{,}15 \\approx 435\\text{ N/mm}^2$ (S. 169)') + '</h4>' +
        '<div class="tbl-scroll"><table class="ec2-tbl mono"><thead><tr><th>Beton</th><th>Verbund</th>' +
          hb.tab69Dias.map(function (d) { return '<th>Ø' + d + '</th>'; }).join('') +
        '</tr></thead><tbody>' + tab69Rows + '</tbody></table></div>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-bond">' +
        '<h4>Verbundbedingungen (Abb. 6-16, S. 168)</h4>' +
        '<ul class="clean-list">' +
          '<li><b>' + rt('$45^\\circ \\le \\alpha \\le 90^\\circ$:') + '</b> immer guter Verbund (' + rt('$\\eta_1 = 1{,}0$') + ') für jedes ' + rt('$h$') + '.</li>' +
          '<li><b>' + rt('$h \\le 300\\text{ mm}$:') + '</b> immer guter Verbund (' + rt('$\\eta_1 = 1{,}0$') + ').</li>' +
          '<li><b>' + rt('$300 < h \\le 600\\text{ mm}$:') + '</b> untere 300 mm = gut; oben = mäßig (' + rt('$\\eta_1 = 0{,}7$') + ').</li>' +
          '<li><b>' + rt('$h > 600\\text{ mm}$:') + '</b> oberste 300 mm = mäßig; darunter = gut.</li>' +
          '<li><b>Gleitschalung:</b> immer mäßig (' + rt('$\\eta_1 = 0{,}7$') + ').</li>' +
        '</ul>' +
        '<h4>' + rt('Beiwerte $\\alpha_1$–$\\alpha_5$ (S. 166–167)') + '</h4>' +
        '<ul class="clean-list">' +
          '<li><b>' + rt('$\\alpha_1$ (Form):') + '</b> ' + rt('gerade = $1{,}0$; Winkelhaken/Haken/Schlaufe mit $c_d \\ge 3\\varnothing$ = $0{,}7$; Schlaufe mit $c_d > 3\\varnothing$ & $D \\ge 15\\varnothing$ = $0{,}5$.') + ' <b>Druckstäbe:</b> gebogene Verankerung unzulässig!</li>' +
          '<li><b>' + rt('$\\alpha_3$ (Querbewehrung):') + '</b> ' + rt('$1 - K\\cdot\\lambda \\in [0{,}7;\\,1{,}0]$, $\\lambda = (\\Sigma A_{st} - \\Sigma A_{st,\\min})/A_s$ mit $\\Sigma A_{st,\\min} = 0{,}25\\,A_s$ (Balken) / $0$ (Platten).') + '</li>' +
          '<li><b>' + rt('$\\alpha_4$ (angeschw. Querstab):') + '</b> ' + rt('$0{,}7$ (Zug & Druck).') + '</li>' +
          '<li><b>' + rt('$\\alpha_5$ (Querdruck):') + '</b> ' + rt('$1 - 0{,}04p \\in [0{,}7;\\,1{,}0]$; direkte Lagerung oder allseitig $c \\ge 10\\varnothing = 2/3$; Querzug ($w_k > 0{,}2\\text{ mm}$) $= 1{,}5$.') + '</li>' +
        '</ul>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-splice">' +
        '<h4>' + rt('Tab. 6-10: Beiwert $\\alpha_6$ für Übergreifungsstöße (S. 170)') + '</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Stoßart</th><th>Durchmesser</th><th>≤ 33 % gestoßen</th><th>&gt; 33 % gestoßen</th></tr></thead><tbody>' +
          hb.tab610.map(function (r) { return '<tr><td>' + rt(r.kind) + '</td><td>' + rt(r.dia) + '</td><td>' + rt(r.le33) + '</td><td>' + rt(r.gt33) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<p class="muted-small">' + rt('Bei $a \\ge 8\\varnothing$ und $c_1 \\ge 4\\varnothing$ Reduktion: a) $\\alpha_6 = 1{,}0$ · b) $\\alpha_6 = 1{,}4$. Längsversatz $\\ge 0{,}3\\,l_0$; Abstand der Stoßstäbe $\\le 4\\varnothing$ (sonst Differenz zu $l_0$ addieren). Querbewehrung $\\Sigma A_{st} \\ge 1{,}0\\,A_s$ falls $\\varnothing \\ge 20\\text{ mm}$ oder Stoßanteil $\\ge 25\\%$ (Druckstoß: +1 Stab außerhalb bei $4\\varnothing$).') + '</p>' +
        '<h4>Tab. 6-11: Mindestübergreifung Querstäbe bei Matten (S. 183)</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Stabdurchmesser</th><th>Mindestübergreifungslänge</th></tr></thead><tbody>' +
          hb.tab611.map(function (r) { return '<tr><td>' + rt(r.dia) + '</td><td>' + rt(r.rule) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
      '</div>';

    openOverlayDrawer('📖 EC2-Taschenbuch (Skript Prof. Henze + NA(D))', html);
    $('btn-hb-calc').addEventListener('click', toggleCalculator);
    var tBtns = $('hb-tabs').querySelectorAll('.tab-btn');
    for (var i = 0; i < tBtns.length; i++) {
      tBtns[i].addEventListener('click', function () {
        var target = this.getAttribute('data-tab');
        for (var j = 0; j < tBtns.length; j++) tBtns[j].classList.remove('active');
        this.classList.add('active');
        var panes = $('drawer-body').querySelectorAll('.tab-pane');
        for (var k = 0; k < panes.length; k++) {
          panes[k].classList.toggle('hidden', panes[k].id !== target);
        }
      });
    }
  }

  function openReviewModal() {
    var hb = CB.EC2_HANDBOOK_DATA;
    var allTasks = [];
    ['d1', 'd2', 'd3', 'd4', 'd5'].forEach(function (dk) {
      var d = CB.DISTRICTS[dk];
      CB.TASKS_STAGE1[dk].forEach(function (t) {
        allTasks.push({ id: t.id, group: d.name + ' (St.1)', title: t.title, val: t.options[t.answerIdx], ref: t.skriptRef });
      });
      CB.CHALLENGES_STAGE2[dk].forEach(function (t) {
        allTasks.push({ id: t.id, group: d.name + ' (St.2)', title: t.title, val: t.hint, ref: t.skriptRef });
      });
      CB.TASKS_STAGE3[dk].forEach(function (t) {
        var v = t.type === 'choice' ? t.options[t.answerIdx] : (t.expected + ' ' + t.unit);
        allTasks.push({ id: t.id, group: d.name + ' (St.3)', title: t.title, val: v, ref: t.skriptRef });
      });
    });
    CB.EC2_EVENTS.forEach(function (e) {
      allTasks.push({ id: e.id, group: 'EC2-Check', title: e.title, val: e.options[e.answerIdx], ref: e.skriptRef });
    });

    var html =
      '<p>Alle Formeln und Aufgaben sind direkt aus <code>CONTENT_BANK</code> geladen. Hake geprüfte Einträge ab und exportiere sie bei Bedarf für eure Prüfnotiz:</p>' +
      '<div class="btn-row" style="margin-bottom:10px"><button type="button" id="btn-copy-md" class="btn btn-sm btn-primary">📋 Checkliste als Markdown kopieren</button><span id="copy-status" class="muted-small"></span></div>' +
      '<div class="tbl-scroll" style="max-height:54vh"><table class="ec2-tbl"><thead><tr><th>OK</th><th>Bereich</th><th>Aufgabe / Regel</th><th>Soll-Lösung / Formel</th><th>Skript</th></tr></thead><tbody>' +
      hb.formulas.map(function (f, idx) {
        var fid = 'f-' + idx;
        return '<tr><td><input type="checkbox" class="rv-chk" data-rid="' + fid + '"' + (checkVerifiedState[fid] ? ' checked' : '') + '/></td><td>EC2-Formel</td><td>' + rt(f.name) + '</td><td><span class="formula-box">' + rt(f.eq) + '</span></td><td>' + rt(f.ref) + '</td></tr>';
      }).join('') +
      allTasks.map(function (t) {
        return '<tr><td><input type="checkbox" class="rv-chk" data-rid="' + t.id + '"' + (checkVerifiedState[t.id] ? ' checked' : '') + '/></td><td>' + escapeHtml(t.group) + '</td><td>' + rt(t.title) + '</td><td>' + rt(t.val) + '</td><td>' + rt(t.ref) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';

    openOverlayDrawer('🔍 Prüfmodus / Fachkontrolle (EC2 + NA(D))', html);
    var chks = $('drawer-body').querySelectorAll('.rv-chk');
    for (var i = 0; i < chks.length; i++) {
      chks[i].addEventListener('change', function () {
        checkVerifiedState[this.getAttribute('data-rid')] = this.checked;
      });
    }
    $('btn-copy-md').addEventListener('click', function () {
      var lines = ['# BETONOPOLY – Fachliche Prüfung', '', '| Status | Bereich | Titel | Referenz |', '| :---: | :--- | :--- | :--- |'];
      allTasks.forEach(function (t) {
        lines.push('| ' + (checkVerifiedState[t.id] ? '[x]' : '[ ]') + ' | ' + t.group + ' | ' + t.title + ' | ' + t.ref + ' |');
      });
      var md = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(md).then(function () {
          $('copy-status').textContent = '✓ In Zwischenablage kopiert!';
        }).catch(function () { $('copy-status').textContent = 'Export bereit (' + allTasks.length + ' Einträge).'; });
      } else {
        $('copy-status').textContent = 'Checkliste erzeugt (' + allTasks.length + ' Einträge).';
      }
    });
  }

  // Mini-Taschenrechner
  var calcExpr = '';
  function toggleCalculator() {
    var win = $('calc-window');
    win.classList.toggle('hidden');
  }
  function initCalculator() {
    var disp = $('calc-display');
    var keys = $('calc-keys');
    keys.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var act = btn.getAttribute('data-k');
      if (act === 'C') {
        calcExpr = '';
      } else if (act === 'BACK') {
        calcExpr = calcExpr.slice(0, -1);
      } else if (act === 'FYD') {
        calcExpr += '(500/1.15)';
      } else if (act === 'C0315') {
        calcExpr += '0.315';
      } else if (act === 'POW23') {
        try {
          var v = Function('"use strict";return (' + (calcExpr || '0') + ')')();
          calcExpr = String(Math.round(Math.pow(v, 2 / 3) * 10000) / 10000);
        } catch (err) { calcExpr = 'Err'; }
      } else if (act === 'SQRT') {
        try {
          var v2 = Function('"use strict";return (' + (calcExpr || '0') + ')')();
          calcExpr = String(Math.round(Math.sqrt(v2) * 10000) / 10000);
        } catch (err) { calcExpr = 'Err'; }
      } else if (act === '=') {
        try {
          var res = Function('"use strict";return (' + (calcExpr || '0') + ')')();
          calcExpr = String(Math.round(res * 10000) / 10000);
        } catch (err) { calcExpr = 'Err'; }
      } else if (act === 'INSERT') {
        if (activeNumericInput && !activeNumericInput.disabled && calcExpr && calcExpr !== 'Err') {
          try {
            var val = Function('"use strict";return (' + calcExpr + ')')();
            activeNumericInput.value = (Math.round(val * 100) / 100);
          } catch (err) {}
        }
      } else {
        if (calcExpr === 'Err') calcExpr = '';
        calcExpr += act;
      }
      disp.value = calcExpr || '0';
    });
    $('btn-close-calc').addEventListener('click', function () { $('calc-window').classList.add('hidden'); });
  }

  // =========================================================================
  // SIEGEREHRUNG & 5-THEMEN-DEBRIEFING
  // =========================================================================
  function showVictoryScreen() {
    closeModal();
    $('drawer-backdrop').classList.add('hidden');
    var st = engine.getState();
    var info = st.winnerInfo;

    var rankRows = info.rankings.map(function (r, idx) {
      var acc = r.player.stats.answered > 0 ? Math.round(r.accuracy * 100) + '%' : '—';
      var isHelmet = info.helmetWinner && info.helmetWinner.id === r.player.id;
      var isVest = info.vestWinner && info.vestWinner.id === r.player.id;
      return '<tr>' +
        '<td>' + (idx + 1) + '.</td>' +
        '<td><b>' + escapeHtml(r.player.name) + '</b> ' + (isHelmet ? '🏆' : '') + (isVest ? '🦺' : '') + '</td>' +
        '<td class="mono">' + PA.formatEuro(r.netWorth) + '</td>' +
        '<td class="mono">' + r.stage3Count + ' ★</td>' +
        '<td class="mono">' + acc + ' (' + r.player.stats.correct + '/' + r.player.stats.answered + ')</td>' +
      '</tr>';
    }).join('');

    // 5-Themen-Ampel aggregiert über menschliche Spieler
    var humanPlayers = st.players.filter(function (p) { return !p.isAI; });
    var ampelHtml = ['d1', 'd2', 'd3', 'd4', 'd5'].map(function (dk) {
      var d = CB.DISTRICTS[dk];
      var ans = 0, cor = 0;
      humanPlayers.forEach(function (hp) {
        ans += hp.stats.byDistrict[dk].answered;
        cor += hp.stats.byDistrict[dk].correct;
      });
      var pct = ans > 0 ? Math.round((cor / ans) * 100) : null;
      var tone = pct === null ? '#64748B' : (pct >= 75 ? '#34D399' : (pct >= 45 ? '#F59E0B' : '#E05252'));
      return '<div class="ampel-row">' +
        '<div class="ampel-lbl"><span class="dot" style="background:' + d.color + '"></span><b>' + rt(d.topic) + '</b></div>' +
        '<div class="ampel-bar-bg"><div class="ampel-bar" style="width:' + (pct || 12) + '%;background:' + tone + '"></div></div>' +
        '<span class="mono">' + (pct === null ? '0/0' : cor + '/' + ans + ' (' + pct + '%)') + '</span>' +
      '</div>';
    }).join('');

    var mistakesHtml = st.mistakesLog.length === 0
      ? '<p class="muted-small">Keine fachlichen Patzer in dieser Partie – saubere Statik!</p>'
      : '<ul class="clean-list">' + st.mistakesLog.slice(0, 5).map(function (m) {
          return '<li><b>' + rt(m.title) + ':</b> <span class="formula-box">' + rt(m.formula) + '</span> (' + rt(m.skriptRef) + ')</li>';
        }).join('') + '</ul>';

    var cubePrompt = CB.DEBRIEFING_PROMPTS[Math.floor(Math.random() * CB.DEBRIEFING_PROMPTS.length)];

    var html =
      '<div class="victory-layout">' +
        '<div class="podium-wrap">' +
          '<canvas id="victory-podium-canvas" width="540" height="220"></canvas>' +
          '<p class="muted-small" style="text-align:center;margin:6px 0">' + escapeHtml(info.reason) + '</p>' +
          '<table class="ec2-tbl"><thead><tr><th>#</th><th>Unternehmen</th><th>Bauwert</th><th>Großbau</th><th>EC2-Quote</th></tr></thead><tbody>' + rankRows + '</tbody></table>' +
        '</div>' +
        '<div class="debrief-wrap">' +
          '<h4>🚦 Bauabnahme-Debriefing (5 Fachblöcke)</h4>' +
          ampelHtml +
          '<h4 style="margin-top:12px">📌 Merksätze aus der Partie</h4>' +
          mistakesHtml +
          '<div class="cube-box"><strong>💬 Diskussionsimpuls (Debriefing Cube):</strong><p>' + rt(cubePrompt) + '</p></div>' +
          '<div class="btn-row" style="margin-top:12px">' +
            '<button type="button" id="btn-vic-menu" class="btn btn-gold">🏠 Neues Spiel / Hauptmenü</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    openModal('🏆 Siegerehrung & Bauabnahme-Bericht', '<span class="pill pill-gold">Spielende</span>', html, true);

    var pCanvas = $('victory-podium-canvas');
    var pTick = 0;
    function pLoop() {
      pTick++;
      if (!document.body.contains(pCanvas)) return;
      PA.renderVictoryPodium(pCanvas, info.helmetWinner, info.vestWinner, pTick);
      podiumRaf = requestAnimationFrame(pLoop);
    }
    pLoop();

    $('btn-vic-menu').addEventListener('click', function () {
      if (podiumRaf) { cancelAnimationFrame(podiumRaf); podiumRaf = null; }
      closeModal();
      $('screen-game').classList.add('hidden');
      $('screen-title').classList.remove('hidden');
    });
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function boot() {
    MR = root.MATH_RENDER;
    CB = root.CONTENT_BANK;
    EC2 = root.EC2_ENGINE;
    PA = root.PIXEL_ART;
    SFX = root.SOUND_FX;
    GE = root.GAME_ENGINE;
    CH = root.CHALLENGES;

    initStartScreen();
    initCalculator();

    $('btn-top-help').addEventListener('click', function () { SFX.playClick(); openQuickGuideModal({ isStartBriefing: false }); });
    $('btn-top-book').addEventListener('click', function () { SFX.playClick(); openHandbookModal(); });
    $('btn-top-calc').addEventListener('click', function () { SFX.playClick(); toggleCalculator(); });
    $('btn-top-train').addEventListener('click', function () { SFX.playClick(); openTrainingMenu(); });
    $('btn-top-review').addEventListener('click', function () { SFX.playClick(); openReviewModal(); });
    $('btn-top-mute').addEventListener('click', function () {
      var m = !SFX.isMuted();
      SFX.setMuted(m);
      this.textContent = m ? '🔇 Ton aus' : '🔊 Ton an';
    });
    $('btn-top-menu').addEventListener('click', function () {
      clearUiTimers();
      if (engine && engine.clearPendingTimers) engine.clearPendingTimers();
      closeModal();
      closeOverlayDrawer();
      $('screen-game').classList.add('hidden');
      $('screen-title').classList.remove('hidden');
    });
    $('btn-close-drawer').addEventListener('click', function () {
      closeOverlayDrawer();
    });

    // Globale Shortcuts T = Taschenbuch, C = Rechner, Leertaste = Würfeln/Vorrücken
    document.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 't' || e.key === 'T') { openHandbookModal(); return; }
      if (e.key === 'c' || e.key === 'C') { toggleCalculator(); return; }
      if (e.code === 'Space' || e.key === ' ') {
        if (e.target && e.target.tagName === 'BUTTON') return;
        var gameVis = $('screen-game') && !$('screen-game').classList.contains('hidden');
        var noModal = $('modal-backdrop').classList.contains('hidden') && $('drawer-backdrop').classList.contains('hidden');
        if (gameVis && noModal && engine) {
          e.preventDefault();
          var st = engine.getState();
          if (st && st.phase === 'ready') triggerRollDice();
          else if (st && st.phase === 'rolled') triggerExecuteMove();
        }
      }
    });

    window.addEventListener('resize', fitBoardCanvas);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  // Export for automated browser testing hooks
  root.BETONOPOLY_UI = {
    getEngine: function () { return engine; },
    getRenderer: function () { return renderer; },
    openHandbookModal: openHandbookModal,
    openReviewModal: openReviewModal,
    openTrainingMenu: openTrainingMenu,
    openQuickGuideModal: openQuickGuideModal,
    showVictoryScreen: showVictoryScreen
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
