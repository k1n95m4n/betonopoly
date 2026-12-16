(function (root) {
  'use strict';

  var ctx = null;
  var muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          ctx = new AC();
        } catch (e) {
          return null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, dur, type, gainVal, delay) {
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(gainVal || 0.06, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playClick() {
    playTone(520, 0.045, 'square', 0.035, 0);
  }

  function playDice() {
    for (var i = 0; i < 6; i++) {
      playTone(220 + ((i * 73) % 240), 0.04, 'triangle', 0.05, i * 0.045);
    }
  }

  function playDiceBounce() {
    playTone(170, 0.045, 'triangle', 0.055, 0);
    playTone(290, 0.03, 'square', 0.03, 0.012);
  }

  function playDiceLand() {
    playTone(392, 0.055, 'triangle', 0.05, 0);
    playTone(587.33, 0.09, 'triangle', 0.055, 0.045);
  }

  function playStep() {
    playTone(185, 0.055, 'triangle', 0.05, 0);
  }

  function playSuccess() {
    playTone(523.25, 0.09, 'square', 0.05, 0);
    playTone(659.25, 0.09, 'square', 0.05, 0.08);
    playTone(783.99, 0.14, 'square', 0.055, 0.16);
    playTone(1046.5, 0.24, 'triangle', 0.06, 0.25);
  }

  function playError() {
    playTone(210, 0.14, 'sawtooth', 0.06, 0);
    playTone(145, 0.26, 'sawtooth', 0.065, 0.11);
  }

  function playEvent() {
    playTone(440, 0.08, 'triangle', 0.05, 0);
    playTone(554.37, 0.08, 'triangle', 0.05, 0.08);
    playTone(659.25, 0.16, 'triangle', 0.055, 0.16);
  }

  function playVictory() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    var times = [0, 0.11, 0.22, 0.34, 0.50, 0.62, 0.78];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], i === notes.length - 1 ? 0.45 : 0.14, 'square', 0.055, times[i]);
    }
  }

  function playFirework() {
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime;
    // Kurzer 32-Bit-Knall (gefiltertes Rauschen) + glitzernde Funken-Töne
    try {
      var len = Math.floor(c.sampleRate * 0.14);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      var filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900 + Math.random() * 600, t0);
      var gain = c.createGain();
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t0);
    } catch (e) {}
    playTone(880 + Math.random() * 340, 0.06, 'triangle', 0.025, 0.03);
    playTone(1320 + Math.random() * 440, 0.07, 'sine', 0.02, 0.07);
  }

  function playTrophyAward() {
    var notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], i === notes.length - 1 ? 0.34 : 0.10, i % 2 === 0 ? 'triangle' : 'square', 0.045, i * 0.07);
    }
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  var SOUND_FX = {
    playClick: playClick,
    playDice: playDice,
    playDiceBounce: playDiceBounce,
    playDiceLand: playDiceLand,
    playStep: playStep,
    playSuccess: playSuccess,
    playError: playError,
    playEvent: playEvent,
    playVictory: playVictory,
    playFirework: playFirework,
    playTrophyAward: playTrophyAward,
    setMuted: setMuted,
    isMuted: isMuted
  };

  root.SOUND_FX = SOUND_FX;
})(typeof globalThis !== 'undefined' ? globalThis : this);
