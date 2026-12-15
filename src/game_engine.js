(function (root) {
  'use strict';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  var AI_PROFILES = {
    ersti: { label: 'Ersti', accuracy: 0.45 },
    bauleiter: { label: 'Bauleiter', accuracy: 0.70 },
    pruefstatiker: { label: 'Prüfstatiker', accuracy: 0.88 }
  };

  function createGameEngine(hooks) {
    hooks = hooks || {};
    var CB = root.CONTENT_BANK;
    var state = null;
    var rollTimerId = null;
    var stepTimerId = null;
    var arriveTimerId = null;

    function clearPendingTimers() {
      if (rollTimerId) { clearTimeout(rollTimerId); rollTimerId = null; }
      if (stepTimerId) { clearTimeout(stepTimerId); stepTimerId = null; }
      if (arriveTimerId) { clearTimeout(arriveTimerId); arriveTimerId = null; }
    }

    function emit(ev, payload) {
      if (hooks.onUpdate) hooks.onUpdate(state, ev, payload);
    }

    function log(msg, tone) {
      if (!state) return;
      state.logs.unshift({ round: state.round, msg: msg, tone: tone || 'info' });
      if (state.logs.length > 35) state.logs.length = 35;
    }

    function initGame(config) {
      clearPendingTimers();
      config = config || {};
      var mode = config.mode || 'hotseat'; // 'hotseat' | 'ai' | 'solo'
      var maxRounds = config.maxRounds || 8;
      var learningMode = !!config.learningMode;
      var aiLevel = config.aiLevel || 'bauleiter';
      var playersInput = config.players || [
        { name: 'Bau-Team A', isAI: false, colorIdx: 0 },
        { name: 'Bau-Team B', isAI: false, colorIdx: 1 }
      ];

      var players = playersInput.map(function (p, idx) {
        return {
          id: idx,
          name: p.name || ('Bauleiter ' + (idx + 1)),
          isAI: !!p.isAI,
          aiAccuracy: p.aiAccuracy || (AI_PROFILES[aiLevel] ? AI_PROFILES[aiLevel].accuracy : 0.7),
          colorIdx: p.colorIdx !== undefined ? p.colorIdx : (idx % 4),
          pos: 0,
          budget: 800000,
          loans: 0,
          tools: [pickRandomToolId()],
          detained: false,
          skipTurns: 0,
          errorDeck: [],
          stats: {
            answered: 0,
            correct: 0,
            byDistrict: {
              d1: { answered: 0, correct: 0 },
              d2: { answered: 0, correct: 0 },
              d3: { answered: 0, correct: 0 },
              d4: { answered: 0, correct: 0 },
              d5: { answered: 0, correct: 0 }
            }
          }
        };
      });

      var sites = {};
      for (var i = 0; i < CB.BOARD_TILES.length; i++) {
        var t = CB.BOARD_TILES[i];
        if (t.type === 'site') {
          sites[t.idx] = { ownerId: null, level: 0 };
        }
      }

      state = {
        mode: mode,
        maxRounds: maxRounds,
        round: 1,
        learningMode: learningMode,
        aiLevel: aiLevel,
        players: players,
        currentPlayerIdx: 0,
        phase: 'ready', // 'ready' | 'rolling' | 'rolled' | 'moving' | 'action' | 'ended'
        lastRoll: null,
        pendingSteps: 0,
        diceAnim: null,
        moveAnim: null,
        arrivalFocusUntil: 0,
        nextForcedRoll: null,
        sites: sites,
        richtfestPot: 100000,
        tuhhDeck: shuffle(CB.TUHH_EVENTS),
        ec2Deck: shuffle(CB.EC2_EVENTS),
        recentTaskIds: [],
        mistakesLog: [],
        logs: [],
        soloTargetNetWorth: maxRounds <= 8 ? 1600000 : 2300000,
        winnerInfo: null
      };

      log('Baustart in Hamburg! Modus: ' + (learningMode ? 'Lern-Modus (ohne Zeitdruck)' : 'Wettkampf-Modus') + ', ' + maxRounds + ' Runden.', 'gold');
      emit('init');
      return state;
    }

    function pickRandomToolId() {
      var keys = Object.keys(CB.TOOLS);
      return keys[Math.floor(Math.random() * keys.length)];
    }

    function giveTool(player, toolId) {
      var chosen = toolId || pickRandomToolId();
      if (player.tools.length < 3) {
        player.tools.push(chosen);
        return chosen;
      }
      // Ersatz-Bonus falls Inventar voll
      player.budget += 35000;
      log(player.name + ' hat 3 Werkzeuge voll → +35.000 € Auszahlung statt Werkzeug.', 'info');
      return null;
    }

    function adjustBudget(player, delta, tileIdx) {
      player.budget += delta;
      if (player.budget < 0) {
        var needed = Math.abs(player.budget);
        var loanStep = Math.ceil(needed / 100000) * 100000;
        player.loans += loanStep;
        player.budget += loanStep;
        log(player.name + ' nimmt einen zinsfreien Baukredit von ' + root.PIXEL_ART.formatEuro(loanStep) + ' auf.', 'warn');
      }
      if (hooks.onPopup && tileIdx !== undefined) {
        var fmt = (delta >= 0 ? '+' : '') + root.PIXEL_ART.formatEuroShort(delta);
        hooks.onPopup(tileIdx, fmt, delta >= 0 ? '#34D399' : '#E05252');
      }
    }

    function getCurrentPlayer() {
      return state ? state.players[state.currentPlayerIdx] : null;
    }

    function countCompletedStage3(playerId) {
      var count = 0;
      for (var idx in state.sites) {
        if (state.sites[idx].ownerId === playerId && state.sites[idx].level === 3) count++;
      }
      return count;
    }

    function hasDistrictMonopoly(playerId, districtId) {
      var tiles = CB.BOARD_TILES.filter(function (t) { return t.district === districtId; });
      if (!tiles.length) return false;
      for (var i = 0; i < tiles.length; i++) {
        var s = state.sites[tiles[i].idx];
        if (!s || s.ownerId !== playerId) return false;
      }
      return true;
    }

    function calcNetWorth(player) {
      var total = player.budget - player.loans;
      for (var idx in state.sites) {
        var s = state.sites[idx];
        if (s.ownerId === player.id) {
          var tile = CB.BOARD_TILES[parseInt(idx, 10)];
          total += tile.buy + Math.max(0, s.level - 1) * tile.upgrade;
          if (s.level === 3) total += 120000; // Großbaustellen-Abnahme-Bonus
        }
      }
      return total;
    }

    function recordAnswer(player, districtId, ok, taskSummary) {
      player.stats.answered++;
      if (ok) player.stats.correct++;
      if (districtId && player.stats.byDistrict[districtId]) {
        player.stats.byDistrict[districtId].answered++;
        if (ok) player.stats.byDistrict[districtId].correct++;
      }
      if (!ok && taskSummary) {
        player.errorDeck.push(taskSummary);
        if (player.errorDeck.length > 8) player.errorDeck.shift();
        state.mistakesLog.push({
          player: player.name,
          district: districtId || 'ec2',
          title: taskSummary.title,
          formula: taskSummary.formula,
          skriptRef: taskSummary.skriptRef
        });
      }
    }

    // Anti-Spoiler Aufgabenauswahl
    function pickTask(districtId, stage, player) {
      var pool;
      if (stage === 1) pool = CB.TASKS_STAGE1[districtId];
      else if (stage === 2) pool = CB.CHALLENGES_STAGE2[districtId];
      else pool = CB.TASKS_STAGE3[districtId];

      // Bevorzuge Aufgaben, die nicht in den letzten 4 Zügen dran waren
      var fresh = pool.filter(function (t) {
        return state.recentTaskIds.indexOf(t.id) === -1;
      });
      var candidates = fresh.length ? fresh : pool;
      var chosen = candidates[Math.floor(Math.random() * candidates.length)];
      state.recentTaskIds.push(chosen.id);
      if (state.recentTaskIds.length > 8) state.recentTaskIds.shift();
      return chosen;
    }

    function pickRescueOrEc2Event(player) {
      // Adaptive Fehler-Deck Revanche mit 40% Chance wenn gefüllt
      if (player && player.errorDeck.length > 0 && Math.random() < 0.4) {
        var rev = player.errorDeck.shift();
        if (rev && rev.options) return rev;
      }
      if (!state.ec2Deck.length) {
        state.ec2Deck = shuffle(CB.EC2_EVENTS);
      }
      return state.ec2Deck.pop();
    }

    function drawTuhhEvent() {
      if (!state.tuhhDeck.length) {
        state.tuhhDeck = shuffle(CB.TUHH_EVENTS);
      }
      return state.tuhhDeck.pop();
    }

    function hasStepModTool(player) {
      return !!(player && !player.isAI && (player.tools.indexOf('feinvermessung') !== -1 || player.tools.indexOf('schnellbeton') !== -1));
    }

    function rollDice(onLanded) {
      if (!state || state.phase !== 'ready') return null;
      var p = getCurrentPlayer();
      if (p.skipTurns > 0) {
        p.skipTurns--;
        log(p.name + ' setzt wegen Moodle-Ausfall 1 Runde aus.', 'warn');
        endTurn();
        return null;
      }
      clearPendingTimers();
      var d = (state.nextForcedRoll >= 1 && state.nextForcedRoll <= 6)
        ? state.nextForcedRoll
        : (Math.floor(Math.random() * 6) + 1);
      state.nextForcedRoll = null;
      state.phase = 'rolling';
      state.lastRoll = d;
      state.pendingSteps = d;
      state.moveAnim = null;
      state.diceAnim = {
        active: true,
        startTime: Date.now(),
        durationMs: 800,
        finalValue: d,
        landedAt: 0
      };
      if (root.SOUND_FX) root.SOUND_FX.playDice();
      emit('rolling', { roll: d });

      rollTimerId = setTimeout(function () {
        rollTimerId = null;
        if (!state || state.phase !== 'rolling') return;
        if (state.diceAnim) {
          state.diceAnim.active = false;
          state.diceAnim.landedAt = Date.now();
        }
        state.phase = 'rolled';
        if (root.SOUND_FX && root.SOUND_FX.playDiceLand) root.SOUND_FX.playDiceLand();
        log(p.name + ' würfelt eine ' + d + '!', 'info');
        emit('rolled', { roll: d });
        if (typeof onLanded === 'function') onLanded(d, p);
      }, 800);

      return d;
    }

    function modifyPendingSteps(toolId, delta) {
      var p = getCurrentPlayer();
      var idx = p.tools.indexOf(toolId);
      if (idx === -1 || state.phase !== 'rolled') return false;
      p.tools.splice(idx, 1);
      state.pendingSteps = Math.max(1, state.pendingSteps + delta);
      log(p.name + ' nutzt ' + CB.TOOLS[toolId].name + ' (' + (delta >= 0 ? '+' : '') + delta + ' → ' + state.pendingSteps + ' Felder).', 'gold');
      emit('steps_modified');
      return true;
    }

    function executeMove(onArrive) {
      if (!state || state.phase !== 'rolled') return;
      if (stepTimerId) { clearTimeout(stepTimerId); stepTimerId = null; }
      if (arriveTimerId) { clearTimeout(arriveTimerId); arriveTimerId = null; }

      var p = getCurrentPlayer();
      var steps = state.pendingSteps;
      var totalTiles = CB.BOARD_TILES.length;
      var targetIdx = (p.pos + steps) % totalTiles;
      var stepDur = 210;
      state.phase = 'moving';
      emit('moving');

      var done = 0;
      function stepOnce() {
        stepTimerId = null;
        if (!state || state.phase !== 'moving') return;
        done++;
        var prev = p.pos;
        var next = (p.pos + 1) % totalTiles;
        p.pos = next;
        state.moveAnim = {
          playerId: p.id,
          fromIdx: prev,
          toIdx: next,
          startTime: Date.now(),
          durationMs: stepDur,
          stepNum: done,
          totalSteps: steps,
          targetIdx: targetIdx
        };
        if (root.SOUND_FX) root.SOUND_FX.playStep();

        if (p.pos === 0 && done < steps) {
          adjustBudget(p, 200000, 0);
          var t = giveTool(p);
          log(p.name + ' überquert START: +200.000 €' + (t ? ' & ' + CB.TOOLS[t].name : '') + '.', 'gold');
        }
        emit('step');

        if (done < steps) {
          stepTimerId = setTimeout(stepOnce, stepDur);
        } else {
          arriveTimerId = setTimeout(function () {
            arriveTimerId = null;
            if (!state || state.phase === 'ended') return;
            state.moveAnim = null;
            state.arrivalFocusUntil = Date.now() + 900;
            state.phase = 'action';
            emit('arrived', { tileIdx: p.pos });
            if (onArrive) onArrive(CB.BOARD_TILES[p.pos], p);
          }, stepDur + 260);
        }
      }
      stepTimerId = setTimeout(stepOnce, 40);
    }

    function moveByOffset(player, offset, allowPassGo) {
      var total = CB.BOARD_TILES.length;
      var oldPos = player.pos;
      var nextPos = (oldPos + offset + total) % total;
      if (allowPassGo && offset > 0 && nextPos < oldPos) {
        adjustBudget(player, 200000, 0);
        giveTool(player);
        log(player.name + ' passiert START: +200.000 €.', 'gold');
      }
      player.pos = nextPos;
      emit('moved_instant');
    }

    function moveToTile(player, targetIdx, allowPassGo) {
      var oldPos = player.pos;
      if (allowPassGo && targetIdx < oldPos && targetIdx !== oldPos) {
        adjustBudget(player, 200000, 0);
        giveTool(player);
        log(player.name + ' passiert START: +200.000 €.', 'gold');
      }
      player.pos = targetIdx;
      emit('moved_instant');
    }

    function checkInstantWin() {
      for (var i = 0; i < state.players.length; i++) {
        if (countCompletedStage3(state.players[i].id) >= 3) {
          finishGame('3 fertige Großbaustellen (Stufe 3) abgeschlossen!');
          return true;
        }
      }
      return false;
    }

    function finishGame(reason) {
      if (state.phase === 'ended') return;
      clearPendingTimers();
      state.phase = 'ended';
      state.diceAnim = null;
      state.moveAnim = null;
      state.arrivalFocusUntil = 0;

      var rankings = state.players.map(function (p) {
        var nw = calcNetWorth(p);
        var acc = p.stats.answered > 0 ? (p.stats.correct / p.stats.answered) : 0;
        return {
          player: p,
          netWorth: nw,
          stage3Count: countCompletedStage3(p.id),
          accuracy: acc
        };
      }).sort(function (a, b) {
        return b.netWorth - a.netWorth || b.stage3Count - a.stage3Count || b.accuracy - a.accuracy;
      });

      var helmetWinner = null;
      var vestWinner = null;

      if (state.mode === 'solo') {
        var sp = rankings[0];
        var pctWorth = sp.netWorth / state.soloTargetNetWorth;
        var hasVest = sp.accuracy >= 0.55 && sp.player.stats.answered >= 3;
        var hasHelmet = (pctWorth >= 0.75 && sp.accuracy >= 0.75) || sp.stage3Count >= 3;
        helmetWinner = hasHelmet ? sp.player : null;
        vestWinner = hasVest ? sp.player : null;
      } else {
        helmetWinner = rankings[0].player;
        var eligible = rankings.filter(function (r) { return r.player.stats.answered >= 3; });
        var pool = eligible.length ? eligible : rankings;
        var sortedByAcc = pool.slice().sort(function (a, b) {
          return b.accuracy - a.accuracy || b.player.stats.correct - a.player.stats.correct || b.netWorth - a.netWorth;
        });
        vestWinner = sortedByAcc[0].player;
      }

      state.winnerInfo = {
        reason: reason,
        rankings: rankings,
        helmetWinner: helmetWinner,
        vestWinner: vestWinner
      };
      if (root.SOUND_FX) root.SOUND_FX.playVictory();
      emit('ended', state.winnerInfo);
    }

    function endTurn() {
      if (!state || state.phase === 'ended') return;
      clearPendingTimers();
      if (checkInstantWin()) return;

      state.currentPlayerIdx++;
      if (state.currentPlayerIdx >= state.players.length) {
        state.currentPlayerIdx = 0;
        state.round++;
        if (state.round > state.maxRounds) {
          finishGame('Rundenlimit (' + state.maxRounds + ' Runden) erreicht!');
          return;
        }
      }
      state.phase = 'ready';
      state.lastRoll = null;
      state.pendingSteps = 0;
      state.diceAnim = null;
      state.moveAnim = null;
      state.arrivalFocusUntil = 0;
      emit('turn_changed');
    }

    return {
      AI_PROFILES: AI_PROFILES,
      getState: function () { return state; },
      initGame: initGame,
      getCurrentPlayer: getCurrentPlayer,
      countCompletedStage3: countCompletedStage3,
      hasDistrictMonopoly: hasDistrictMonopoly,
      hasStepModTool: hasStepModTool,
      clearPendingTimers: clearPendingTimers,
      calcNetWorth: calcNetWorth,
      adjustBudget: adjustBudget,
      giveTool: giveTool,
      recordAnswer: recordAnswer,
      pickTask: pickTask,
      pickRescueOrEc2Event: pickRescueOrEc2Event,
      drawTuhhEvent: drawTuhhEvent,
      rollDice: rollDice,
      modifyPendingSteps: modifyPendingSteps,
      executeMove: executeMove,
      moveByOffset: moveByOffset,
      moveToTile: moveToTile,
      checkInstantWin: checkInstantWin,
      finishGame: finishGame,
      endTurn: endTurn,
      log: log
    };
  }

  root.GAME_ENGINE = {
    createGameEngine: createGameEngine,
    AI_PROFILES: AI_PROFILES
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
