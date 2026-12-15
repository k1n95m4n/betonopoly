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
  function BoardRenderer(canvas, onTileClick) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onTileClick = onTileClick || function () {};
    this.tiles = (root.CONTENT_BANK && root.CONTENT_BANK.BOARD_TILES) || [];
    this.districts = (root.CONTENT_BANK && root.CONTENT_BANK.DISTRICTS) || {};
    this.tileRects = [];
    this.hoveredIdx = -1;
    this.sparks = [];
    this.popups = [];
    this.stars = [];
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
      var hit = self._hitTest(pt.x, pt.y);
      self.hoveredIdx = hit;
      self.canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
    });
    this.canvas.addEventListener('mouseleave', function () {
      self.hoveredIdx = -1;
    });
    this.canvas.addEventListener('click', function (e) {
      var pt = self._getMousePos(e);
      var hit = self._hitTest(pt.x, pt.y);
      if (hit >= 0) {
        self.onTileClick(hit);
      }
    });
  }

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
    }
  };

  BoardRenderer.prototype._drawHamburgDiorama = function (ctx, x, y, w, h, tick, state) {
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
      // Pixel-Dither-Übergang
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

    // Kalter Mond / Flutlicht-Schein oben rechts
    var moonX = Math.round(x + w * 0.82);
    var moonY = Math.round(y + h * 0.16);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.fillRect(moonX - 24, moonY - 24, 48, 48);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(moonX - 10, moonY - 10, 20, 20);
    ctx.fillStyle = '#162742';
    ctx.fillRect(moonX - 2, moonY - 10, 12, 12);

    // Flutlicht-Kegel (Dead-Cells-Atmosphäre)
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
    ctx.moveTo(x + w * 0.54, y + h * 0.22);
    ctx.lineTo(x + w * 0.34 + sway, y + h * 0.80);
    ctx.lineTo(x + w * 0.78 + sway, y + h * 0.80);
    ctx.closePath();
    ctx.fill();

    var groundY = Math.round(y + h * 0.72);
    var px = Math.max(2, Math.floor(w / 110));

    // Fern-Skyline (Michel & Speicherstadt)
    ctx.fillStyle = '#0D1524';
    ctx.fillRect(x, groundY - 22 * px, 18 * px, 22 * px);
    ctx.fillRect(x + 19 * px, groundY - 30 * px, 14 * px, 30 * px);
    // Michel-Turm (Mitte links)
    var mx = Math.round(x + w * 0.33);
    ctx.fillStyle = '#141E33';
    ctx.fillRect(mx, groundY - 40 * px, 10 * px, 40 * px);
    ctx.fillStyle = '#2EC4B6'; // Kupferhaube
    ctx.fillRect(mx + 2 * px, groundY - 49 * px, 6 * px, 9 * px);
    ctx.fillRect(mx + 4 * px, groundY - 56 * px, 2 * px, 7 * px);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(mx + 4 * px, groundY - 35 * px, 2 * px, 2 * px);

    // Köhlbrandbrücke Pylon & Seile (rechts hinten)
    var kx = Math.round(x + w * 0.76);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(kx, groundY - 44 * px, 3 * px, 44 * px);
    ctx.fillRect(kx + 8 * px, groundY - 44 * px, 3 * px, 44 * px);
    ctx.fillRect(kx - 1 * px, groundY - 32 * px, 13 * px, 3 * px);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var c = 1; c <= 4; c++) {
      ctx.moveTo(kx + 1.5 * px, groundY - 42 * px);
      ctx.lineTo(kx - c * 6 * px, groundY - 6 * px);
      ctx.moveTo(kx + 9.5 * px, groundY - 42 * px);
      ctx.lineTo(kx + (9 + c * 5) * px, groundY - 6 * px);
    }
    ctx.stroke();

    // Elbphilharmonie Pixel-Silhouette (links/mitte)
    var ex = Math.round(x + w * 0.08);
    var ew = Math.round(w * 0.28);
    // Kaispeicher Backstein-Sockel
    ctx.fillStyle = '#5C261F';
    ctx.fillRect(ex, groundY - 14 * px, ew, 14 * px);
    ctx.fillStyle = '#7C3329';
    ctx.fillRect(ex, groundY - 14 * px, ew, 2 * px);
    // Glasaufbau + geschwungenes Wellendach
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(ex + px, groundY - 27 * px, ew - 2 * px, 13 * px);
    ctx.fillStyle = '#38BDF8';
    for (var wy = 0; wy < 5; wy++) {
      var wave = Math.round(Math.sin(wy * 0.9) * 2 + 2);
      ctx.fillRect(ex + wy * Math.floor(ew / 5), groundY - (29 + wave) * px, Math.ceil(ew / 5), 2 * px);
    }
    // Warm leuchtende Plaza- & Saal-Fenster
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(ex + 2 * px, groundY - 16 * px, ew - 4 * px, 2 * px);
    for (var fx = ex + 3 * px; fx < ex + ew - 4 * px; fx += 5 * px) {
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(fx, groundY - 24 * px, 2 * px, 3 * px);
      ctx.fillRect(fx + 2 * px, groundY - 20 * px, 2 * px, 2 * px);
    }

    // Drehender Zentral-Turmdrehkran (Bewehrungs-Montage)
    var cx = Math.round(x + w * 0.56);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(cx, groundY - 50 * px, 4 * px, 50 * px);
    ctx.fillStyle = '#854D0E';
    for (var ty = groundY - 46 * px; ty < groundY; ty += 6 * px) {
      ctx.fillRect(cx, ty, 4 * px, 2 * px);
    }
    // Kran-Ausleger + Laufkatze + hängendes Bewehrungsbündel
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 24 * px, groundY - 50 * px, 42 * px, 3 * px);
    ctx.fillStyle = '#334155'; // Gegengewicht
    ctx.fillRect(cx + 10 * px, groundY - 48 * px, 8 * px, 5 * px);
    var trolleyOffset = Math.round((-16 + Math.sin(tick * 0.03) * 8) * px);
    var hookX = cx + trolleyOffset;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hookX, groundY - 47 * px, 2, 16 * px);
    // Hängender Bewehrungskorb
    ctx.fillStyle = '#E05252';
    ctx.fillRect(hookX - 5 * px, groundY - 31 * px, 11 * px, 4 * px);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(hookX - 4 * px, groundY - 30 * px, 9 * px, 2);

    // Kaimauer & Elbwasser mit Pixel-Lichtreflexen
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, groundY, w, 4 * px);
    ctx.fillStyle = '#0B172A';
    ctx.fillRect(x, groundY + 4 * px, w, h - (groundY - y) - 4 * px);
    // Wasser-Glitzern
    for (var row = 0; row < 5; row++) {
      var wyPos = groundY + (6 + row * 4) * px;
      if (wyPos > y + h) break;
      for (var wx = 0; wx < 10; wx++) {
        var rx = x + ((wx * 43 + row * 17 + Math.floor(tick * 0.6)) % Math.max(40, Math.floor(w - 20)));
        ctx.fillStyle = wx % 3 === 0 ? 'rgba(250, 204, 21, 0.36)' : 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(rx, wyPos, 7 * px, 2);
      }
    }

    // Schweißfunken-Partikel (Dead Cells Style)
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

    // Zentrums-Banner + Prüfkassen-Jackpot + aktueller Rundentitel
    var bannerW = Math.round(w * 0.88);
    var bannerH = Math.round(h * 0.24);
    var bx = Math.round(x + (w - bannerW) / 2);
    var by = Math.round(y + h * 0.06);
    ctx.fillStyle = 'rgba(9, 14, 23, 0.84)';
    ctx.fillRect(bx, by, bannerW, bannerH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, bannerW - 2, bannerH - 2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(bx + 6, by + 6, 4, bannerH - 12);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold ' + Math.max(13, Math.round(w * 0.058)) + 'px Consolas, monospace';
    ctx.fillText('BETONOPOLY · HAMBURG', x + w / 2, by + Math.round(bannerH * 0.42));

    ctx.fillStyle = '#CBD5E1';
    ctx.font = Math.max(10, Math.round(w * 0.032)) + 'px "Segoe UI", sans-serif';
    var jackpot = state && state.richtfestPot ? state.richtfestPot : 100000;
    ctx.fillText('Richtfest-Kasse: ' + formatEuro(jackpot) + ' · EC2 + NA(D)', x + w / 2, by + Math.round(bannerH * 0.78));

    // Fußzeile im Zentrum
    ctx.fillStyle = 'rgba(15, 23, 38, 0.88)';
    ctx.fillRect(x + 8, y + h - 26, w - 16, 20);
    ctx.fillStyle = '#94A3B8';
    ctx.font = Math.max(9, Math.round(w * 0.028)) + 'px "Segoe UI", sans-serif';
    ctx.fillText('Klicke ein Feld an, um Baustellen- & EC2-Details zu prüfen', x + w / 2, y + h - 12);

    ctx.restore();
  };

  BoardRenderer.prototype.render = function (state, tick) {
    var ctx = this.ctx;
    var size = this.canvas.width;
    var cell = Math.floor(size / 7);
    var pad = Math.floor((size - cell * 7) / 2);
    var sprites = getSprites();

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#090E17';
    ctx.fillRect(0, 0, size, size);

    // Zentrale Hafen-Szene (5x5 Zellen)
    this._drawHamburgDiorama(ctx, pad + cell, pad + cell, cell * 5, cell * 5, tick, state);

    this.tileRects = [];
    var activePlayer = state && state.players ? state.players[state.currentPlayerIdx] : null;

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
      var isHover = this.hoveredIdx === t.idx;

      // Kachel-Grundfläche mit 32-Bit-Bevel
      ctx.fillStyle = isHover ? '#1E2D45' : '#131C2D';
      ctx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);

      // Leichter Pixel-Rand
      ctx.strokeStyle = isActiveTile ? '#FACC15' : (isHover ? '#7DD3FC' : '#26364F');
      ctx.lineWidth = isActiveTile ? 2.5 : 1.2;
      ctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);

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

      ctx.fillStyle = headerColor;
      ctx.fillRect(tx + 2, ty + 2, tw - 4, headerH);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(tx + 2, ty + headerH - 2, tw - 4, 2);

      // Besitzer-Streifen unten
      if (owner) {
        var oc = PLAYER_COLORS[owner.colorIdx];
        ctx.fillStyle = oc.hex;
        ctx.fillRect(tx + 2, ty + th - 7, tw - 4, 5);
      }

      // Feldname
      ctx.textAlign = 'center';
      ctx.fillStyle = (t.type === 'start' || t.type === 'richtfest') ? '#090E17' : '#090E17';
      ctx.font = 'bold ' + Math.max(9, Math.round(tw * 0.125)) + 'px Consolas, monospace';
      var topText = t.short || t.name;
      if (t.type === 'site' && siteState && siteState.level === 3) {
        topText = '★ ' + topText;
      }
      ctx.fillText(topText, tx + tw / 2, ty + headerH - Math.max(3, Math.round(headerH * 0.22)), tw - 6);

      // Ausbau-Sprite oder Sonderfeld-Symbol
      if (t.type === 'site' && sprites) {
        var lvl = siteState ? siteState.level : 0;
        var sp = lvl === 1 ? sprites.stage1 : (lvl === 2 ? sprites.stage2 : (lvl === 3 ? sprites.stage3 : null));
        if (sp) {
          var sw = Math.min(tw - 14, sp.width);
          var sh = Math.round(sw * (sp.height / sp.width));
          ctx.drawImage(sp, Math.round(tx + (tw - sw) / 2), Math.round(ty + headerH + 3), sw, sh);
        } else {
          // Freie Baustelle: dezente Absteckpflöcke
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(tx + Math.round(tw * 0.22), ty + headerH + 6, Math.round(tw * 0.56), Math.round(th * 0.34));
          ctx.setLineDash([]);
        }
        // Preis oder Stufe
        ctx.fillStyle = owner ? '#F8FAFC' : '#94A3B8';
        ctx.font = 'bold ' + Math.max(9, Math.round(tw * 0.125)) + 'px Consolas, monospace';
        var subLabel = owner ? ('St.' + siteState.level + ' · ' + formatEuroShort(t.rent[siteState.level - 1])) : formatEuroShort(t.buy);
        ctx.fillText(subLabel, tx + tw / 2, ty + th - 10, tw - 6);
      } else {
        // Sonderfeld-Text (hoch genug, damit Spielfiguren nichts verdecken)
        ctx.fillStyle = '#E2E8F0';
        ctx.font = 'bold ' + Math.max(10, Math.round(tw * 0.145)) + 'px Consolas, monospace';
        var glyph = t.type === 'start' ? 'LOS' :
                    t.type === 'tuhh_event' ? 'TUHH!' :
                    t.type === 'ec2_event' ? 'EC2?' :
                    t.type === 'depot' ? 'WERK' :
                    t.type === 'bib' ? 'BIB' :
                    t.type === 'richtfest' ? 'FEST' : 'STOP!';
        ctx.fillText(glyph, tx + tw / 2, ty + headerH + Math.round((th - headerH) * 0.24));
        ctx.fillStyle = '#94A3B8';
        ctx.font = Math.max(8, Math.round(tw * 0.11)) + 'px "Segoe UI", sans-serif';
        var sub = t.type === 'start' ? '+200k €' :
                  t.type === 'tuhh_event' ? 'Ereignis' :
                  t.type === 'ec2_event' ? 'Prüfer' :
                  t.type === 'depot' ? 'Stahlhandel' :
                  t.type === 'bib' ? 'Prüfungsamt' :
                  t.type === 'richtfest' ? 'Jackpot' : '→ Bib!';
        ctx.fillText(sub, tx + tw / 2, ty + th - 7, tw - 6);
      }
    }

    // Spieler-Figuren auf den Feldern zeichnen
    if (state && state.players && sprites) {
      var byTile = {};
      for (var p = 0; p < state.players.length; p++) {
        var pl = state.players[p];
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
          var isCur = state.players[state.currentPlayerIdx].id === player.id;
          var hop = isCur ? Math.abs(Math.sin(tick * 0.1)) * 3 : 0;
          var ox = group.length === 1 ? (cell - 20) / 2 : (g % 2) * (cell * 0.44) + 6;
          var oy = group.length < 3 ? (cell * 0.44) : Math.floor(g / 2) * 18 + 20;
          var drawX = Math.round(baseX + ox);
          var drawY = Math.round(baseY + oy - hop);
          if (isCur) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.fillRect(drawX - 2, drawY + 20, 24, 5);
          }
          if (wSprite) {
            ctx.drawImage(wSprite, drawX, drawY, 20, 25);
          }
        }
      }
    }

    // Schwebende Budget-Popups
    for (var q = this.popups.length - 1; q >= 0; q--) {
      var pop = this.popups[q];
      pop.age++;
      var ptile = this.tiles[pop.tileIdx];
      if (ptile) {
        var pxCenter = pad + ptile.col * cell + cell / 2;
        var pyPos = pad + ptile.row * cell + 10 - pop.age * 0.45;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pop.age / pop.maxAge);
        ctx.fillStyle = '#090E17';
        ctx.fillRect(pxCenter - 44, pyPos - 13, 88, 17);
        ctx.strokeStyle = pop.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pxCenter - 44, pyPos - 13, 88, 17);
        ctx.fillStyle = pop.color;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pop.text, pxCenter, pyPos);
        ctx.restore();
      }
      if (pop.age >= pop.maxAge) {
        this.popups.splice(q, 1);
      }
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
