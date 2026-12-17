(function (root) {
  'use strict';

  var CB = null;
  var EC2 = null;
  var PA = null;
  var FMT = null;
  var SFX = null;
  var GE = null;
  var CH = null;
  var MR = null;
  var REF = null;
  var AUTOSAVE_KEY = 'betonopoly_autosave_v1';

  var engine = null;
  var renderer = null;
  var animTick = 0;
  var boardRaf = null;
  var podiumRaf = null;
  var charSelectRaf = null;
  var charSelectTick = 0;
  var charSelectState = null;
  var activeChallengeHandle = null;
  var activeTimerId = null;
  var uiTimeoutIds = [];
  var activeNumericInput = null;
  var modalDismissible = false;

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

  function scheduleUiTimeout(fn, delayMs) {
    var id = setTimeout(function () {
      var idx = uiTimeoutIds.indexOf(id);
      if (idx !== -1) uiTimeoutIds.splice(idx, 1);
      fn();
    }, delayMs);
    uiTimeoutIds.push(id);
    return id;
  }

  function clearUiTimers() {
    while (uiTimeoutIds.length > 0) {
      clearTimeout(uiTimeoutIds.pop());
    }
  }

  function saveAutosave() {
    if (!engine || !root.localStorage) return;
    try {
      var snap = engine.serializeState();
      if (snap) root.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(snap));
    } catch (e) {}
  }

  function clearAutosave() {
    try {
      if (root.localStorage) root.localStorage.removeItem(AUTOSAVE_KEY);
    } catch (e) {}
  }

  function loadAutosave() {
    try {
      if (!root.localStorage) return null;
      var raw = root.localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.state && parsed.state.players) return parsed;
    } catch (e) {}
    return null;
  }

  function refreshResumeBanner() {
    var bar = $('resume-save-bar');
    if (!bar) return;
    var snap = loadAutosave();
    if (!snap) {
      bar.classList.add('hidden');
      return;
    }
    var st = snap.state;
    var diffLbl = (CB && CB.DIFFICULTIES && CB.DIFFICULTIES[st.difficulty]) ? CB.DIFFICULTIES[st.difficulty].shortLabel : 'Basis';
    var meta = $('resume-save-meta');
    if (meta) {
      meta.textContent = ' Runde ' + st.round + '/' + st.maxRounds + ' · ' + diffLbl + ' · ' + st.players.map(function (p) { return p.name; }).join(', ');
    }
    bar.classList.remove('hidden');
  }

  function closeModal() {
    clearTimer();
    modalDismissible = false;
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

  function openModal(title, badgeHtml, bodyHtml, wide, dismissible) {
    closeModal();
    modalDismissible = !!dismissible;
    var box = $('modal-box');
    box.className = 'modal-box' + (wide ? ' modal-wide' : '');
    $('modal-title').textContent = title;
    $('modal-badge').innerHTML = badgeHtml || '';
    $('modal-body').innerHTML = bodyHtml;
    $('modal-backdrop').classList.remove('hidden');
    return $('modal-body');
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

  function toggleCalculator() {
    var win = $('calc-window');
    if (win) win.classList.toggle('hidden');
  }

  function stopCharSelectLoop() {
    if (charSelectRaf) {
      cancelAnimationFrame(charSelectRaf);
      charSelectRaf = null;
    }
  }

  function returnToMenu() {
    clearUiTimers();
    stopCharSelectLoop();
    charSelectState = null;
    if (engine && engine.clearPendingTimers) engine.clearPendingTimers();
    if (podiumRaf) { cancelAnimationFrame(podiumRaf); podiumRaf = null; }
    closeModal();
    closeOverlayDrawer();
    $('screen-game').classList.add('hidden');
    if ($('screen-charselect')) $('screen-charselect').classList.add('hidden');
    $('screen-title').classList.remove('hidden');
    refreshResumeBanner();
  }

  function getRefDeps() {
    return {
      getEngine: function () { return engine; },
      openModal: openModal,
      closeModal: closeModal,
      openOverlayDrawer: openOverlayDrawer,
      closeOverlayDrawer: closeOverlayDrawer,
      toggleCalculator: toggleCalculator,
      presentStage2Challenge: presentStage2Challenge,
      setPodiumRaf: function (id) { podiumRaf = id; },
      replayCeremony: replayCeremony,
      returnToMenu: returnToMenu
    };
  }

  // =========================================================================
  // 64-BIT CHARAKTERAUSWAHL (ALLE SPIELMODI, EINZIGARTIGE FIGUREN)
  // =========================================================================
  function getTakenCharMap(picks, currentIdx) {
    var taken = {};
    for (var i = 0; i < currentIdx; i++) {
      if (picks[i]) taken[picks[i]] = i;
    }
    return taken;
  }

  function firstAvailableCharId(picks, currentIdx) {
    var chars = PA && PA.CHARACTERS ? PA.CHARACTERS : [];
    var taken = getTakenCharMap(picks, currentIdx);
    for (var i = 0; i < chars.length; i++) {
      if (taken[chars[i].id] === undefined) return chars[i].id;
    }
    return chars.length ? chars[0].id : 'fiete';
  }

  function finalizeCharSelectionAndStart() {
    if (!charSelectState) return;
    var cfg = charSelectState.config;
    var chars = PA && PA.CHARACTERS ? PA.CHARACTERS : [];
    var used = {};
    var humanCursor = 0;
    for (var i = 0; i < cfg.players.length; i++) {
      if (!cfg.players[i].isAI) {
        var cid = charSelectState.picks[humanCursor] || firstAvailableCharId(charSelectState.picks, humanCursor);
        cfg.players[i].characterId = cid;
        used[cid] = true;
        humanCursor++;
      }
    }
    // Übrige freie Figuren zufällig und einzigartig an KI-Gegner vergeben
    var remaining = chars.map(function (c) { return c.id; }).filter(function (id) { return !used[id]; });
    for (var sh = remaining.length - 1; sh > 0; sh--) {
      var rj = Math.floor(Math.random() * (sh + 1));
      var tmp = remaining[sh];
      remaining[sh] = remaining[rj];
      remaining[rj] = tmp;
    }
    for (var j = 0; j < cfg.players.length; j++) {
      if (cfg.players[j].isAI) {
        cfg.players[j].characterId = remaining.shift() || (chars[j % chars.length] ? chars[j % chars.length].id : 'bot');
      }
    }
    stopCharSelectLoop();
    charSelectState = null;
    if ($('screen-charselect')) $('screen-charselect').classList.add('hidden');
    startSession(cfg);
  }

  function renderCharacterSelectUI() {
    if (!charSelectState || !PA) return;
    var chars = PA.CHARACTERS || [];
    var colors = PA.PLAYER_COLORS || [];
    var humans = charSelectState.humans;
    var curIdx = charSelectState.currentIdx;
    var curPlayer = humans[curIdx];
    var curColor = colors[curPlayer.colorIdx] || colors[0] || { hex: '#2EC4B6', name: 'Teal' };
    var taken = getTakenCharMap(charSelectState.picks, curIdx);

    if (!charSelectState.focusedId || taken[charSelectState.focusedId] !== undefined) {
      charSelectState.focusedId = firstAvailableCharId(charSelectState.picks, curIdx);
    }

    var headingEl = $('cs-heading');
    if (headingEl) {
      headingEl.textContent = humans.length > 1
        ? ('Spieler ' + (curIdx + 1) + ' / ' + humans.length + ' wählt: ' + curPlayer.name)
        : ('Wähle deine 64-Bit-Spielfigur: ' + curPlayer.name);
    }

    var pillsEl = $('cs-player-pills');
    if (pillsEl) {
      pillsEl.innerHTML = humans.map(function (hp, idx) {
        var c = colors[hp.colorIdx] || colors[0];
        var pickedId = charSelectState.picks[idx];
        var pickedMeta = pickedId && PA.CHARACTER_MAP ? PA.CHARACTER_MAP[pickedId] : null;
        var cls = 'cs-step-pill' + (idx === curIdx ? ' active' : (idx < curIdx ? ' done' : ''));
        var status = idx < curIdx && pickedMeta
          ? ('✓ ' + pickedMeta.name)
          : (idx === curIdx ? 'wählt …' : 'wartet');
        return '<span class="' + cls + '">' +
          '<span class="cs-dot" style="background:' + c.hex + '"></span>' +
          '<span>#' + (idx + 1) + ' ' + escapeHtml(hp.name) + ' · ' + escapeHtml(status) + '</span>' +
        '</span>';
      }).join('');
    }

    var aiHint = $('cs-ai-hint');
    if (aiHint) {
      var hasAI = charSelectState.config.players.some(function (p) { return p.isAI; });
      aiHint.classList.toggle('hidden', !hasAI);
    }

    var gridEl = $('cs-grid');
    if (gridEl) {
      gridEl.innerHTML = chars.map(function (ch) {
        var takenByIdx = taken[ch.id];
        var isTaken = takenByIdx !== undefined;
        var isSel = !isTaken && charSelectState.focusedId === ch.id;
        var takenBadge = '';
        if (isTaken) {
          var ownerP = humans[takenByIdx];
          var ownerCol = colors[ownerP.colorIdx] || colors[0];
          takenBadge = '<span class="char-taken-badge" style="border-color:' + ownerCol.hex + '">✓ #' + (takenByIdx + 1) + ' ' + escapeHtml(ownerP.name) + '</span>';
        }
        return '<button type="button" class="char-card' + (isSel ? ' selected' : '') + (isTaken ? ' taken' : '') + '" ' +
          'data-char-id="' + ch.id + '" role="option" aria-selected="' + (isSel ? 'true' : 'false') + '"' +
          (isTaken ? ' disabled' : '') + (isSel ? ' style="border-color:' + curColor.hex + '"' : '') + '>' +
          takenBadge +
          '<canvas class="char-thumb" width="64" height="88" data-thumb-char="' + ch.id + '"></canvas>' +
          '<span class="char-card-name">' + escapeHtml(ch.name) + '</span>' +
          '<span class="char-card-role">' + escapeHtml(ch.role) + '</span>' +
        '</button>';
      }).join('');

      // 64-Bit Charakter-Miniaturen gestochen scharf in die Karten zeichnen
      var thumbs = gridEl.querySelectorAll('canvas[data-thumb-char]');
      for (var t = 0; t < thumbs.length; t++) {
        var tc = thumbs[t];
        var tcid = tc.getAttribute('data-thumb-char');
        var sp = PA.getCharacterSprite ? PA.getCharacterSprite(tcid, 'idle', false, false, 2) : null;
        if (sp) {
          var tctx = tc.getContext('2d');
          tctx.imageSmoothingEnabled = false;
          tctx.clearRect(0, 0, tc.width, tc.height);
          tctx.drawImage(sp, 0, 0, tc.width, tc.height);
        }
      }

      var cards = gridEl.querySelectorAll('.char-card:not(:disabled)');
      for (var ci = 0; ci < cards.length; ci++) {
        cards[ci].addEventListener('click', function () {
          var cid = this.getAttribute('data-char-id');
          SFX.playClick();
          charSelectState.focusedId = cid;
          renderCharacterSelectUI();
        });
        cards[ci].addEventListener('dblclick', function () {
          var cid = this.getAttribute('data-char-id');
          charSelectState.focusedId = cid;
          confirmCurrentCharacterPick();
        });
      }
    }

    var focusedMeta = (PA.CHARACTER_MAP && PA.CHARACTER_MAP[charSelectState.focusedId]) || chars[0];
    if (focusedMeta) {
      if ($('cs-preview-name')) $('cs-preview-name').textContent = focusedMeta.name;
      if ($('cs-preview-role')) $('cs-preview-role').textContent = focusedMeta.role;
      if ($('cs-preview-bio')) $('cs-preview-bio').textContent = focusedMeta.bio;
      if ($('cs-preview-motto')) $('cs-preview-motto').innerHTML = rt(focusedMeta.motto);
      var confirmBtn = $('btn-cs-confirm');
      if (confirmBtn) {
        var isLast = curIdx >= humans.length - 1;
        confirmBtn.textContent = isLast
          ? ('🚀 Als ' + focusedMeta.name + ' starten!')
          : ('✅ ' + focusedMeta.name + ' wählen → Weiter zu ' + humans[curIdx + 1].name);
      }
    }
  }

  function confirmCurrentCharacterPick() {
    if (!charSelectState) return;
    SFX.playClick();
    var idx = charSelectState.currentIdx;
    var taken = getTakenCharMap(charSelectState.picks, idx);
    var cid = charSelectState.focusedId;
    if (!cid || taken[cid] !== undefined) {
      cid = firstAvailableCharId(charSelectState.picks, idx);
    }
    charSelectState.picks[idx] = cid;
    if (idx + 1 < charSelectState.humans.length) {
      charSelectState.currentIdx = idx + 1;
      charSelectState.focusedId = firstAvailableCharId(charSelectState.picks, charSelectState.currentIdx);
      renderCharacterSelectUI();
    } else {
      finalizeCharSelectionAndStart();
    }
  }

  function stepBackCharacterSelect() {
    if (!charSelectState) return;
    SFX.playClick();
    if (charSelectState.currentIdx > 0) {
      charSelectState.currentIdx--;
      charSelectState.focusedId = charSelectState.picks[charSelectState.currentIdx] || firstAvailableCharId(charSelectState.picks, charSelectState.currentIdx);
      charSelectState.picks[charSelectState.currentIdx] = null;
      renderCharacterSelectUI();
    } else {
      stopCharSelectLoop();
      charSelectState = null;
      $('screen-charselect').classList.add('hidden');
      $('screen-title').classList.remove('hidden');
    }
  }

  function openCharacterSelect(config) {
    var humans = config.players.filter(function (p) { return !p.isAI; });
    if (!humans.length) {
      startSession(config);
      return;
    }
    charSelectState = {
      config: config,
      humans: humans,
      currentIdx: 0,
      picks: new Array(humans.length),
      focusedId: (PA && PA.CHARACTERS && PA.CHARACTERS[0]) ? PA.CHARACTERS[0].id : 'fiete'
    };

    $('screen-title').classList.add('hidden');
    $('screen-game').classList.add('hidden');
    $('screen-charselect').classList.remove('hidden');
    renderCharacterSelectUI();

    stopCharSelectLoop();
    function stageLoop() {
      if (!charSelectState) return;
      charSelectTick++;
      var sc = $('cs-stage-canvas');
      var curH = charSelectState.humans[charSelectState.currentIdx];
      if (sc && PA && PA.renderCharacterStage && curH) {
        PA.renderCharacterStage(sc, charSelectState.focusedId, curH.colorIdx, charSelectTick);
      }
      charSelectRaf = requestAnimationFrame(stageLoop);
    }
    stageLoop();
  }

  function initCharacterSelectControls() {
    if ($('btn-cs-confirm')) {
      $('btn-cs-confirm').addEventListener('click', confirmCurrentCharacterPick);
    }
    if ($('btn-cs-back')) {
      $('btn-cs-back').addEventListener('click', stepBackCharacterSelect);
    }
    if ($('btn-cs-random')) {
      $('btn-cs-random').addEventListener('click', function () {
        if (!charSelectState || !PA) return;
        SFX.playClick();
        var taken = getTakenCharMap(charSelectState.picks, charSelectState.currentIdx);
        var free = (PA.CHARACTERS || []).filter(function (c) { return taken[c.id] === undefined; });
        if (free.length > 1) {
          free = free.filter(function (c) { return c.id !== charSelectState.focusedId; });
        }
        if (free.length) {
          charSelectState.focusedId = free[Math.floor(Math.random() * free.length)].id;
          renderCharacterSelectUI();
        }
      });
    }
    if ($('btn-cs-quickstart')) {
      $('btn-cs-quickstart').addEventListener('click', function () {
        if (!charSelectState || !PA) return;
        SFX.playClick();
        var pool = (PA.CHARACTERS || []).map(function (c) { return c.id; });
        var taken = getTakenCharMap(charSelectState.picks, charSelectState.currentIdx);
        var free = pool.filter(function (id) { return taken[id] === undefined; });
        for (var i = free.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = free[i]; free[i] = free[j]; free[j] = tmp;
        }
        for (var k = charSelectState.currentIdx; k < charSelectState.humans.length; k++) {
          charSelectState.picks[k] = free.shift() || pool[k % pool.length];
        }
        finalizeCharSelectionAndStart();
      });
    }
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

    initCharacterSelectControls();

    var modeRadios = document.querySelectorAll('input[name="game-mode"]');
    function refreshPlayerInputs() {
      var mode = document.querySelector('input[name="game-mode"]:checked').value;
      var isMultiHuman = mode === 'hotseat' || mode === 'coop';
      $('cfg-hotseat-box').classList.toggle('hidden', !isMultiHuman);
      $('cfg-coop-hint').classList.toggle('hidden', mode !== 'coop');
      $('cfg-ai-box').classList.toggle('hidden', mode !== 'ai');
      $('cfg-solo-box').classList.toggle('hidden', mode !== 'solo');
    }
    for (var i = 0; i < modeRadios.length; i++) {
      modeRadios[i].addEventListener('change', refreshPlayerInputs);
    }
    refreshPlayerInputs();
    refreshResumeBanner();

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
      var diffEl = document.querySelector('input[name="task-difficulty"]:checked');
      var difficulty = diffEl ? diffEl.value : 'basis';
      var players = [];
      var aiLevel = $('ai-level').value;

      if (mode === 'hotseat' || mode === 'coop') {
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

      openCharacterSelect({
        mode: mode,
        maxRounds: maxRounds,
        learningMode: learningMode,
        difficulty: difficulty,
        aiLevel: aiLevel,
        players: players
      });
    });

    if ($('btn-resume-save')) {
      $('btn-resume-save').addEventListener('click', function () {
        var snap = loadAutosave();
        if (!snap) return;
        SFX.playClick();
        startSession(null, snap);
      });
    }
    if ($('btn-clear-save')) {
      $('btn-clear-save').addEventListener('click', function () {
        clearAutosave();
        refreshResumeBanner();
      });
    }

    $('btn-title-help').addEventListener('click', function () { SFX.playClick(); REF.openQuickGuideModal(getRefDeps(), { isStartBriefing: false }); });
    $('btn-title-training').addEventListener('click', function () { SFX.playClick(); REF.openTrainingMenu(getRefDeps()); });
    $('btn-title-handbook').addEventListener('click', function () { SFX.playClick(); REF.openHandbookModal(getRefDeps()); });
    $('btn-title-review').addEventListener('click', function () { SFX.playClick(); REF.openReviewModal(getRefDeps()); });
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
        scheduleUiTimeout(function () {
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

  function openVictorySummary() {
    if (!engine) return;
    var st = engine.getState();
    if (!st || st.phase !== 'ended') return;
    if (st.ceremony) st.ceremony.active = false;
    SFX.playClick();
    REF.showVictoryScreen(getRefDeps());
    renderHUD();
  }

  function replayCeremony() {
    if (!engine) return;
    var st = engine.getState();
    if (!st || st.phase !== 'ended') return;
    if (podiumRaf) { cancelAnimationFrame(podiumRaf); podiumRaf = null; }
    closeModal();
    closeOverlayDrawer();
    engine.restartCeremony();
    renderHUD();
  }

  function startSession(config, resumeSnapshot) {
    clearUiTimers();
    stopCharSelectLoop();
    charSelectState = null;
    if (engine && engine.clearPendingTimers) engine.clearPendingTimers();
    if (renderer && renderer.destroy) {
      renderer.destroy();
      renderer = null;
    }
    if (podiumRaf) { cancelAnimationFrame(podiumRaf); podiumRaf = null; }

    $('screen-title').classList.add('hidden');
    if ($('screen-charselect')) $('screen-charselect').classList.add('hidden');
    $('screen-game').classList.remove('hidden');

    engine = GE.createGameEngine({
      onUpdate: function (state, ev) {
        if (ev === 'init' || ev === 'turn_changed' || ev === 'site_changed') {
          saveAutosave();
        }
        if (ev === 'ended') {
          clearAutosave();
          closeModal();
          closeOverlayDrawer();
        }
        renderHUD();
      },
      onPopup: function (tileIdx, text, color) {
        if (renderer) renderer.addPopup(tileIdx, text, color);
      },
      onSiteBurst: function (tileIdx, color) {
        if (renderer && renderer.spawnTileBurst) renderer.spawnTileBurst(tileIdx, color);
      }
    });

    var canvas = $('board-canvas');
    renderer = new PA.BoardRenderer(canvas, function (tileIdx) {
      SFX.playClick();
      REF.openTileInspector(getRefDeps(), tileIdx);
    }, {
      onCenterRoll: triggerRollDice,
      onCenterMove: triggerExecuteMove,
      onOpenSummary: openVictorySummary
    });

    if (resumeSnapshot) {
      engine.restoreState(resumeSnapshot);
    } else {
      engine.initGame(config);
    }

    fitBoardCanvas();
    startBoardLoop();
    renderHUD();

    var skipIntro = !!resumeSnapshot;
    if (!skipIntro) {
      try { skipIntro = root.localStorage && root.localStorage.getItem(REF.SKIP_INTRO_KEY) === '1'; } catch (e) {}
    }
    if (!skipIntro) {
      REF.openQuickGuideModal(getRefDeps(), { isStartBriefing: true, onClose: checkTurnStart });
    } else {
      checkTurnStart();
    }
  }

  function fitBoardCanvas() {
    if (!renderer) return;
    var stage = $('board-stage');
    if (!stage) return;
    var r = stage.getBoundingClientRect();
    var isCompact = window.innerWidth <= 960;
    var size = isCompact ? Math.min(r.width - 12, window.innerWidth - 28, 620) : Math.min(r.width - 12, r.height - 12);
    renderer.resize(Math.max(300, size));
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
    if (!st) return;
    var cur = engine.getCurrentPlayer();
    $('hud-round').textContent = 'Runde ' + st.round + ' / ' + st.maxRounds;
    $('hud-mode-pill').textContent = st.mode === 'coop'
      ? '🤝 Koop-Modus'
      : (st.learningMode ? 'Lern-Modus' : 'Wettkampf-Modus');
    $('hud-mode-pill').className = 'pill ' + (st.mode === 'coop' ? 'pill-teal' : (st.learningMode ? 'pill-teal' : 'pill-amber'));

    var diffPill = $('hud-diff-pill');
    if (diffPill) {
      var isVertiefung = st.difficulty === 'vertiefung';
      diffPill.textContent = isVertiefung ? '🔥 Vertiefung' : '📘 Basis';
      diffPill.className = 'pill ' + (isVertiefung ? 'pill-amber' : 'pill-teal');
    }

    var coopPill = $('hud-coop-pill');
    if (coopPill) {
      if (st.mode === 'coop') {
        coopPill.textContent = '🤝 Großbau: ' + engine.countTeamStage3() + '/' + st.coopTargetStage3 + ' ★';
        coopPill.classList.remove('hidden');
      } else {
        coopPill.classList.add('hidden');
      }
    }

    var listEl = $('hud-players');
    listEl.innerHTML = st.players.map(function (p) {
      var pc = PA.PLAYER_COLORS[p.colorIdx] || PA.PLAYER_COLORS[0];
      var isCur = p.id === cur.id;
      var nw = engine.calcNetWorth(p);
      var s3 = engine.countCompletedStage3(p.id);
      var acc = p.stats.answered > 0 ? Math.round((p.stats.correct / p.stats.answered) * 100) + '%' : '—';
      var cid = p.characterId || 'fiete';
      var cMeta = PA && PA.CHARACTER_MAP ? PA.CHARACTER_MAP[cid] : null;
      return '<div class="player-card' + (isCur ? ' active' : '') + '" style="border-left:4px solid ' + pc.hex + '">' +
        '<div class="pc-row">' +
          '<canvas class="hud-char-icon" width="32" height="44" data-hud-char="' + escapeHtml(cid) + '" style="border-color:' + pc.hex + '" aria-hidden="true"></canvas>' +
          '<div class="pc-main">' +
            '<div class="pc-head">' +
              '<span class="pc-name"><span class="mono muted-small">#' + (p.id + 1) + '</span> ' + escapeHtml(p.name) +
                (cMeta ? '<span class="pc-char-tag">· ' + escapeHtml(cMeta.name) + '</span>' : '') +
                (p.detained ? ' <em class="tag-warn">BIB</em>' : '') + (p.skipTurns > 0 ? ' <em class="tag-warn">PAUSE</em>' : '') + '</span>' +
              '<span class="pc-cash mono">' + FMT.formatEuro(p.budget) + '</span>' +
            '</div>' +
            '<div class="pc-meta">' +
              '<span>Bauwert: <b>' + FMT.formatEuroShort(nw) + '</b></span>' +
              '<span>★ Großbau: <b>' + s3 + '/3</b></span>' +
              '<span>EC2: <b>' + acc + '</b></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    // 64-Bit Mini-Portraits in die Spieler-Karten zeichnen
    var hudIcons = listEl.querySelectorAll('canvas[data-hud-char]');
    for (var hi = 0; hi < hudIcons.length; hi++) {
      var hc = hudIcons[hi];
      var hcid = hc.getAttribute('data-hud-char');
      var hsp = PA && PA.getCharacterSprite ? PA.getCharacterSprite(hcid, 'idle', false, false, 2) : null;
      if (hsp) {
        var hctx = hc.getContext('2d');
        hctx.imageSmoothingEnabled = false;
        hctx.clearRect(0, 0, hc.width, hc.height);
        hctx.drawImage(hsp, 0, 0, hc.width, hc.height);
      }
    }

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
            openRemoteUpgradeModal(cur, true, null, false);
          } else if (tid === 'feinvermessung') {
            openStepModModal('feinvermessung', [-1, 1]);
          } else if (tid === 'schnellbeton') {
            openStepModModal('schnellbeton', [1, 2, 3]);
          }
        });
      }
    }

    var actBox = $('hud-action');
    var tile = CB.BOARD_TILES[cur.pos];
    if (st.phase === 'ended') {
      var hWinner = st.winnerInfo && st.winnerInfo.helmetWinner ? st.winnerInfo.helmetWinner.name : null;
      var vWinner = st.winnerInfo && st.winnerInfo.vestWinner ? st.winnerInfo.vestWinner.name : null;
      actBox.innerHTML =
        '<div class="turn-banner">🏆 <b>Siegerehrung in der Brettmitte!</b>' +
        (hWinner ? ('<div class="muted-small">🏆 ' + escapeHtml(hWinner) + (vWinner ? (' · 🦺 ' + escapeHtml(vWinner)) : '') + '</div>') : '') +
        '</div>' +
        '<div class="action-stack">' +
          '<button type="button" id="btn-open-summary" class="btn btn-gold btn-lg full-w">📋 Zur Spielzusammenfassung</button>' +
          '<button type="button" id="btn-replay-ceremony-hud" class="btn btn-secondary btn-sm full-w">🎆 Siegerehrung erneut abspielen</button>' +
        '</div>';
      $('btn-open-summary').addEventListener('click', openVictorySummary);
      $('btn-replay-ceremony-hud').addEventListener('click', replayCeremony);
    } else if (cur.isAI) {
      actBox.innerHTML = '<div class="turn-banner">🤖 <b>' + escapeHtml(cur.name) + '</b> plant den nächsten Bauabschnitt …</div>';
    } else if (st.phase === 'ready') {
      var upgradable = engine.getUpgradableSites(cur);
      var canFreeBuild = !st.builtThisTurn && upgradable.some(function (t) { return cur.budget >= t.upgrade; });
      actBox.innerHTML =
        '<div class="turn-banner">Am Zug: <b>' + escapeHtml(cur.name) + '</b> · Feld: <b>' + escapeHtml(tile.name) + '</b></div>' +
        '<div class="action-stack">' +
          '<button type="button" id="btn-roll-dice" class="btn btn-primary btn-lg full-w">🎲 Würfeln &amp; Bauen! (Leertaste)</button>' +
          (canFreeBuild ? '<button type="button" id="btn-free-build" class="btn btn-gold btn-sm full-w">🏗️ Baustelle vor dem Wurf ausbauen (St. 2 / St. 3 ★)</button>' : '') +
        '</div>';
      $('btn-roll-dice').addEventListener('click', triggerRollDice);
      if (canFreeBuild) {
        $('btn-free-build').addEventListener('click', function () {
          SFX.playClick();
          openRemoteUpgradeModal(cur, false, null, true);
        });
      }
    } else if (st.phase === 'rolling') {
      actBox.innerHTML = '<div class="turn-banner">🎲 64-Bit Würfel rollt in der Arena …</div>';
    } else if (st.phase === 'rolled') {
      var hasToolPause = engine.hasStepModTool(cur);
      actBox.innerHTML =
        '<div class="turn-banner">Würfel: <b class="dice-num">' + st.lastRoll + '</b> → Zugweite: <b class="mono">' + st.pendingSteps + ' Felder</b>' +
        (hasToolPause ? ' <span class="muted-small">(Werkzeug unten nutzbar)</span>' : '') + '</div>' +
        '<button type="button" id="btn-execute-move" class="btn btn-gold btn-lg full-w">▶ ' + st.pendingSteps + ' Felder vorrücken</button>';
      $('btn-execute-move').addEventListener('click', triggerExecuteMove);
    } else if (st.phase === 'moving') {
      actBox.innerHTML = '<div class="turn-banner">🎥 64-Bit BAU-CAM verfolgt Zug (' + st.pendingSteps + ' Schritte) …</div>';
    } else {
      actBox.innerHTML = '<div class="turn-banner">Baustellen-Entscheidung offen …</div>';
    }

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
    var body = openModal(tool.name, '<span class="pill pill-amber">Werkzeug</span>', html, false, true);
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
    if (!st || st.phase === 'ended') return;
    var cur = engine.getCurrentPlayer();
    renderHUD();

    if (cur.skipTurns > 0) {
      if (cur.isAI) {
        scheduleUiTimeout(function () {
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
        scheduleUiTimeout(function () {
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
      scheduleUiTimeout(runAITurn, 650);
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
        closeModal();
        if (ok) {
          player.detained = false;
          engine.log(player.name + ' besteht EC2-Freigabe an der TUHH-Bib!', 'ok');
          saveAutosave();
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
  // KI-ZUGLOGIK (INKL. 1× FREIER AUSBAU VOR DEM WURF)
  // =========================================================================
  function runAITurn() {
    if (!engine) return;
    var st = engine.getState();
    var ai = engine.getCurrentPlayer();
    if (!ai || !ai.isAI || st.phase === 'ended') return;

    // KI nutzt den 1× freien Ausbau vor dem Wurf, wenn Puffer ≥ 120.000 € bleibt
    if (!st.builtThisTurn) {
      var upList = engine.getUpgradableSites(ai).filter(function (t) {
        return ai.budget >= t.upgrade + 120000;
      });
      if (upList.length > 0) {
        // Bevorzuge Baustellen, die schon Stufe 2 sind (für Großbaustelle ★)
        upList.sort(function (a, b) {
          return st.sites[b.idx].level - st.sites[a.idx].level || b.upgrade - a.upgrade;
        });
        var chosenTile = upList[0];
        var nextLvl = st.sites[chosenTile.idx].level + 1;
        st.builtThisTurn = true;
        var uTask = engine.pickTask(chosenTile.district, nextLvl, ai);
        var uOk = Math.random() < ai.aiAccuracy;
        engine.recordAnswer(ai, chosenTile.district, uOk, uTask);
        if (uOk) {
          engine.upgradeSite(ai, chosenTile.idx, chosenTile.upgrade, nextLvl);
          engine.log(ai.name + ' baut ' + chosenTile.name + ' vor dem Wurf auf Stufe ' + nextLvl + (nextLvl === 3 ? ' ★' : '') + ' aus!', nextLvl === 3 ? 'gold' : 'ok');
          if (engine.checkInstantWin()) return;
        } else {
          engine.log(ai.name + ' scheitert beim Ausbau von ' + chosenTile.name + '.', 'warn');
        }
      }
    }

    clearUiTimers();
    engine.rollDice(function () {
      scheduleUiTimeout(function () {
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
        engine.buySite(ai, tile.idx, ok ? (tile.buy - 30000) : tile.buy);
        engine.log(ai.name + ' kauft ' + tile.name + (ok ? ' (EC2 ✓)' : ' (mit Nachbesserung)') + '.', 'info');
      } else if (site.ownerId === ai.id && site.level < 3 && ai.budget >= tile.upgrade) {
        var nextLvl = site.level + 1;
        var uTask = engine.pickTask(tile.district, nextLvl, ai);
        var uOk = Math.random() < ai.aiAccuracy;
        engine.recordAnswer(ai, tile.district, uOk, uTask);
        if (uOk) {
          engine.upgradeSite(ai, tile.idx, tile.upgrade, nextLvl);
          engine.log(ai.name + ' baut ' + tile.name + ' auf Stufe ' + nextLvl + ' aus!', nextLvl === 3 ? 'gold' : 'ok');
          if (nextLvl === 3 && renderer) renderer.spawnBurst(0.5, 0.5, '#FACC15');
        } else {
          engine.log(ai.name + ' scheitert beim Ausbau von ' + tile.name + '.', 'warn');
        }
      } else if (site.ownerId !== null && site.ownerId !== ai.id) {
        var owner = st.players[site.ownerId];
        var rent = tile.rent[site.level - 1] * (engine.hasDistrictMonopoly(owner.id, tile.district) ? 1.5 : 1);
        engine.payRent(ai, owner, rent, tile.idx);
        engine.log(ai.name + ' zahlt ' + FMT.formatEuro(rent) + ' Honorar an ' + owner.name + '.', 'warn');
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
      engine.log(ai.name + ' räumt die Richtfest-Kasse ab: +' + FMT.formatEuro(st.richtfestPot), 'gold');
      st.richtfestPot = 100000;
    } else if (tile.type === 'baustopp') {
      engine.moveToTile(ai, 6, false);
      ai.detained = true;
      engine.log(ai.name + ' erhält Baustopp und muss in die TUHH-Bib!', 'warn');
    }

    scheduleUiTimeout(function () {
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
      engine.log(player.name + ' feiert Richtfest an den Landungsbrücken: +' + FMT.formatEuro(pot) + '!', 'gold');
      var hasUpgradable = engine.getUpgradableSites(player).some(function (t) { return player.budget >= t.upgrade; });
      openModal('Landungsbrücken / Freies Richtfest', '<span class="pill pill-gold">Jackpot</span>',
        '<p>Die Prüfkasse wird ausgeschüttet! Du erhältst <strong class="mono">' + FMT.formatEuro(pot) + '</strong>.</p>' +
        '<div class="btn-row">' +
          (hasUpgradable ? '<button type="button" id="btn-rf-up" class="btn btn-gold">🏗️ Baustelle per Fern-Ausbau erweitern</button>' : '') +
          '<button type="button" id="btn-tile-done" class="btn btn-primary">Zug beenden</button>' +
        '</div>');
      if (hasUpgradable) {
        $('btn-rf-up').addEventListener('click', function () {
          openRemoteUpgradeModal(player, false, done, false);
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
          engine.consumeTool(player, 'einspruch');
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
        '<p>Kaufpreis (Stufe 1 – Fundament): <strong class="mono">' + FMT.formatEuro(tile.buy) + '</strong> · Dein Budget: <strong class="mono">' + FMT.formatEuro(player.budget) + '</strong></p>' +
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
              engine.buySite(player, tile.idx, tile.buy - 30000);
              engine.log(player.name + ' sichert ' + tile.name + ' (Stufe 1 + 30.000 € Bonus)!', 'ok');
              done();
            } else {
              openModal('Nachbesserung erforderlich', '<span class="pill pill-warn">Stufe 1</span>',
                '<p>Das Fundament muss nachgebessert werden. Möchtest du das Grundstück trotzdem gegen <b>50.000 €</b> Nachbesserung übernehmen?</p>' +
                '<div class="btn-row">' +
                  '<button type="button" id="btn-rework-buy" class="btn btn-amber">Nachbessern &amp; Kaufen (' + FMT.formatEuro(tile.buy + 50000) + ')</button>' +
                  '<button type="button" id="btn-rework-skip" class="btn btn-secondary">Verzichten</button>' +
                '</div>');
              $('btn-rework-buy').addEventListener('click', function () {
                engine.buySite(player, tile.idx, tile.buy + 50000);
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

    // Eigene Baustelle ODER Partner-Baustelle im Koop-Modus
    if (site.ownerId === player.id || st.mode === 'coop') {
      var isPartnerSite = st.mode === 'coop' && site.ownerId !== player.id;
      if (site.level >= 3) {
        if (isPartnerSite) {
          engine.adjustBudget(player, 40000, tile.idx);
          SFX.playSuccess();
          engine.log('🤝 ' + player.name + ' nutzt Konsortium-Synergie auf ' + tile.name + ': +40.000 €!', 'gold');
          openModal(tile.name, '<span class="pill pill-gold">🤝 Koop-Synergie</span>',
            '<p>Großbaustelle ★ des Konsortiums! Ihr erhaltet <b>+40.000 €</b> Synergie-Bonus.</p>' +
            '<button type="button" id="btn-tile-done" class="btn btn-primary">Weiter</button>');
        } else {
          openModal(tile.name, '<span class="pill pill-gold">★ Großbaustelle fertig</span>',
            '<p>Dieses Bauwerk ist bereits vollständig abgenommen (Stufe 3 ★).</p>' +
            '<button type="button" id="btn-tile-done" class="btn btn-primary">Weiter</button>');
        }
        $('btn-tile-done').addEventListener('click', done);
        return;
      }
      var nextLvl = site.level + 1;
      var canUp = player.budget >= tile.upgrade;
      var stageLabel = nextLvl === 2 ? 'Stufe 2 · Interaktive 64-Bit-Challenge' : 'Stufe 3 · Bauabnahme ★';
      openModal(tile.name + ' ausbauen', '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + stageLabel + '</span>',
        (isPartnerSite ? '<div class="coop-banner">🤝 <b>Partner-Baustelle:</b> Gemeinsam weiterbauen ohne Honorar!</div>' : '') +
        '<p>Ausbaukosten auf Stufe ' + nextLvl + ': <strong class="mono">' + FMT.formatEuro(tile.upgrade) + '</strong> · Dein Budget: <strong class="mono">' + FMT.formatEuro(player.budget) + '</strong></p>' +
        '<p class="muted-small">Nach Ausbau steigt das Honorar auf <b class="mono">' + FMT.formatEuro(tile.rent[nextLvl - 1]) + '</b>.</p>' +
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
      '<p>Fälliges Bauherren-Honorar: <strong class="mono text-red">' + FMT.formatEuro(totalRent) + '</strong></p>' +
      '<div class="stack-btns">' +
        (hasShield ? '<button type="button" id="btn-rent-shield" class="btn btn-gold">🛡️ Prüfstatiker-Einspruch (0 € Honorar!)</button>' : '') +
        '<button type="button" id="btn-rent-counter" class="btn btn-primary">📐 EC2-Gegenprüfung wagen (Honorar auf 50 % halbieren!)</button>' +
        '<button type="button" id="btn-rent-pay" class="btn btn-secondary">Honorar direkt zahlen (' + FMT.formatEuro(totalRent) + ')</button>' +
      '</div>');

    if (hasShield) {
      $('btn-rent-shield').addEventListener('click', function () {
        engine.consumeTool(player, 'einspruch');
        engine.log(player.name + ' wehrt Honorar auf ' + tile.name + ' mit Einspruch ab!', 'ok');
        done();
      });
    }
    $('btn-rent-counter').addEventListener('click', function () {
      var ev = engine.pickRescueOrEc2Event(player);
      presentChoiceTask(ev, player, tile, 'Gegenprüfung: ' + tile.name, function (ok) {
        var finalRent = ok ? Math.round(totalRent * 0.5) : totalRent;
        engine.payRent(player, owner, finalRent, tile.idx);
        engine.log(player.name + ' zahlt ' + FMT.formatEuro(finalRent) + ' an ' + owner.name + (ok ? ' (halbiert durch Gegenprüfung!)' : '') + '.', ok ? 'info' : 'warn');
        done();
      });
    });
    $('btn-rent-pay').addEventListener('click', function () {
      engine.payRent(player, owner, totalRent, tile.idx);
      engine.log(player.name + ' zahlt ' + FMT.formatEuro(totalRent) + ' Honorar an ' + owner.name + '.', 'warn');
      done();
    });
  }

  function launchSiteUpgrade(tile, player, nextLvl, done) {
    var task = engine.pickTask(tile.district, nextLvl, player);
    if (nextLvl === 2) {
      presentStage2Challenge(tile.district, task, player, tile, function (ok, res) {
        if (ok) {
          var bonus = (res && res.economyBonus) ? res.economyBonus : 0;
          engine.upgradeSite(player, tile.idx, tile.upgrade - bonus, 2);
          engine.log(player.name + ' baut Bewehrung bei ' + tile.name + ' ein (Stufe 2 ✓' + (bonus ? ' + ' + FMT.formatEuroShort(bonus) + ' Spar-Bonus' : '') + ')!', 'ok');
        } else {
          engine.log(player.name + ' muss Bewehrung bei ' + tile.name + ' nacharbeiten.', 'warn');
        }
        done();
      });
    } else {
      presentStage3Task(tile.district, task, player, tile, function (ok) {
        if (ok) {
          engine.upgradeSite(player, tile.idx, tile.upgrade, 3);
          if (renderer) renderer.spawnBurst(0.5, 0.5, '#FACC15');
          engine.log('★ ' + player.name + ' schließt Großbaustelle ' + tile.name + ' (Stufe 3) ab!', 'gold');
          engine.checkInstantWin();
        } else {
          engine.log(player.name + ' scheitert bei der Bauabnahme von ' + tile.name + '.', 'warn');
        }
        done();
      });
    }
  }

  function openRemoteUpgradeModal(player, consumeMuffe, customDone, markPreRollBuild) {
    var st = engine.getState();
    var upgradable = engine.getUpgradableSites(player);
    if (!upgradable.length) {
      openModal('Ausbau nicht möglich', '', '<p>Keine ausbaufähigen Baustellen vorhanden.</p><button type="button" id="btn-rm-close" class="btn btn-primary">OK</button>', false, true);
      $('btn-rm-close').addEventListener('click', function () { closeModal(); if (customDone) customDone(); });
      return;
    }
    var html = '<p>Wähle eine Baustelle für den direkten Ausbau' + (markPreRollBuild ? ' (1× pro Zug vor dem Würfeln frei!)' : '') + ':</p><div class="stack-btns">' +
      upgradable.map(function (t) {
        var lvl = st.sites[t.idx].level;
        var canPay = player.budget >= t.upgrade;
        return '<button type="button" class="btn btn-secondary" data-rm-idx="' + t.idx + '"' + (canPay ? '' : ' disabled') + '>' +
          escapeHtml(t.name) + ' (Stufe ' + lvl + ' → ' + (lvl + 1) + (lvl === 2 ? ' ★' : '') + ' · Kosten: ' + FMT.formatEuro(t.upgrade) + ')</button>';
      }).join('') +
      '</div><div class="btn-row" style="margin-top:10px"><button type="button" id="btn-rm-cancel" class="btn btn-sm btn-secondary">Abbrechen</button></div>';
    var body = openModal(markPreRollBuild ? '🏗️ Baustelle vor dem Wurf ausbauen' : 'Fern-Ausbau wählen', '<span class="pill pill-gold">Ausbau</span>', html, false, true);
    $('btn-rm-cancel').addEventListener('click', function () { closeModal(); if (customDone) customDone(); });
    var btns = body.querySelectorAll('[data-rm-idx]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-rm-idx'), 10);
        if (consumeMuffe) engine.consumeTool(player, 'muffe');
        if (markPreRollBuild) st.builtThisTurn = true;
        var tile = CB.BOARD_TILES[idx];
        var nextLvl = st.sites[idx].level + 1;
        launchSiteUpgrade(tile, player, nextLvl, function () {
          closeModal();
          if (st.phase === 'ended') return;
          if (customDone) customDone();
          else renderHUD();
        });
      });
    }
  }

  // =========================================================================
  // TUHH-EREIGNISKARTEN (MIT 64-BIT VIGNETTE) & STAHLHANDEL
  // =========================================================================
  function openTuhhEventModal(card, player, tile, done) {
    var html =
      '<div class="event-card-box">' +
        '<div class="ev-card-flex">' +
          '<canvas id="tuhh-vignette-canvas" class="ev-vignette-canvas" width="160" height="120" aria-hidden="true"></canvas>' +
          '<div>' +
            '<div class="ev-tag">' + escapeHtml(card.tag) + '</div>' +
            '<h3>' + rt(card.title) + '</h3>' +
            '<p style="margin:0">' + rt(card.text) + '</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="stack-btns">' +
        (card.rescuable ? '<button type="button" id="btn-ev-rescue" class="btn btn-gold">🛡️ ' + rt(card.rescueLabel || 'EC2-Rettungsfrage wagen!') + '</button>' : '') +
        '<button type="button" id="btn-ev-apply" class="btn btn-primary">' + (card.rescuable ? 'Ereignis direkt ausführen' : 'Weiter') + '</button>' +
      '</div>';

    openModal('TUHH-Ereigniskarte', '<span class="pill pill-amber">' + escapeHtml(card.tag) + '</span>', html);

    var vigCanvas = $('tuhh-vignette-canvas');
    if (vigCanvas && PA && PA.renderEventVignette) {
      PA.renderEventVignette(vigCanvas, card);
    }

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
    var html = '<p>Dein Budget: <strong class="mono">' + FMT.formatEuro(player.budget) + '</strong> · Inventar: <b>' + player.tools.length + '/3</b></p><div class="depot-grid">' +
      keys.map(function (k) {
        var t = CB.TOOLS[k];
        var canBuy = player.tools.length < 3 && player.budget >= t.cost;
        return '<div class="depot-card">' +
          '<div class="depot-head"><strong>[' + t.badge + '] ' + escapeHtml(t.name) + '</strong><span class="mono">' + FMT.formatEuro(t.cost) + '</span></div>' +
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
  // AUFGABEN- & CHALLENGE-DIALOGE (OPTION-SHUFFLE, PEER-AUDIT, TIMER)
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

  function renderSpickzettelBtn(player) {
    if (!player) return '';
    if (player.tools.indexOf('spickzettel') === -1) return '';
    return '<button type="button" id="btn-use-spick" class="btn btn-sm btn-amber">📄 EC2-Spickzettel einsetzen</button>';
  }

  // Hot-Seat Peer-Audit: Mitspieler:innen können bei Fehler eine Gegenprüfung für +30.000 € lösen!
  function buildPeerAuditHtml(activePlayer, allowAudit) {
    if (!allowAudit || !engine || !activePlayer) return '';
    var st = engine.getState();
    if (!st || st.mode !== 'hotseat') return '';
    var rivals = st.players.filter(function (p) { return !p.isAI && p.id !== activePlayer.id; });
    if (!rivals.length) return '';
    return '<div class="peer-audit-box" id="peer-audit-box">' +
      '<strong>🔍 Prüfstatiker-Gegenprüfung (Peer-Audit):</strong> Ein anderes Team darf jetzt eine frische EC2-Prüffrage lösen und <b>+30.000 € Honorar</b> kassieren!' +
      '<div class="btn-row" style="margin-top:6px">' +
        rivals.map(function (r) {
          return '<button type="button" class="btn btn-xs btn-amber" data-audit-pid="' + r.id + '">🔍 ' + escapeHtml(r.name) + ' prüft (+30k €)</button>';
        }).join('') +
      '</div></div>';
  }

  function wirePeerAuditButtons(container, districtId, tile, onDoneAfterAudit) {
    if (!container) return;
    var btns = container.querySelectorAll('[data-audit-pid]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var pid = parseInt(this.getAttribute('data-audit-pid'), 10);
        var st = engine.getState();
        var auditor = st.players[pid];
        if (!auditor) return;
        SFX.playClick();
        var auditTask = engine.pickRescueOrEc2Event(auditor, districtId);
        presentChoiceTask(auditTask, auditor, tile, '🔍 Peer-Audit: ' + auditor.name, function (auditOk) {
          if (auditOk) {
            engine.adjustBudget(auditor, 30000, tile ? tile.idx : auditor.pos);
            engine.log('🔍 ' + auditor.name + ' besteht Peer-Audit: +30.000 € Prüfstatiker-Honorar!', 'gold');
          } else {
            engine.log('🔍 ' + auditor.name + ' verfehlt Peer-Audit (0 €).', 'info');
          }
          onDoneAfterAudit();
        }, { isPeerAudit: true });
      });
    }
  }

  function resolveTaskDifficulty(taskObj) {
    var st = engine ? engine.getState() : null;
    var diffId = (taskObj && taskObj.difficulty)
      || (taskObj && taskObj.id && taskObj.id.charAt(0) === 'h' ? 'vertiefung' : null)
      || (st && st.difficulty)
      || 'basis';
    if (diffId !== 'vertiefung') diffId = 'basis';
    var meta = (CB && CB.DIFFICULTIES && CB.DIFFICULTIES[diffId]) || null;
    var timers = (meta && meta.timers) || { mc: 45, challenge: 75, stage3: 75 };
    return { id: diffId, meta: meta, timers: timers };
  }

  function presentChoiceTask(task, player, tile, headerTitle, onComplete, taskOpts) {
    taskOpts = taskOpts || {};
    var st = engine ? engine.getState() : { learningMode: true };
    var diffInfo = resolveTaskDifficulty(task);
    var dist = task.district && CB.DISTRICTS[task.district] ? CB.DISTRICTS[task.district] : null;
    var badge = (dist ? '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + escapeHtml(dist.name) + '</span>' : '<span class="pill pill-amber">EC2-Prüfung</span>') +
      (diffInfo.id === 'vertiefung' ? ' <span class="pill pill-amber">Vertiefung</span>' : '');

    // Laufzeit-Fisher-Yates-Shuffle der Antwortoptionen (P0 Psychometrie-Fix!)
    var items = task.options.map(function (optText, origIdx) {
      return { text: optText, isCorrect: origIdx === task.answerIdx };
    });
    for (var sh = items.length - 1; sh > 0; sh--) {
      var rj = Math.floor(Math.random() * (sh + 1));
      var tmp = items[sh];
      items[sh] = items[rj];
      items[rj] = tmp;
    }
    var mappedCorrectIdx = 0;
    for (var mi = 0; mi < items.length; mi++) {
      if (items[mi].isCorrect) { mappedCorrectIdx = mi; break; }
    }

    var html =
      '<div class="task-q-box">' +
        '<h4>' + rt(task.title) + '</h4>' +
        '<p class="task-prompt">' + rt(task.prompt) + '</p>' +
        '<div id="task-hint-area" class="challenge-hint-box hidden"></div>' +
        '<div class="choice-list" id="choice-list" data-correct-idx="' + mappedCorrectIdx + '">' +
          items.map(function (item, idx) {
            return '<button type="button" class="choice-btn" data-opt="' + idx + '"><span class="opt-key">' + String.fromCharCode(65 + idx) + '</span><span>' + rt(item.text) + '</span></button>';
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
      var ok = !timedOut && chosenIdx === mappedCorrectIdx;
      var distId = task.district || (tile && tile.district) || null;
      if (player && engine) engine.recordAnswer(player, distId, ok, task);
      if (ok) SFX.playSuccess(); else SFX.playError();

      var btns = body.querySelectorAll('.choice-btn');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        if (i === mappedCorrectIdx) btns[i].classList.add('correct');
        else if (i === chosenIdx) btns[i].classList.add('wrong');
      }

      var auditHtml = !ok ? buildPeerAuditHtml(player, !taskOpts.isPeerAudit) : '';
      var fb = $('task-feedback-area');
      fb.className = 'feedback-box ' + (ok ? 'fb-ok' : 'fb-err');
      fb.innerHTML =
        '<div class="fb-head">' + (ok ? '✓ Normgerecht gelöst!' : (timedOut ? '⏱ Zeit abgelaufen!' : '✕ Fachlicher Fehler!')) + '</div>' +
        '<p>' + rt(task.explanation) + '</p>' +
        '<div class="fb-meta"><span class="formula-box">' + rt(task.formula) + '</span><span>' + rt(task.skriptRef) + '</span></div>' +
        auditHtml +
        '<button type="button" id="btn-fb-continue" class="btn btn-primary" style="margin-top:10px">Weiter</button>';
      fb.classList.remove('hidden');

      wirePeerAuditButtons(fb, distId, tile, function () { onComplete(ok); });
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
        engine.consumeTool(player, 'spickzettel');
        this.remove();
        var disabled = 0;
        for (var j = 0; j < oBtns.length && disabled < 2; j++) {
          if (j !== mappedCorrectIdx) {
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

    startModalTimer(diffInfo.timers.mc, function () { finishWith(-1, true); });
  }

  function presentStage2Challenge(districtId, scenario, player, tile, onComplete, isTraining) {
    var st = engine ? engine.getState() : { learningMode: true };
    var diffInfo = resolveTaskDifficulty(scenario);
    var dist = CB.DISTRICTS[districtId];
    var badge = '<span class="pill" style="background:' + dist.color + ';color:#090E17">' + escapeHtml(dist.challengeName) + '</span>' +
      (diffInfo.id === 'vertiefung' ? ' <span class="pill pill-amber">Vertiefung</span>' : '');

    var html =
      '<div class="task-q-box">' +
        '<h4>' + rt(scenario.title) + '</h4>' +
        '<p class="task-prompt">' + rt(scenario.prompt) + '</p>' +
        '<div id="stage2-mount"></div>' +
        '<div id="stage2-tools" style="margin-top:8px">' + (player ? renderSpickzettelBtn(player) : '') + '</div>' +
        '<div id="stage2-feedback" class="hidden"></div>' +
      '</div>';

    openModal((isTraining ? 'Training · ' : 'Stufe 2 · Bewehrung: ') + dist.challengeName, badge, html, true, !!isTraining);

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
          onComplete(res.ok, res);
        });
      }
    });
    activeChallengeHandle = handle;

    var spBtn = $('btn-use-spick');
    if (spBtn && player) {
      spBtn.addEventListener('click', function () {
        engine.consumeTool(player, 'spickzettel');
        this.remove();
        handle.revealHint();
      });
    }

    if (!isTraining) {
      startModalTimer(diffInfo.timers.challenge, function () {
        var fb = $('stage2-feedback');
        if (!fb || !fb.classList.contains('hidden')) return;
        SFX.playError();
        if (player && engine) engine.recordAnswer(player, districtId, false, { title: scenario.title, formula: dist.challengeName, skriptRef: scenario.skriptRef });
        fb.className = 'feedback-box fb-err';
        fb.innerHTML = '<div class="fb-head">⏱ Zeit abgelaufen!</div><p>' + rt(scenario.hint) + '</p>' +
          '<button type="button" id="btn-s2-done" class="btn btn-primary" style="margin-top:8px">Weiter</button>';
        fb.classList.remove('hidden');
        $('btn-s2-done').addEventListener('click', function () { onComplete(false, { ok: false }); });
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
    var diffInfo = resolveTaskDifficulty(task);
    var dist = CB.DISTRICTS[districtId];
    var badge = '<span class="pill" style="background:' + dist.color + ';color:#090E17">Bauabnahme ★</span>' +
      (diffInfo.id === 'vertiefung' ? ' <span class="pill pill-amber">Vertiefung</span>' : '');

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
    $('btn-open-book-inline').addEventListener('click', function () { REF.openHandbookModal(getRefDeps()); });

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

      var auditHtml = !ok ? buildPeerAuditHtml(player, true) : '';
      var fb = $('task-feedback-area');
      fb.className = 'feedback-box ' + (ok ? 'fb-ok' : 'fb-err');
      fb.innerHTML =
        '<div class="fb-head">' + (ok ? '✓ Bauabnahme bestanden! (' + task.expected + ' ' + rt(task.unit) + ')' : (timedOut ? '⏱ Zeit abgelaufen!' : '✕ Mängel bei der Abnahme! Sollwert: ' + task.expected + ' ' + rt(task.unit))) + '</div>' +
        '<p>' + rt(task.explanation) + '</p>' +
        '<div class="fb-meta"><span class="formula-box">' + rt(task.formula) + '</span><span>' + rt(task.skriptRef) + '</span></div>' +
        auditHtml +
        '<button type="button" id="btn-fb-continue" class="btn btn-primary" style="margin-top:10px">Weiter</button>';
      fb.classList.remove('hidden');

      wirePeerAuditButtons(fb, districtId, tile, function () { onComplete(ok); });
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
        engine.consumeTool(player, 'spickzettel');
        this.remove();
        var lo = Math.abs(task.expected) < 20 ? EC2.round2(task.expected * 0.85) : Math.round(task.expected * 0.85);
        var hi = Math.abs(task.expected) < 20 ? EC2.round2(task.expected * 1.15) : Math.round(task.expected * 1.15);
        $('task-hint-area').innerHTML = rt('📄 Spickzettel: ' + task.hint + ' (Größenordnung: ' + lo + '–' + hi + ' ' + task.unit + ')');
        $('task-hint-area').classList.remove('hidden');
      });
    }

    startModalTimer(diffInfo.timers.stage3, function () { submitNum(true); });
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function boot() {
    MR = root.MATH_RENDER;
    CB = root.CONTENT_BANK;
    EC2 = root.EC2_ENGINE;
    PA = root.PIXEL_ART;
    FMT = root.FORMATTERS || PA;
    SFX = root.SOUND_FX;
    GE = root.GAME_ENGINE;
    CH = root.CHALLENGES;
    REF = root.UI_REFERENCE;

    initStartScreen();
    if (root.CALC_PARSER) {
      root.CALC_PARSER.initCalculator(function () { return activeNumericInput; });
    }

    $('btn-top-help').addEventListener('click', function () { SFX.playClick(); REF.openQuickGuideModal(getRefDeps(), { isStartBriefing: false }); });
    $('btn-top-book').addEventListener('click', function () { SFX.playClick(); REF.openHandbookModal(getRefDeps()); });
    $('btn-top-calc').addEventListener('click', function () { SFX.playClick(); toggleCalculator(); });
    $('btn-top-train').addEventListener('click', function () { SFX.playClick(); REF.openTrainingMenu(getRefDeps()); });
    $('btn-top-review').addEventListener('click', function () { SFX.playClick(); REF.openReviewModal(getRefDeps()); });
    $('btn-top-mute').addEventListener('click', function () {
      var m = !SFX.isMuted();
      SFX.setMuted(m);
      this.textContent = m ? '🔇 Ton aus' : '🔊 Ton an';
    });
    $('btn-top-menu').addEventListener('click', returnToMenu);
    $('btn-close-drawer').addEventListener('click', closeOverlayDrawer);

    // Globale Shortcuts: Esc = Schließen, T = Taschenbuch, C = Rechner, Leertaste = Würfeln/Vorrücken
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var calcWin = $('calc-window');
        if (calcWin && !calcWin.classList.contains('hidden')) {
          calcWin.classList.add('hidden');
          return;
        }
        var drawer = $('drawer-backdrop');
        if (drawer && !drawer.classList.contains('hidden')) {
          closeOverlayDrawer();
          return;
        }
        var modal = $('modal-backdrop');
        if (modal && !modal.classList.contains('hidden') && modalDismissible) {
          closeModal();
          return;
        }
        var csScreen = $('screen-charselect');
        if (csScreen && !csScreen.classList.contains('hidden') && charSelectState) {
          stepBackCharacterSelect();
          return;
        }
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      var csActive = $('screen-charselect') && !$('screen-charselect').classList.contains('hidden') && charSelectState;
      if (csActive && e.key === 'Enter' && (!e.target || e.target.tagName !== 'BUTTON')) {
        e.preventDefault();
        confirmCurrentCharacterPick();
        return;
      }
      if (e.key === 't' || e.key === 'T') { REF.openHandbookModal(getRefDeps()); return; }
      if (e.key === 'c' || e.key === 'C') { toggleCalculator(); return; }
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
        if (e.target && e.target.tagName === 'BUTTON') return;
        var gameVis = $('screen-game') && !$('screen-game').classList.contains('hidden');
        var noModal = $('modal-backdrop').classList.contains('hidden') && $('drawer-backdrop').classList.contains('hidden');
        if (gameVis && noModal && engine) {
          var st = engine.getState();
          if (st && st.phase === 'ended' && st.ceremony && st.ceremony.active) {
            e.preventDefault();
            openVictorySummary();
          } else if (e.code === 'Space' || e.key === ' ') {
            e.preventDefault();
            if (st && st.phase === 'ready') triggerRollDice();
            else if (st && st.phase === 'rolled') triggerExecuteMove();
          }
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

  root.BETONOPOLY_UI = {
    getEngine: function () { return engine; },
    getRenderer: function () { return renderer; },
    openHandbookModal: function () { REF.openHandbookModal(getRefDeps()); },
    openReviewModal: function () { REF.openReviewModal(getRefDeps()); },
    openTrainingMenu: function () { REF.openTrainingMenu(getRefDeps()); },
    openQuickGuideModal: function (opts) { REF.openQuickGuideModal(getRefDeps(), opts); },
    openVictorySummary: openVictorySummary,
    replayCeremony: replayCeremony,
    showVictoryScreen: function () { REF.showVictoryScreen(getRefDeps()); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
