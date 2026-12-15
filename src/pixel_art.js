(function (root) {
  'use strict';

  var PLAYER_COLORS = [
    { id: 'teal', name: 'Stahl-Teal', hex: '#2EC4B6', dark: '#0F6B64', light: '#7CE8DE' },
    { id: 'amber', name: 'Schweiß-Amber', hex: '#F59E0B', dark: '#92400E', light: '#FDE68A' },
    { id: 'crimson', name: 'Signal-Rot', hex: '#E05252', dark: '#881D1D', light: '#FCA5A5' },
    { id: 'emerald', name: 'Bau-Smaragd', hex: '#34D399', dark: '#065F46', light: '#A7F3D0' }
  ];

  // Pixel-Art Compiler -> Offscreen Canvas mit scharfen Kanten (32-Bit Dead-Cells-Shading)
  function compileSprite(rows, palette, scale) {
    if (typeof document === 'undefined') return null;
    scale = scale || 2;
    var h = rows.length;
    var w = rows[0].length;
    var c = document.createElement('canvas');
    c.width = w * scale;
    c.height = h * scale;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return c;
  }

  // Goldener Bauhelm (16x14 Pixel-Matrix)
  var GOLDEN_HELMET_GRID = [
    '......OOOO......',
    '....OOGWWGOO....',
    '...OGGWWWWGGO...',
    '..OGGGWWWWGGGO..',
    '..OGGGGGGGGGGO..',
    '.OGGGGYGGGYGGGO.',
    '.OGGGGYGGGYGGGO.',
    '.OGGGGGGGGGGGGO.',
    '.OGGDDDDDDDDGGO.',
    'OOGGGGGGGGGGGGOO',
    'OWWWWWGGGGGGDDDO',
    '.OOOOOOOOOOOOOO.',
    '....O......O....',
    '....OOOOOOOO....'
  ];
  var GOLD_PALETTE = {
    'O': '#271A04',
    'W': '#FEF9C3',
    'Y': '#FDE047',
    'G': '#FACC15',
    'D': '#B45309'
  };

  // Goldene Warnweste (16x16 Pixel-Matrix)
  var GOLDEN_VEST_GRID = [
    '...OOO....OOO...',
    '..OGGGO..OGGGO..',
    '..OGWGO..OGWGO..',
    '..OGGGGOOGGGGO..',
    '.OGGGGGGGGGGGGO.',
    '.ORRRRRGGGRRRRO.',
    '.OSSSSSGGSSSSSO.',
    '.OGGGGGGGGGGGGO.',
    '.OGGGGGGGGGGGGO.',
    '.ORRRRRRRRRRRRO.',
    '.OSSSSSSSSSSSSO.',
    '.OGGDDDDDDDDGGO.',
    '.OGGDYYGGYYDGGO.',
    '.OGGDDDDDDDDGGO.',
    '..OOOOOOOOOOOO..',
    '................'
  ];
  var VEST_PALETTE = {
    'O': '#1F1604',
    'G': '#FACC15',
    'W': '#FEF08A',
    'D': '#A16207',
    'Y': '#FDE047',
    'R': '#F8FAFC',
    'S': '#CBD5E1'
  };

  // 32-Bit Bauarbeiter-Sprite (12x16) pro Farbe
  var WORKER_GRID = [
    '...OOOOOO...',
    '..OHHHHHHO..',
    '.OHHHLLHHHO.',
    '.OOOOOOOOOO.',
    '..OSSSSSSO..',
    '..OSESSEEO..',
    '...OSSSSO...',
    '..OVVVVVVO..',
    '.OVVYYYYVVO.',
    '.OVVVVVVVVO.',
    '.OSVVVVVVSO.',
    '..OBBBBBBO..',
    '..OBB..BBO..',
    '..OBB..BBO..',
    '..ODD..DDO..',
    '..OOO..OOO..'
  ];

  // 3 Ausbaustufen-Sprites (16x14)
  var STAGE1_GRID = [
    '................',
    '................',
    '....R....R....R.',
    '....R....R....R.',
    '...RRR..RRR..RRR',
    '....R....R....R.',
    '..OCCCCCCCCCCCCO',
    '.OCLLLLLLLLLLLLCO',
    '.OCCDDDDDDDDDDCCO',
    '.OCCCCCCCCCCCCCCO',
    '.OCDDDDDDDDDDDDCO',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var STAGE2_GRID = [
    '....YYYY........',
    '....Y..Y.RRRRR..',
    '....Y..Y.R...R..',
    '....Y..RRRRRRR..',
    '..RRRR.R.R...R..',
    '..R..RRRRRRRRR..',
    '..R..R.R.R...R..',
    '.OCCCCCCCCCCCCO.',
    '.OCLLCCCCCCLLCO.',
    '.OCCCCCCCCCCCCO.',
    '.OCDDDDDDDDDDCO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var STAGE3_GRID = [
    '......GGGG......',
    '.....GWWWWG.....',
    '....OOOBBOOO....',
    '...OBLLBBLLBO...',
    '...OBBBBBBBBO...',
    '..OOBBWWBBWWBOO.',
    '..OBBBBBBBBBBBO.',
    '..OBBWWBBWWBBBO.',
    '..OBBBBBBBBBBBO.',
    '.OOBBWWBBWWBBBOO',
    '.OBBBBBBBBBBBBBO',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  var spriteCache = null;
  function getSprites() {
    if (spriteCache || typeof document === 'undefined') return spriteCache;
    var workers = {};
    for (var i = 0; i < PLAYER_COLORS.length; i++) {
      var pc = PLAYER_COLORS[i];
      workers[pc.id] = compileSprite(WORKER_GRID, {
        'O': '#090D16',
        'H': pc.hex,
        'L': pc.light,
        'S': '#F1C27D',
        'E': '#0F172A',
        'V': pc.hex,
        'Y': '#F8FAFC',
        'B': '#334155',
        'D': '#0F172A'
      }, 2);
    }
    spriteCache = {
      helmet: compileSprite(GOLDEN_HELMET_GRID, GOLD_PALETTE, 3),
      vest: compileSprite(GOLDEN_VEST_GRID, VEST_PALETTE, 3),
      workers: workers,
      stage1: compileSprite(STAGE1_GRID, { 'O': '#090E17', 'C': '#64748B', 'L': '#94A3B8', 'D': '#334155', 'R': '#F97316' }, 2),
      stage2: compileSprite(STAGE2_GRID, { 'O': '#090E17', 'C': '#475569', 'L': '#94A3B8', 'D': '#1E293B', 'R': '#38BDF8', 'Y': '#FACC15' }, 2),
      stage3: compileSprite(STAGE3_GRID, { 'O': '#090E17', 'B': '#334155', 'L': '#64748B', 'W': '#FDE047', 'G': '#FACC15' }, 2)
    };
    return spriteCache;
  }

  function formatEuro(val) {
    var sign = val < 0 ? '−' : '';
    var abs = Math.abs(Math.round(val));
    return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  }

  function formatEuroShort(val) {
    if (Math.abs(val) >= 1000) {
      return Math.round(val / 1000) + 'k €';
    }
    return val + ' €';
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
    this.manualView = null; // null = auto Context Director | 'cam' | 'skyline'
    this.centerMode = 'skyline';
    this.lastTurnKey = '';
    this.lastPhase = '';
    this.camX = null;
    this.camY = null;

    this.sparks = [];
    this.diceSparks = [];
    this.dust = [];
    this.popups = [];
    this.stars = [];
    this.lastDiceStart = 0;
    this.lastBounceStage = 0;

    for (var s = 0; s < 42; s++) {
      this.stars.push({
        x: ((s * 73 + 19) % 100) / 100,
        y: ((s * 41 + 7) % 62) / 100,
        phase: s * 0.7,
        size: s % 5 === 0 ? 3 : 2
      });
    }
    for (var k = 0; k < 22; k++) {
      this.sparks.push(this._makeSpark(true));
    }

    var self = this;
    this.canvas.addEventListener('mousemove', function (e) {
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
    });
    this.canvas.addEventListener('mouseleave', function () {
      self.hoveredIdx = -1;
      self.hoveredCenter = null;
    });
    this.canvas.addEventListener('click', function (e) {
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
        }
        return;
      }
      var hit = self._hitTest(pt.x, pt.y);
      if (hit >= 0) {
        self.onTileClick(hit);
      }
    });
  }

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

  BoardRenderer.prototype._spawnDiceSparks = function (cx, cy, color) {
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
    var s = Math.max(460, Math.floor(sizePx));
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

    // Äußere 32-Bit-Kontur inkl. unterer 3D-Tiefe
    ctx.fillStyle = '#090E17';
    ctx.fillRect(-hw - 3, -hw - 3, size + 6, size + depth + 6);

    // 3D-Seitenkante unten
    ctx.fillStyle = '#475569';
    ctx.fillRect(-hw, hw - 2, size, depth + 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-hw + 3, hw + Math.max(1, Math.floor(depth / 2)), size - 6, Math.ceil(depth / 2));

    // Helle Elfenbein-Vorderseite
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-hw, -hw, size, size);
    // Oberer/linker Glanzrand
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-hw, -hw, size, 4);
    ctx.fillRect(-hw, -hw, 4, size);
    // Unterer/rechter Schattenrand
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-hw, hw - 4, size, 4);
    ctx.fillRect(hw - 4, -hw, 4, size);
    // Innenfläche
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-hw + 4, -hw + 4, size - 8, size - 8);

    // Pixel-Ecken abrunden
    ctx.fillStyle = '#090E17';
    var notch = Math.max(2, Math.round(size * 0.04));
    ctx.fillRect(-hw, -hw, notch, notch);
    ctx.fillRect(hw - notch, -hw, notch, notch);

    // Augen-Layout 1-6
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
      // Eingelassene Bevel-Kante
      ctx.fillStyle = rimColor;
      ctx.fillRect(px - r, py - r - 1, r * 2, r * 2);
      // Haupt-Auge (abgerundetes Pixel-Oktogon)
      ctx.fillStyle = pipColor;
      ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
      ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
      // Kleiner Lichtreflex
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
      if (cur && site.ownerId === cur.id) {
        return site.level < 3
          ? 'Eigenes Feld · Ausbau St.' + (site.level + 1) + ' (' + formatEuroShort(tile.upgrade) + ')'
          : 'Eigene Großbaustelle ★ (Stufe 3)';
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
      var tw = 0.45 + 0.55 * Math.sin(tick * 0.04 + st.phase);
      ctx.fillStyle = 'rgba(226, 232, 240, ' + tw.toFixed(2) + ')';
      ctx.fillRect(Math.round(x + st.x * w), Math.round(y + st.y * h), st.size, st.size);
    }

    // Kalter Mond oben rechts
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

    var sway = Math.sin(tick * 0.025) * w * 0.06;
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

    // Turmdrehkran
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
    var trolleyOffset = Math.round((-15 + Math.sin(tick * 0.03) * 7) * px);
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
        var rx = x + ((wx * 43 + row * 17 + Math.floor(tick * 0.6)) % Math.max(40, Math.floor(w - 20)));
        ctx.fillStyle = wx % 3 === 0 ? 'rgba(250, 204, 21, 0.36)' : 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(rx, wyPos, 7 * px, 2);
      }
    }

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
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var curTile = cur ? this.tiles[cur.pos] : null;
    var pc = cur ? PLAYER_COLORS[cur.colorIdx] : PLAYER_COLORS[0];

    // 1. Kompakte Live-Zugleiste oben + Toggle-Button
    var topH = Math.max(32, Math.round(h * 0.09));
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
      var sh = topH - 8;
      var sw = Math.round(sh * 0.8);
      ctx.drawImage(ws, topX + 12, topY + 4, sw, sh);
    }

    var toggleW = Math.min(118, Math.round(w * 0.28));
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

    // 2. Interaktiver schwebender 32-Bit Würfel im Zentrum (falls bereit)
    if (state && state.phase === 'ready' && cur && !cur.isAI) {
      var dieSize = Math.round(Math.min(w, h) * 0.16);
      var dieCx = Math.round(x + w * 0.5);
      var bob = Math.round(Math.sin(tick * 0.07) * 4);
      var dieCy = Math.round(y + h * 0.40 + bob);
      var isHoverAction = this.hoveredCenter === 'action';

      // Spotlight-Kegel unter dem Würfel
      ctx.fillStyle = isHoverAction ? 'rgba(250, 204, 21, 0.18)' : 'rgba(250, 204, 21, 0.10)';
      ctx.beginPath();
      ctx.ellipse(dieCx, Math.round(y + h * 0.40 + dieSize * 0.68), Math.round(dieSize * 0.65), Math.round(dieSize * 0.16), 0, 0, Math.PI * 2);
      ctx.fill();

      var previewPip = isHoverAction ? ((Math.floor(tick / 12) % 6) + 1) : (state.lastRoll || 5);
      var tilt = Math.sin(tick * 0.045) * 0.08;
      this._drawPixelDie32(ctx, dieCx, dieCy, dieSize, previewPip, {
        angle: tilt,
        glow: isHoverAction,
        scaleX: isHoverAction ? 1.07 : 1,
        scaleY: isHoverAction ? 1.07 : 1
      });

      var ctaW = Math.min(Math.round(w * 0.56), 232);
      var ctaH = Math.max(24, Math.round(h * 0.068));
      var ctaX = Math.round(dieCx - ctaW / 2);
      var ctaY = Math.round(y + h * 0.54);
      this._drawPillBtn(ctx, ctaX, ctaY, ctaW, ctaH, '🎲 WÜRFELN · KLICK / [LEERTASTE]', {
        bg: '#1D4D49',
        hoverBg: '#276660',
        border: '#2EC4B6',
        fg: '#F8FAFC',
        hovered: isHoverAction,
        font: 'bold ' + Math.max(9, Math.round(w * 0.026)) + 'px Consolas, monospace'
      });

      // Großzügiger Klickbereich über Würfel + CTA-Button
      this.centerHitRects.action = {
        x: Math.min(ctaX, dieCx - dieSize),
        y: dieCy - dieSize,
        w: Math.max(ctaW, dieSize * 2),
        h: (ctaY + ctaH) - (dieCy - dieSize)
      };
      this.centerActionKind = 'roll';
    } else if (cur && cur.isAI && state && state.phase === 'ready') {
      var aiW = Math.min(Math.round(w * 0.62), 240);
      this._drawPillBtn(ctx, Math.round(x + (w - aiW) / 2), Math.round(y + h * 0.24), aiW, 26, '🤖 KI-Bauleitung plant Zug …', {
        bg: 'rgba(9, 14, 23, 0.86)',
        border: '#F59E0B',
        fg: '#FDE68A',
        font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
      });
    }

    // 3. Kompakte Ticker-Fußzeile (Richtfest + letztes Ereignis)
    var footH = 38;
    var footY = y + h - footH - 6;
    ctx.fillStyle = 'rgba(9, 14, 23, 0.90)';
    ctx.fillRect(x + 8, footY, w - 16, footH);
    ctx.strokeStyle = '#26364F';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8.5, footY + 0.5, w - 17, footH - 1);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(9, Math.round(w * 0.026)) + 'px Consolas, monospace';
    var pot = state && state.richtfestPot ? state.richtfestPot : 100000;
    ctx.fillText('🏆 Richtfest-Kasse: ' + formatEuro(pot) + ' · Klick auf Randfeld = Details', x + w / 2, footY + 14, w - 28);

    ctx.fillStyle = '#94A3B8';
    ctx.font = Math.max(9, Math.round(w * 0.024)) + 'px "Segoe UI", sans-serif';
    var lastMsg = (state && state.logs && state.logs.length > 0)
      ? state.logs[0].msg
      : 'EC2 + NA(D): Verankerungslängen & Bewehrungsstöße';
    ctx.fillText(lastMsg, x + w / 2, footY + 30, w - 28);
  };

  BoardRenderer.prototype._renderDiceArena = function (ctx, x, y, w, h, tick, state) {
    this._drawHamburgBackdrop(ctx, x, y, w, h, tick);

    // Dunkle Arena-Vignette + Scheinwerfer-Kegel
    ctx.fillStyle = 'rgba(7, 11, 19, 0.68)';
    ctx.fillRect(x, y, w, h);

    var cur = state && state.players ? state.players[state.currentPlayerIdx] : null;
    var pc = cur ? PLAYER_COLORS[cur.colorIdx] : PLAYER_COLORS[0];
    var now = Date.now();
    var da = state.diceAnim || { active: false, startTime: now - 1000, durationMs: 800, finalValue: state.lastRoll || 1, landedAt: now - 100 };

    // Spotlight
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 36);
    ctx.lineTo(x + w * 0.22, y + h * 0.66);
    ctx.lineTo(x + w * 0.78, y + h * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Kopfzeile Würfel-Arena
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

    // Physik-Animation für den 32-Bit Würfel
    var dieSize = Math.max(68, Math.round(Math.min(w, h) * 0.24));
    var floorY = Math.round(y + h * 0.48);
    var centerX = Math.round(x + w * 0.50);

    var t = da.active ? Math.max(0, Math.min(1, (now - da.startTime) / (da.durationMs || 800))) : 1;
    if (da.active && da.startTime !== this.lastDiceStart) {
      this.lastDiceStart = da.startTime;
      this.lastBounceStage = 0;
    }

    var hopPx = 0;
    var driftX = 0;
    var rot = 0;
    var sx = 1;
    var sy = 1;
    var shownPip = da.finalValue || state.lastRoll || 1;

    if (da.active && t < 1) {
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

      // Kurzes Aufprall-Squash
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

    // Bodenschatten passend zur Sprunghöhe
    var shadowScale = Math.max(0.42, 1 - hopPx / (h * 0.25));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(centerX + driftX),
      Math.round(floorY + dieSize * 0.58),
      Math.round(dieSize * 0.58 * shadowScale),
      Math.round(dieSize * 0.15 * shadowScale),
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // 32-Bit Würfel zeichnen
    var dieX = Math.round(centerX + driftX);
    var dieY = Math.round(floorY - hopPx);
    this._drawPixelDie32(ctx, dieX, dieY, dieSize, shownPip, {
      angle: rot,
      scaleX: sx,
      scaleY: sy,
      glow: !da.active || t >= 0.86
    });

    // Funken in der Würfel-Arena
    for (var ds = this.diceSparks.length - 1; ds >= 0; ds--) {
      var sp = this.diceSparks[ds];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.24;
      sp.life -= 0.045;
      if (sp.life <= 0) {
        this.diceSparks.splice(ds, 1);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }
    }

    // Unterer Info- & Zielvorschau-Kasten
    var cardX = x + 14;
    var cardW = w - 28;
    var cardY = Math.round(y + h * 0.65);
    var cardH = (y + h - 10) - cardY;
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

      // Ziel-Feld Pill mit Bezirksfarbe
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
          bg: '#92400E',
          hoverBg: '#B45309',
          border: '#FACC15',
          fg: '#FEF3C7',
          hovered: this.hoveredCenter === 'action',
          font: 'bold ' + Math.max(9, Math.round(w * 0.025)) + 'px Consolas, monospace'
        });
        this.centerActionKind = 'move';
      } else {
        // Auto-Lauf Fortschrittsbalken (~550ms)
        var elapsed = da.landedAt ? Math.min(1, Math.max(0, (now - da.landedAt) / 550)) : 0.6;
        var barW = cardW - 40;
        var barX = cardX + 20;
        var barY = cardY + cardH - 18;
        ctx.fillStyle = '#090E17';
        ctx.fillRect(barX, barY, barW, 6);
        ctx.fillStyle = '#2EC4B6';
        ctx.fillRect(barX, barY, Math.round(barW * elapsed), 6);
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

    // Subtile Rand-Vignette für Kamera-Kontrast
    ctx.fillStyle = 'rgba(7, 11, 19, 0.24)';
    ctx.fillRect(x, y, w, 46);
    ctx.fillRect(x, y + h - 54, w, 54);

    // Sucher-Ecken (32-Bit HUD)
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
    var pc = cur ? PLAYER_COLORS[cur.colorIdx] : PLAYER_COLORS[0];

    // Top-Left BAU-CAM Live Badge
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

    // Top-Right Toggle zurück zur Skyline
    var toggleW = Math.min(104, Math.round(w * 0.25));
    this.centerHitRects.toggle = this._drawPillBtn(ctx, x + w - toggleW - 10, y + 10, toggleW, 24, '🌆 Skyline', {
      bg: 'rgba(9, 14, 23, 0.90)',
      border: '#FACC15',
      fg: '#FEF3C7',
      hovered: this.hoveredCenter === 'toggle',
      font: 'bold ' + Math.max(9, Math.round(w * 0.024)) + 'px Consolas, monospace'
    });

    // Unterer Info-Streifen (Schritte oder aktuelles Feld)
    var barH = 42;
    var barY = y + h - barH - 8;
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

      // Schritt-Punkte rechts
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
          bg: '#1D4D49',
          hoverBg: '#276660',
          border: '#2EC4B6',
          fg: '#F8FAFC',
          hovered: this.hoveredCenter === 'action',
          font: 'bold 10px Consolas, monospace'
        });
        this.centerActionKind = 'roll';
      }
    }

    ctx.restore();
  };

  BoardRenderer.prototype.render = function (state, tick) {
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
    var sprites = getSprites();
    var now = Date.now();

    // PASS 1: Randfelder + Markierungen + Figuren in Offscreen-Buffer zeichnen
    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = '#090E17';
    bctx.fillRect(0, 0, size, size);

    // Dezentes Bauplan-Raster in der Mitte des Buffers (für saubere Ränder im 2,4x Zoom)
    var innerX = pad + cell;
    var innerY = pad + cell;
    var innerS = cell * 5;
    bctx.fillStyle = '#0A111F';
    bctx.fillRect(innerX, innerY, innerS, innerS);
    bctx.strokeStyle = 'rgba(46, 196, 182, 0.08)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    for (var gx = innerX; gx <= innerX + innerS; gx += 18) {
      bctx.moveTo(gx, innerY);
      bctx.lineTo(gx, innerY + innerS);
    }
    for (var gy = innerY; gy <= innerY + innerS; gy += 18) {
      bctx.moveTo(innerX, gy);
      bctx.lineTo(innerX + innerS, gy);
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

      // Kachel-Grundfläche mit 32-Bit-Bevel
      bctx.fillStyle = isHover ? '#1E2D45' : '#131C2D';
      bctx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);

      // Ziel-Reticle oder aktive Kachel
      if (isTargetTile) {
        var pulse = 0.55 + 0.45 * Math.sin(tick * 0.16);
        bctx.fillStyle = 'rgba(46, 196, 182, ' + (0.14 * pulse).toFixed(2) + ')';
        bctx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
      }

      bctx.strokeStyle = isTargetTile ? '#2EC4B6' : (isActiveTile ? '#FACC15' : (isHover ? '#7DD3FC' : '#26364F'));
      bctx.lineWidth = (isActiveTile || isTargetTile) ? 2.5 : 1.2;
      bctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);

      // Kopfstreifen nach Feldtyp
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

      if (owner) {
        var oc = PLAYER_COLORS[owner.colorIdx];
        bctx.fillStyle = oc.hex;
        bctx.fillRect(tx + 2, ty + th - 7, tw - 4, 5);
      }

      // Feldname
      bctx.textAlign = 'center';
      bctx.fillStyle = '#090E17';
      bctx.font = 'bold ' + Math.max(9, Math.round(tw * 0.125)) + 'px Consolas, monospace';
      var topText = t.short || t.name;
      if (t.type === 'site' && siteState && siteState.level === 3) {
        topText = '★ ' + topText;
      }
      bctx.fillText(topText, tx + tw / 2, ty + headerH - Math.max(3, Math.round(headerH * 0.22)), tw - 6);

      if (t.type === 'site' && sprites) {
        var lvl = siteState ? siteState.level : 0;
        var sp = lvl === 1 ? sprites.stage1 : (lvl === 2 ? sprites.stage2 : (lvl === 3 ? sprites.stage3 : null));
        if (sp) {
          var sw = Math.min(tw - 14, sp.width);
          var sh = Math.round(sw * (sp.height / sp.width));
          bctx.drawImage(sp, Math.round(tx + (tw - sw) / 2), Math.round(ty + headerH + 3), sw, sh);
        } else {
          bctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          bctx.setLineDash([3, 3]);
          bctx.strokeRect(tx + Math.round(tw * 0.22), ty + headerH + 6, Math.round(tw * 0.56), Math.round(th * 0.34));
          bctx.setLineDash([]);
        }
        bctx.fillStyle = owner ? '#F8FAFC' : '#94A3B8';
        bctx.font = 'bold ' + Math.max(9, Math.round(tw * 0.125)) + 'px Consolas, monospace';
        var subLabel = owner ? ('St.' + siteState.level + ' · ' + formatEuroShort(t.rent[siteState.level - 1])) : formatEuroShort(t.buy);
        bctx.fillText(subLabel, tx + tw / 2, ty + th - 10, tw - 6);
      } else {
        bctx.fillStyle = '#E2E8F0';
        bctx.font = 'bold ' + Math.max(10, Math.round(tw * 0.145)) + 'px Consolas, monospace';
        var glyph = t.type === 'start' ? 'LOS' :
                    t.type === 'tuhh_event' ? 'TUHH!' :
                    t.type === 'ec2_event' ? 'EC2?' :
                    t.type === 'depot' ? 'WERK' :
                    t.type === 'bib' ? 'BIB' :
                    t.type === 'richtfest' ? 'FEST' : 'STOP!';
        bctx.fillText(glyph, tx + tw / 2, ty + headerH + Math.round((th - headerH) * 0.24));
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

    // Spieler-Figuren auf den Feldern zeichnen (inkl. flüssige Schritt-Interpolation)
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
        for (var g = 0; g < group.length; g++) {
          var player = group[g];
          var pc = PLAYER_COLORS[player.colorIdx];
          var wSprite = sprites.workers[pc.id];
          var isCur = activePlayer && activePlayer.id === player.id;
          var hop = isCur ? Math.abs(Math.sin(tick * 0.1)) * 3 : 0;
          var ox = group.length === 1 ? (cell - 20) / 2 : (g % 2) * (cell * 0.44) + 6;
          var oy = group.length < 3 ? (cell * 0.44) : Math.floor(g / 2) * 18 + 20;
          var drawX = Math.round(baseX + ox);
          var drawY = Math.round(baseY + oy - hop);
          if (isCur) {
            bctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
            bctx.fillRect(drawX - 2, drawY + 20, 24, 5);
            activePawnX = drawX + 10;
            activePawnY = drawY + 12;
          }
          if (wSprite) {
            bctx.drawImage(wSprite, drawX, drawY, 20, 25);
          }
        }
      }

      if (movingPawn && state.moveAnim) {
        var ma = state.moveAnim;
        var fromT = this.tiles[ma.fromIdx];
        var toT = this.tiles[ma.toIdx];
        if (fromT && toT) {
          var u = Math.max(0, Math.min(1, (now - ma.startTime) / (ma.durationMs || 210)));
          var eu = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          var fx = pad + fromT.col * cell + cell / 2;
          var fy = pad + fromT.row * cell + cell * 0.56;
          var txCenter = pad + toT.col * cell + cell / 2;
          var tyCenter = pad + toT.row * cell + cell * 0.56;
          var curX = fx + (txCenter - fx) * eu;
          var curY = fy + (tyCenter - fy) * eu;
          var jumpArc = Math.sin(u * Math.PI) * 14;

          if (tick % 3 === 0 && u < 0.85) {
            this.dust.push({
              x: curX + (Math.random() - 0.5) * 6,
              y: curY + 10,
              vx: (Math.random() - 0.5) * 0.7,
              vy: -0.35 - Math.random() * 0.45,
              life: 0.9,
              size: 3
            });
          }

          var mpc = PLAYER_COLORS[movingPawn.colorIdx];
          var mSprite = sprites.workers[mpc.id];
          bctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
          bctx.fillRect(Math.round(curX - 12), Math.round(curY + 8), 24, 5);
          if (mSprite) {
            bctx.drawImage(mSprite, Math.round(curX - 10), Math.round(curY - 12 - jumpArc), 20, 25);
          }
          activePawnX = curX;
          activePawnY = curY - jumpArc * 0.3;
        }
      }
    }

    // Staub-Partikel beim Laufen in den Buffer zeichnen
    for (var du = this.dust.length - 1; du >= 0; du--) {
      var dp = this.dust[du];
      dp.x += dp.vx;
      dp.y += dp.vy;
      dp.life -= 0.045;
      if (dp.life <= 0) {
        this.dust.splice(du, 1);
      } else {
        bctx.save();
        bctx.globalAlpha = Math.max(0, dp.life * 0.75);
        bctx.fillStyle = '#CBD5E1';
        bctx.fillRect(Math.round(dp.x), Math.round(dp.y), dp.size, dp.size);
        bctx.restore();
      }
    }

    // Schwebende Budget-Popups in den Buffer zeichnen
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
      if (pop.age >= pop.maxAge) {
        this.popups.splice(q, 1);
      }
    }

    // PASS 2: Board-Buffer auf sichtbares Canvas übertragen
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
    if (state && (state.phase === 'rolling' || state.phase === 'rolled')) {
      centerMode = 'dice';
    } else if (this.manualView === 'cam') {
      centerMode = 'cam';
    } else if (this.manualView === 'skyline') {
      centerMode = 'skyline';
    } else if (state && (state.phase === 'moving' || (state.arrivalFocusUntil && now < state.arrivalFocusUntil))) {
      centerMode = 'cam';
    }
    this.centerMode = centerMode;

    if (centerMode === 'dice') {
      this._renderDiceArena(ctx, innerX, innerY, innerS, innerS, tick, state);
    } else if (centerMode === 'cam') {
      this._renderZoomFollowCam(ctx, innerX, innerY, innerS, innerS, tick, state, activePawnX, activePawnY, size);
    } else {
      this._renderSkylineCockpit(ctx, innerX, innerY, innerS, innerS, tick, state, sprites);
    }
  };

  // =========================================================================
  // 32-BIT SIEGERTREPPCHEN & TROPHÄEN RENDERER (Goldener Bauhelm + Warnweste)
  // =========================================================================
  function renderVictoryPodium(canvas, winner, safetyChamp, tick) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var sprites = getSprites();
    ctx.imageSmoothingEnabled = false;

    // Nacht-Arena Hintergrund
    ctx.fillStyle = '#090E17';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111B2E';
    ctx.fillRect(0, Math.round(h * 0.72), w, Math.round(h * 0.28));

    // Goldene Flutlichter
    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.beginPath();
    ctx.moveTo(w * 0.25, 0);
    ctx.lineTo(w * 0.05, h);
    ctx.lineTo(w * 0.45, h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.75, 0);
    ctx.lineTo(w * 0.55, h);
    ctx.lineTo(w * 0.95, h);
    ctx.closePath();
    ctx.fill();

    // Podeste
    var baseY = Math.round(h * 0.77);
    // Links: Goldener Bauhelm (Gesamtsieg)
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 40);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(Math.round(w * 0.13), baseY - 40, Math.round(w * 0.32), 4);

    // Rechts: Goldene Warnweste (EC2-Sicherheits-Champion)
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 36);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(Math.round(w * 0.55), baseY - 36, Math.round(w * 0.32), 4);

    var bob1 = Math.round(Math.sin(tick * 0.08) * 3);
    var bob2 = Math.round(Math.cos(tick * 0.08) * 3);

    if (sprites) {
      if (winner) {
        var wc = PLAYER_COLORS[winner.colorIdx];
        var ws = sprites.workers[wc.id];
        if (ws) ctx.drawImage(ws, Math.round(w * 0.21), baseY - 94 + bob1, 36, 48);
        if (sprites.helmet) ctx.drawImage(sprites.helmet, Math.round(w * 0.31), baseY - 92 - bob1, 48, 42);
      } else if (sprites.helmet) {
        ctx.drawImage(sprites.helmet, Math.round(w * 0.25), baseY - 92 + bob1, 52, 46);
      }

      if (safetyChamp) {
        var sc = PLAYER_COLORS[safetyChamp.colorIdx];
        var ss = sprites.workers[sc.id];
        if (ss) ctx.drawImage(ss, Math.round(w * 0.61), baseY - 88 + bob2, 36, 48);
        if (sprites.vest) ctx.drawImage(sprites.vest, Math.round(w * 0.72), baseY - 88 - bob2, 46, 46);
      } else if (sprites.vest) {
        ctx.drawImage(sprites.vest, Math.round(w * 0.67), baseY - 88 + bob2, 48, 48);
      }
    }

    // Goldene Funken
    for (var s = 0; s < 18; s++) {
      var sx = ((s * 61 + tick * 2) % w);
      var sy = ((h - ((s * 37 + tick * 3) % Math.round(h * 0.8))));
      ctx.fillStyle = s % 2 === 0 ? '#FACC15' : '#FEF08A';
      ctx.fillRect(sx, sy, 3, 3);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText('GOLDENER BAUHELM', Math.round(w * 0.29), baseY - 14);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(winner ? winner.name : 'Nicht vergeben', Math.round(w * 0.29), baseY + 18);

    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText('GOLDENE WARNWESTE', Math.round(w * 0.71), baseY - 12);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(safetyChamp ? safetyChamp.name : 'Nicht vergeben', Math.round(w * 0.71), baseY + 18);
  }

  root.PIXEL_ART = {
    PLAYER_COLORS: PLAYER_COLORS,
    getSprites: getSprites,
    formatEuro: formatEuro,
    formatEuroShort: formatEuroShort,
    BoardRenderer: BoardRenderer,
    renderVictoryPodium: renderVictoryPodium
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
