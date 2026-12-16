(function (root) {
  'use strict';

  function getSpriteMod() {
    return root.SPRITES || {};
  }

  function formatEuro(val) {
    if (root.FORMATTERS) return root.FORMATTERS.formatEuro(val);
    var sign = val < 0 ? '−' : '';
    var abs = Math.abs(Math.round(val));
    return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  }

  function formatEuroShort(val) {
    if (root.FORMATTERS) return root.FORMATTERS.formatEuroShort(val);
    if (Math.abs(val) >= 1000) return Math.round(val / 1000) + 'k €';
    return val + ' €';
  }

  function prefersReducedMotion() {
    try {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 32-BIT DEAD CELLS HAMBURG NIGHT DIORAMA + 7x7 BRETT-RENDERER
  // =========================================================================
  function BoardRenderer(canvas, onTileClick, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.boardBuffer = document.createElement('canvas');
    this.boardBuffer.width = canvas.width;
    this.boardBuffer.height = canvas.height;
    this.bufferCtx = this.boardBuffer.getContext('2d');
    this.bufferCtx.imageSmoothingEnabled = false;

    this.onTileClick = onTileClick || function () {};
    this.callbacks = callbacks || {};
    this.tiles = (root.CONTENT_BANK && root.CONTENT_BANK.BOARD_TILES) || [];
    this.districts = (root.CONTENT_BANK && root.CONTENT_BANK.DISTRICTS) || {};
    this.tileRects = [];
    this.hoveredIdx = -1;
    this.hoveredCenter = null;
    this.centerHitRects = { toggle: null, action: null };
    this.centerActionKind = null;
    this.manualView = null;
    this.centerMode = 'skyline';
    this.lastTurnKey = '';
    this.lastPhase = '';
    this.camX = null;
    this.camY = null;
    this.destroyed = false;

    this.sparks = [];
    this.diceSparks = [];
    this.tileBursts = [];
    this.dust = [];
    this.popups = [];
    this.stars = [];
    this.rain = [];
    this.fwRockets = [];
    this.fwSparks = [];
    this.ceremonyNonce = 0;
    this.ceremonyCues = { helmet: false, vest: false, finale: false };
    this.ceremonySoundCount = 0;
    this.lastFwLaunch = 0;
    this.lastDiceStart = 0;
    this.lastBounceStage = 0;

    for (var s = 0; s < 42; s++) {
      this.stars.push({
        x: ((s * 73 + 19) % 100) / 100,
        y: ((s * 41 + 7) % 60) / 100,
        phase: s * 0.7,
        size: s % 5 === 0 ? 3 : 2
      });
    }
    for (var k = 0; k < 22; k++) {
      this.sparks.push(this._makeSpark(true));
    }
    for (var r = 0; r < 18; r++) {
      this.rain.push({
        x: ((r * 59 + 11) % 100) / 100,
        y: ((r * 37 + 5) % 85) / 100,
        speed: 0.008 + (r % 4) * 0.0025,
        len: 7 + (r % 3) * 3
      });
    }

    var self = this;
    this._onMouseMove = function (e) {
      if (self.destroyed) return;
      var pt = self._getMousePos(e);
      if (self._hitRect(pt.x, pt.y, self.centerHitRects.toggle)) {
        self.hoveredCenter = 'toggle';
        self.hoveredIdx = -1;
        self.canvas.style.cursor = 'pointer';
        return;
      }
      if (self._hitRect(pt.x, pt.y, self.centerHitRects.action)) {
        self.hoveredCenter = 'action';
        self.hoveredIdx = -1;
        self.canvas.style.cursor = 'pointer';
        return;
      }
      self.hoveredCenter = null;
      var hit = self._hitTest(pt.x, pt.y);
      self.hoveredIdx = hit;
      self.canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
    };
    this._onMouseLeave = function () {
      if (self.destroyed) return;
      self.hoveredIdx = -1;
      self.hoveredCenter = null;
    };
    this._onPointerDown = function (e) {
      if (self.destroyed) return;
      if (e.button !== undefined && e.button !== 0) return;
      var pt = self._getMousePos(e);
      if (self._hitRect(pt.x, pt.y, self.centerHitRects.toggle)) {
        if (root.SOUND_FX && root.SOUND_FX.playClick) root.SOUND_FX.playClick();
        self.manualView = self.centerMode === 'cam' ? 'skyline' : 'cam';
        return;
      }
      if (self._hitRect(pt.x, pt.y, self.centerHitRects.action)) {
        if (self.centerActionKind === 'roll' && self.callbacks.onCenterRoll) {
          self.callbacks.onCenterRoll();
        } else if (self.centerActionKind === 'move' && self.callbacks.onCenterMove) {
          self.callbacks.onCenterMove();
        } else if (self.centerActionKind === 'summary' && self.callbacks.onOpenSummary) {
          self.callbacks.onOpenSummary();
        }
        return;
      }
      var hit = self._hitTest(pt.x, pt.y);
      if (hit >= 0) {
        self.onTileClick(hit);
      }
    };

    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mouseleave', this._onMouseLeave);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  BoardRenderer.prototype.destroy = function () {
    this.destroyed = true;
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.canvas.removeEventListener('mouseleave', this._onMouseLeave);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
  };

  BoardRenderer.prototype._hitRect = function (x, y, r) {
    return !!(r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  };

  BoardRenderer.prototype.getCenterMode = function () {
    return this.centerMode;
  };

  BoardRenderer.prototype.setManualView = function (mode) {
    this.manualView = (mode === 'cam' || mode === 'skyline') ? mode : null;
  };

  BoardRenderer.prototype._makeSpark = function (randomY) {
    return {
      x: 0.28 + Math.random() * 0.44,
      y: randomY ? (0.25 + Math.random() * 0.5) : 0.64,
      vx: (Math.random() - 0.5) * 0.0022,
      vy: -(0.0015 + Math.random() * 0.003),
      life: Math.random(),
      color: Math.random() > 0.35 ? '#FACC15' : '#FB923C'
    };
  };

  BoardRenderer.prototype.addPopup = function (tileIdx, text, color) {
    this.popups.push({
      tileIdx: tileIdx,
      text: text,
      color: color || '#FACC15',
      age: 0,
      maxAge: 95
    });
  };

  BoardRenderer.prototype.spawnBurst = function (normX, normY, color) {
    if (prefersReducedMotion()) return;
    for (var i = 0; i < 16; i++) {
      this.sparks.push({
        x: normX,
        y: normY,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -(0.002 + Math.random() * 0.006),
        life: 0.95,
        color: color || '#FACC15'
      });
    }
  };

  BoardRenderer.prototype.spawnTileBurst = function (tileIdx, color) {
    if (prefersReducedMotion()) return;
    for (var i = 0; i < 18; i++) {
      var ang = (Math.PI * 2 * i) / 18;
      var spd = 1.4 + Math.random() * 2.2;
      this.tileBursts.push({
        tileIdx: tileIdx,
        ox: 0,
        oy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        life: 1.0,
        size: i % 3 === 0 ? 4 : 3,
        color: color || (i % 2 === 0 ? '#FACC15' : '#34D399')
      });
    }
  };

  BoardRenderer.prototype._spawnDiceSparks = function (cx, cy, color) {
    if (prefersReducedMotion()) return;
    for (var i = 0; i < 14; i++) {
      this.diceSparks.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -(1.4 + Math.random() * 3.8),
        life: 1.0,
        size: i % 3 === 0 ? 4 : 3,
        color: color || (i % 2 === 0 ? '#FACC15' : '#38BDF8')
      });
    }
  };

  BoardRenderer.prototype._getMousePos = function (e) {
    var rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * this.canvas.height
    };
  };

  BoardRenderer.prototype._hitTest = function (x, y) {
    for (var i = 0; i < this.tileRects.length; i++) {
      var r = this.tileRects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r.idx;
      }
    }
    return -1;
  };

  BoardRenderer.prototype.resize = function (sizePx) {
    var s = Math.max(300, Math.floor(sizePx));
    if (this.canvas.width !== s || this.canvas.height !== s) {
      this.canvas.width = s;
      this.canvas.height = s;
      this.ctx.imageSmoothingEnabled = false;
      this.boardBuffer.width = s;
      this.boardBuffer.height = s;
      this.bufferCtx.imageSmoothingEnabled = false;
    }
  };

  // =========================================================================
  // PROZEDURALER 32-BIT AUGENWÜRFEL (1–6)
  // =========================================================================
  BoardRenderer.prototype._drawPixelDie32 = function (ctx, cx, cy, size, pips, opts) {
    opts = opts || {};
    var angle = opts.angle || 0;
    var sx = opts.scaleX || 1;
    var sy = opts.scaleY || 1;
    var glow = !!opts.glow;
    var glowColor = opts.glowColor || 'rgba(250, 204, 21, 0.22)';
    var depth = Math.max(4, Math.round(size * 0.12));
    var hw = Math.round(size / 2);
    var p = Math.max(1, Math.round(pips || 1));
    if (p > 6) p = 6;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(angle);
    ctx.scale(sx, sy);

    if (glow) {
      ctx.fillStyle = glowColor;
      ctx.fillRect(-hw - 8, -hw - 8, size + 16, size + depth + 14);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      ctx.fillRect(-hw - 13, -hw - 13, size + 26, size + depth + 24);
    }

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-hw - 3, -hw - 3, size + 6, size + depth + 6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-hw, hw - 2, size, depth + 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-hw + 3, hw + Math.max(1, Math.floor(depth / 2)), size - 6, Math.ceil(depth / 2));

    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-hw, -hw, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-hw, -hw, size, 4);
    ctx.fillRect(-hw, -hw, 4, size);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-hw, hw - 4, size, 4);
    ctx.fillRect(hw - 4, -hw, 4, size);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-hw + 4, -hw + 4, size - 8, size - 8);

    ctx.fillStyle = '#090E17';
    var notch = Math.max(2, Math.round(size * 0.04));
    ctx.fillRect(-hw, -hw, notch, notch);
    ctx.fillRect(hw - notch, -hw, notch, notch);

    var off = Math.round(size * 0.255);
    var coords = [];
    if (p === 1) coords = [[0, 0]];
    else if (p === 2) coords = [[-off, -off], [off, off]];
    else if (p === 3) coords = [[-off, -off], [0, 0], [off, off]];
    else if (p === 4) coords = [[-off, -off], [off, -off], [-off, off], [off, off]];
    else if (p === 5) coords = [[-off, -off], [off, -off], [0, 0], [-off, off], [off, off]];
    else coords = [[-off, -off], [off, -off], [-off, 0], [off, 0], [-off, off], [off, off]];

    var r = Math.max(4, Math.round(size * (p === 1 ? 0.135 : 0.095)));
    var pipColor = p === 1 ? '#B91C1C' : '#0F172A';
    var rimColor = p === 1 ? '#FCA5A5' : '#94A3B8';

    for (var i = 0; i < coords.length; i++) {
      var px = Math.round(coords[i][0]);
      var py = Math.round(coords[i][1]);
      ctx.fillStyle = rimColor;
      ctx.fillRect(px - r, py - r - 1, r * 2, r * 2);
      ctx.fillStyle = pipColor;
      ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
      ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
      ctx.fillStyle = p === 6 ? '#FACC15' : '#CBD5E1';
      ctx.fillRect(px - r + 2, py - r + 2, Math.max(2, Math.floor(r * 0.45)), Math.max(2, Math.floor(r * 0.45)));
    }

    ctx.restore();
  };

  BoardRenderer.prototype._getTilePreviewSubtitle = function (tile, state) {
    if (!tile) return '';
    if (tile.type === 'site') {
      var site = state && state.sites ? state.sites[tile.idx] : null;
      if (!site || site.ownerId === null) {
        return 'Freie Baustelle · Kauf: ' + formatEuroShort(tile.buy);
      }
      var cur = state.players ? state.players[state.currentPlayerIdx] : null;
      var owner = state.players ? state.players[site.ownerId] : null;
      if (cur && (site.ownerId === cur.id || state.mode === 'coop')) {
        return site.level < 3
          ? (state.mode === 'coop' ? 'Team-Feld' : 'Eigenes Feld') + ' · Ausbau St.' + (site.level + 1) + ' (' + formatEuroShort(tile.upgrade) + ')'
          : 'Großbaustelle ★ (Stufe 3)';
      }
      var rent = tile.rent[site.level - 1];
      return 'Bauherr: ' + (owner ? owner.name : '?') + ' · Honorar ' + formatEuroShort(rent);
    }
    if (tile.type === 'tuhh_event') return 'TUHH-Ereigniskarte ziehen!';
    if (tile.type === 'ec2_event') return 'EC2-Baustellen-Check (+120k € / −70k €)';
    if (tile.type === 'depot') return 'Stahlhandel · Werkzeug kaufen / Fernausbau';
    if (tile.type === 'bib') return 'TUHH-Bibliothek / Prüfungsamt';
    if (tile.type === 'richtfest') return 'Richtfest-Kasse: ' + formatEuro(state ? state.richtfestPot : 100000);
    if (tile.type === 'baustopp') return 'Baustopp! Weiter zur TUHH-Bibliothek';
    if (tile.type === 'start') return 'START · Direktlandung +300.000 €!';
    return '';
  };

  BoardRenderer.prototype._drawHamburgBackdrop = function (ctx, x, y, w, h, tick) {
    var reduced = prefersReducedMotion();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 32-Bit Nachtschicht Himmel-Dithering
    var bands = ['#070B13', '#0A1220', '#0F1B30', '#162742', '#1C3252'];
    var bandH = Math.ceil((h * 0.68) / bands.length);
    for (var b = 0; b < bands.length; b++) {
      ctx.fillStyle = bands[b];
      ctx.fillRect(x, y + b * bandH, w, bandH + 1);
      if (b < bands.length - 1) {
        ctx.fillStyle = bands[b + 1];
        for (var dx = 0; dx < w; dx += 6) {
          ctx.fillRect(x + dx, y + (b + 1) * bandH - 3, 3, 3);
        }
      }
    }

    // Sterne
    for (var i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      var tw = reduced ? 0.8 : (0.45 + 0.55 * Math.sin(tick * 0.04 + st.phase));
      ctx.fillStyle = 'rgba(226, 232, 240, ' + tw.toFixed(2) + ')';
      ctx.fillRect(Math.round(x + st.x * w), Math.round(y + st.y * h), st.size, st.size);
    }

    // Mond oben rechts + weicher Halo
    var moonX = Math.round(x + w * 0.84);
    var moonY = Math.round(y + h * 0.22);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.fillRect(moonX - 22, moonY - 22, 44, 44);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(moonX - 9, moonY - 9, 18, 18);
    ctx.fillStyle = '#162742';
    ctx.fillRect(moonX - 2, moonY - 9, 11, 11);

    // Flutlicht-Kegel
    ctx.fillStyle = 'rgba(46, 196, 182, 0.06)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.16, y + h * 0.48);
    ctx.lineTo(x + w * 0.02, y + h * 0.80);
    ctx.lineTo(x + w * 0.44, y + h * 0.80);
    ctx.closePath();
    ctx.fill();

    var sway = reduced ? 0 : Math.sin(tick * 0.025) * w * 0.06;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.07)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.54, y + h * 0.24);
    ctx.lineTo(x + w * 0.34 + sway, y + h * 0.80);
    ctx.lineTo(x + w * 0.78 + sway, y + h * 0.80);
    ctx.closePath();
    ctx.fill();

    var groundY = Math.round(y + h * 0.74);
    var px = Math.max(2, Math.floor(w / 110));

    // Fern-Skyline + Michel
    ctx.fillStyle = '#0D1524';
    ctx.fillRect(x, groundY - 22 * px, 18 * px, 22 * px);
    ctx.fillRect(x + 19 * px, groundY - 30 * px, 14 * px, 30 * px);
    var mx = Math.round(x + w * 0.33);
    ctx.fillStyle = '#141E33';
    ctx.fillRect(mx, groundY - 38 * px, 10 * px, 38 * px);
    ctx.fillStyle = '#2EC4B6';
    ctx.fillRect(mx + 2 * px, groundY - 46 * px, 6 * px, 8 * px);
    ctx.fillRect(mx + 4 * px, groundY - 52 * px, 2 * px, 6 * px);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(mx + 4 * px, groundY - 33 * px, 2 * px, 2 * px);

    // Köhlbrandbrücke Pylon & Seile
    var kx = Math.round(x + w * 0.77);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(kx, groundY - 42 * px, 3 * px, 42 * px);
    ctx.fillRect(kx + 8 * px, groundY - 42 * px, 3 * px, 42 * px);
    ctx.fillRect(kx - 1 * px, groundY - 30 * px, 13 * px, 3 * px);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var c = 1; c <= 4; c++) {
      ctx.moveTo(kx + 1.5 * px, groundY - 40 * px);
      ctx.lineTo(kx - c * 6 * px, groundY - 6 * px);
      ctx.moveTo(kx + 9.5 * px, groundY - 40 * px);
      ctx.lineTo(kx + (9 + c * 5) * px, groundY - 6 * px);
    }
    ctx.stroke();

    // Elbphilharmonie Pixel-Silhouette
    var ex = Math.round(x + w * 0.06);
    var ew = Math.round(w * 0.27);
    ctx.fillStyle = '#5C261F';
    ctx.fillRect(ex, groundY - 14 * px, ew, 14 * px);
    ctx.fillStyle = '#7C3329';
    ctx.fillRect(ex, groundY - 14 * px, ew, 2 * px);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(ex + px, groundY - 26 * px, ew - 2 * px, 12 * px);
    ctx.fillStyle = '#38BDF8';
    for (var wy = 0; wy < 5; wy++) {
      var wave = Math.round(Math.sin(wy * 0.9) * 2 + 2);
      ctx.fillRect(ex + wy * Math.floor(ew / 5), groundY - (28 + wave) * px, Math.ceil(ew / 5), 2 * px);
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(ex + 2 * px, groundY - 16 * px, ew - 4 * px, 2 * px);
    for (var fx = ex + 3 * px; fx < ex + ew - 4 * px; fx += 5 * px) {
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(fx, groundY - 23 * px, 2 * px, 3 * px);
      ctx.fillRect(fx + 2 * px, groundY - 19 * px, 2 * px, 2 * px);
    }

    // Turmdrehkran + blinkendes Warnlicht oben
    var cx = Math.round(x + w * 0.58);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(cx, groundY - 48 * px, 4 * px, 48 * px);
    ctx.fillStyle = '#854D0E';
    for (var ty = groundY - 44 * px; ty < groundY; ty += 6 * px) {
      ctx.fillRect(cx, ty, 4 * px, 2 * px);
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 22 * px, groundY - 48 * px, 40 * px, 3 * px);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + 10 * px, groundY - 46 * px, 8 * px, 5 * px);
    // Additives Warnlicht auf Kranspitze
    if (reduced || (tick % 44 < 26)) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.fillRect(cx - 2 * px, groundY - 53 * px, 8 * px, 8 * px);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(cx + px, groundY - 51 * px, 2 * px, 2 * px);
    }
    var trolleyOffset = Math.round((-15 + (reduced ? 0 : Math.sin(tick * 0.03) * 7)) * px);
    var hookX = cx + trolleyOffset;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hookX, groundY - 45 * px, 2, 15 * px);
    ctx.fillStyle = '#E05252';
    ctx.fillRect(hookX - 5 * px, groundY - 30 * px, 11 * px, 4 * px);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(hookX - 4 * px, groundY - 29 * px, 9 * px, 2);

    // Kaimauer & Elbwasser
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, groundY, w, 4 * px);
    ctx.fillStyle = '#0B172A';
    ctx.fillRect(x, groundY + 4 * px, w, h - (groundY - y) - 4 * px);
    for (var row = 0; row < 5; row++) {
      var wyPos = groundY + (6 + row * 4) * px;
      if (wyPos > y + h) break;
      for (var wx = 0; wx < 10; wx++) {
        var rx = x + ((wx * 43 + row * 17 + Math.floor((reduced ? 0 : tick) * 0.6)) % Math.max(40, Math.floor(w - 20)));
        ctx.fillStyle = wx % 3 === 0 ? 'rgba(250, 204, 21, 0.36)' : 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(rx, wyPos, 7 * px, 2);
      }
    }

    // Feiner Hamburger Nieselregen (subtil, Dead-Cells-Atmosphäre)
    if (!reduced) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var rn = 0; rn < this.rain.length; rn++) {
        var drop = this.rain[rn];
        drop.y += drop.speed;
        drop.x -= drop.speed * 0.22;
        if (drop.y > 0.86) { drop.y = 0.08; drop.x = ((rn * 37 + tick) % 100) / 100; }
        if (drop.x < 0) drop.x += 1;
        var drx = Math.round(x + drop.x * w);
        var dry = Math.round(y + drop.y * h);
        ctx.moveTo(drx, dry);
        ctx.lineTo(drx - 2, dry + drop.len);
      }
      ctx.stroke();

      // Schweißfunken
      for (var sp = 0; sp < this.sparks.length; sp++) {
        var k = this.sparks[sp];
        k.x += k.vx;
        k.y += k.vy;
        k.life -= 0.014;
        if (k.life <= 0) {
          this.sparks[sp] = this._makeSpark(false);
          k = this.sparks[sp];
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, k.life));
        ctx.fillStyle = k.color;
        ctx.fillRect(Math.round(x + k.x * w), Math.round(y + k.y * h), 3, 3);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  };

  BoardRenderer.prototype._drawPillBtn = function (ctx, rx, ry, rw, rh, label, opts) {
    opts = opts || {};
    var bg = opts.bg || '#131E32';
    var border = opts.border || '#2EC4B6';
    var fg = opts.fg || '#F8FAFC';
    var hovered = !!opts.hovered;
    ctx.save();
    ctx.fillStyle = hovered ? (opts.hoverBg || '#1E2E4A') : bg;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = hovered ? '#FACC15' : border;
    ctx.lineWidth = hovered ? 2 : 1.5;
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    ctx.fillStyle = fg;
    ctx.font = opts.font || ('bold ' + Math.max(10, Math.round(rh * 0.45)) + 'px Consolas, monospace');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rx + rw / 2, ry + rh / 2 + 0.5, rw - 10);
    ctx.restore();
    return { x: rx, y: ry, w: rw, h: rh };
  };

  BoardRenderer.prototype._renderSkylineCockpit = function (ctx, x, y, w, h, tick, state, sprites) {
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var curTile = cur ? this.tiles[cur.pos] : null;
    var pc = cur && PLAYER_COLORS[cur.colorIdx] ? PLAYER_COLORS[cur.colorIdx] : { id: 'teal', hex: '#2EC4B6' };

    // 1. Kompakte Live-Zugleiste oben + Toggle-Button
    var topH = Math.max(30, Math.round(h * 0.088));
    var topY = y + 8;
    var topX = x + 8;
    var topW = w - 16;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.88)';
    ctx.fillRect(topX, topY, topW, topH);
    ctx.strokeStyle = '#26364F';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(topX + 0.5, topY + 0.5, topW - 1, topH - 1);
    ctx.fillStyle = pc.hex;
    ctx.fillRect(topX + 3, topY + 3, 4, topH - 6);

    if (cur && sprites && sprites.workers[pc.id]) {
      var ws = sprites.workers[pc.id];
      var sh = topH - 6;
      var sw = Math.round(sh * (16 / 22));
      ctx.drawImage(ws, topX + 12, topY + 3, sw, sh);
    }

    var toggleW = Math.min(116, Math.round(w * 0.28));
    var toggleH = topH - 8;
    var toggleX = topX + topW - toggleW - 4;
    var toggleY = topY + 4;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.03)) + 'px Consolas, monospace';
    var nameLine = cur ? ('AM ZUG: ' + cur.name) : 'BETONOPOLY · HAMBURG';
    ctx.fillText(nameLine, topX + 36, topY + Math.round(topH * 0.44), toggleX - (topX + 42));
    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(9, Math.round(w * 0.025)) + 'px "Segoe UI", sans-serif';
    var tileLine = curTile ? ('Feld: ' + curTile.name) : 'EC2 + NA(D)';
    ctx.fillText(tileLine, topX + 36, topY + Math.round(topH * 0.82), toggleX - (topX + 42));
    ctx.restore();

    this.centerHitRects.toggle = this._drawPillBtn(ctx, toggleX, toggleY, toggleW, toggleH, '🎥 Zoom-Cam', {
      bg: '#102136',
      border: '#2EC4B6',
      fg: '#E2E8F0',
      hovered: this.hoveredCenter === 'toggle',
      font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
    });

    // 2. Schwebender 32-Bit Würfel im oberen Nachthimmel (Skyline & Kran bleiben komplett frei!)
    if (state && state.phase === 'ready' && cur && !cur.isAI) {
      var reduced = prefersReducedMotion();
      var dieSize = Math.round(Math.min(w, h) * 0.13);
      var dieCx = Math.round(x + w * 0.5);
      var bob = reduced ? 0 : Math.round(Math.sin(tick * 0.07) * 2.5);
      var dieCy = Math.round(y + h * 0.245 + bob);
      var isHoverAction = this.hoveredCenter === 'action';

      ctx.fillStyle = isHoverAction ? 'rgba(250, 204, 21, 0.18)' : 'rgba(250, 204, 21, 0.09)';
      ctx.beginPath();
      ctx.ellipse(dieCx, Math.round(y + h * 0.245 + dieSize * 0.68), Math.round(dieSize * 0.62), Math.round(dieSize * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();

      var previewPip = isHoverAction ? ((Math.floor(tick / 12) % 6) + 1) : (state.lastRoll || 5);
      var tilt = reduced ? 0 : Math.sin(tick * 0.045) * 0.06;
      this._drawPixelDie32(ctx, dieCx, dieCy, dieSize, previewPip, {
        angle: tilt,
        glow: isHoverAction,
        scaleX: isHoverAction ? 1.07 : 1,
        scaleY: isHoverAction ? 1.07 : 1
      });

      var ctaW = Math.min(Math.round(w * 0.56), 232);
      var ctaH = Math.max(22, Math.round(h * 0.062));
      var ctaX = Math.round(dieCx - ctaW / 2);
      var ctaY = Math.round(y + h * 0.365);
      this._drawPillBtn(ctx, ctaX, ctaY, ctaW, ctaH, '🎲 WÜRFELN · KLICK / [LEERTASTE]', {
        bg: '#1D4D49',
        hoverBg: '#276660',
        border: '#2EC4B6',
        fg: '#F8FAFC',
        hovered: isHoverAction,
        font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
      });

      this.centerHitRects.action = {
        x: Math.min(ctaX, dieCx - dieSize),
        y: dieCy - dieSize,
        w: Math.max(ctaW, dieSize * 2),
        h: (ctaY + ctaH) - (dieCy - dieSize)
      };
      this.centerActionKind = 'roll';
    } else if (cur && cur.isAI && state && state.phase === 'ready') {
      var aiW = Math.min(Math.round(w * 0.62), 240);
      this._drawPillBtn(ctx, Math.round(x + (w - aiW) / 2), Math.round(y + h * 0.22), aiW, 26, '🤖 KI-Bauleitung plant Zug …', {
        bg: 'rgba(9, 14, 23, 0.86)',
        border: '#F59E0B',
        fg: '#FDE68A',
        font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
      });
    }

    // 3. Kompakte Ticker-Fußzeile
    var footH = 38;
    var footY = y + h - footH - 6;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.90)';
    ctx.fillRect(x + 8, footY, w - 16, footH);
    ctx.strokeStyle = '#26364F';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8.5, footY + 0.5, w - 17, footH - 1);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace';
    var pot = state && state.richtfestPot ? state.richtfestPot : 100000;
    var footTop = state && state.mode === 'coop'
      ? ('🤝 Koop-Ziel: ' + (state.coopTargetStage3 || 4) + ' Großbaustellen ★ · Richtfest: ' + formatEuro(pot))
      : ('🏆 Richtfest-Kasse: ' + formatEuro(pot) + ' · Klick auf Randfeld = Details');
    ctx.fillText(footTop, x + w / 2, footY + 14, w - 28);

    ctx.fillStyle = '#94A3B8';
    ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
    var lastMsg = (state && state.logs && state.logs.length > 0)
      ? state.logs[0].msg
      : 'EC2 + NA(D): Verankerungslängen & Bewehrungsstöße';
    ctx.fillText(lastMsg, x + w / 2, footY + 30, w - 28);
  };

  BoardRenderer.prototype._renderDiceArena = function (ctx, x, y, w, h, tick, state) {
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    ctx.fillStyle = 'rgba(7, 11, 19, 0.68)';
    ctx.fillRect(x, y, w, h);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var pc = cur && PLAYER_COLORS[cur.colorIdx] ? PLAYER_COLORS[cur.colorIdx] : { hex: '#2EC4B6' };
    var now = Date.now();
    var da = state.diceAnim || { active: false, startTime: now - 1000, durationMs: 800, finalValue: state.lastRoll || 1, landedAt: now - 100 };

    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 36);
    ctx.lineTo(x + w * 0.22, y + h * 0.66);
    ctx.lineTo(x + w * 0.78, y + h * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    var headH = 30;
    ctx.fillStyle = 'rgba(13, 21, 36, 0.92)';
    ctx.fillRect(x + 8, y + 8, w - 16, headH);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 8.5, y + 8.5, w - 17, headH - 1);
    ctx.fillStyle = pc.hex;
    ctx.fillRect(x + 11, y + 11, 4, headH - 6);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.03)) + 'px Consolas, monospace';
    ctx.fillText('🎲 WÜRFEL-ARENA', x + 22, y + 27);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace';
    if (cur) ctx.fillText(cur.name + ' · Rd. ' + state.round + '/' + state.maxRounds, x + w - 16, y + 27, w * 0.5);

    var dieSize = Math.max(64, Math.round(Math.min(w, h) * 0.24));
    var floorY = Math.round(y + h * 0.48);
    var centerX = Math.round(x + w * 0.50);

    var t = da.active ? Math.max(0, Math.min(1, (now - da.startTime) / (da.durationMs || 800))) : 1;
    if (da.active && da.startTime !== this.lastDiceStart) {
      this.lastDiceStart = da.startTime;
      this.lastBounceStage = 0;
    }

    var hopPx = 0, driftX = 0, rot = 0, sx = 1, sy = 1;
    var shownPip = da.finalValue || state.lastRoll || 1;

    if (da.active && t < 1 && !prefersReducedMotion()) {
      if (t < 0.44) {
        var u1 = t / 0.44;
        hopPx = h * 0.20 * (1 - u1 * u1);
        driftX = -w * 0.16 * (1 - u1);
      } else if (t < 0.74) {
        if (this.lastBounceStage < 1) {
          this.lastBounceStage = 1;
          this._spawnDiceSparks(centerX - w * 0.03, floorY + Math.round(dieSize * 0.46), '#FACC15');
          if (root.SOUND_FX && root.SOUND_FX.playDiceBounce) root.SOUND_FX.playDiceBounce();
        }
        var u2 = (t - 0.44) / 0.30;
        hopPx = Math.sin(u2 * Math.PI) * (h * 0.11);
        driftX = w * 0.04 * Math.sin(u2 * Math.PI);
      } else {
        if (this.lastBounceStage < 2) {
          this.lastBounceStage = 2;
          this._spawnDiceSparks(centerX, floorY + Math.round(dieSize * 0.46), '#2EC4B6');
          if (root.SOUND_FX && root.SOUND_FX.playDiceBounce) root.SOUND_FX.playDiceBounce();
        }
        var u3 = (t - 0.74) / 0.26;
        hopPx = Math.sin(u3 * Math.PI) * (h * 0.035) * (1 - u3);
        driftX = 0;
      }
      var dB1 = Math.abs(t - 0.44);
      var dB2 = Math.abs(t - 0.74);
      var impact = dB1 < 0.055 ? (1 - dB1 / 0.055) : (dB2 < 0.055 ? (1 - dB2 / 0.055) * 0.65 : 0);
      sx = 1 + impact * 0.14;
      sy = 1 - impact * 0.12;
      rot = Math.pow(1 - t, 2) * Math.PI * 3.2;
      if (t < 0.86) {
        var stepIdx = Math.floor(Math.pow(t, 0.55) * 16);
        shownPip = ((Math.floor(da.startTime / 37) + stepIdx * 5) % 6) + 1;
      } else {
        shownPip = da.finalValue;
      }
    }

    var shadowScale = Math.max(0.42, 1 - hopPx / (h * 0.25));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(Math.round(centerX + driftX), Math.round(floorY + dieSize * 0.58), Math.round(dieSize * 0.58 * shadowScale), Math.round(dieSize * 0.15 * shadowScale), 0, 0, Math.PI * 2);
    ctx.fill();

    this._drawPixelDie32(ctx, Math.round(centerX + driftX), Math.round(floorY - hopPx), dieSize, shownPip, {
      angle: rot, scaleX: sx, scaleY: sy, glow: !da.active || t >= 0.86
    });

    for (var ds = this.diceSparks.length - 1; ds >= 0; ds--) {
      var sp = this.diceSparks[ds];
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.24; sp.life -= 0.045;
      if (sp.life <= 0) this.diceSparks.splice(ds, 1);
      else {
        ctx.save(); ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }
    }

    var cardX = x + 14, cardW = w - 28;
    var cardY = Math.round(y + h * 0.65), cardH = (y + h - 10) - cardY;
    ctx.fillStyle = 'rgba(13, 21, 36, 0.94)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = da.active ? '#334155' : '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);

    ctx.textAlign = 'center';
    if (da.active) {
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold ' + Math.max(12, Math.round(w * 0.036)) + 'px Consolas, monospace';
      ctx.fillText('Würfel rollt …', x + w / 2, cardY + Math.round(cardH * 0.45));
      ctx.fillStyle = '#94A3B8';
      ctx.font = Math.max(9, Math.round(w * 0.025)) + 'px "Segoe UI", sans-serif';
      ctx.fillText('Zufällige Augenzahl (1–6) wird ermittelt', x + w / 2, cardY + Math.round(cardH * 0.72));
    } else if (cur) {
      var steps = state.pendingSteps || state.lastRoll || 1;
      var targetIdx = (cur.pos + steps) % this.tiles.length;
      var targetTile = this.tiles[targetIdx];
      var dist = targetTile && targetTile.district ? this.districts[targetTile.district] : null;
      var rollHead = state.pendingSteps !== state.lastRoll
        ? ('WÜRFEL: ' + state.lastRoll + '  →  ZUGWEITE: ' + steps + ' FELDER')
        : ('WÜRFEL: ' + state.lastRoll + ' · ' + steps + (steps === 1 ? ' FELD' : ' FELDER'));

      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold ' + Math.max(11, Math.round(w * 0.032)) + 'px Consolas, monospace';
      ctx.fillText(rollHead, x + w / 2, cardY + Math.round(cardH * 0.24), cardW - 20);

      ctx.fillStyle = dist ? dist.color : '#2EC4B6';
      ctx.fillRect(cardX + 14, cardY + Math.round(cardH * 0.36), 5, Math.round(cardH * 0.28));
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold ' + Math.max(11, Math.round(w * 0.03)) + 'px "Segoe UI", sans-serif';
      ctx.fillText('ZIEL: ' + (targetTile ? targetTile.name : ''), cardX + 26, cardY + Math.round(cardH * 0.49), cardW - 40);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
      ctx.fillText(this._getTilePreviewSubtitle(targetTile, state), cardX + 26, cardY + Math.round(cardH * 0.65), cardW - 40);

      var hasToolPause = !cur.isAI && (cur.tools.indexOf('feinvermessung') !== -1 || cur.tools.indexOf('schnellbeton') !== -1);
      if (!cur.isAI && hasToolPause) {
        var mW = Math.min(cardW - 30, 260);
        var mH = Math.max(22, Math.round(cardH * 0.22));
        this.centerHitRects.action = this._drawPillBtn(ctx, Math.round(x + (w - mW) / 2), cardY + cardH - mH - 7, mW, mH, '▶ VORRÜCKEN · KLICK / [LEERTASTE]', {
          bg: '#92400E', hoverBg: '#B45309', border: '#FACC15', fg: '#FEF3C7',
          hovered: this.hoveredCenter === 'action',
          font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
        });
        this.centerActionKind = 'move';
      } else {
        var elapsed = da.landedAt ? Math.min(1, Math.max(0, (now - da.landedAt) / 550)) : 0.6;
        var barW = cardW - 40, barX = cardX + 20, barY = cardY + cardH - 18;
        ctx.fillStyle = '#090E17'; ctx.fillRect(barX, barY, barW, 6);
        ctx.fillStyle = '#2EC4B6'; ctx.fillRect(barX, barY, Math.round(barW * elapsed), 6);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7DD3FC';
        ctx.font = 'bold ' + Math.max(8, Math.round(w * 0.022)) + 'px Consolas, monospace';
        ctx.fillText('Starte 🎥 BAU-CAM …', x + w / 2, barY - 5);
        if (!cur.isAI) {
          this.centerHitRects.action = { x: cardX, y: cardY, w: cardW, h: cardH };
          this.centerActionKind = 'move';
        }
      }
    }
  };

  BoardRenderer.prototype._renderZoomFollowCam = function (ctx, x, y, w, h, tick, state, pawnX, pawnY, size) {
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    var zoom = 2.35;
    var srcW = w / zoom;
    var srcH = h / zoom;

    if (this.camX === null || Math.abs(pawnX - this.camX) > size * 0.45 || Math.abs(pawnY - this.camY) > size * 0.45) {
      this.camX = pawnX;
      this.camY = pawnY;
    } else {
      this.camX += (pawnX - this.camX) * 0.22;
      this.camY += (pawnY - this.camY) * 0.22;
    }

    var srcX = Math.max(0, Math.min(size - srcW, this.camX - srcW / 2));
    var srcY = Math.max(0, Math.min(size - srcH, this.camY - srcH / 2));

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.boardBuffer, srcX, srcY, srcW, srcH, x, y, w, h);

    ctx.fillStyle = 'rgba(7, 11, 19, 0.24)';
    ctx.fillRect(x, y, w, 46);
    ctx.fillRect(x, y + h - 54, w, 54);

    var brk = 16;
    ctx.strokeStyle = '#2EC4B6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8 + brk); ctx.lineTo(x + 8, y + 8); ctx.lineTo(x + 8 + brk, y + 8);
    ctx.moveTo(x + w - 8 - brk, y + 8); ctx.lineTo(x + w - 8, y + 8); ctx.lineTo(x + w - 8, y + 8 + brk);
    ctx.moveTo(x + 8, y + h - 8 - brk); ctx.lineTo(x + 8, y + h - 8); ctx.lineTo(x + 8 + brk, y + h - 8);
    ctx.moveTo(x + w - 8 - brk, y + h - 8); ctx.lineTo(x + w - 8, y + h - 8); ctx.lineTo(x + w - 8, y + h - 8 - brk);
    ctx.stroke();

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var pc = cur && PLAYER_COLORS[cur.colorIdx] ? PLAYER_COLORS[cur.colorIdx] : { hex: '#2EC4B6' };

    var badgeW = Math.min(Math.round(w * 0.60), 252);
    ctx.fillStyle = 'rgba(9, 14, 23, 0.88)';
    ctx.fillRect(x + 10, y + 10, badgeW, 24);
    ctx.strokeStyle = pc.hex;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 10.5, y + 10.5, badgeW - 1, 23);

    if (tick % 36 < 22) {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(x + 17, y + 18, 7, 7);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace';
    ctx.fillText('BAU-CAM 2,4× · ' + (cur ? cur.name : ''), x + 29, y + 26, badgeW - 35);

    var toggleW = Math.min(104, Math.round(w * 0.25));
    this.centerHitRects.toggle = this._drawPillBtn(ctx, x + w - toggleW - 10, y + 10, toggleW, 24, '🌆 Skyline', {
      bg: 'rgba(9, 14, 23, 0.90)', border: '#FACC15', fg: '#FEF3C7',
      hovered: this.hoveredCenter === 'toggle',
      font: 'bold ' + Math.max(9, Math.round(w * 0.024)) + 'px Consolas, monospace'
    });

    var barH = 42, barY = y + h - barH - 8;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.92)';
    ctx.fillRect(x + 10, barY, w - 20, barH);
    ctx.strokeStyle = '#2EC4B6';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 10.5, barY + 0.5, w - 21, barH - 1);

    var curTile = cur ? this.tiles[cur.pos] : null;
    if (state && state.moveAnim) {
      var ma = state.moveAnim;
      var targetTile = this.tiles[ma.targetIdx];
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.027)) + 'px Consolas, monospace';
      ctx.fillText('Schritt ' + ma.stepNum + '/' + ma.totalSteps + '  ·  ' + (curTile ? curTile.name : ''), x + 18, barY + 17, w - 125);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
      ctx.fillText('Ziel: ' + (targetTile ? targetTile.name : ''), x + 18, barY + 34, w - 125);

      var dotStart = x + w - 20 - ma.totalSteps * 11;
      for (var d = 1; d <= ma.totalSteps; d++) {
        ctx.fillStyle = d <= ma.stepNum ? '#FACC15' : '#334155';
        ctx.fillRect(dotStart + (d - 1) * 11, barY + 16, 7, 7);
      }
    } else if (curTile) {
      var rightPad = (state && state.phase === 'ready' && cur && !cur.isAI) ? 102 : 20;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.028)) + 'px Consolas, monospace';
      ctx.fillText(curTile.name, x + 18, barY + 17, w - rightPad - 20);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
      ctx.fillText(this._getTilePreviewSubtitle(curTile, state), x + 18, barY + 34, w - rightPad - 20);

      if (state && state.phase === 'ready' && cur && !cur.isAI) {
        this.centerHitRects.action = this._drawPillBtn(ctx, x + w - 104, barY + 8, 86, 26, '🎲 Würfeln', {
          bg: '#1D4D49', hoverBg: '#276660', border: '#2EC4B6', fg: '#F8FAFC',
          hovered: this.hoveredCenter === 'action',
          font: 'bold 10px Consolas, monospace'
        });
        this.centerActionKind = 'roll';
      }
    }

    ctx.restore();
  };

  // =========================================================================
  // 32-BIT FEUERWERK & SIEGEREHRUNG IN DER BRETTMITTE
  // =========================================================================
  var FW_PALETTES = [
    ['#FACC15', '#FEF08A', '#FFFFFF'],
    ['#2EC4B6', '#7CE8DE', '#FFFFFF'],
    ['#FB7185', '#FDA4AF', '#FEF08A'],
    ['#38BDF8', '#BAE6FD', '#FFFFFF'],
    ['#34D399', '#A7F3D0', '#FEF08A'],
    ['#F59E0B', '#FDE68A', '#FFFFFF']
  ];

  BoardRenderer.prototype._spawnFireworkBurst = function (bx, by, palIdx, big, playAudio) {
    var pal = FW_PALETTES[Math.abs(palIdx || 0) % FW_PALETTES.length];
    var count = big ? 28 : 18;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
      var spd = (big ? 1.8 : 1.2) + Math.random() * (big ? 2.4 : 1.7);
      this.fwSparks.push({
        x: bx,
        y: by,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        decay: 0.015 + Math.random() * 0.012,
        size: (i % 3 === 0) ? 4 : 3,
        color: pal[i % pal.length],
        twinkle: i * 1.3
      });
    }
    if (big) {
      for (var j = 0; j < 10; j++) {
        var ang2 = (Math.PI * 2 * j) / 10;
        this.fwSparks.push({
          x: bx,
          y: by,
          vx: Math.cos(ang2) * 0.9,
          vy: Math.sin(ang2) * 0.9,
          life: 0.95,
          decay: 0.022,
          size: 3,
          color: '#FFFFFF',
          twinkle: j
        });
      }
    }
    if (playAudio && this.ceremonySoundCount < 7 && root.SOUND_FX && root.SOUND_FX.playFirework) {
      this.ceremonySoundCount++;
      root.SOUND_FX.playFirework();
    }
  };

  BoardRenderer.prototype._launchFireworkRocket = function (x, y, w, h, palIdx, targetXNorm, targetYNorm, playAudio) {
    var tx = x + w * (targetXNorm !== undefined ? targetXNorm : (0.14 + Math.random() * 0.72));
    var ty = y + h * (targetYNorm !== undefined ? targetYNorm : (0.15 + Math.random() * 0.24));
    this.fwRockets.push({
      x: tx + (Math.random() - 0.5) * w * 0.08,
      y: y + h * 0.72,
      tx: tx,
      ty: ty,
      vx: 0,
      vy: -(Math.max(4.5, h * 0.0145) + Math.random() * 1.4),
      palIdx: palIdx !== undefined ? palIdx : Math.floor(Math.random() * FW_PALETTES.length),
      playAudio: !!playAudio,
      trail: []
    });
  };

  BoardRenderer.prototype._updateAndDrawFireworks = function (ctx, x, y, w, h, tick, reduced) {
    if (reduced) {
      // Statische festliche Sternen-Funken bei reduzierter Bewegung
      var spots = [
        [0.20, 0.21, '#FACC15'],
        [0.78, 0.19, '#2EC4B6'],
        [0.48, 0.17, '#FDE047'],
        [0.32, 0.28, '#38BDF8'],
        [0.68, 0.27, '#FB7185']
      ];
      for (var st = 0; st < spots.length; st++) {
        var sx = Math.round(x + w * spots[st][0]);
        var sy = Math.round(y + h * spots[st][1]);
        ctx.fillStyle = spots[st][2];
        for (var k = 0; k < 8; k++) {
          var a = (Math.PI * 2 * k) / 8;
          ctx.fillRect(Math.round(sx + Math.cos(a) * 14), Math.round(sy + Math.sin(a) * 14), 3, 3);
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }
      return;
    }

    // Raketen bewegen & bei Zielhöhe zünden
    for (var i = this.fwRockets.length - 1; i >= 0; i--) {
      var rk = this.fwRockets[i];
      rk.trail.push({ x: rk.x, y: rk.y });
      if (rk.trail.length > 7) rk.trail.shift();
      rk.x += (rk.tx - rk.x) * 0.08;
      rk.y += rk.vy;
      rk.vy *= 0.985;

      for (var tr = 0; tr < rk.trail.length; tr++) {
        var alpha = (tr + 1) / (rk.trail.length + 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + (alpha * 0.75).toFixed(2) + ')';
        ctx.fillRect(Math.round(rk.trail[tr].x), Math.round(rk.trail[tr].y), 2, 3);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(rk.x) - 1, Math.round(rk.y) - 1, 3, 4);

      if (rk.y <= rk.ty || rk.vy > -1.2) {
        this._spawnFireworkBurst(rk.x, rk.y, rk.palIdx, false, rk.playAudio);
        this.fwRockets.splice(i, 1);
      }
    }

    // Funken & Lichtreflexe auf dem Wasser
    for (var s = this.fwSparks.length - 1; s >= 0; s--) {
      var sp = this.fwSparks[s];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.965;
      sp.vy = sp.vy * 0.965 + 0.048;
      sp.life -= sp.decay;
      if (sp.life <= 0) {
        this.fwSparks.splice(s, 1);
        continue;
      }
      var flicker = sp.life < 0.35 ? (Math.sin(tick * 0.6 + sp.twinkle) > 0 ? 1 : 0.35) : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, sp.life * flicker));
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      ctx.restore();
    }
  };

  BoardRenderer.prototype._renderVictoryCeremony = function (ctx, x, y, w, h, tick, state, sprites) {
    var spriteMod = getSpriteMod();
    var PLAYER_COLORS = spriteMod.PLAYER_COLORS || [];
    var getWorkerVariant = spriteMod.getWorkerVariant;
    var info = state && state.winnerInfo ? state.winnerInfo : null;
    var cer = state && state.ceremony ? state.ceremony : null;
    if (!info || !cer) {
      this._renderSkylineCockpit(ctx, x, y, w, h, tick, state, sprites);
      return;
    }

    var reduced = prefersReducedMotion();
    var now = Date.now();

    // Reset bei neuer Siegerehrung / Replay
    if (this.ceremonyNonce !== (cer.replayNonce || 1)) {
      this.ceremonyNonce = cer.replayNonce || 1;
      this.ceremonyCues = { helmet: false, vest: false, finale: false };
      this.ceremonySoundCount = 0;
      this.fwRockets = [];
      this.fwSparks = [];
      this.lastFwLaunch = 0;
      if (!reduced) {
        this._launchFireworkRocket(x, y, w, h, 0, 0.22, 0.22, true);
        this._launchFireworkRocket(x, y, w, h, 1, 0.78, 0.20, false);
      }
    }

    var elapsed = reduced ? 7800 : Math.max(0, now - (cer.startTime || now));
    var isFinale = elapsed >= 7200;

    // 1. Hamburger Nacht-Skyline + festliche Scheinwerfer
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Festliche Flutlicht-Kegel
    var beamSway = reduced ? 0 : Math.sin(tick * 0.035) * w * 0.07;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.14, y + h * 0.75);
    ctx.lineTo(x + w * 0.34 + beamSway, y + h * 0.06);
    ctx.lineTo(x + w * 0.56 + beamSway, y + h * 0.06);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(46, 196, 182, 0.08)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.86, y + h * 0.75);
    ctx.lineTo(x + w * 0.44 - beamSway, y + h * 0.06);
    ctx.lineTo(x + w * 0.66 - beamSway, y + h * 0.06);
    ctx.closePath();
    ctx.fill();

    // Periodische Feuerwerks-Raketen
    if (!reduced) {
      var intervalMs = isFinale ? 820 : 620;
      if (now - this.lastFwLaunch > intervalMs) {
        this.lastFwLaunch = now;
        this._launchFireworkRocket(x, y, w, h, Math.floor(Math.random() * FW_PALETTES.length), undefined, undefined, !isFinale);
      }
    }
    this._updateAndDrawFireworks(ctx, x, y, w, h, tick, reduced);

    // 2. Kopfzeile
    var topH = Math.max(32, Math.round(h * 0.098));
    var topX = x + 8;
    var topY = y + 8;
    var topW = w - 16;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.90)';
    ctx.fillRect(topX, topY, topW, topH);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(topX + 0.5, topY + 0.5, topW - 1, topH - 1);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.033)) + 'px Consolas, monospace';
    ctx.fillText('🏆 SIEGEREHRUNG · BETONOPOLY', x + w / 2, topY + Math.round(topH * 0.46), topW - 16);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
    ctx.fillText(info.reason || 'Bauabnahme abgeschlossen!', x + w / 2, topY + Math.round(topH * 0.84), topW - 16);

    // 3. Bühne & 3-Stufen-Siegertreppchen vorbereiten
    var stageY = Math.round(y + h * 0.745);
    var apronH = Math.max(12, Math.round(h * 0.04));

    // Bühnenboden
    ctx.fillStyle = '#0F1829';
    ctx.fillRect(x, stageY, w, y + h - stageY);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x + 8, stageY, w - 16, apronH);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x + 8, stageY, w - 16, 2);
    // Blinkende Bühnen-LEDs
    var ledStep = Math.max(14, Math.round((w - 28) / 14));
    for (var lx = x + 16; lx < x + w - 16; lx += ledStep) {
      var ledOn = reduced || (((Math.floor(tick / 10) + Math.floor(lx / ledStep)) % 2) === 0);
      ctx.fillStyle = ledOn ? '#FACC15' : '#2EC4B6';
      ctx.fillRect(lx, stageY + Math.round(apronH * 0.45), 4, 3);
    }

    var rankings = info.rankings || [];
    var helmetWinner = info.helmetWinner || null;
    var vestWinner = info.vestWinner || null;
    var isCoop = state.mode === 'coop';
    var isSolo = state.mode === 'solo' || rankings.length === 1;

    var slots = [];
    if (isSolo && rankings.length >= 1) {
      slots.push({
        player: rankings[0].player,
        rank: 1,
        cx: Math.round(x + w * 0.50),
        stepW: Math.round(w * 0.30),
        stepH: Math.round(h * 0.17),
        trim: helmetWinner ? '#FACC15' : '#2EC4B6',
        rankText: helmetWinner ? '1' : '★',
        isPodium: true
      });
    } else if (isCoop) {
      var coopCount = Math.min(4, rankings.length);
      var coopStepW = Math.round(w * 0.76);
      var coopStepH = Math.round(h * 0.155);
      var coopLeft = Math.round(x + (w - coopStepW) / 2);
      for (var ci = 0; ci < coopCount; ci++) {
        var frac = coopCount === 1 ? 0.5 : (ci + 0.5) / coopCount;
        slots.push({
          player: rankings[ci].player,
          rank: ci + 1,
          cx: Math.round(coopLeft + coopStepW * frac),
          stepW: Math.round(coopStepW / coopCount),
          stepH: coopStepH,
          trim: (info.coopSummary && info.coopSummary.won) ? '#FACC15' : '#2EC4B6',
          rankText: '🤝',
          isPodium: true,
          sharedCoopBox: { x: coopLeft, w: coopStepW, h: coopStepH }
        });
      }
    } else {
      // Standard-Wettkampf (2–4 Spieler): 3-Stufen-Siegertreppchen (2 links, 1 Mitte, 3 rechts)
      var stepW1 = Math.round(w * 0.23);
      var stepW2 = Math.round(w * 0.21);
      if (rankings[1]) {
        slots.push({
          player: rankings[1].player,
          rank: 2,
          cx: Math.round(x + w * 0.26),
          stepW: stepW2,
          stepH: Math.round(h * 0.135),
          trim: '#CBD5E1',
          rankText: '2',
          isPodium: true
        });
      }
      if (rankings[0]) {
        slots.push({
          player: rankings[0].player,
          rank: 1,
          cx: Math.round(x + w * 0.50),
          stepW: stepW1,
          stepH: Math.round(h * 0.195),
          trim: '#FACC15',
          rankText: '1',
          isPodium: true
        });
      }
      if (rankings[2]) {
        slots.push({
          player: rankings[2].player,
          rank: 3,
          cx: Math.round(x + w * 0.74),
          stepW: stepW2,
          stepH: Math.round(h * 0.095),
          trim: '#D97706',
          rankText: '3',
          isPodium: true
        });
      }
      // Sonderfall: Platz 4 hat die Goldene Warnweste gewonnen -> Ehrenplatz auf Bühne rechts
      if (rankings[3] && vestWinner && rankings[3].player.id === vestWinner.id) {
        slots.push({
          player: rankings[3].player,
          rank: 4,
          cx: Math.round(x + w * 0.90),
          stepW: Math.round(w * 0.14),
          stepH: 0,
          trim: '#F59E0B',
          rankText: '4',
          isPodium: false
        });
      }
    }

    function findSlotByPlayer(pl) {
      if (!pl) return null;
      for (var si = 0; si < slots.length; si++) {
        if (slots[si].player && slots[si].player.id === pl.id) return slots[si];
      }
      return slots[0] || null;
    }

    var helmetSlot = findSlotByPlayer(helmetWinner);
    var vestSlot = findSlotByPlayer(vestWinner);

    // Podium-Einblendung (0–1100ms)
    var riseU = Math.min(1, elapsed / 1050);
    var riseEase = 1 - Math.pow(1 - riseU, 3);

    // Koop: gemeinsamer Podiumsblock
    if (isCoop && slots.length > 0 && slots[0].sharedCoopBox) {
      var cb = slots[0].sharedCoopBox;
      var curH = Math.round(cb.h * riseEase);
      var py = stageY - curH;
      ctx.fillStyle = '#18243A';
      ctx.fillRect(cb.x, py, cb.w, curH);
      ctx.fillStyle = '#0F1829';
      ctx.fillRect(cb.x + 4, py + 6, cb.w - 8, Math.max(0, curH - 10));
      ctx.fillStyle = slots[0].trim;
      ctx.fillRect(cb.x, py, cb.w, 4);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cb.x + 0.5, py + 0.5, cb.w - 1, Math.max(1, curH - 1));
      if (curH > 22) {
        ctx.textAlign = 'center';
        ctx.fillStyle = slots[0].trim;
        ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.03)) + 'px Consolas, monospace';
        ctx.fillText(info.coopSummary && info.coopSummary.won ? '🤝 KONSORTIUM HAMBURG · ERFOLGREICH!' : '🤝 KONSORTIUM HAMBURG', x + w / 2, py + Math.round(curH * 0.62), cb.w - 16);
      }
    } else {
      // Einzelne Podeststufen zeichnen
      for (var ps = 0; ps < slots.length; ps++) {
        var sl = slots[ps];
        if (!sl.isPodium || sl.stepH <= 0) continue;
        var shCur = Math.round(sl.stepH * riseEase);
        var sx0 = Math.round(sl.cx - sl.stepW / 2);
        var sy0 = stageY - shCur;
        // Schatten & Block
        ctx.fillStyle = sl.rank === 1 ? '#1E2D47' : '#162236';
        ctx.fillRect(sx0, sy0, sl.stepW, shCur);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(sx0 + sl.stepW - 6, sy0, 6, shCur);
        ctx.fillStyle = sl.trim;
        ctx.fillRect(sx0, sy0, sl.stepW, 4);
        ctx.strokeStyle = '#090E17';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx0 + 0.5, sy0 + 0.5, sl.stepW - 1, Math.max(1, shCur - 1));

        if (shCur > 20) {
          ctx.textAlign = 'center';
          ctx.fillStyle = sl.trim;
          ctx.font = 'bold ' + Math.max(13, Math.round(w * 0.048)) + 'px Consolas, monospace';
          ctx.fillText(sl.rankText, sl.cx, sy0 + Math.round(shCur * 0.54));
          // Spielername auf Podest
          ctx.fillStyle = '#F8FAFC';
          ctx.font = 'bold ' + Math.max(8, Math.round(w * 0.022)) + 'px "Segoe UI", sans-serif';
          ctx.fillText(sl.player.name, sl.cx, sy0 + shCur - 6, sl.stepW - 8);
        }
      }
    }

    // 4. Trophäen-Zeitpunkte & Sound-Cues
    var helmetAwarded = elapsed >= 3100;
    var vestAwarded = elapsed >= 6100;

    if (helmetAwarded && !this.ceremonyCues.helmet) {
      this.ceremonyCues.helmet = true;
      if (helmetWinner) {
        if (root.SOUND_FX && root.SOUND_FX.playTrophyAward) root.SOUND_FX.playTrophyAward();
        if (!reduced) {
          this._spawnFireworkBurst(x + w * 0.30, y + h * 0.22, 0, true, false);
          this._spawnFireworkBurst(x + w * 0.70, y + h * 0.22, 5, true, false);
        }
      }
    }
    if (vestAwarded && !this.ceremonyCues.vest) {
      this.ceremonyCues.vest = true;
      if (vestWinner) {
        if (root.SOUND_FX && root.SOUND_FX.playTrophyAward) root.SOUND_FX.playTrophyAward();
        if (!reduced) {
          this._spawnFireworkBurst(x + w * 0.50, y + h * 0.18, 1, true, false);
          this._spawnFireworkBurst(x + w * 0.24, y + h * 0.26, 0, false, false);
          this._spawnFireworkBurst(x + w * 0.76, y + h * 0.26, 4, false, false);
        }
      }
    }
    if (isFinale && !this.ceremonyCues.finale) {
      this.ceremonyCues.finale = true;
      if (!reduced) {
        this._spawnFireworkBurst(x + w * 0.22, y + h * 0.20, 0, true, true);
        this._spawnFireworkBurst(x + w * 0.50, y + h * 0.16, 1, true, false);
        this._spawnFireworkBurst(x + w * 0.78, y + h * 0.20, 2, true, false);
      }
    }

    // 5. Spielfiguren auf dem Siegertreppchen zeichnen (groß & detailliert, inkl. Goldhelm & Goldweste!)
    var charH = Math.max(36, Math.min(68, Math.round(h * 0.148)));
    var charW = Math.round(charH * (16 / 22));

    for (var fi = 0; fi < slots.length; fi++) {
      var fsl = slots[fi];
      var fpl = fsl.player;
      var fpc = PLAYER_COLORS[fpl.colorIdx] || PLAYER_COLORS[0];
      var curStepH = Math.round(fsl.stepH * riseEase);
      var feetY = stageY - curStepH;

      var wearsHelmet = helmetAwarded && (
        (helmetWinner && helmetWinner.id === fpl.id) ||
        (isCoop && info.coopSummary && info.coopSummary.won)
      );
      var wearsVest = vestAwarded && (
        (vestWinner && vestWinner.id === fpl.id) ||
        (isCoop && info.coopSummary && info.coopSummary.won && vestWinner)
      );
      var isCheering = wearsHelmet || wearsVest || (isFinale && fsl.rank === 1);
      var hopAmp = isCheering ? 6 : 1.5;
      var hopY = reduced ? 0 : Math.abs(Math.sin(tick * (isCheering ? 0.15 : 0.06) + fi * 1.4)) * hopAmp;

      // Strahlender Gold-Halo hinter Gewinner:innen
      if (wearsHelmet || wearsVest) {
        var glowR = Math.round(charW * 0.78);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
        ctx.beginPath();
        ctx.arc(fsl.cx, Math.round(feetY - charH * 0.5 - hopY), glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bodenschatten auf Podest
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(fsl.cx, feetY - 1, Math.round(charW * 0.44), 3, 0, 0, Math.PI * 2);
      ctx.fill();

      var wImg = getWorkerVariant
        ? getWorkerVariant(fpl.colorIdx, isCheering ? 'cheer' : 'idle', wearsHelmet, wearsVest)
        : (sprites && sprites.workers[fpc.id]);

      if (wImg) {
        ctx.drawImage(wImg, Math.round(fsl.cx - charW / 2), Math.round(feetY - charH - hopY), charW, charH);
      }

      // Schwebende 32-Bit Pixel-Art-Trophäen über dem Kopf nach Verleihung
      if ((wearsHelmet || wearsVest) && sprites) {
        var iconFloat = reduced ? 0 : Math.round(Math.sin(tick * 0.12 + fi) * 2);
        var miniW = Math.max(14, Math.round(charW * 0.42));
        var miniH = Math.round(miniW * 0.9);
        var iconY = Math.round(feetY - charH - hopY - miniH - 4 + iconFloat);
        if (wearsHelmet && wearsVest && sprites.helmet && sprites.vest) {
          ctx.drawImage(sprites.helmet, Math.round(fsl.cx - miniW - 1), iconY, miniW, miniH);
          ctx.drawImage(sprites.vest, Math.round(fsl.cx + 2), iconY, miniW, miniW);
        } else if (wearsHelmet && sprites.helmet) {
          ctx.drawImage(sprites.helmet, Math.round(fsl.cx - miniW / 2), iconY, miniW, miniH);
        } else if (wearsVest && sprites.vest) {
          ctx.drawImage(sprites.vest, Math.round(fsl.cx - miniW / 2), iconY, miniW, miniW);
        }
      }
      if (isCoop || !fsl.isPodium) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold ' + Math.max(8, Math.round(w * 0.021)) + 'px "Segoe UI", sans-serif';
        ctx.fillText(fpl.name, fsl.cx, feetY + 11, Math.max(54, fsl.stepW));
      }
    }

    // 6. Animierter TUHH-Prüfstatiker & persönliche Übergabe von Bauhelm & Warnweste
    if (sprites && sprites.inspector) {
      var inspH = Math.round(charH * 1.03);
      var inspW = Math.round(inspH * (16 / 22));
      var inspFeetY = stageY + Math.round(apronH * 0.35);

      var wingLeftX = x + w * 0.08;
      var wingRightX = x + w * 0.90;
      var helmetStandX = helmetSlot
        ? Math.max(x + w * 0.12, Math.min(x + w * 0.88, helmetSlot.cx - Math.max(charW * 0.95, helmetSlot.stepW * 0.55)))
        : x + w * 0.36;
      var vestStandX = vestSlot
        ? Math.max(x + w * 0.12, Math.min(x + w * 0.88, vestSlot.cx + Math.max(charW * 0.95, vestSlot.stepW * 0.55)))
        : x + w * 0.64;
      if (vestSlot && vestSlot.cx > x + w * 0.72) {
        vestStandX = vestSlot.cx - Math.max(charW * 0.95, vestSlot.stepW * 0.55);
      }

      var inspX = wingLeftX;
      var inspFacingLeft = false;
      var inspWalking = false;
      var carrying = null; // 'helmet' | 'vest'
      var flyingTrophy = null; // { sprite, x, y, w, h, progress }

      if (elapsed < 1050) {
        inspX = wingLeftX - inspW * 0.8;
      } else if (elapsed < 2250) {
        // Läuft mit Goldenem Bauhelm zum Sieger
        var uWalk1 = (elapsed - 1050) / 1200;
        var eWalk1 = uWalk1 < 0.5 ? 2 * uWalk1 * uWalk1 : 1 - Math.pow(-2 * uWalk1 + 2, 2) / 2;
        inspX = wingLeftX + (helmetStandX - wingLeftX) * eWalk1;
        inspFacingLeft = helmetStandX < wingLeftX;
        inspWalking = true;
        carrying = helmetWinner ? 'helmet' : null;
      } else if (elapsed < 3100) {
        // Überreicht den Goldenen Bauhelm!
        inspX = helmetStandX;
        inspFacingLeft = helmetSlot ? (helmetSlot.cx < inspX) : false;
        if (helmetWinner && helmetSlot && sprites.helmet) {
          var uH = (elapsed - 2250) / 850;
          var eH = 1 - Math.pow(1 - uH, 2);
          var startHX = inspX + (inspFacingLeft ? -inspW * 0.35 : inspW * 0.35);
          var startHY = inspFeetY - inspH * 0.65;
          var endHX = helmetSlot.cx;
          var endHY = (stageY - helmetSlot.stepH) - charH * 0.88;
          var arcH = Math.sin(uH * Math.PI) * Math.round(h * 0.10);
          flyingTrophy = {
            sprite: sprites.helmet,
            x: startHX + (endHX - startHX) * eH,
            y: startHY + (endHY - startHY) * eH - arcH,
            w: Math.round(charW * 0.84),
            h: Math.round(charW * 0.74),
            progress: uH
          };
        }
      } else if (elapsed < 3900) {
        // Kurze Jubelpause nach Bauhelm
        inspX = helmetStandX;
        inspFacingLeft = helmetSlot ? (helmetSlot.cx < inspX) : false;
      } else if (elapsed < 5200) {
        // Läuft mit Goldener Warnweste zum EC2-Sicherheits-Champion
        var uWalk2 = (elapsed - 3900) / 1300;
        var eWalk2 = uWalk2 < 0.5 ? 2 * uWalk2 * uWalk2 : 1 - Math.pow(-2 * uWalk2 + 2, 2) / 2;
        inspX = helmetStandX + (vestStandX - helmetStandX) * eWalk2;
        inspFacingLeft = vestStandX < helmetStandX;
        inspWalking = Math.abs(vestStandX - helmetStandX) > 6;
        carrying = vestWinner ? 'vest' : null;
      } else if (elapsed < 6100) {
        // Überreicht die Goldene Warnweste!
        inspX = vestStandX;
        inspFacingLeft = vestSlot ? (vestSlot.cx < inspX) : true;
        if (vestWinner && vestSlot && sprites.vest) {
          var uV = (elapsed - 5200) / 900;
          var eV = 1 - Math.pow(1 - uV, 2);
          var startVX = inspX + (inspFacingLeft ? -inspW * 0.35 : inspW * 0.35);
          var startVY = inspFeetY - inspH * 0.60;
          var endVX = vestSlot.cx;
          var endVY = (stageY - vestSlot.stepH) - charH * 0.52;
          var arcV = Math.sin(uV * Math.PI) * Math.round(h * 0.09);
          flyingTrophy = {
            sprite: sprites.vest,
            x: startVX + (endVX - startVX) * eV,
            y: startVY + (endVY - startVY) * eV - arcV,
            w: Math.round(charW * 0.80),
            h: Math.round(charW * 0.80),
            progress: uV
          };
        }
      } else if (elapsed < 7000) {
        // Läuft elegant an den Bühnenrand rechts
        var uWalk3 = (elapsed - 6100) / 900;
        var eWalk3 = uWalk3 < 0.5 ? 2 * uWalk3 * uWalk3 : 1 - Math.pow(-2 * uWalk3 + 2, 2) / 2;
        inspX = vestStandX + (wingRightX - vestStandX) * eWalk3;
        inspFacingLeft = wingRightX < vestStandX;
        inspWalking = true;
      } else {
        inspX = wingRightX;
        inspFacingLeft = true;
        inspWalking = false;
      }

      if (elapsed >= 1050) {
        var iSprite = inspWalking
          ? ((Math.floor(tick / 7) % 2 === 0) ? sprites.inspectorWalk1 : sprites.inspectorWalk2)
          : sprites.inspector;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.ellipse(Math.round(inspX), inspFeetY - 1, Math.round(inspW * 0.42), 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(Math.round(inspX), Math.round(inspFeetY - inspH));
        if (inspFacingLeft) ctx.scale(-1, 1);
        ctx.drawImage(iSprite, -Math.round(inspW / 2), 0, inspW, inspH);
        ctx.restore();

        // Getragene Trophäe in der Hand des Prüfstatikers
        if (carrying === 'helmet' && sprites.helmet) {
          var chW = Math.round(charW * 0.68);
          var chH = Math.round(chW * (14 / 16));
          var handX = inspX + (inspFacingLeft ? -inspW * 0.45 : inspW * 0.45);
          ctx.drawImage(sprites.helmet, Math.round(handX - chW / 2), Math.round(inspFeetY - inspH * 0.68), chW, chH);
        } else if (carrying === 'vest' && sprites.vest) {
          var cvW = Math.round(charW * 0.66);
          var handVX = inspX + (inspFacingLeft ? -inspW * 0.45 : inspW * 0.45);
          ctx.drawImage(sprites.vest, Math.round(handVX - cvW / 2), Math.round(inspFeetY - inspH * 0.66), cvW, cvW);
        }

        // Fliegende Trophäe während der Übergabe + Goldglanz
        if (flyingTrophy && flyingTrophy.sprite) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.beginPath();
          ctx.arc(Math.round(flyingTrophy.x), Math.round(flyingTrophy.y), Math.round(flyingTrophy.w * 0.72), 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(
            flyingTrophy.sprite,
            Math.round(flyingTrophy.x - flyingTrophy.w / 2),
            Math.round(flyingTrophy.y - flyingTrophy.h / 2),
            flyingTrophy.w,
            flyingTrophy.h
          );
          if (!reduced && tick % 2 === 0) {
            this.fwSparks.push({
              x: flyingTrophy.x + (Math.random() - 0.5) * 14,
              y: flyingTrophy.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 1.1,
              vy: -0.6 - Math.random() * 0.8,
              life: 0.75,
              decay: 0.04,
              size: 3,
              color: '#FEF08A',
              twinkle: tick
            });
          }
        }
      }
    }

    // 7. Moderations-Ticker & Aktionsbutton unten
    var footY = Math.round(stageY + apronH + 4);
    var footH = (y + h - 8) - footY;
    var footX = x + 8;
    var footW = w - 16;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.94)';
    ctx.fillRect(footX, footY, footW, footH);
    ctx.strokeStyle = isFinale ? '#FACC15' : '#2EC4B6';
    ctx.lineWidth = isFinale ? 2 : 1.5;
    ctx.strokeRect(footX + 0.5, footY + 0.5, footW - 1, footH - 1);

    var caption = '';
    if (elapsed < 1050) {
      caption = '🎺 Bauabnahme beendet – Bühne frei für das Siegertreppchen!';
    } else if (elapsed < 3850) {
      caption = helmetWinner
        ? ('🏆 Goldener Bauhelm → ' + helmetWinner.name + (isCoop ? ' & Konsortium!' : ' (Bauwert-Sieger!)'))
        : '🏆 Goldener Bauhelm: Ziel knapp verfehlt – starke Leistung!';
    } else if (elapsed < 6850) {
      caption = vestWinner
        ? ('🦺 Goldene Warnweste → ' + vestWinner.name + ' (EC2-Fachprofi!)')
        : '🦺 Goldene Warnweste: Mind. 3 Fragen & Quote nötig – beim nächsten Mal!';
    } else {
      var hTxt = helmetWinner ? ('🏆 ' + helmetWinner.name) : '🏆 —';
      var vTxt = vestWinner ? ('🦺 ' + vestWinner.name) : '🦺 —';
      caption = '🎆 Glückwunsch! ' + hTxt + '  ·  ' + vTxt;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = isFinale ? '#FEF08A' : '#F8FAFC';
    ctx.font = 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px "Segoe UI", sans-serif';
    ctx.fillText(caption, x + w / 2, footY + Math.max(14, Math.round(footH * 0.30)), footW - 16);

    var btnH = Math.max(22, Math.min(32, Math.round(footH * 0.44)));
    var btnW = Math.min(footW - 20, isFinale ? 310 : 250);
    var btnX = Math.round(x + (w - btnW) / 2);
    var btnY = footY + footH - btnH - 6;
    var btnLabel = isFinale
      ? '📋 ZUR SPIELZUSAMMENFASSUNG · [LEERTASTE]'
      : '⏭ Überspringen → Spielzusammenfassung';

    this.centerHitRects.action = this._drawPillBtn(ctx, btnX, btnY, btnW, btnH, btnLabel, {
      bg: isFinale ? '#CA8A04' : '#13243B',
      hoverBg: isFinale ? '#EAB308' : '#1E3A5F',
      border: isFinale ? '#FEF08A' : '#2EC4B6',
      fg: isFinale ? '#090E17' : '#E2E8F0',
      hovered: this.hoveredCenter === 'action',
      font: 'bold ' + Math.max(9, Math.round(w * 0.024)) + 'px Consolas, monospace'
    });
    this.centerActionKind = 'summary';

    ctx.restore();
  };

  BoardRenderer.prototype.render = function (state, tick) {
    if (this.destroyed) return;
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    var sprites = getSpriteMod().getSprites ? getSpriteMod().getSprites() : null;
    var ctx = this.ctx;
    var size = this.canvas.width;
    if (this.boardBuffer.width !== size || this.boardBuffer.height !== size) {
      this.boardBuffer.width = size;
      this.boardBuffer.height = size;
      this.bufferCtx.imageSmoothingEnabled = false;
    }

    var bctx = this.bufferCtx;
    var cell = Math.floor(size / 7);
    var pad = Math.floor((size - cell * 7) / 2);
    var now = Date.now();
    var reduced = prefersReducedMotion();

    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = '#090E17';
    bctx.fillRect(0, 0, size, size);

    var innerX = pad + cell;
    var innerY = pad + cell;
    var innerS = cell * 5;
    bctx.fillStyle = '#0A111F';
    bctx.fillRect(innerX, innerY, innerS, innerS);
    bctx.strokeStyle = 'rgba(46, 196, 182, 0.08)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    for (var gx = innerX; gx <= innerX + innerS; gx += 18) {
      bctx.moveTo(gx, innerY); bctx.lineTo(gx, innerY + innerS);
    }
    for (var gy = innerY; gy <= innerY + innerS; gy += 18) {
      bctx.moveTo(innerX, gy); bctx.lineTo(innerX + innerS, gy);
    }
    bctx.stroke();

    this.tileRects = [];
    var activePlayer = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var targetIdx = -1;
    var trailSet = {};
    if (state && activePlayer && (state.phase === 'rolled' || state.phase === 'moving') && this.tiles.length > 0) {
      var total = this.tiles.length;
      targetIdx = state.moveAnim
        ? state.moveAnim.targetIdx
        : ((activePlayer.pos + (state.pendingSteps || 0)) % total);
      var kIdx = (activePlayer.pos + 1) % total;
      var guard = 0;
      while (kIdx !== targetIdx && guard < total) {
        trailSet[kIdx] = true;
        kIdx = (kIdx + 1) % total;
        guard++;
      }
    }

    for (var i = 0; i < this.tiles.length; i++) {
      var t = this.tiles[i];
      var tx = pad + t.col * cell;
      var ty = pad + t.row * cell;
      var tw = cell;
      var th = cell;
      this.tileRects.push({ idx: t.idx, x: tx, y: ty, w: tw, h: th });

      var siteState = state && state.sites ? state.sites[t.idx] : null;
      var owner = siteState && siteState.ownerId !== null && state.players ? state.players[siteState.ownerId] : null;
      var dist = t.district ? this.districts[t.district] : null;
      var isActiveTile = activePlayer && activePlayer.pos === t.idx;
      var isTargetTile = t.idx === targetIdx;
      var isHover = this.hoveredIdx === t.idx;

      bctx.fillStyle = isHover ? '#1E2D45' : '#131C2D';
      bctx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);

      if (isTargetTile) {
        var pulse = reduced ? 0.75 : (0.55 + 0.45 * Math.sin(tick * 0.16));
        bctx.fillStyle = 'rgba(46, 196, 182, ' + (0.14 * pulse).toFixed(2) + ')';
        bctx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
      }

      bctx.strokeStyle = isTargetTile ? '#2EC4B6' : (isActiveTile ? '#FACC15' : (isHover ? '#7DD3FC' : '#26364F'));
      bctx.lineWidth = (isActiveTile || isTargetTile) ? 2.5 : 1.2;
      bctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);

      var headerH = Math.max(12, Math.round(th * 0.2));
      var headerColor = '#334155';
      if (dist) headerColor = dist.color;
      else if (t.type === 'start') headerColor = '#FACC15';
      else if (t.type === 'tuhh_event') headerColor = '#F59E0B';
      else if (t.type === 'ec2_event') headerColor = '#06B6D4';
      else if (t.type === 'depot') headerColor = '#64748B';
      else if (t.type === 'bib') headerColor = '#475569';
      else if (t.type === 'richtfest') headerColor = '#EAB308';
      else if (t.type === 'baustopp') headerColor = '#DC2626';

      bctx.fillStyle = headerColor;
      bctx.fillRect(tx + 2, ty + 2, tw - 4, headerH);
      bctx.fillStyle = 'rgba(0,0,0,0.22)';
      bctx.fillRect(tx + 2, ty + headerH - 2, tw - 4, 2);

      if (owner && PLAYER_COLORS[owner.colorIdx]) {
        bctx.fillStyle = PLAYER_COLORS[owner.colorIdx].hex;
        bctx.fillRect(tx + 2, ty + th - 7, tw - 4, 5);
      }

      // Feldname + Farbenblind-Bezirks-Code (B1-B5)
      bctx.textAlign = 'center';
      bctx.fillStyle = '#090E17';
      bctx.font = 'bold ' + Math.max(8, Math.round(tw * 0.12)) + 'px Consolas, monospace';
      var topText = t.short || t.name;
      if (t.type === 'site' && siteState && siteState.level === 3) {
        topText = '★ ' + topText;
      }
      bctx.fillText(topText, tx + tw / 2, ty + headerH - Math.max(3, Math.round(headerH * 0.22)), tw - 6);

      if (t.type === 'site' && sprites) {
        // Farbenblind-Mikrobadge oben links unter Kopfzeile (B1..B5)
        if (t.district) {
          var bCode = 'B' + t.district.slice(1);
          bctx.fillStyle = 'rgba(9, 14, 23, 0.78)';
          bctx.fillRect(tx + 3, ty + headerH + 2, 16, 10);
          bctx.fillStyle = dist ? dist.color : '#CBD5E1';
          bctx.font = 'bold 8px Consolas, monospace';
          bctx.textAlign = 'left';
          bctx.fillText(bCode, tx + 5, ty + headerH + 10);
          bctx.textAlign = 'center';
        }

        var lvl = siteState ? siteState.level : 0;
        var dSprites = sprites.byDistrict && t.district ? sprites.byDistrict[t.district] : null;
        var sp = lvl === 1 ? sprites.stage1 : (lvl === 2 ? (dSprites ? dSprites.stage2 : sprites.stage2) : (lvl === 3 ? (dSprites ? dSprites.stage3 : sprites.stage3) : null));
        if (sp) {
          var sw = Math.min(tw - 14, sp.width);
          var sh = Math.round(sw * (sp.height / sp.width));
          bctx.drawImage(sp, Math.round(tx + (tw - sw) / 2), Math.round(ty + headerH + 4), sw, sh);
        } else {
          bctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          bctx.setLineDash([3, 3]);
          bctx.strokeRect(tx + Math.round(tw * 0.22), ty + headerH + 7, Math.round(tw * 0.56), Math.round(th * 0.34));
          bctx.setLineDash([]);
        }
        bctx.fillStyle = owner ? '#F8FAFC' : '#94A3B8';
        bctx.font = 'bold ' + Math.max(8, Math.round(tw * 0.12)) + 'px Consolas, monospace';
        var subLabel = owner ? ('St.' + siteState.level + ' · ' + formatEuroShort(t.rent[siteState.level - 1])) : formatEuroShort(t.buy);
        bctx.fillText(subLabel, tx + tw / 2, ty + th - 10, tw - 6);
      } else {
        // 32-Bit Spezialfeld-Sprite
        var specIcon = sprites && sprites.specials ? sprites.specials[t.type] : null;
        if (specIcon) {
          var iw = Math.min(Math.round(tw * 0.48), specIcon.width);
          var ih = Math.round(iw * (specIcon.height / specIcon.width));
          bctx.drawImage(specIcon, Math.round(tx + (tw - iw) / 2), Math.round(ty + headerH + Math.max(4, (th - headerH - ih) * 0.22)), iw, ih);
        }
        bctx.fillStyle = '#94A3B8';
        bctx.font = Math.max(8, Math.round(tw * 0.11)) + 'px "Segoe UI", sans-serif';
        var sub = t.type === 'start' ? '+200k €' :
                  t.type === 'tuhh_event' ? 'Ereignis' :
                  t.type === 'ec2_event' ? 'Prüfer' :
                  t.type === 'depot' ? 'Stahlhandel' :
                  t.type === 'bib' ? 'Prüfungsamt' :
                  t.type === 'richtfest' ? 'Jackpot' : '→ Bib!';
        bctx.fillText(sub, tx + tw / 2, ty + th - 7, tw - 6);
      }

      if (trailSet[t.idx]) {
        bctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
        bctx.fillRect(tx + Math.round(tw / 2) - 3, ty + Math.round(th / 2) - 3, 6, 6);
      }
      if (isTargetTile) {
        bctx.fillStyle = '#2EC4B6';
        bctx.fillRect(tx + 3, ty + headerH + 3, 6, 3);
        bctx.fillRect(tx + tw - 9, ty + headerH + 3, 6, 3);
      }
    }

    // Spieler-Figuren (vergrößerte 16x22 Pixel-Art-Bauarbeiter mit 2-Frame-Laufzyklus & #1–#4 Badge)
    var activePawnX = size / 2;
    var activePawnY = size / 2;
    var movingPawn = null;

    if (state && state.players && sprites) {
      var byTile = {};
      for (var p = 0; p < state.players.length; p++) {
        var pl = state.players[p];
        if (state.moveAnim && state.moveAnim.playerId === pl.id) {
          movingPawn = pl;
          continue;
        }
        if (!byTile[pl.pos]) byTile[pl.pos] = [];
        byTile[pl.pos].push(pl);
      }

      for (var posKey in byTile) {
        var group = byTile[posKey];
        var tile = this.tiles[parseInt(posKey, 10)];
        if (!tile) continue;
        var baseX = pad + tile.col * cell;
        var baseY = pad + tile.row * cell;
        var countOnTile = group.length;
        // Proportionale 16:22 Größe (~45-50% größer als zuvor, automatisch etwas kompakter bei 2-4 Figuren)
        var pawnH = countOnTile === 1
          ? Math.max(24, Math.min(44, Math.round(cell * 0.45)))
          : (countOnTile === 2
            ? Math.max(22, Math.min(36, Math.round(cell * 0.38)))
            : Math.max(19, Math.min(30, Math.round(cell * 0.32))));
        var pawnW = Math.round(pawnH * (16 / 22));
        var bottomMargin = Math.max(11, Math.round(cell * 0.14));

        for (var g = 0; g < countOnTile; g++) {
          var player = group[g];
          var pc = PLAYER_COLORS[player.colorIdx] || PLAYER_COLORS[0];
          var wSprite = sprites.workers[pc.id];
          var isCur = activePlayer && activePlayer.id === player.id;
          var hop = (isCur && !reduced) ? Math.abs(Math.sin(tick * 0.1)) * 3.5 : 0;
          var ox, oy;
          if (countOnTile === 1) {
            ox = (cell - pawnW) / 2;
            oy = cell - pawnH - bottomMargin;
          } else if (countOnTile === 2) {
            var gap2 = Math.max(4, Math.round((cell - pawnW * 2) / 3));
            ox = gap2 + g * (pawnW + gap2);
            oy = cell - pawnH - bottomMargin;
          } else {
            var gap4 = Math.max(3, Math.round((cell - pawnW * 2) / 3));
            var headerOffset = Math.max(14, Math.round(cell * 0.21));
            ox = gap4 + (g % 2) * (pawnW + gap4);
            oy = headerOffset + Math.floor(g / 2) * Math.round((cell - headerOffset - bottomMargin - pawnH * 0.85));
          }
          var drawX = Math.round(baseX + ox);
          var drawY = Math.round(baseY + oy - hop);
          if (isCur) {
            bctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
            bctx.fillRect(drawX - 3, drawY + pawnH - 4, pawnW + 6, 5);
            activePawnX = drawX + pawnW / 2;
            activePawnY = drawY + pawnH / 2;
          } else {
            bctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            bctx.fillRect(drawX + 1, drawY + pawnH - 3, pawnW - 2, 4);
          }
          if (wSprite) {
            bctx.drawImage(wSprite, drawX, drawY, pawnW, pawnH);
          }
          // Spieler-Nummer-Badge (#1..#4 für Farbenblind-Erkennbarkeit)
          var badgeSz = Math.max(10, Math.round(pawnW * 0.38));
          var bx = drawX + pawnW - Math.round(badgeSz * 0.55);
          var by = drawY - 2;
          bctx.fillStyle = '#090E17';
          bctx.fillRect(bx, by, badgeSz, badgeSz);
          bctx.strokeStyle = pc.hex;
          bctx.lineWidth = 1;
          bctx.strokeRect(bx + 0.5, by + 0.5, badgeSz - 1, badgeSz - 1);
          bctx.fillStyle = pc.hex;
          bctx.font = 'bold ' + Math.max(8, badgeSz - 2) + 'px Consolas, monospace';
          bctx.textAlign = 'center';
          bctx.fillText(String(player.id + 1), bx + badgeSz / 2, by + badgeSz - 2);
        }
      }

      if (movingPawn && state.moveAnim) {
        var ma = state.moveAnim;
        var fromT = this.tiles[ma.fromIdx];
        var toT = this.tiles[ma.toIdx];
        if (fromT && toT) {
          var u = Math.max(0, Math.min(1, (now - ma.startTime) / (ma.durationMs || 210)));
          var eu = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          var mPawnH = Math.max(26, Math.min(44, Math.round(cell * 0.45)));
          var mPawnW = Math.round(mPawnH * (16 / 22));
          var fx = pad + fromT.col * cell + cell / 2;
          var fy = pad + fromT.row * cell + cell * 0.62;
          var txCenter = pad + toT.col * cell + cell / 2;
          var tyCenter = pad + toT.row * cell + cell * 0.62;
          var curX = fx + (txCenter - fx) * eu;
          var curY = fy + (tyCenter - fy) * eu;
          var jumpArc = reduced ? 0 : Math.sin(u * Math.PI) * 15;
          var facingLeft = toT.col < fromT.col;

          if (!reduced && tick % 3 === 0 && u < 0.85) {
            this.dust.push({
              x: curX + (Math.random() - 0.5) * 8,
              y: curY + Math.round(mPawnH * 0.35),
              vx: (Math.random() - 0.5) * 0.7,
              vy: -0.35 - Math.random() * 0.45,
              life: 0.9,
              size: 3
            });
          }

          var mpc = PLAYER_COLORS[movingPawn.colorIdx] || PLAYER_COLORS[0];
          var walkFrame = (Math.floor(tick / 6) % 2 === 0) ? sprites.workersWalk1[mpc.id] : sprites.workersWalk2[mpc.id];
          var mSprite = walkFrame || sprites.workers[mpc.id];
          bctx.fillStyle = 'rgba(250, 204, 21, 0.44)';
          bctx.fillRect(Math.round(curX - mPawnW * 0.58), Math.round(curY + Math.round(mPawnH * 0.34)), Math.round(mPawnW * 1.16), 5);
          if (mSprite) {
            bctx.save();
            bctx.translate(Math.round(curX), Math.round(curY - Math.round(mPawnH * 0.58) - jumpArc));
            if (facingLeft) bctx.scale(-1, 1);
            bctx.drawImage(mSprite, -Math.round(mPawnW / 2), 0, mPawnW, mPawnH);
            bctx.restore();
          }
          activePawnX = curX;
          activePawnY = curY - jumpArc * 0.3;
        }
      }
    }

    // Tile-Upgrade-Feier-Partikel
    for (var tb = this.tileBursts.length - 1; tb >= 0; tb--) {
      var bp = this.tileBursts[tb];
      bp.ox += bp.vx; bp.oy += bp.vy; bp.vy += 0.14; bp.life -= 0.032;
      if (bp.life <= 0) {
        this.tileBursts.splice(tb, 1);
      } else {
        var bt = this.tiles[bp.tileIdx];
        if (bt) {
          var bcx = pad + bt.col * cell + cell / 2 + bp.ox;
          var bcy = pad + bt.row * cell + cell / 2 + bp.oy;
          bctx.save();
          bctx.globalAlpha = Math.max(0, bp.life);
          bctx.fillStyle = bp.color;
          bctx.fillRect(Math.round(bcx), Math.round(bcy), bp.size, bp.size);
          bctx.restore();
        }
      }
    }

    // Lauf-Staub
    for (var du = this.dust.length - 1; du >= 0; du--) {
      var dp = this.dust[du];
      dp.x += dp.vx; dp.y += dp.vy; dp.life -= 0.045;
      if (dp.life <= 0) this.dust.splice(du, 1);
      else {
        bctx.save(); bctx.globalAlpha = Math.max(0, dp.life * 0.75);
        bctx.fillStyle = '#CBD5E1';
        bctx.fillRect(Math.round(dp.x), Math.round(dp.y), dp.size, dp.size);
        bctx.restore();
      }
    }

    // Budget-Popups
    for (var q = this.popups.length - 1; q >= 0; q--) {
      var pop = this.popups[q];
      pop.age++;
      var ptile = this.tiles[pop.tileIdx];
      if (ptile) {
        var pxCenter = pad + ptile.col * cell + cell / 2;
        var pyPos = pad + ptile.row * cell + 10 - pop.age * 0.45;
        bctx.save();
        bctx.globalAlpha = Math.max(0, 1 - pop.age / pop.maxAge);
        bctx.fillStyle = '#090E17';
        bctx.fillRect(pxCenter - 44, pyPos - 13, 88, 17);
        bctx.strokeStyle = pop.color;
        bctx.lineWidth = 1.5;
        bctx.strokeRect(pxCenter - 44, pyPos - 13, 88, 17);
        bctx.fillStyle = pop.color;
        bctx.font = 'bold 11px Consolas, monospace';
        bctx.textAlign = 'center';
        bctx.fillText(pop.text, pxCenter, pyPos);
        bctx.restore();
      }
      if (pop.age >= pop.maxAge) this.popups.splice(q, 1);
    }

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.boardBuffer, 0, 0);

    // PASS 3: Kontext-Regie für die 5x5 Brettmitte
    this.centerHitRects = { toggle: null, action: null };
    this.centerActionKind = null;

    var curPhase = state ? state.phase : '';
    var turnKey = state ? (state.round + ':' + state.currentPlayerIdx) : '';
    if (turnKey !== this.lastTurnKey) {
      this.lastTurnKey = turnKey;
      this.manualView = null;
    }
    if (curPhase !== this.lastPhase) {
      if (curPhase === 'rolling' || curPhase === 'moving') {
        this.manualView = null;
      }
      this.lastPhase = curPhase;
    }

    var centerMode = 'skyline';
    if (state && state.phase === 'ended' && state.ceremony && state.ceremony.active) {
      centerMode = 'ceremony';
    } else if (state && (state.phase === 'rolling' || state.phase === 'rolled')) {
      centerMode = 'dice';
    } else if (this.manualView === 'cam') {
      centerMode = 'cam';
    } else if (this.manualView === 'skyline') {
      centerMode = 'skyline';
    } else if (state && (state.phase === 'moving' || (state.arrivalFocusUntil && now < state.arrivalFocusUntil))) {
      centerMode = 'cam';
    }
    this.centerMode = centerMode;

    if (centerMode === 'ceremony') {
      this._renderVictoryCeremony(ctx, innerX, innerY, innerS, innerS, tick, state, sprites);
    } else if (centerMode === 'dice') {
      this._renderDiceArena(ctx, innerX, innerY, innerS, innerS, tick, state);
    } else if (centerMode === 'cam') {
      this._renderZoomFollowCam(ctx, innerX, innerY, innerS, innerS, tick, state, activePawnX, activePawnY, size);
    } else {
      this._renderSkylineCockpit(ctx, innerX, innerY, innerS, innerS, tick, state, sprites);
    }
  };

  // =========================================================================
  // 32-BIT SIEGERTREPPCHEN & TROPHÄEN RENDERER
  // =========================================================================
  function renderVictoryPodium(canvas, winner, safetyChamp, tick) {
    if (!canvas) return;
    var spriteMod = getSpriteMod();
    var PLAYER_COLORS = spriteMod.PLAYER_COLORS || [];
    var sprites = spriteMod.getSprites ? spriteMod.getSprites() : null;
    var getWorkerVariant = spriteMod.getWorkerVariant;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var reduced = prefersReducedMotion();
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#090E17';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111B2E';
    ctx.fillRect(0, Math.round(h * 0.72), w, Math.round(h * 0.28));

    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.beginPath();
    ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.05, h); ctx.lineTo(w * 0.45, h); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.55, h); ctx.lineTo(w * 0.95, h); ctx.closePath(); ctx.fill();

    var baseY = Math.round(h * 0.77);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 40);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 4);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 36);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 4);

    var bob1 = reduced ? 0 : Math.round(Math.sin(tick * 0.08) * 3);
    var bob2 = reduced ? 0 : Math.round(Math.cos(tick * 0.08) * 3);
    var sameWinner = !!(winner && safetyChamp && winner.id === safetyChamp.id);

    if (sprites) {
      if (winner && PLAYER_COLORS[winner.colorIdx]) {
        var ws = getWorkerVariant
          ? getWorkerVariant(winner.colorIdx, 'cheer', true, sameWinner)
          : sprites.workers[PLAYER_COLORS[winner.colorIdx].id];
        if (ws) ctx.drawImage(ws, Math.round(w * 0.20), baseY - 96 + bob1, 40, 55);
        if (sprites.helmet) ctx.drawImage(sprites.helmet, Math.round(w * 0.31), baseY - 92 - bob1, 48, 42);
      } else if (sprites.helmet) {
        ctx.drawImage(sprites.helmet, Math.round(w * 0.25), baseY - 92 + bob1, 52, 46);
      }

      if (safetyChamp && PLAYER_COLORS[safetyChamp.colorIdx]) {
        var ss = getWorkerVariant
          ? getWorkerVariant(safetyChamp.colorIdx, 'cheer', sameWinner, true)
          : sprites.workers[PLAYER_COLORS[safetyChamp.colorIdx].id];
        if (ss) ctx.drawImage(ss, Math.round(w * 0.60), baseY - 92 + bob2, 40, 55);
        if (sprites.vest) ctx.drawImage(sprites.vest, Math.round(w * 0.72), baseY - 88 - bob2, 46, 46);
      } else if (sprites.vest) {
        ctx.drawImage(sprites.vest, Math.round(w * 0.67), baseY - 88 + bob2, 48, 48);
      }
    }

    if (!reduced) {
      for (var s = 0; s < 18; s++) {
        var sx = ((s * 61 + tick * 2) % w);
        var sy = ((h - ((s * 37 + tick * 3) % Math.round(h * 0.8))));
        ctx.fillStyle = s % 2 === 0 ? '#FACC15' : '#FEF08A';
        ctx.fillRect(sx, sy, 3, 3);
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText('GOLDENER BAUHELM', Math.round(w * 0.29), baseY - 14);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(winner ? winner.name : 'Nicht vergeben', Math.round(w * 0.29), baseY + 18);

    ctx.fillStyle = '#FDE047';
    ctx.fillText('GOLDENE WARNWESTE', Math.round(w * 0.71), baseY - 12);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(safetyChamp ? safetyChamp.name : 'Nicht vergeben', Math.round(w * 0.71), baseY + 18);
  }

  root.PIXEL_ART = {
    get PLAYER_COLORS() { return getSpriteMod().PLAYER_COLORS || []; },
    getSprites: function () { return getSpriteMod().getSprites ? getSpriteMod().getSprites() : null; },
    renderEventVignette: function (c, card) { if (getSpriteMod().renderEventVignette) getSpriteMod().renderEventVignette(c, card); },
    formatEuro: formatEuro,
    formatEuroShort: formatEuroShort,
    BoardRenderer: BoardRenderer,
    renderVictoryPodium: renderVictoryPodium
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
