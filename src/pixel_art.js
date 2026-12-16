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

  function getPlayerCharId(player) {
    var sm = getSpriteMod();
    if (!player) return 'fiete';
    if (player.characterId && sm.CHARACTER_MAP && sm.CHARACTER_MAP[player.characterId]) {
      return player.characterId;
    }
    return sm.resolveCharacterId ? sm.resolveCharacterId(player.colorIdx || 0) : 'fiete';
  }

  function getPlayerCharMeta(player) {
    var sm = getSpriteMod();
    var cid = getPlayerCharId(player);
    return (sm.CHARACTER_MAP && sm.CHARACTER_MAP[cid]) || null;
  }

  function getPlayerSprite(player, pose, hasHelmet, hasVest) {
    var sm = getSpriteMod();
    var cid = getPlayerCharId(player);
    if (sm.getCharacterSprite) {
      return sm.getCharacterSprite(cid, pose || 'idle', !!hasHelmet, !!hasVest, 3);
    }
    var sprites = sm.getSprites ? sm.getSprites() : null;
    if (sprites && sprites.characters && sprites.characters[cid]) {
      return sprites.characters[cid][pose || 'idle'] || sprites.characters[cid].idle;
    }
    return null;
  }

  // =========================================================================
  // 64-BIT HD HAMBURG NIGHT DIORAMA + 2.5D 7x7 BRETT-RENDERER (2x HD BUFFER)
  // =========================================================================
  function BoardRenderer(canvas, onTileClick, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderScale = 2;
    this.logicalSize = Math.max(300, Math.round(canvas.width / this.renderScale) || 620);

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
    this.clouds = [];
    this.rain = [];
    this.fwRockets = [];
    this.fwSparks = [];
    this.ceremonyNonce = 0;
    this.ceremonyCues = { helmet: false, vest: false, finale: false };
    this.ceremonySoundCount = 0;
    this.lastFwLaunch = 0;
    this.lastDiceStart = 0;
    this.lastBounceStage = 0;

    for (var s = 0; s < 56; s++) {
      this.stars.push({
        x: ((s * 73 + 19) % 100) / 100,
        y: ((s * 41 + 7) % 56) / 100,
        phase: s * 0.65,
        size: s % 7 === 0 ? 2.5 : (s % 3 === 0 ? 1.8 : 1.2),
        tint: s % 5 === 0 ? '#FEF08A' : (s % 4 === 0 ? '#BAE6FD' : '#E2E8F0')
      });
    }
    for (var cl = 0; cl < 5; cl++) {
      this.clouds.push({
        x: (cl * 0.24 + 0.05) % 1,
        y: 0.14 + (cl % 3) * 0.085,
        w: 0.16 + (cl % 3) * 0.06,
        h: 0.032 + (cl % 2) * 0.014,
        speed: 0.00018 + (cl % 3) * 0.00008
      });
    }
    for (var k = 0; k < 26; k++) {
      this.sparks.push(this._makeSpark(true));
    }
    for (var r = 0; r < 24; r++) {
      this.rain.push({
        x: ((r * 59 + 11) % 100) / 100,
        y: ((r * 37 + 5) % 85) / 100,
        speed: 0.007 + (r % 4) * 0.0022,
        len: 6 + (r % 3) * 3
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

  BoardRenderer.prototype._toBackingRect = function (r) {
    if (!r) return null;
    var s = this.renderScale;
    return { x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s };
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
      x: 0.25 + Math.random() * 0.50,
      y: randomY ? (0.24 + Math.random() * 0.5) : 0.64,
      vx: (Math.random() - 0.5) * 0.0022,
      vy: -(0.0014 + Math.random() * 0.0028),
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
    for (var i = 0; i < 18; i++) {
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
    for (var i = 0; i < 22; i++) {
      var ang = (Math.PI * 2 * i) / 22;
      var spd = 1.4 + Math.random() * 2.4;
      this.tileBursts.push({
        tileIdx: tileIdx,
        ox: 0,
        oy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        life: 1.0,
        size: i % 3 === 0 ? 3.5 : 2.5,
        color: color || (i % 2 === 0 ? '#FACC15' : '#34D399')
      });
    }
  };

  BoardRenderer.prototype._spawnDiceSparks = function (cx, cy, color) {
    if (prefersReducedMotion()) return;
    for (var i = 0; i < 18; i++) {
      this.diceSparks.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 5.6,
        vy: -(1.5 + Math.random() * 4.0),
        life: 1.0,
        size: i % 3 === 0 ? 3.5 : 2.5,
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
    var dpr = this.renderScale;
    var backing = s * dpr;
    this.logicalSize = s;
    this.canvas.style.width = s + 'px';
    this.canvas.style.height = s + 'px';
    if (this.canvas.width !== backing || this.canvas.height !== backing) {
      this.canvas.width = backing;
      this.canvas.height = backing;
      this.ctx.imageSmoothingEnabled = false;
      this.boardBuffer.width = backing;
      this.boardBuffer.height = backing;
      this.bufferCtx.imageSmoothingEnabled = false;
    }
  };

  // =========================================================================
  // PLASTISCHER 64-BIT 2.5D AUGENWÜRFEL (1–6)
  // =========================================================================
  BoardRenderer.prototype._drawPixelDie64 = function (ctx, cx, cy, size, pips, opts) {
    opts = opts || {};
    var angle = opts.angle || 0;
    var sx = opts.scaleX || 1;
    var sy = opts.scaleY || 1;
    var glow = !!opts.glow;
    var glowColor = opts.glowColor || 'rgba(250, 204, 21, 0.24)';
    var depth = Math.max(5, Math.round(size * 0.16));
    var hw = Math.round(size / 2);
    var p = Math.max(1, Math.round(pips || 1));
    if (p > 6) p = 6;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(angle);
    ctx.scale(sx, sy);

    if (glow) {
      var gRad = ctx.createRadialGradient(0, 0, size * 0.25, 0, 0, size * 0.95);
      gRad.addColorStop(0, glowColor);
      gRad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gRad;
      ctx.fillRect(-size, -size, size * 2, size * 2);
    }

    // Äußere 64-Bit-Kontur mit abgerundeten Ecken-Kerbungen
    ctx.fillStyle = '#070B13';
    ctx.fillRect(-hw - 3, -hw - 3, size + 6, size + depth + 6);

    // 2.5D-Unterseite (schattierte Extrusion mit Kantenlicht)
    var botGrad = ctx.createLinearGradient(-hw, hw, hw, hw + depth);
    botGrad.addColorStop(0, '#64748B');
    botGrad.addColorStop(0.5, '#475569');
    botGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = botGrad;
    ctx.fillRect(-hw, hw - 2, size, depth + 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-hw + 3, hw + Math.round(depth * 0.48), size - 6, Math.ceil(depth * 0.52));
    // Seitliche Schattierungsfacette rechts
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(hw - 6, hw - 1, 6, depth + 1);

    // Hauptfläche mit metallisch-elfenbeinfarbenem 64-Bit-Verlauf
    var faceGrad = ctx.createLinearGradient(-hw, -hw, hw, hw);
    faceGrad.addColorStop(0, '#FFFFFF');
    faceGrad.addColorStop(0.45, '#F8FAFC');
    faceGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = faceGrad;
    ctx.fillRect(-hw, -hw, size, size);

    // Plastische Bevel-Rahmenkanten
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-hw, -hw, size, 3.5);
    ctx.fillRect(-hw, -hw, 3.5, size);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-hw, hw - 3.5, size, 3.5);
    ctx.fillRect(hw - 3.5, -hw, 3.5, size);

    // Dezente innere Senkung
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-hw + 4.5, -hw + 4.5, size - 9, size - 9);

    // Eck-Abfasungen (Pixel-Art-Chamfer)
    ctx.fillStyle = '#070B13';
    var notch = Math.max(2, Math.round(size * 0.05));
    ctx.fillRect(-hw, -hw, notch, notch);
    ctx.fillRect(hw - notch, -hw, notch, notch);
    ctx.fillRect(-hw, hw + depth - notch, notch, notch);
    ctx.fillRect(hw - notch, hw + depth - notch, notch, notch);

    var off = Math.round(size * 0.255);
    var coords = [];
    if (p === 1) coords = [[0, 0]];
    else if (p === 2) coords = [[-off, -off], [off, off]];
    else if (p === 3) coords = [[-off, -off], [0, 0], [off, off]];
    else if (p === 4) coords = [[-off, -off], [off, -off], [-off, off], [off, off]];
    else if (p === 5) coords = [[-off, -off], [off, -off], [0, 0], [-off, off], [off, off]];
    else coords = [[-off, -off], [off, -off], [-off, 0], [off, 0], [-off, off], [off, off]];

    var r = Math.max(4, Math.round(size * (p === 1 ? 0.14 : 0.095)));
    var pipColor = p === 1 ? '#B91C1C' : '#0F172A';
    var pipInner = p === 1 ? '#DC2626' : '#1E293B';
    var rimColor = p === 1 ? '#FCA5A5' : '#94A3B8';

    for (var i = 0; i < coords.length; i++) {
      var px = Math.round(coords[i][0]);
      var py = Math.round(coords[i][1]);
      // Unterer Lichtrand der Vertiefung
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(px + 0.5, py + 1.2, r, 0, Math.PI * 2); ctx.fill();
      // Äußerer Rand
      ctx.fillStyle = rimColor;
      ctx.beginPath(); ctx.arc(px, py - 0.5, r, 0, Math.PI * 2); ctx.fill();
      // Vertieftes Auge
      ctx.fillStyle = pipColor;
      ctx.beginPath(); ctx.arc(px, py, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pipInner;
      ctx.beginPath(); ctx.arc(px + r * 0.15, py + r * 0.15, r * 0.62, 0, Math.PI * 2); ctx.fill();
      // Specular Glanzpunkt (gold bei 6!)
      ctx.fillStyle = p === 6 ? '#FACC15' : '#E2E8F0';
      ctx.fillRect(Math.round(px - r * 0.45), Math.round(py - r * 0.45), Math.max(2, Math.round(r * 0.42)), Math.max(2, Math.round(r * 0.42)));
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

  // =========================================================================
  // 64-BIT HAMBURG NIGHT-SHIFT DIORAMA (Multi-Parallax, Wolken, Barkasse)
  // =========================================================================
  BoardRenderer.prototype._drawHamburgBackdrop = function (ctx, x, y, w, h, tick) {
    var reduced = prefersReducedMotion();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 1. Tiefer 64-Bit Nachthimmel-Verlauf + feines Pixel-Dithering
    var skyGrad = ctx.createLinearGradient(x, y, x, y + h * 0.76);
    skyGrad.addColorStop(0, '#050911');
    skyGrad.addColorStop(0.28, '#0A1426');
    skyGrad.addColorStop(0.58, '#122442');
    skyGrad.addColorStop(0.85, '#1A3458');
    skyGrad.addColorStop(1, '#223E63');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(x, y, w, h * 0.76);

    // Horizont-Glow über dem Hamburger Hafen
    var horizGrad = ctx.createRadialGradient(x + w * 0.52, y + h * 0.72, 10, x + w * 0.52, y + h * 0.72, w * 0.62);
    horizGrad.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
    horizGrad.addColorStop(0.5, 'rgba(46, 196, 182, 0.09)');
    horizGrad.addColorStop(1, 'rgba(10, 20, 38, 0)');
    ctx.fillStyle = horizGrad;
    ctx.fillRect(x, y + h * 0.25, w, h * 0.55);

    // 2. Sterne (mehrfarbig & funkelnd)
    for (var i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      var tw = reduced ? 0.8 : (0.4 + 0.6 * Math.sin(tick * 0.045 + st.phase));
      ctx.save();
      ctx.globalAlpha = tw;
      ctx.fillStyle = st.tint;
      var sxPos = Math.round(x + st.x * w);
      var syPos = Math.round(y + st.y * h);
      ctx.fillRect(sxPos, syPos, st.size, st.size);
      if (st.size >= 2.2) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(sxPos - 1, syPos + 0.5, st.size + 2, 1);
        ctx.fillRect(sxPos + 0.5, syPos - 1, 1, st.size + 2);
      }
      ctx.restore();
    }

    // 3. Mond mit weichem 64-Bit-Halo
    var moonX = Math.round(x + w * 0.84);
    var moonY = Math.round(y + h * 0.20);
    var mGrad = ctx.createRadialGradient(moonX, moonY, 5, moonX, moonY, 34);
    mGrad.addColorStop(0, 'rgba(254, 243, 199, 0.24)');
    mGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.08)');
    mGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath(); ctx.arc(moonX, moonY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath(); ctx.arc(moonX, moonY, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0F1E37';
    ctx.beginPath(); ctx.arc(moonX + 4, moonY - 2, 8.5, 0, Math.PI * 2); ctx.fill();

    // 4. Ziehende Nachtwolken
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    for (var c = 0; c < this.clouds.length; c++) {
      var cl = this.clouds[c];
      if (!reduced) {
        cl.x += cl.speed;
        if (cl.x > 1.2) cl.x = -0.25;
      }
      var cxp = Math.round(x + cl.x * w);
      var cyp = Math.round(y + cl.y * h);
      var cw = Math.round(cl.w * w);
      var ch = Math.round(cl.h * h);
      ctx.fillRect(cxp, cyp, cw, ch);
      ctx.fillRect(cxp + Math.round(cw * 0.18), cyp - Math.round(ch * 0.55), Math.round(cw * 0.62), Math.round(ch * 0.7));
    }

    // 5. Volumetrische Baustellen-Flutlichter
    var beam1 = ctx.createLinearGradient(x + w * 0.18, y + h * 0.42, x + w * 0.18, y + h * 0.80);
    beam1.addColorStop(0, 'rgba(46, 196, 182, 0.12)');
    beam1.addColorStop(1, 'rgba(46, 196, 182, 0.01)');
    ctx.fillStyle = beam1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.16, y + h * 0.44);
    ctx.lineTo(x + w * 0.01, y + h * 0.78);
    ctx.lineTo(x + w * 0.44, y + h * 0.78);
    ctx.closePath();
    ctx.fill();

    var sway = reduced ? 0 : Math.sin(tick * 0.022) * w * 0.06;
    var beam2 = ctx.createLinearGradient(x + w * 0.56, y + h * 0.22, x + w * 0.56 + sway, y + h * 0.80);
    beam2.addColorStop(0, 'rgba(250, 204, 21, 0.12)');
    beam2.addColorStop(1, 'rgba(250, 204, 21, 0.01)');
    ctx.fillStyle = beam2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.56, y + h * 0.22);
    ctx.lineTo(x + w * 0.34 + sway, y + h * 0.78);
    ctx.lineTo(x + w * 0.78 + sway, y + h * 0.78);
    ctx.closePath();
    ctx.fill();

    var groundY = Math.round(y + h * 0.74);
    var px = Math.max(1.8, w / 128);

    // 6. Fern-Parallax-Skyline (Hamburger Innenstadt & Speicherstadt-Dächer)
    ctx.fillStyle = '#0C1628';
    var farBuildings = [
      [0.00, 18, 16], [0.11, 24, 14], [0.22, 20, 15], [0.42, 26, 16],
      [0.52, 22, 13], [0.64, 28, 16], [0.85, 22, 16]
    ];
    for (var fb = 0; fb < farBuildings.length; fb++) {
      var bfx = Math.round(x + farBuildings[fb][0] * w);
      var bfh = Math.round(farBuildings[fb][1] * px);
      var bfw = Math.round(farBuildings[fb][2] * px);
      ctx.fillRect(bfx, groundY - bfh, bfw, bfh);
      // Einzelne ferne Bürofenster
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      for (var fwy = groundY - bfh + 4 * px; fwy < groundY - 4 * px; fwy += 5 * px) {
        ctx.fillRect(bfx + 3 * px, fwy, 2 * px, 1.5 * px);
        ctx.fillRect(bfx + 8 * px, fwy + 2 * px, 2 * px, 1.5 * px);
      }
      ctx.fillStyle = '#0C1628';
    }

    // 7. Hamburger Michel (64-Bit-Detail mit Uhr, Kupferhaube & Laterne)
    var mx = Math.round(x + w * 0.34);
    ctx.fillStyle = '#4A201A';
    ctx.fillRect(mx - 4 * px, groundY - 18 * px, 18 * px, 18 * px);
    ctx.fillStyle = '#5E2720';
    ctx.fillRect(mx, groundY - 40 * px, 10 * px, 40 * px);
    ctx.fillStyle = '#7C3329';
    ctx.fillRect(mx, groundY - 40 * px, 4 * px, 40 * px);
    // Kupferkuppel + Laterne
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(mx + 1 * px, groundY - 47 * px, 8 * px, 7 * px);
    ctx.fillStyle = '#2EC4B6';
    ctx.fillRect(mx + 2 * px, groundY - 51 * px, 6 * px, 5 * px);
    ctx.fillRect(mx + 4 * px, groundY - 58 * px, 2 * px, 7 * px);
    // Beleuchtete Turmuhr & Laterne
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(mx + 3 * px, groundY - 34 * px, 4 * px, 4 * px);
    ctx.fillStyle = '#090E17';
    ctx.fillRect(mx + 4.5 * px, groundY - 32.5 * px, 1 * px, 1.5 * px);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(mx + 3.5 * px, groundY - 45 * px, 3 * px, 2.5 * px);

    // 8. Köhlbrandbrücke (Pylone, Querriegel, Schrägseile & Fahrbahnlichter)
    var kx = Math.round(x + w * 0.77);
    ctx.fillStyle = '#334155';
    ctx.fillRect(kx, groundY - 46 * px, 3.2 * px, 46 * px);
    ctx.fillRect(kx + 9 * px, groundY - 46 * px, 3.2 * px, 46 * px);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(kx, groundY - 46 * px, 1.2 * px, 46 * px);
    ctx.fillRect(kx + 9 * px, groundY - 46 * px, 1.2 * px, 46 * px);
    ctx.fillRect(kx - 1 * px, groundY - 32 * px, 14 * px, 3 * px);
    ctx.fillRect(kx - 1 * px, groundY - 16 * px, 14 * px, 2.5 * px);
    // Schrägseile
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var cb = 1; cb <= 5; cb++) {
      ctx.moveTo(kx + 1.5 * px, groundY - 43 * px);
      ctx.lineTo(kx - cb * 5.2 * px, groundY - 8 * px);
      ctx.moveTo(kx + 10.5 * px, groundY - 43 * px);
      ctx.lineTo(kx + (10 + cb * 4.6) * px, groundY - 8 * px);
    }
    ctx.stroke();
    // Fahrbahndeck + Lichtpunkte
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(kx - 28 * px, groundY - 9 * px, 64 * px, 3 * px);
    for (var bl = -24; bl <= 32; bl += 7) {
      ctx.fillStyle = (bl % 14 === 0) ? '#FEF08A' : '#38BDF8';
      ctx.fillRect(kx + bl * px, groundY - 8.5 * px, 2 * px, 1.2 * px);
    }

    // 9. Elbphilharmonie (64-Bit-Fassade: Kaispeicher A, goldene Plaza, schimmernde Glaswelle)
    var ex = Math.round(x + w * 0.05);
    var ew = Math.round(w * 0.27);
    // Backstein-Sockel mit Schattierung
    var brickGrad = ctx.createLinearGradient(ex, groundY - 15 * px, ex + ew, groundY - 15 * px);
    brickGrad.addColorStop(0, '#8C382D');
    brickGrad.addColorStop(0.55, '#6B2921');
    brickGrad.addColorStop(1, '#4B1D17');
    ctx.fillStyle = brickGrad;
    ctx.fillRect(ex, groundY - 15 * px, ew, 15 * px);
    // Glas-Aufbau mit geschwungener Dachwelle
    var glassGrad = ctx.createLinearGradient(ex, groundY - 32 * px, ex, groundY - 16 * px);
    glassGrad.addColorStop(0, '#38BDF8');
    glassGrad.addColorStop(0.5, '#1D4ED8');
    glassGrad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(ex + px, groundY - 16 * px);
    ctx.lineTo(ex + px, groundY - 29 * px);
    for (var seg = 0; seg <= 10; seg++) {
      var sFrac = seg / 10;
      var waveY = Math.sin(sFrac * Math.PI * 2.3 + 0.6) * 3.4 * px + (sFrac > 0.7 ? -3.5 * px : 0);
      ctx.lineTo(ex + px + sFrac * (ew - 2 * px), groundY - 29 * px + waveY);
    }
    ctx.lineTo(ex + ew - px, groundY - 16 * px);
    ctx.closePath();
    ctx.fill();
    // Helle Dachkante
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var seg2 = 0; seg2 <= 10; seg2++) {
      var sF2 = seg2 / 10;
      var wY2 = Math.sin(sF2 * Math.PI * 2.3 + 0.6) * 3.4 * px + (sF2 > 0.7 ? -3.5 * px : 0);
      if (seg2 === 0) ctx.moveTo(ex + px, groundY - 29 * px + wY2);
      else ctx.lineTo(ex + px + sF2 * (ew - 2 * px), groundY - 29 * px + wY2);
    }
    ctx.stroke();
    // Goldene Plaza
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(ex + px, groundY - 16.5 * px, ew - 2 * px, 2 * px);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(ex + 3 * px, groundY - 16.5 * px, ew - 6 * px, 1);
    // Funkelnde Fenster in Glas & Backstein
    for (var fx = ex + 3 * px; fx < ex + ew - 4 * px; fx += 4.5 * px) {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(fx, groundY - 25 * px, 2 * px, 2.5 * px);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(fx + 1.5 * px, groundY - 20.5 * px, 2 * px, 2 * px);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(fx, groundY - 11 * px, 2 * px, 2.5 * px);
      ctx.fillRect(fx, groundY - 6 * px, 2 * px, 2.5 * px);
    }

    // 10. 64-Bit Turmdrehkran mit Fachwerkmast, Kabine, Laufkatze & Flugwarnlicht
    var crx = Math.round(x + w * 0.58);
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(crx, groundY - 52 * px, 4.5 * px, 52 * px);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(crx, groundY - 52 * px, 1.5 * px, 52 * px);
    // Fachwerk-Diagonalen im Mast
    ctx.fillStyle = '#713F12';
    for (var ty = groundY - 48 * px; ty < groundY; ty += 5.5 * px) {
      ctx.fillRect(crx + 0.8 * px, ty, 3 * px, 1.8 * px);
    }
    // Kranführer-Kabine (mit warmem Licht)
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(crx - 4 * px, groundY - 48 * px, 5 * px, 6 * px);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(crx - 3 * px, groundY - 47 * px, 3 * px, 3 * px);
    // Ausleger & Kontergewicht
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(crx - 24 * px, groundY - 52 * px, 44 * px, 3.2 * px);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(crx - 24 * px, groundY - 52 * px, 44 * px, 1);
    ctx.fillStyle = '#334155';
    ctx.fillRect(crx + 11 * px, groundY - 50 * px, 9 * px, 5.5 * px);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(crx + 12 * px, groundY - 49 * px, 7 * px, 1.5 * px);
    // Kranspitze + Abspannseile
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(crx + 2 * px, groundY - 58 * px);
    ctx.lineTo(crx - 22 * px, groundY - 52 * px);
    ctx.moveTo(crx + 2 * px, groundY - 58 * px);
    ctx.lineTo(crx + 18 * px, groundY - 52 * px);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(crx + 1 * px, groundY - 58 * px, 2.5 * px, 6 * px);
    // Blinkendes rotes Flugwarnlicht
    if (reduced || (tick % 44 < 26)) {
      var warnGrad = ctx.createRadialGradient(crx + 2 * px, groundY - 59 * px, 1, crx + 2 * px, groundY - 59 * px, 9 * px);
      warnGrad.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
      warnGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = warnGrad;
      ctx.beginPath(); ctx.arc(crx + 2 * px, groundY - 59 * px, 9 * px, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(crx + 1 * px, groundY - 60 * px, 2.5 * px, 2.5 * px);
    }
    // Laufkatze + Stahlbeton-Fertigteil am Haken
    var trolleyOffset = Math.round((-15 + (reduced ? 0 : Math.sin(tick * 0.028) * 7)) * px);
    var hookX = crx + trolleyOffset;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hookX, groundY - 49 * px, 1.5, 17 * px);
    ctx.fillStyle = '#E05252';
    ctx.fillRect(hookX - 6 * px, groundY - 32 * px, 13 * px, 4.5 * px);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(hookX - 5 * px, groundY - 31 * px, 11 * px, 1.8 * px);

    // 11. Kaimauer, Elbwasser mit Tiefenverlauf & kleine Hamburger Hafenbarkasse!
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, groundY, w, 4 * px);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(x, groundY, w, 1.5);
    var waterGrad = ctx.createLinearGradient(x, groundY + 4 * px, x, y + h);
    waterGrad.addColorStop(0, '#0C1C36');
    waterGrad.addColorStop(0.5, '#091529');
    waterGrad.addColorStop(1, '#050C18');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(x, groundY + 4 * px, w, h - (groundY - y) - 4 * px);

    // Animierter Hafenschlepper / Elb-Barkasse auf dem Wasser
    var boatFrac = reduced ? 0.28 : (((tick * 0.00055) + 0.15) % 1.24) - 0.12;
    var bx = Math.round(x + boatFrac * w);
    var by = Math.round(groundY + 7 * px);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(bx, by, 14 * px, 3.5 * px);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(bx + 1 * px, by + 2.2 * px, 12 * px, 1.4 * px);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(bx + 3 * px, by - 3 * px, 7 * px, 3 * px);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(bx + 4 * px, by - 2 * px, 2 * px, 1.5 * px);
    ctx.fillRect(bx + 7 * px, by - 2 * px, 2 * px, 1.5 * px);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(bx + 12 * px, by - 1 * px, 1.8 * px, 1.5 * px); // Steuerbord-Licht
    // Heckwelle
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillRect(bx - 8 * px, by + 3 * px, 8 * px, 1.2);

    // Schimmernde Lichtreflexe auf der Elbe
    for (var row = 0; row < 6; row++) {
      var wyPos = groundY + (6 + row * 3.8) * px;
      if (wyPos > y + h) break;
      for (var wx = 0; wx < 11; wx++) {
        var rx = x + ((wx * 41 + row * 19 + Math.floor((reduced ? 0 : tick) * 0.55)) % Math.max(40, Math.floor(w - 18)));
        ctx.fillStyle = wx % 3 === 0 ? 'rgba(250, 204, 21, 0.32)' : 'rgba(56, 189, 248, 0.24)';
        ctx.fillRect(rx, wyPos, (5 + (wx % 3) * 2) * px, 1.6);
      }
    }

    // 12. Feiner Hamburger Nieselregen & Schweißfunken
    if (!reduced) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.13)';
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
        ctx.fillRect(Math.round(x + k.x * w), Math.round(y + k.y * h), 2.5, 2.5);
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
    // 64-Bit-Bevel Glanzlinie oben
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fillRect(rx + 1, ry + 1, rw - 2, 2);
    ctx.strokeStyle = hovered ? '#FACC15' : border;
    ctx.lineWidth = hovered ? 2 : 1.5;
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    ctx.fillStyle = fg;
    ctx.font = opts.font || ('bold ' + Math.max(10, Math.round(rh * 0.45)) + 'px Consolas, monospace');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rx + rw / 2, ry + rh / 2 + 0.5, rw - 10);
    ctx.restore();
    return this._toBackingRect({ x: rx, y: ry, w: rw, h: rh });
  };

  BoardRenderer.prototype._renderSkylineCockpit = function (ctx, x, y, w, h, tick, state, sprites) {
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var curTile = cur ? this.tiles[cur.pos] : null;
    var pc = cur && PLAYER_COLORS[cur.colorIdx] ? PLAYER_COLORS[cur.colorIdx] : { id: 'teal', hex: '#2EC4B6' };
    var charMeta = getPlayerCharMeta(cur);

    // 1. Kompakte Live-Zugleiste oben + 64-Bit-Charakter-Portrait + Toggle-Button
    var topH = Math.max(32, Math.round(h * 0.095));
    var topY = y + 8;
    var topX = x + 8;
    var topW = w - 16;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.90)';
    ctx.fillRect(topX, topY, topW, topH);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(topX + 1, topY + 1, topW - 2, 2);
    ctx.strokeStyle = '#2D405E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(topX + 0.5, topY + 0.5, topW - 1, topH - 1);
    ctx.fillStyle = pc.hex;
    ctx.fillRect(topX + 3, topY + 3, 4, topH - 6);

    var curSprite = getPlayerSprite(cur, 'idle', false, false);
    if (cur && curSprite) {
      var sh = topH - 4;
      var sw = Math.round(sh * (32 / 44));
      ctx.drawImage(curSprite, topX + 11, topY + 2, sw, sh);
    }

    var toggleW = Math.min(116, Math.round(w * 0.28));
    var toggleH = topH - 8;
    var toggleX = topX + topW - toggleW - 4;
    var toggleY = topY + 4;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(10, Math.round(w * 0.029)) + 'px Consolas, monospace';
    var nameLine = cur ? ('AM ZUG: ' + cur.name + (charMeta ? ' (' + charMeta.name + ')' : '')) : 'BETONOPOLY · HAMBURG 64-BIT';
    ctx.fillText(nameLine, topX + 38, topY + Math.round(topH * 0.43), toggleX - (topX + 44));
    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
    var tileLine = curTile ? ('Feld: ' + curTile.name) : 'EC2 + NA(D)';
    ctx.fillText(tileLine, topX + 38, topY + Math.round(topH * 0.82), toggleX - (topX + 44));
    ctx.restore();

    this.centerHitRects.toggle = this._drawPillBtn(ctx, toggleX, toggleY, toggleW, toggleH, '🎥 Zoom-Cam', {
      bg: '#102136',
      border: '#2EC4B6',
      fg: '#E2E8F0',
      hovered: this.hoveredCenter === 'toggle',
      font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
    });

    // 2. Schwebender 64-Bit-Würfel im oberen Nachthimmel
    if (state && state.phase === 'ready' && cur && !cur.isAI) {
      var reduced = prefersReducedMotion();
      var dieSize = Math.round(Math.min(w, h) * 0.135);
      var dieCx = Math.round(x + w * 0.5);
      var bob = reduced ? 0 : Math.round(Math.sin(tick * 0.07) * 2.5);
      var dieCy = Math.round(y + h * 0.25 + bob);
      var isHoverAction = this.hoveredCenter === 'action';

      ctx.fillStyle = isHoverAction ? 'rgba(250, 204, 21, 0.22)' : 'rgba(250, 204, 21, 0.10)';
      ctx.beginPath();
      ctx.ellipse(dieCx, Math.round(y + h * 0.25 + dieSize * 0.72), Math.round(dieSize * 0.65), Math.round(dieSize * 0.15), 0, 0, Math.PI * 2);
      ctx.fill();

      var previewPip = isHoverAction ? ((Math.floor(tick / 12) % 6) + 1) : (state.lastRoll || 5);
      var tilt = reduced ? 0 : Math.sin(tick * 0.045) * 0.06;
      this._drawPixelDie64(ctx, dieCx, dieCy, dieSize, previewPip, {
        angle: tilt,
        glow: isHoverAction,
        scaleX: isHoverAction ? 1.07 : 1,
        scaleY: isHoverAction ? 1.07 : 1
      });

      var ctaW = Math.min(Math.round(w * 0.58), 238);
      var ctaH = Math.max(22, Math.round(h * 0.064));
      var ctaX = Math.round(dieCx - ctaW / 2);
      var ctaY = Math.round(y + h * 0.375);
      this._drawPillBtn(ctx, ctaX, ctaY, ctaW, ctaH, '🎲 WÜRFELN · KLICK / [LEERTASTE]', {
        bg: '#1D4D49',
        hoverBg: '#276660',
        border: '#2EC4B6',
        fg: '#F8FAFC',
        hovered: isHoverAction,
        font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
      });

      this.centerHitRects.action = this._toBackingRect({
        x: Math.min(ctaX, dieCx - dieSize),
        y: dieCy - dieSize,
        w: Math.max(ctaW, dieSize * 2),
        h: (ctaY + ctaH) - (dieCy - dieSize)
      });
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
    ctx.strokeStyle = '#2D405E';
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

    ctx.fillStyle = 'rgba(7, 11, 19, 0.64)';
    ctx.fillRect(x, y, w, h);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var pc = cur && PLAYER_COLORS[cur.colorIdx] ? PLAYER_COLORS[cur.colorIdx] : { hex: '#2EC4B6' };
    var now = Date.now();
    var da = state.diceAnim || { active: false, startTime: now - 1000, durationMs: 800, finalValue: state.lastRoll || 1, landedAt: now - 100 };

    ctx.save();
    var spotGrad = ctx.createLinearGradient(x + w * 0.5, y + 36, x + w * 0.5, y + h * 0.66);
    spotGrad.addColorStop(0, 'rgba(250, 204, 21, 0.16)');
    spotGrad.addColorStop(1, 'rgba(250, 204, 21, 0.02)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 36);
    ctx.lineTo(x + w * 0.20, y + h * 0.66);
    ctx.lineTo(x + w * 0.80, y + h * 0.66);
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
    ctx.fillText('🎲 64-BIT WÜRFEL-ARENA', x + 22, y + 27);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace';
    if (cur) ctx.fillText(cur.name + ' · Rd. ' + state.round + '/' + state.maxRounds, x + w - 16, y + 27, w * 0.45);

    var dieSize = Math.max(64, Math.round(Math.min(w, h) * 0.24));
    var floorY = Math.round(y + h * 0.47);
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
          this._spawnDiceSparks(centerX - w * 0.03, floorY + Math.round(dieSize * 0.48), '#FACC15');
          if (root.SOUND_FX && root.SOUND_FX.playDiceBounce) root.SOUND_FX.playDiceBounce();
        }
        var u2 = (t - 0.44) / 0.30;
        hopPx = Math.sin(u2 * Math.PI) * (h * 0.11);
        driftX = w * 0.04 * Math.sin(u2 * Math.PI);
      } else {
        if (this.lastBounceStage < 2) {
          this.lastBounceStage = 2;
          this._spawnDiceSparks(centerX, floorY + Math.round(dieSize * 0.48), '#2EC4B6');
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
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.ellipse(Math.round(centerX + driftX), Math.round(floorY + dieSize * 0.62), Math.round(dieSize * 0.60 * shadowScale), Math.round(dieSize * 0.15 * shadowScale), 0, 0, Math.PI * 2);
    ctx.fill();

    this._drawPixelDie64(ctx, Math.round(centerX + driftX), Math.round(floorY - hopPx), dieSize, shownPip, {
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
        ctx.fillText('Starte 🎥 64-BIT BAU-CAM …', x + w / 2, barY - 5);
        if (!cur.isAI) {
          this.centerHitRects.action = this._toBackingRect({ x: cardX, y: cardY, w: cardW, h: cardH });
          this.centerActionKind = 'move';
        }
      }
    }
  };

  BoardRenderer.prototype._renderZoomFollowCam = function (ctx, x, y, w, h, tick, state, pawnX, pawnY, logicalSize) {
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    var dpr = this.renderScale;
    var zoom = 2.35;
    var srcW = w / zoom;
    var srcH = h / zoom;

    if (this.camX === null || Math.abs(pawnX - this.camX) > logicalSize * 0.45 || Math.abs(pawnY - this.camY) > logicalSize * 0.45) {
      this.camX = pawnX;
      this.camY = pawnY;
    } else {
      this.camX += (pawnX - this.camX) * 0.22;
      this.camY += (pawnY - this.camY) * 0.22;
    }

    var srcX = Math.max(0, Math.min(logicalSize - srcW, this.camX - srcW / 2));
    var srcY = Math.max(0, Math.min(logicalSize - srcH, this.camY - srcH / 2));

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Direkt aus dem 2x-HD-Board-Buffer schneiden -> gestochen scharfer 64-Bit-Zoom!
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.boardBuffer,
      srcX * dpr, srcY * dpr, srcW * dpr, srcH * dpr,
      x, y, w, h
    );

    ctx.fillStyle = 'rgba(7, 11, 19, 0.26)';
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

    var badgeW = Math.min(Math.round(w * 0.62), 258);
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
  // 64-BIT FEUERWERK & SIEGEREHRUNG IN DER BRETTMITTE (MIT GEWÄHLTEN FIGUREN!)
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
    var count = big ? 34 : 22;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      var spd = (big ? 1.8 : 1.2) + Math.random() * (big ? 2.5 : 1.8);
      this.fwSparks.push({
        x: bx, y: by,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: 1.0,
        decay: 0.014 + Math.random() * 0.011,
        size: (i % 3 === 0) ? 3.5 : 2.5,
        color: pal[i % pal.length],
        twinkle: i * 1.3
      });
    }
    if (big) {
      for (var j = 0; j < 12; j++) {
        var ang2 = (Math.PI * 2 * j) / 12;
        this.fwSparks.push({
          x: bx, y: by,
          vx: Math.cos(ang2) * 0.9, vy: Math.sin(ang2) * 0.9,
          life: 0.95, decay: 0.022, size: 2.5, color: '#FFFFFF', twinkle: j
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
      tx: tx, ty: ty,
      vx: 0,
      vy: -(Math.max(4.5, h * 0.0145) + Math.random() * 1.4),
      palIdx: palIdx !== undefined ? palIdx : Math.floor(Math.random() * FW_PALETTES.length),
      playAudio: !!playAudio,
      trail: []
    });
  };

  BoardRenderer.prototype._updateAndDrawFireworks = function (ctx, x, y, w, h, tick, reduced) {
    if (reduced) {
      var spots = [
        [0.20, 0.21, '#FACC15'], [0.78, 0.19, '#2EC4B6'],
        [0.48, 0.17, '#FDE047'], [0.32, 0.28, '#38BDF8'], [0.68, 0.27, '#FB7185']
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

    for (var i = this.fwRockets.length - 1; i >= 0; i--) {
      var rk = this.fwRockets[i];
      rk.trail.push({ x: rk.x, y: rk.y });
      if (rk.trail.length > 8) rk.trail.shift();
      rk.x += (rk.tx - rk.x) * 0.08;
      rk.y += rk.vy;
      rk.vy *= 0.985;

      for (var tr = 0; tr < rk.trail.length; tr++) {
        var alpha = (tr + 1) / (rk.trail.length + 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + (alpha * 0.78).toFixed(2) + ')';
        ctx.fillRect(Math.round(rk.trail[tr].x), Math.round(rk.trail[tr].y), 2, 3);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(rk.x) - 1, Math.round(rk.y) - 1, 3, 4);

      if (rk.y <= rk.ty || rk.vy > -1.2) {
        this._spawnFireworkBurst(rk.x, rk.y, rk.palIdx, false, rk.playAudio);
        this.fwRockets.splice(i, 1);
      }
    }

    for (var s = this.fwSparks.length - 1; s >= 0; s--) {
      var sp = this.fwSparks[s];
      sp.x += sp.vx; sp.y += sp.vy;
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
    var info = state && state.winnerInfo ? state.winnerInfo : null;
    var cer = state && state.ceremony ? state.ceremony : null;
    if (!info || !cer) {
      this._renderSkylineCockpit(ctx, x, y, w, h, tick, state, sprites);
      return;
    }

    var reduced = prefersReducedMotion();
    var now = Date.now();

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

    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Festliche 64-Bit-Flutlicht-Kegel
    var beamSway = reduced ? 0 : Math.sin(tick * 0.035) * w * 0.07;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.11)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.14, y + h * 0.75);
    ctx.lineTo(x + w * 0.34 + beamSway, y + h * 0.06);
    ctx.lineTo(x + w * 0.56 + beamSway, y + h * 0.06);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(46, 196, 182, 0.09)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.86, y + h * 0.75);
    ctx.lineTo(x + w * 0.44 - beamSway, y + h * 0.06);
    ctx.lineTo(x + w * 0.66 - beamSway, y + h * 0.06);
    ctx.closePath();
    ctx.fill();

    if (!reduced) {
      var intervalMs = isFinale ? 780 : 580;
      if (now - this.lastFwLaunch > intervalMs) {
        this.lastFwLaunch = now;
        this._launchFireworkRocket(x, y, w, h, Math.floor(Math.random() * FW_PALETTES.length), undefined, undefined, !isFinale);
      }
    }
    this._updateAndDrawFireworks(ctx, x, y, w, h, tick, reduced);

    // Kopfzeile
    var topH = Math.max(32, Math.round(h * 0.098));
    var topX = x + 8, topY = y + 8, topW = w - 16;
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

    // Bühne & 2.5D-Siegertreppchen
    var stageY = Math.round(y + h * 0.745);
    var apronH = Math.max(12, Math.round(h * 0.04));
    ctx.fillStyle = '#0F1829';
    ctx.fillRect(x, stageY, w, y + h - stageY);
    var apronGrad = ctx.createLinearGradient(x, stageY, x, stageY + apronH);
    apronGrad.addColorStop(0, '#253652');
    apronGrad.addColorStop(1, '#141E33');
    ctx.fillStyle = apronGrad;
    ctx.fillRect(x + 8, stageY, w - 16, apronH);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x + 8, stageY, w - 16, 2);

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
        player: rankings[0].player, rank: 1,
        cx: Math.round(x + w * 0.50), stepW: Math.round(w * 0.30), stepH: Math.round(h * 0.17),
        trim: helmetWinner ? '#FACC15' : '#2EC4B6', rankText: helmetWinner ? '1' : '★', isPodium: true
      });
    } else if (isCoop) {
      var coopCount = Math.min(4, rankings.length);
      var coopStepW = Math.round(w * 0.76);
      var coopStepH = Math.round(h * 0.155);
      var coopLeft = Math.round(x + (w - coopStepW) / 2);
      for (var ci = 0; ci < coopCount; ci++) {
        var frac = coopCount === 1 ? 0.5 : (ci + 0.5) / coopCount;
        slots.push({
          player: rankings[ci].player, rank: ci + 1,
          cx: Math.round(coopLeft + coopStepW * frac),
          stepW: Math.round(coopStepW / coopCount), stepH: coopStepH,
          trim: (info.coopSummary && info.coopSummary.won) ? '#FACC15' : '#2EC4B6',
          rankText: '🤝', isPodium: true,
          sharedCoopBox: { x: coopLeft, w: coopStepW, h: coopStepH }
        });
      }
    } else {
      var stepW1 = Math.round(w * 0.23);
      var stepW2 = Math.round(w * 0.21);
      if (rankings[1]) {
        slots.push({
          player: rankings[1].player, rank: 2,
          cx: Math.round(x + w * 0.26), stepW: stepW2, stepH: Math.round(h * 0.135),
          trim: '#CBD5E1', rankText: '2', isPodium: true
        });
      }
      if (rankings[0]) {
        slots.push({
          player: rankings[0].player, rank: 1,
          cx: Math.round(x + w * 0.50), stepW: stepW1, stepH: Math.round(h * 0.195),
          trim: '#FACC15', rankText: '1', isPodium: true
        });
      }
      if (rankings[2]) {
        slots.push({
          player: rankings[2].player, rank: 3,
          cx: Math.round(x + w * 0.74), stepW: stepW2, stepH: Math.round(h * 0.095),
          trim: '#D97706', rankText: '3', isPodium: true
        });
      }
      if (rankings[3] && vestWinner && rankings[3].player.id === vestWinner.id) {
        slots.push({
          player: rankings[3].player, rank: 4,
          cx: Math.round(x + w * 0.90), stepW: Math.round(w * 0.14), stepH: 0,
          trim: '#F59E0B', rankText: '4', isPodium: false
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

    var riseU = Math.min(1, elapsed / 1050);
    var riseEase = 1 - Math.pow(1 - riseU, 3);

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
      for (var ps = 0; ps < slots.length; ps++) {
        var sl = slots[ps];
        if (!sl.isPodium || sl.stepH <= 0) continue;
        var shCur = Math.round(sl.stepH * riseEase);
        var sx0 = Math.round(sl.cx - sl.stepW / 2);
        var sy0 = stageY - shCur;
        var pGrad = ctx.createLinearGradient(sx0, sy0, sx0 + sl.stepW, sy0);
        pGrad.addColorStop(0, sl.rank === 1 ? '#263A5C' : '#1E2D47');
        pGrad.addColorStop(0.75, sl.rank === 1 ? '#1B2B45' : '#152136');
        pGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = pGrad;
        ctx.fillRect(sx0, sy0, sl.stepW, shCur);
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
          ctx.fillStyle = '#F8FAFC';
          ctx.font = 'bold ' + Math.max(8, Math.round(w * 0.022)) + 'px "Segoe UI", sans-serif';
          ctx.fillText(sl.player.name, sl.cx, sy0 + shCur - 6, sl.stepW - 8);
        }
      }
    }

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

    // 5. Gewählte 64-Bit-Spielfiguren auf dem Siegertreppchen!
    var charH = Math.max(38, Math.min(72, Math.round(h * 0.155)));
    var charW = Math.round(charH * (32 / 44));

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

      if (wearsHelmet || wearsVest) {
        var gRad = ctx.createRadialGradient(fsl.cx, Math.round(feetY - charH * 0.5 - hopY), 4, fsl.cx, Math.round(feetY - charH * 0.5 - hopY), Math.round(charW * 0.9));
        gRad.addColorStop(0, 'rgba(250, 204, 21, 0.26)');
        gRad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gRad;
        ctx.beginPath();
        ctx.arc(fsl.cx, Math.round(feetY - charH * 0.5 - hopY), Math.round(charW * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }

      // Teamfarben-Sockelring auf dem Podest
      ctx.fillStyle = fpc.dark;
      ctx.beginPath();
      ctx.ellipse(fsl.cx, feetY, Math.round(charW * 0.46), 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fpc.hex;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      var wImg = getPlayerSprite(fpl, isCheering ? 'cheer' : 'idle', wearsHelmet, wearsVest);
      if (wImg) {
        ctx.drawImage(wImg, Math.round(fsl.cx - charW / 2), Math.round(feetY - charH - hopY), charW, charH);
      }

      // Schwebende 64-Bit-Trophäen über dem Kopf nach Verleihung
      if ((wearsHelmet || wearsVest) && sprites) {
        var iconFloat = reduced ? 0 : Math.round(Math.sin(tick * 0.12 + fi) * 2);
        var miniW = Math.max(15, Math.round(charW * 0.44));
        var miniH = Math.round(miniW * (28 / 32));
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

    // 6. 64-Bit TUHH-Prüfstatiker & persönliche Übergabe von Bauhelm & Warnweste
    if (sprites && sprites.inspector) {
      var inspH = Math.round(charH * 1.03);
      var inspW = Math.round(inspH * (32 / 44));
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
      var carrying = null;
      var flyingTrophy = null;

      if (elapsed < 1050) {
        inspX = wingLeftX - inspW * 0.8;
      } else if (elapsed < 2250) {
        var uWalk1 = (elapsed - 1050) / 1200;
        var eWalk1 = uWalk1 < 0.5 ? 2 * uWalk1 * uWalk1 : 1 - Math.pow(-2 * uWalk1 + 2, 2) / 2;
        inspX = wingLeftX + (helmetStandX - wingLeftX) * eWalk1;
        inspFacingLeft = helmetStandX < wingLeftX;
        inspWalking = true;
        carrying = helmetWinner ? 'helmet' : null;
      } else if (elapsed < 3100) {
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
        inspX = helmetStandX;
        inspFacingLeft = helmetSlot ? (helmetSlot.cx < inspX) : false;
      } else if (elapsed < 5200) {
        var uWalk2 = (elapsed - 3900) / 1300;
        var eWalk2 = uWalk2 < 0.5 ? 2 * uWalk2 * uWalk2 : 1 - Math.pow(-2 * uWalk2 + 2, 2) / 2;
        inspX = helmetStandX + (vestStandX - helmetStandX) * eWalk2;
        inspFacingLeft = vestStandX < helmetStandX;
        inspWalking = Math.abs(vestStandX - helmetStandX) > 6;
        carrying = vestWinner ? 'vest' : null;
      } else if (elapsed < 6100) {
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

        if (carrying === 'helmet' && sprites.helmet) {
          var chW = Math.round(charW * 0.68);
          var chH = Math.round(chW * (28 / 32));
          var handX = inspX + (inspFacingLeft ? -inspW * 0.45 : inspW * 0.45);
          ctx.drawImage(sprites.helmet, Math.round(handX - chW / 2), Math.round(inspFeetY - inspH * 0.68), chW, chH);
        } else if (carrying === 'vest' && sprites.vest) {
          var cvW = Math.round(charW * 0.66);
          var handVX = inspX + (inspFacingLeft ? -inspW * 0.45 : inspW * 0.45);
          ctx.drawImage(sprites.vest, Math.round(handVX - cvW / 2), Math.round(inspFeetY - inspH * 0.66), cvW, cvW);
        }

        if (flyingTrophy && flyingTrophy.sprite) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.30)';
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
              life: 0.75, decay: 0.04, size: 2.5, color: '#FEF08A', twinkle: tick
            });
          }
        }
      }
    }

    // 7. Moderations-Ticker & Aktionsbutton unten
    var footY = Math.round(stageY + apronH + 4);
    var footH = (y + h - 8) - footY;
    var footX = x + 8, footW = w - 16;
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

  // =========================================================================
  // HAUPT-RENDER-PASS (2x SUPERSAMPLED 64-BIT BRETT + GEWÄHLTE CHARAKTERE)
  // =========================================================================
  BoardRenderer.prototype.render = function (state, tick) {
    if (this.destroyed) return;
    var PLAYER_COLORS = getSpriteMod().PLAYER_COLORS || [];
    var sprites = getSpriteMod().getSprites ? getSpriteMod().getSprites() : null;
    var ctx = this.ctx;
    var dpr = this.renderScale;
    var backingSize = this.canvas.width;
    var size = backingSize / dpr;

    if (this.boardBuffer.width !== backingSize || this.boardBuffer.height !== backingSize) {
      this.boardBuffer.width = backingSize;
      this.boardBuffer.height = backingSize;
    }

    var bctx = this.bufferCtx;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.imageSmoothingEnabled = false;

    var cell = Math.floor(size / 7);
    var pad = Math.floor((size - cell * 7) / 2);
    var now = Date.now();
    var reduced = prefersReducedMotion();

    bctx.fillStyle = '#070B13';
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

    // 2.5D 64-Bit-Randfelder zeichnen
    for (var i = 0; i < this.tiles.length; i++) {
      var t = this.tiles[i];
      var tx = pad + t.col * cell;
      var ty = pad + t.row * cell;
      var tw = cell;
      var th = cell;
      this.tileRects.push({ idx: t.idx, x: tx * dpr, y: ty * dpr, w: tw * dpr, h: th * dpr });

      var siteState = state && state.sites ? state.sites[t.idx] : null;
      var owner = siteState && siteState.ownerId !== null && state.players ? state.players[siteState.ownerId] : null;
      var dist = t.district ? this.districts[t.district] : null;
      var isActiveTile = activePlayer && activePlayer.pos === t.idx;
      var isTargetTile = t.idx === targetIdx;
      var isHover = this.hoveredIdx === t.idx;

      // 2.5D-Kachel-Hintergrund mit subtiler Schattierung & Bevel
      var tileGrad = bctx.createLinearGradient(tx, ty, tx, ty + th);
      if (isHover) {
        tileGrad.addColorStop(0, '#243654');
        tileGrad.addColorStop(1, '#162338');
      } else {
        tileGrad.addColorStop(0, '#18243A');
        tileGrad.addColorStop(1, '#0F1829');
      }
      bctx.fillStyle = tileGrad;
      bctx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);

      // Subtiles 64-Bit-Innen-Bevel
      bctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      bctx.fillRect(tx + 2, ty + 2, tw - 4, 2);
      bctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      bctx.fillRect(tx + 2, ty + th - 3, tw - 4, 2);

      if (isTargetTile) {
        var pulse = reduced ? 0.75 : (0.55 + 0.45 * Math.sin(tick * 0.16));
        bctx.fillStyle = 'rgba(46, 196, 182, ' + (0.18 * pulse).toFixed(2) + ')';
        bctx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
      }

      bctx.strokeStyle = isTargetTile ? '#2EC4B6' : (isActiveTile ? '#FACC15' : (isHover ? '#7DD3FC' : '#2A3C58'));
      bctx.lineWidth = (isActiveTile || isTargetTile) ? 2.2 : 1.1;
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
      bctx.fillStyle = 'rgba(255,255,255,0.22)';
      bctx.fillRect(tx + 2, ty + 2, tw - 4, 1.5);
      bctx.fillStyle = 'rgba(0,0,0,0.28)';
      bctx.fillRect(tx + 2, ty + headerH - 2, tw - 4, 2);

      // Besitzer-Streifen unten (in Teamfarbe + helle Kante)
      if (owner && PLAYER_COLORS[owner.colorIdx]) {
        var opc = PLAYER_COLORS[owner.colorIdx];
        bctx.fillStyle = opc.hex;
        bctx.fillRect(tx + 2, ty + th - 6.5, tw - 4, 4.5);
        bctx.fillStyle = opc.light;
        bctx.fillRect(tx + 2, ty + th - 6.5, tw - 4, 1);
      }

      // Feldname
      bctx.textAlign = 'center';
      bctx.fillStyle = '#070B13';
      bctx.font = 'bold ' + Math.max(8, Math.round(tw * 0.12)) + 'px Consolas, monospace';
      var topText = t.short || t.name;
      if (t.type === 'site' && siteState && siteState.level === 3) {
        topText = '★ ' + topText;
      }
      bctx.fillText(topText, tx + tw / 2, ty + headerH - Math.max(3, Math.round(headerH * 0.22)), tw - 6);

      if (t.type === 'site' && sprites) {
        if (t.district) {
          var bCode = 'B' + t.district.slice(1);
          bctx.fillStyle = 'rgba(9, 14, 23, 0.82)';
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
          var sw = Math.min(tw - 14, Math.round(tw * 0.62));
          var sh = Math.round(sw * (28 / 32));
          bctx.drawImage(sp, Math.round(tx + (tw - sw) / 2), Math.round(ty + headerH + 4), sw, sh);
        } else {
          // Baugrund-Schalungsrahmen für freie Baustelle
          bctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
          bctx.setLineDash([3, 3]);
          bctx.strokeRect(tx + Math.round(tw * 0.22), ty + headerH + 7, Math.round(tw * 0.56), Math.round(th * 0.34));
          bctx.setLineDash([]);
        }
        bctx.fillStyle = owner ? '#F8FAFC' : '#94A3B8';
        bctx.font = 'bold ' + Math.max(8, Math.round(tw * 0.12)) + 'px Consolas, monospace';
        var subLabel = owner ? ('St.' + siteState.level + ' · ' + formatEuroShort(t.rent[siteState.level - 1])) : formatEuroShort(t.buy);
        bctx.fillText(subLabel, tx + tw / 2, ty + th - 9.5, tw - 6);
      } else {
        var specIcon = sprites && sprites.specials ? sprites.specials[t.type] : null;
        if (specIcon) {
          var iw = Math.min(Math.round(tw * 0.52), 44);
          var ih = Math.round(iw * (24 / 28));
          bctx.drawImage(specIcon, Math.round(tx + (tw - iw) / 2), Math.round(ty + headerH + Math.max(3, (th - headerH - ih) * 0.22)), iw, ih);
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
        bctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
        bctx.fillRect(tx + Math.round(tw / 2) - 3, ty + Math.round(th / 2) - 3, 6, 6);
      }
      if (isTargetTile) {
        bctx.fillStyle = '#2EC4B6';
        bctx.fillRect(tx + 3, ty + headerH + 3, 6, 3);
        bctx.fillRect(tx + tw - 9, ty + headerH + 3, 6, 3);
      }
    }

    // 64-Bit Spieler-Figuren (gewählte 32x44 Charaktere mit Teamfarben-Sockel & #1–#4 Badge!)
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
        var pawnH = countOnTile === 1
          ? Math.max(26, Math.min(46, Math.round(cell * 0.48)))
          : (countOnTile === 2
            ? Math.max(23, Math.min(38, Math.round(cell * 0.40)))
            : Math.max(20, Math.min(32, Math.round(cell * 0.34))));
        var pawnW = Math.round(pawnH * (32 / 44));
        var bottomMargin = Math.max(10, Math.round(cell * 0.13));

        for (var g = 0; g < countOnTile; g++) {
          var player = group[g];
          var pc = PLAYER_COLORS[player.colorIdx] || PLAYER_COLORS[0];
          var wSprite = getPlayerSprite(player, 'idle', false, false);
          var isCur = activePlayer && activePlayer.id === player.id;
          var hop = (isCur && !reduced) ? Math.abs(Math.sin(tick * 0.1)) * 3.5 : 0;
          var ox, oy;
          if (countOnTile === 1) {
            ox = (cell - pawnW) / 2;
            oy = cell - pawnH - bottomMargin;
          } else if (countOnTile === 2) {
            var gap2 = Math.max(3, Math.round((cell - pawnW * 2) / 3));
            ox = gap2 + g * (pawnW + gap2);
            oy = cell - pawnH - bottomMargin;
          } else {
            var gap4 = Math.max(2, Math.round((cell - pawnW * 2) / 3));
            var headerOffset = Math.max(14, Math.round(cell * 0.21));
            ox = gap4 + (g % 2) * (pawnW + gap4);
            oy = headerOffset + Math.floor(g / 2) * Math.round((cell - headerOffset - bottomMargin - pawnH * 0.85));
          }
          var drawX = Math.round(baseX + ox);
          var drawY = Math.round(baseY + oy - hop);
          var pedCx = drawX + pawnW / 2;
          var pedCy = Math.round(baseY + oy + pawnH - 2);

          // Deutlicher 2.5D Teamfarben-Sockel + aktiver Leuchtring
          if (isCur) {
            var ringPulse = reduced ? 0.7 : (0.55 + 0.45 * Math.sin(tick * 0.14));
            bctx.fillStyle = 'rgba(250, 204, 21, ' + (0.32 * ringPulse).toFixed(2) + ')';
            bctx.beginPath();
            bctx.ellipse(pedCx, pedCy, pawnW * 0.64, 5.2, 0, 0, Math.PI * 2);
            bctx.fill();
            activePawnX = drawX + pawnW / 2;
            activePawnY = drawY + pawnH / 2;
          }
          // Team-Sockel-Scheibe (authentische Figur bleibt 100 % unverfälscht!)
          bctx.fillStyle = pc.dark;
          bctx.beginPath();
          bctx.ellipse(pedCx, pedCy + 1, pawnW * 0.48, 3.8, 0, 0, Math.PI * 2);
          bctx.fill();
          bctx.fillStyle = pc.hex;
          bctx.beginPath();
          bctx.ellipse(pedCx, pedCy - 0.5, pawnW * 0.46, 3.2, 0, 0, Math.PI * 2);
          bctx.fill();
          bctx.strokeStyle = isCur ? '#FEF08A' : pc.light;
          bctx.lineWidth = isCur ? 1.4 : 0.9;
          bctx.stroke();

          if (wSprite) {
            bctx.drawImage(wSprite, drawX, drawY, pawnW, pawnH);
          }

          // Teamfarben #1..#4 Badge
          var badgeSz = Math.max(10, Math.round(pawnW * 0.36));
          var bx = drawX + pawnW - Math.round(badgeSz * 0.55);
          var by = drawY - 2;
          bctx.fillStyle = '#090E17';
          bctx.fillRect(bx, by, badgeSz, badgeSz);
          bctx.strokeStyle = pc.hex;
          bctx.lineWidth = 1.2;
          bctx.strokeRect(bx + 0.5, by + 0.5, badgeSz - 1, badgeSz - 1);
          bctx.fillStyle = pc.light;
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
          var mPawnH = Math.max(28, Math.min(46, Math.round(cell * 0.48)));
          var mPawnW = Math.round(mPawnH * (32 / 44));
          var fx = pad + fromT.col * cell + cell / 2;
          var fy = pad + fromT.row * cell + cell * 0.62;
          var txCenter = pad + toT.col * cell + cell / 2;
          var tyCenter = pad + toT.row * cell + cell * 0.62;
          var curX = fx + (txCenter - fx) * eu;
          var curY = fy + (tyCenter - fy) * eu;
          var jumpArc = reduced ? 0 : Math.sin(u * Math.PI) * 16;
          var facingLeft = toT.col < fromT.col;

          if (!reduced && tick % 3 === 0 && u < 0.85) {
            this.dust.push({
              x: curX + (Math.random() - 0.5) * 8,
              y: curY + Math.round(mPawnH * 0.35),
              vx: (Math.random() - 0.5) * 0.7,
              vy: -0.35 - Math.random() * 0.45,
              life: 0.9,
              size: 2.8
            });
          }

          var mpc = PLAYER_COLORS[movingPawn.colorIdx] || PLAYER_COLORS[0];
          var walkPose = (Math.floor(tick / 6) % 2 === 0) ? 'walk1' : 'walk2';
          var mSprite = getPlayerSprite(movingPawn, walkPose, false, false);

          // Teamfarben-Bodenschatten / Sockel unter laufender Figur
          bctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
          bctx.beginPath();
          bctx.ellipse(Math.round(curX), Math.round(curY + mPawnH * 0.38), mPawnW * 0.56, 4.5, 0, 0, Math.PI * 2);
          bctx.fill();
          bctx.fillStyle = mpc.hex;
          bctx.beginPath();
          bctx.ellipse(Math.round(curX), Math.round(curY + mPawnH * 0.38), mPawnW * 0.38, 2.8, 0, 0, Math.PI * 2);
          bctx.fill();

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

    // Buffer 1:1 auf Hauptcanvas blitten
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.boardBuffer, 0, 0);

    // PASS 3: Kontext-Regie für die 5x5 Brettmitte (im logischen 2x-HD-Koordinatensystem)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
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
  // 64-BIT CHARAKTER-SPOTLIGHT-BÜHNE (FÜR AUSWAHLSCREEN)
  // =========================================================================
  function renderCharacterStage(canvas, charId, colorIdx, tick, poseOverride) {
    if (!canvas) return;
    var sm = getSpriteMod();
    var PLAYER_COLORS = sm.PLAYER_COLORS || [];
    var pc = PLAYER_COLORS[colorIdx] || PLAYER_COLORS[0] || { hex: '#2EC4B6', dark: '#0F6B64', light: '#7CE8DE' };
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var reduced = prefersReducedMotion();
    ctx.imageSmoothingEnabled = false;

    // Tiefdunkler 64-Bit-Nachthimmel
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070C17');
    bg.addColorStop(0.65, '#11203B');
    bg.addColorStop(1, '#091120');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtiles Architektur-Gitter
    ctx.strokeStyle = 'rgba(46, 196, 182, 0.08)';
    ctx.lineWidth = 1;
    for (var gx = 16; gx < w; gx += 20) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (var gy = 16; gy < h; gy += 20) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Scheinwerfer-Kegel in Teamfarbe
    var beamGrad = ctx.createLinearGradient(w / 2, 0, w / 2, h * 0.86);
    beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.16)');
    beamGrad.addColorStop(1, 'rgba(46, 196, 182, 0.03)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, 0);
    ctx.lineTo(w * 0.64, 0);
    ctx.lineTo(w * 0.90, h * 0.86);
    ctx.lineTo(w * 0.10, h * 0.86);
    ctx.closePath();
    ctx.fill();

    // 2.5D-Team-Sockel / Podest
    var pedY = Math.round(h * 0.81);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY + 7, w * 0.34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pc.dark;
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY + 3, w * 0.32, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pc.hex;
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY - 1, w * 0.30, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pc.light;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animierter Pose-Zyklus (idle -> walk -> cheer) oder manuelle Pose
    var pose = poseOverride || 'idle';
    if (!poseOverride && !reduced) {
      var phase = Math.floor(tick / 42) % 4;
      if (phase === 1) pose = (Math.floor(tick / 10) % 2 === 0) ? 'walk1' : 'walk2';
      else if (phase === 3) pose = 'cheer';
    }

    var sp = sm.getCharacterSprite ? sm.getCharacterSprite(charId, pose, false, false, 4) : null;
    if (sp) {
      var targetH = Math.round(h * 0.68);
      var targetW = Math.round(targetH * (32 / 44));
      var bob = reduced ? 0 : Math.round(Math.sin(tick * 0.1) * (pose === 'cheer' ? 4 : 2));
      ctx.drawImage(sp, Math.round((w - targetW) / 2), Math.round(pedY - targetH + 2 - bob), targetW, targetH);
    }

    // Aufsteigende 64-Bit-Lichtpartikel
    if (!reduced) {
      for (var i = 0; i < 12; i++) {
        var px = (i * 37 + Math.round(Math.sin(tick * 0.04 + i) * 8) + w) % w;
        var py = h - ((i * 29 + tick) % h);
        ctx.fillStyle = i % 2 === 0 ? pc.light : '#FACC15';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(px, py, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
    }
  }

  // =========================================================================
  // 64-BIT SIEGERTREPPCHEN & TROPHÄEN RENDERER (ZUSAMMENFASSUNGS-MODAL)
  // =========================================================================
  function renderVictoryPodium(canvas, winner, safetyChamp, tick) {
    if (!canvas) return;
    var spriteMod = getSpriteMod();
    var PLAYER_COLORS = spriteMod.PLAYER_COLORS || [];
    var sprites = spriteMod.getSprites ? spriteMod.getSprites() : null;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var reduced = prefersReducedMotion();
    ctx.imageSmoothingEnabled = false;

    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#070C17');
    bgGrad.addColorStop(0.72, '#111E36');
    bgGrad.addColorStop(1, '#091120');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#132038';
    ctx.fillRect(0, Math.round(h * 0.72), w, Math.round(h * 0.28));

    ctx.fillStyle = 'rgba(250, 204, 21, 0.10)';
    ctx.beginPath();
    ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.05, h); ctx.lineTo(w * 0.45, h); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.55, h); ctx.lineTo(w * 0.95, h); ctx.closePath(); ctx.fill();

    var baseY = Math.round(h * 0.77);
    ctx.fillStyle = '#1E2D47';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 40);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 4);

    ctx.fillStyle = '#1E2D47';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 36);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 4);

    var bob1 = reduced ? 0 : Math.round(Math.sin(tick * 0.08) * 3);
    var bob2 = reduced ? 0 : Math.round(Math.cos(tick * 0.08) * 3);
    var sameWinner = !!(winner && safetyChamp && winner.id === safetyChamp.id);

    if (sprites) {
      if (winner) {
        var ws = getPlayerSprite(winner, 'cheer', true, sameWinner);
        var wpc = PLAYER_COLORS[winner.colorIdx] || PLAYER_COLORS[0];
        if (wpc) {
          ctx.fillStyle = wpc.hex;
          ctx.beginPath(); ctx.ellipse(Math.round(w * 0.20) + 21, baseY - 40, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (ws) ctx.drawImage(ws, Math.round(w * 0.20), baseY - 98 + bob1, 42, 58);
        if (sprites.helmet) ctx.drawImage(sprites.helmet, Math.round(w * 0.31), baseY - 92 - bob1, 48, 42);
      } else if (sprites.helmet) {
        ctx.drawImage(sprites.helmet, Math.round(w * 0.25), baseY - 92 + bob1, 52, 46);
      }

      if (safetyChamp) {
        var ss = getPlayerSprite(safetyChamp, 'cheer', sameWinner, true);
        var spc = PLAYER_COLORS[safetyChamp.colorIdx] || PLAYER_COLORS[0];
        if (spc) {
          ctx.fillStyle = spc.hex;
          ctx.beginPath(); ctx.ellipse(Math.round(w * 0.60) + 21, baseY - 36, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (ss) ctx.drawImage(ss, Math.round(w * 0.60), baseY - 94 + bob2, 42, 58);
        if (sprites.vest) ctx.drawImage(sprites.vest, Math.round(w * 0.72), baseY - 88 - bob2, 46, 46);
      } else if (sprites.vest) {
        ctx.drawImage(sprites.vest, Math.round(w * 0.67), baseY - 88 + bob2, 48, 48);
      }
    }

    if (!reduced) {
      for (var s = 0; s < 22; s++) {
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
    get CHARACTERS() { return getSpriteMod().CHARACTERS || []; },
    get CHARACTER_MAP() { return getSpriteMod().CHARACTER_MAP || {}; },
    getSprites: function () { return getSpriteMod().getSprites ? getSpriteMod().getSprites() : null; },
    getCharacterSprite: function (cid, pose, h, v, sc) {
      return getSpriteMod().getCharacterSprite ? getSpriteMod().getCharacterSprite(cid, pose, h, v, sc) : null;
    },
    renderEventVignette: function (c, card) { if (getSpriteMod().renderEventVignette) getSpriteMod().renderEventVignette(c, card); },
    renderCharacterStage: renderCharacterStage,
    formatEuro: formatEuro,
    formatEuroShort: formatEuroShort,
    BoardRenderer: BoardRenderer,
    renderVictoryPodium: renderVictoryPodium
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
