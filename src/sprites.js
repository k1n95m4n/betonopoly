(function (root) {
  'use strict';

  var PLAYER_COLORS = [
    { id: 'teal', name: 'Stahl-Teal', hex: '#2EC4B6', dark: '#0F6B64', light: '#7CE8DE' },
    { id: 'amber', name: 'Schweiß-Amber', hex: '#F59E0B', dark: '#92400E', light: '#FDE68A' },
    { id: 'crimson', name: 'Signal-Rot', hex: '#E05252', dark: '#881D1D', light: '#FCA5A5' },
    { id: 'emerald', name: 'Bau-Smaragd', hex: '#34D399', dark: '#065F46', light: '#A7F3D0' }
  ];

  // 8 einzigartige spielbare 64-Bit-Charaktere (rein kosmetisch, 100 % Chancengleichheit)
  var CHARACTERS = [
    {
      id: 'fiete',
      name: 'Beton-Fiete',
      role: 'Hamburger Polier',
      badge: 'Polier',
      accent: '#F59E0B',
      bio: 'Schutzhelm, Warnweste, Vollbart & Klemmbrett mit Bauplan – nichts entgeht seinem Baustellenblick.',
      motto: '„Ohne saubere Verankerung kommt mir hier kein Beton in die Schalung!“'
    },
    {
      id: 'klara',
      name: 'Campus-Klara',
      role: 'TUHH-Studierende',
      badge: 'TUHH',
      accent: '#2EC4B6',
      bio: 'TUHH-Hoodie, Rucksack, dampfender Kaffeebecher & Massivbau-Skript – Profi jeder Nachtschicht.',
      motto: '„Abgabe 23:58 Uhr, Kaffee fast leer – aber $l_{b,\\mathrm{rqd}}$ sitzt im Schlaf!“'
    },
    {
      id: 'svenja',
      name: 'Stahl-Svenja',
      role: 'Eisenflechterin',
      badge: 'B500B',
      accent: '#38BDF8',
      bio: 'Schweißervisier, feste Schutzhandschuhe & gerippter B500B-Stahlstab – Präzision bis zur letzten Rippe.',
      motto: '„B500B biegt man nicht nach Gefühl – sondern normgerecht nach EC2!“'
    },
    {
      id: 'hinnerk',
      name: 'Kran-Hinnerk',
      role: 'Hafen-Kranführer',
      badge: 'Elbe',
      accent: '#FACC15',
      bio: 'Elbsegler-Mütze, leuchtend gelbes Ölzeug & Baustellen-Funkgerät – behält hoch über der Elbe die Übersicht.',
      motto: '„Steife Brise an der Elbe? Mein Turmdrehkran steht wie ’ne Eins!“'
    },
    {
      id: 'elena',
      name: 'Elphi-Elena',
      role: 'HafenCity-Architektin',
      badge: 'Architektur',
      accent: '#E2E8F0',
      bio: 'Stylische Brille, schwarzer Rollkragen, weißer Designer-Bauhelm & goldene Planrolle.',
      motto: '„Sichtbeton muss halten – und an der Elbe auch noch gut aussehen!“'
    },
    {
      id: 'moertel',
      name: 'Möwe Mörtel',
      role: 'Baustellen-Möwe',
      badge: 'Maskottchen',
      accent: '#FB923C',
      bio: 'Freche Hamburger Silbermöwe mit schiefem Bauhelm, Mini-Warnweste & Maurerkelle im Flügel.',
      motto: '„Moin! Erst Fischbrötchen sichern, dann Übergreifungsstoß $l_0$ prüfen!“'
    },
    {
      id: 'bot',
      name: 'B500B-Bot',
      role: 'Vermessungs-Roboter',
      badge: 'Droid',
      accent: '#22D3EE',
      bio: '64-Bit-Baustellen-Droide mit cyan Laser-Visier, gelber Warnleuchte & Präzisions-Greifarm.',
      motto: '„EC2-Sensor aktiv. Verbundspannung $f_{bd}$ wird auf 0,01 N/mm² überwacht.“'
    },
    {
      id: 'lukas',
      name: 'Professor-Lukas',
      role: 'Massivbau-Professor',
      badge: 'Prof.',
      accent: '#818CF8',
      bio: 'Dunkle Haare mit grauen Strähnen, Brille, lockeres Sakko & Spannungs-Dehnungs-Diagramm von Beton in der Hand.',
      motto: '„Schauen wir erst auf die $\\sigma$-$\\varepsilon$-Linie von Beton, bevor wir raten!“'
    }
  ];

  var CHARACTER_MAP = {};
  var DEFAULT_CHAR_ORDER = [];
  for (var ci = 0; ci < CHARACTERS.length; ci++) {
    CHARACTER_MAP[CHARACTERS[ci].id] = CHARACTERS[ci];
    DEFAULT_CHAR_ORDER.push(CHARACTERS[ci].id);
  }

  function resolveCharacterId(charIdOrIdx) {
    if (typeof charIdOrIdx === 'string' && CHARACTER_MAP[charIdOrIdx]) return charIdOrIdx;
    if (typeof charIdOrIdx === 'number' && !isNaN(charIdOrIdx)) {
      return DEFAULT_CHAR_ORDER[((charIdOrIdx % DEFAULT_CHAR_ORDER.length) + DEFAULT_CHAR_ORDER.length) % DEFAULT_CHAR_ORDER.length];
    }
    return 'fiete';
  }

  // =========================================================================
  // 64-BIT HD PIXEL-BUFFER ENGINE (integer grid, crisp outlines & shading)
  // =========================================================================
  function PixelCanvas(w, h) {
    this.w = w;
    this.h = h;
    this.grid = new Array(w * h);
    for (var i = 0; i < this.grid.length; i++) this.grid[i] = null;
  }

  PixelCanvas.prototype.px = function (x, y, col) {
    var ix = Math.round(x);
    var iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.grid[iy * this.w + ix] = col;
  };

  PixelCanvas.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.grid[y * this.w + x];
  };

  PixelCanvas.prototype.rect = function (x, y, rw, rh, col) {
    var x0 = Math.round(x);
    var y0 = Math.round(y);
    var x1 = Math.round(x + rw);
    var y1 = Math.round(y + rh);
    for (var py = y0; py < y1; py++) {
      for (var px = x0; px < x1; px++) {
        this.px(px, py, col);
      }
    }
  };

  PixelCanvas.prototype.gradRect = function (x, y, rw, rh, cols, dir) {
    if (!cols || !cols.length) return;
    var x0 = Math.round(x);
    var y0 = Math.round(y);
    var x1 = Math.round(x + rw);
    var y1 = Math.round(y + rh);
    var span = Math.max(1, dir === 'h' ? (x1 - x0) : (y1 - y0));
    var n = cols.length;
    for (var py = y0; py < y1; py++) {
      for (var px = x0; px < x1; px++) {
        var t = (dir === 'h' ? (px - x0) : (py - y0)) / span;
        var scaled = t * (n - 1);
        var idx = Math.floor(scaled);
        var frac = scaled - idx;
        if (idx >= n - 1) idx = n - 1;
        else if (frac > 0.5 && ((px + py) & 1) === 0) idx++;
        this.px(px, py, cols[idx]);
      }
    }
  };

  PixelCanvas.prototype.oval = function (cx, cy, rx, ry, col) {
    var x0 = Math.floor(cx - rx - 1);
    var x1 = Math.ceil(cx + rx + 1);
    var y0 = Math.floor(cy - ry - 1);
    var y1 = Math.ceil(cy + ry + 1);
    var rx2 = rx * rx || 1;
    var ry2 = ry * ry || 1;
    for (var py = y0; py <= y1; py++) {
      for (var px = x0; px <= x1; px++) {
        var dx = px - cx;
        var dy = py - cy;
        if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1.0) {
          this.px(px, py, col);
        }
      }
    }
  };

  PixelCanvas.prototype.line = function (x0, y0, x1, y1, col, thick) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;
    var r = thick && thick > 1 ? Math.floor(thick / 2) : 0;
    while (true) {
      if (r > 0) this.rect(x0 - r, y0 - r, thick, thick, col);
      else this.px(x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  PixelCanvas.prototype.poly = function (pts, col) {
    if (!pts || pts.length < 3) return;
    var minY = this.h, maxY = 0;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = Math.floor(pts[i][1]);
      if (pts[i][1] > maxY) maxY = Math.ceil(pts[i][1]);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.h - 1, maxY);
    for (var y = minY; y <= maxY; y++) {
      var nodes = [];
      var j = pts.length - 1;
      for (var k = 0; k < pts.length; k++) {
        var yi = pts[k][1], yj = pts[j][1];
        var xi = pts[k][0], xj = pts[j][0];
        if ((yi < y + 0.5 && yj >= y + 0.5) || (yj < y + 0.5 && yi >= y + 0.5)) {
          nodes.push(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi));
        }
        j = k;
      }
      nodes.sort(function (a, b) { return a - b; });
      for (var n = 0; n < nodes.length - 1; n += 2) {
        var sx = Math.max(0, Math.floor(nodes[n]));
        var ex = Math.min(this.w - 1, Math.ceil(nodes[n + 1]));
        for (var x = sx; x <= ex; x++) this.px(x, y, col);
      }
    }
  };

  PixelCanvas.prototype.outline = function (col) {
    col = col || '#090D16';
    var toMark = [];
    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        if (this.grid[y * this.w + x] !== null) continue;
        if (
          (x > 0 && this.grid[y * this.w + (x - 1)] !== null) ||
          (x < this.w - 1 && this.grid[y * this.w + (x + 1)] !== null) ||
          (y > 0 && this.grid[(y - 1) * this.w + x] !== null) ||
          (y < this.h - 1 && this.grid[(y + 1) * this.w + x] !== null)
        ) {
          toMark.push(y * this.w + x);
        }
      }
    }
    for (var i = 0; i < toMark.length; i++) {
      this.grid[toMark[i]] = col;
    }
  };

  PixelCanvas.prototype.toGridStats = function () {
    var filled = 0, minX = this.w, maxX = -1, minY = this.h, maxY = -1;
    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        if (this.grid[y * this.w + x] !== null) {
          filled++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { width: this.w, height: this.h, filledPixels: filled, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  };

  PixelCanvas.prototype.toCanvas = function (scale) {
    if (typeof document === 'undefined') return null;
    scale = scale || 2;
    var c = document.createElement('canvas');
    c.width = this.w * scale;
    c.height = this.h * scale;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        var col = this.grid[y * this.w + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return c;
  };

  // =========================================================================
  // 64-BIT HELPER: TROPHÄEN-OVERLAYS & STANDARD-GLIEDMASSEN (32x44)
  // =========================================================================
  function drawHardHat(pc, cx, topY, rx, colors) {
    // colors: { hi, light, base, shade, dark }
    pc.oval(cx, topY + 4.5, rx, 4.8, colors.base);
    pc.oval(cx - 1.2, topY + 3.6, rx - 1.5, 3.6, colors.light);
    // Mittelgrat (64-Bit-Helmkamm)
    pc.rect(cx - 1, topY - 1, 3, 6, colors.hi);
    pc.px(cx + 1, topY, colors.light);
    pc.px(cx - 1, topY, colors.hi);
    // Schattierte rechte Seite
    pc.rect(cx + Math.floor(rx * 0.45), topY + 3, Math.ceil(rx * 0.55), 4, colors.shade);
    // Schirm / Krempe
    pc.rect(cx - rx - 1, topY + 7, rx * 2 + 3, 2, colors.dark);
    pc.rect(cx - rx, topY + 7, rx * 2, 1, colors.light);
    pc.rect(cx - rx + 1, topY + 8, rx * 2 - 2, 1, colors.shade);
  }

  function drawGoldenHelmetOverlay(pc, cx, topY, rx) {
    drawHardHat(pc, cx, topY, rx || 6.5, {
      hi: '#FEF9C3', light: '#FDE047', base: '#FACC15', shade: '#CA8A04', dark: '#92400E'
    });
    // Gold-Funkeln auf dem Helm
    pc.px(cx - 3, topY + 1, '#FFFFFF');
    pc.px(cx - 2, topY + 2, '#FEF9C3');
  }

  function drawGoldenVestOverlay(pc, x, y, w, h) {
    // Glänzende Goldene Warnweste über dem Oberkörper
    pc.gradRect(x, y, w, h, ['#FDE047', '#FACC15', '#EAB308', '#CA8A04'], 'h');
    // V-Ausschnitt oben Mitte
    var mid = Math.round(x + w / 2);
    pc.rect(mid - 1, y, 2, 3, '#1E293B');
    // Reißverschluss-Linie
    pc.rect(mid, y + 3, 1, h - 3, '#A16207');
    // Doppelte Silber-Reflexstreifen
    var r1 = y + Math.floor(h * 0.36);
    var r2 = y + Math.floor(h * 0.68);
    pc.rect(x, r1, w, 2, '#F8FAFC');
    pc.rect(x, r1 + 1, w, 1, '#CBD5E1');
    pc.rect(x, r2, w, 2, '#F8FAFC');
    pc.rect(x, r2 + 1, w, 1, '#CBD5E1');
    // Glanzpunkt
    pc.px(x + 1, y + 1, '#FEF9C3');
    pc.px(x + 2, y + 1, '#FEF9C3');
  }

  function drawHumanLegs(pc, pose, bob, pantsColors, bootColors) {
    // pose: 'idle' | 'walk1' | 'walk2' | 'cheer'
    var yTop = 31 + bob;
    var pHi = pantsColors[0], pBase = pantsColors[1], pShade = pantsColors[2];
    var bHi = bootColors[0], bBase = bootColors[1], bDark = bootColors[2];
    // Gürtel / Hüfte
    pc.rect(10, yTop - 1, 12, 2, '#111827');
    pc.rect(15, yTop - 1, 2, 2, '#FACC15');

    if (pose === 'walk1') {
      // Linkes Bein vorn, rechtes Bein hinten
      pc.gradRect(9, yTop + 1, 5, 7, [pHi, pBase, pShade], 'h');
      pc.gradRect(18, yTop + 1, 5, 8, [pBase, pShade, pShade], 'h');
      // Stiefel
      pc.rect(7, yTop + 7, 7, 3, bBase);
      pc.rect(7, yTop + 7, 5, 1, bHi);
      pc.rect(7, yTop + 9, 7, 1, bDark);
      pc.rect(18, yTop + 8, 6, 3, bBase);
      pc.rect(18, yTop + 10, 6, 1, bDark);
    } else if (pose === 'walk2') {
      // Linkes Bein hinten, rechtes Bein vorn
      pc.gradRect(9, yTop + 1, 5, 8, [pBase, pShade, pShade], 'h');
      pc.gradRect(18, yTop + 1, 5, 7, [pHi, pBase, pShade], 'h');
      pc.rect(8, yTop + 8, 6, 3, bBase);
      pc.rect(8, yTop + 10, 6, 1, bDark);
      pc.rect(18, yTop + 7, 7, 3, bBase);
      pc.rect(19, yTop + 7, 5, 1, bHi);
      pc.rect(18, yTop + 9, 7, 1, bDark);
    } else {
      // Stand / Jubel
      var legH = pose === 'cheer' ? 7 : 8;
      pc.gradRect(10, yTop + 1, 5, legH, [pHi, pBase, pShade], 'h');
      pc.gradRect(17, yTop + 1, 5, legH, [pHi, pBase, pShade], 'h');
      pc.rect(9, yTop + legH, 6, 3, bBase);
      pc.rect(9, yTop + legH, 4, 1, bHi);
      pc.rect(9, yTop + legH + 2, 6, 1, bDark);
      pc.rect(17, yTop + legH, 6, 3, bBase);
      pc.rect(18, yTop + legH, 4, 1, bHi);
      pc.rect(17, yTop + legH + 2, 6, 1, bDark);
    }
  }

  function drawHumanFace(pc, yHead, opts) {
    opts = opts || {};
    var skinHi = opts.skinHi || '#FDE2C4';
    var skin = opts.skin || '#F1C27D';
    var skinShade = opts.skinShade || '#C88D55';
    // Kopf-Oval
    pc.oval(16, yHead + 5, 5.4, 5.2, skin);
    pc.rect(12, yHead + 2, 5, 5, skinHi);
    pc.rect(19, yHead + 3, 2, 6, skinShade);
    // Ohren
    pc.rect(10, yHead + 4, 1, 3, skinShade);
    pc.rect(21, yHead + 4, 1, 3, skinShade);
    // Augen (2x2 mit weißem Glanzpunkt)
    var eyeY = yHead + 4;
    pc.rect(13, eyeY, 2, 2, '#0F172A');
    pc.px(13, eyeY, '#FFFFFF');
    pc.rect(17, eyeY, 2, 2, '#0F172A');
    pc.px(17, eyeY, '#FFFFFF');
    // Wangen/Nase
    pc.px(16, yHead + 6, skinShade);
    if (opts.cheer) {
      // Fröhliches Lachen
      pc.rect(14, yHead + 7, 4, 2, '#FFFFFF');
      pc.rect(14, yHead + 8, 4, 1, '#991B1B');
    } else {
      // Freundliches Lächeln
      pc.rect(14, yHead + 8, 4, 1, '#7C2D12');
    }
  }

  function drawHumanArms(pc, pose, bob, sleeveCols, handCol) {
    var sHi = sleeveCols[0], sBase = sleeveCols[1], sShade = sleeveCols[2];
    var ySh = 20 + bob;
    if (pose === 'cheer') {
      // Beide Arme jubelnd hoch!
      pc.gradRect(6, ySh - 9, 4, 11, [sHi, sBase, sShade], 'h');
      pc.rect(6, ySh - 11, 4, 3, handCol);
      pc.gradRect(22, ySh - 9, 4, 11, [sHi, sBase, sShade], 'h');
      pc.rect(22, ySh - 11, 4, 3, handCol);
    } else if (pose === 'walk1') {
      pc.gradRect(6, ySh - 1, 4, 9, [sHi, sBase, sShade], 'h');
      pc.rect(6, ySh + 8, 4, 3, handCol);
      pc.gradRect(22, ySh + 1, 4, 8, [sBase, sShade, sShade], 'h');
      pc.rect(22, ySh + 9, 4, 3, handCol);
    } else if (pose === 'walk2') {
      pc.gradRect(6, ySh + 1, 4, 8, [sBase, sShade, sShade], 'h');
      pc.rect(6, ySh + 9, 4, 3, handCol);
      pc.gradRect(22, ySh - 1, 4, 9, [sHi, sBase, sShade], 'h');
      pc.rect(22, ySh + 8, 4, 3, handCol);
    } else {
      pc.gradRect(7, ySh, 3, 9, [sHi, sBase, sShade], 'h');
      pc.rect(7, ySh + 9, 3, 3, handCol);
      pc.gradRect(22, ySh, 3, 9, [sHi, sBase, sShade], 'h');
      pc.rect(22, ySh + 9, 3, 3, handCol);
    }
  }

  // =========================================================================
  // 8 SPIELBARE 64-BIT CHARAKTERE (32x44) + TUHH-PRÜFSTATIKER
  // =========================================================================
  function buildCharacterBuffer(charId, pose, hasGoldenHelmet, hasGoldenVest) {
    charId = resolveCharacterId(charId);
    pose = pose || 'idle';
    var pc = new PixelCanvas(32, 44);
    var bob = pose === 'cheer' ? -2 : (pose === 'walk1' || pose === 'walk2' ? -1 : 0);
    var isCheer = pose === 'cheer';

    if (charId === 'fiete') {
      // 1. BETON-FIETE: Hamburger Polier mit Helm, Warnweste, Vollbart & Klemmbrett
      drawHumanLegs(pc, pose, bob, ['#3B4C66', '#263449', '#162030'], ['#475569', '#1E293B', '#090D16']);
      // Torso: Arbeitshemd + orange-gelbe Polier-Warnweste
      pc.gradRect(10, 19 + bob, 12, 12, ['#FB923C', '#F97316', '#EA580C', '#C2410C'], 'h');
      pc.rect(14, 19 + bob, 4, 4, '#1E3A5F');
      pc.rect(10, 23 + bob, 12, 2, '#FEF08A');
      pc.rect(10, 24 + bob, 12, 1, '#F8FAFC');
      pc.rect(10, 27 + bob, 12, 2, '#FEF08A');
      pc.rect(10, 28 + bob, 12, 1, '#F8FAFC');
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 19 + bob, 12, 12);
      drawHumanArms(pc, pose, bob, ['#334155', '#1E3A5F', '#0F172A'], '#F1C27D');
      // Kopf + freundlicher Vollbart
      drawHumanFace(pc, 9 + bob, { cheer: isCheer });
      // Vollbart
      pc.rect(11, 15 + bob, 10, 4, '#7C3F1C');
      pc.rect(12, 18 + bob, 8, 2, '#5A2C12');
      pc.rect(13, 16 + bob, 6, 1, '#9A542B');
      if (isCheer) {
        pc.rect(14, 16 + bob, 4, 2, '#FFFFFF');
      } else {
        pc.rect(14, 17 + bob, 4, 1, '#F1C27D');
      }
      // Schutzhelm
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.4);
      } else {
        drawHardHat(pc, 16, 4 + bob, 6.4, {
          hi: '#FEF08A', light: '#FACC15', base: '#EAB308', shade: '#CA8A04', dark: '#854D0E'
        });
      }
      // Prop: Klemmbrett mit blauem Bauplan rechts
      var cbX = isCheer ? 23 : 23;
      var cbY = isCheer ? (5 + bob) : (21 + bob);
      pc.rect(cbX, cbY, 7, 9, '#92400E');
      pc.rect(cbX + 1, cbY + 1, 5, 7, '#E0F2FE');
      pc.rect(cbX + 2, cbY, 3, 1, '#CBD5E1');
      pc.rect(cbX + 2, cbY + 3, 3, 1, '#0284C7');
      pc.rect(cbX + 2, cbY + 5, 3, 2, '#38BDF8');

    } else if (charId === 'klara') {
      // 2. CAMPUS-KLARA: TUHH-Hoodie, Rucksack, Kaffeebecher & Skript
      // Rucksack hinter den Schultern
      pc.gradRect(8, 20 + bob, 16, 10, ['#475569', '#334155', '#1E293B'], 'h');
      drawHumanLegs(pc, pose, bob, ['#334155', '#1E293B', '#0F172A'], ['#F8FAFC', '#2EC4B6', '#0F6B64']);
      // TUHH-Petrol-Hoodie
      pc.gradRect(10, 19 + bob, 12, 12, ['#5EEAD4', '#2EC4B6', '#0D9488', '#0F766E'], 'h');
      // Kängurutasche & Rucksackgurte
      pc.rect(12, 26 + bob, 8, 4, '#0F766E');
      pc.rect(11, 20 + bob, 2, 9, '#1E293B');
      pc.rect(19, 20 + bob, 2, 9, '#1E293B');
      // Mini TUHH-T Emblem
      pc.rect(14, 22 + bob, 4, 1, '#F8FAFC');
      pc.rect(15, 22 + bob, 2, 3, '#F8FAFC');
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 19 + bob, 12, 12);
      drawHumanArms(pc, pose, bob, ['#2EC4B6', '#0D9488', '#0F766E'], '#F1C27D');
      // Haare hinten (kastanienbrauner Pferdeschwanz seitlich)
      pc.oval(22, 15 + bob, 2.5, 4.2, '#7C2D12');
      pc.rect(21, 13 + bob, 2, 4, '#9A3412');
      // Kopf
      drawHumanFace(pc, 9 + bob, { skinHi: '#FFE5CC', skin: '#F4C79B', skinShade: '#D2986A', cheer: isCheer });
      // Haare vorn / Pony
      pc.oval(16, 10 + bob, 6, 3.6, '#7C2D12');
      pc.rect(11, 10 + bob, 3, 5, '#7C2D12');
      pc.rect(18, 10 + bob, 3, 4, '#9A3412');
      pc.rect(13, 8 + bob, 5, 2, '#B45309');
      if (hasGoldenHelmet) drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.2);
      // Prop links: Dampfender Kaffeebecher!
      var cupX = isCheer ? 4 : 3;
      var cupY = isCheer ? (5 + bob) : (23 + bob);
      pc.rect(cupX, cupY, 5, 6, '#F8FAFC');
      pc.rect(cupX, cupY + 2, 5, 2, '#B45309');
      pc.rect(cupX - 1, cupY, 7, 1, '#CBD5E1');
      // Dampfwölkchen
      pc.px(cupX + 1, cupY - 2, '#E2E8F0');
      pc.px(cupX + 3, cupY - 3, '#CBD5E1');
      // Prop rechts: Blaues Massivbau-Skript
      var bkX = isCheer ? 23 : 23;
      var bkY = isCheer ? (6 + bob) : (22 + bob);
      pc.rect(bkX, bkY, 6, 8, '#1D4ED8');
      pc.rect(bkX + 1, bkY + 1, 4, 6, '#3B82F6');
      pc.rect(bkX + 1, bkY + 2, 4, 1, '#FACC15');
      pc.rect(bkX + 5, bkY + 1, 1, 6, '#F8FAFC');

    } else if (charId === 'svenja') {
      // 3. STAHL-SVENJA: Eisenflechterin mit Schweißervisier, Handschuhen & B500B-Stab
      drawHumanLegs(pc, pose, bob, ['#475569', '#334155', '#1E293B'], ['#57534E', '#292524', '#0C0A09']);
      // Robuste Arbeitsjacke + braune Lederschürze
      pc.gradRect(10, 19 + bob, 12, 12, ['#38BDF8', '#0284C7', '#0369A1'], 'h');
      pc.gradRect(11, 21 + bob, 10, 10, ['#92400E', '#78350F', '#451A03'], 'h');
      pc.rect(12, 19 + bob, 2, 3, '#78350F');
      pc.rect(18, 19 + bob, 2, 3, '#78350F');
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 19 + bob, 12, 12);
      // Dicke gelbe Schutzhandschuhe
      drawHumanArms(pc, pose, bob, ['#0284C7', '#0369A1', '#075985'], '#FACC15');
      // Lange blonde/kupferfarbene Haarsträhnen
      pc.rect(10, 12 + bob, 2, 7, '#D97706');
      pc.rect(20, 12 + bob, 2, 7, '#B45309');
      drawHumanFace(pc, 9 + bob, { skinHi: '#FFE5CC', skin: '#F4C79B', skinShade: '#D2986A', cheer: isCheer });
      // Helm + blaues Schweißervisier / Schutzbrille auf der Stirn
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.4);
      } else {
        drawHardHat(pc, 16, 4 + bob, 6.4, {
          hi: '#BAE6FD', light: '#38BDF8', base: '#0284C7', shade: '#0369A1', dark: '#0C4A6E'
        });
      }
      // Schutzbrille/Visier über den Augen
      pc.rect(11, 11 + bob, 10, 3, '#0F172A');
      pc.rect(12, 12 + bob, 3, 2, '#38BDF8');
      pc.px(12, 12 + bob, '#E0F2FE');
      pc.rect(17, 12 + bob, 3, 2, '#38BDF8');
      pc.px(17, 12 + bob, '#E0F2FE');
      // Prop: Gerippter B500B-Bewehrungsstab diagonal in der Hand!
      if (isCheer) {
        pc.line(24, 2, 24, 18, '#94A3B8', 3);
        pc.line(23, 2, 23, 18, '#E2E8F0', 1);
        for (var ry = 3; ry < 17; ry += 3) pc.rect(23, ry, 3, 1, '#334155');
      } else {
        pc.line(24, 11, 29, 31, '#94A3B8', 3);
        pc.line(23, 11, 28, 31, '#E2E8F0', 1);
        for (var r2 = 0; r2 < 6; r2++) {
          pc.rect(24 + Math.round(r2 * 0.8), 13 + r2 * 3, 3, 1, '#334155');
        }
      }

    } else if (charId === 'hinnerk') {
      // 4. KRAN-HINNERK: Hamburger Hafen-Kranführer mit Elbsegler-Mütze, gelbem Ölzeug & Funkgerät
      drawHumanLegs(pc, pose, bob, ['#1E3A5F', '#172554', '#0F172A'], ['#334155', '#1E293B', '#090D16']);
      // Leuchtend gelbes Ölzeug / Hafen-Parka
      pc.gradRect(9, 19 + bob, 14, 13, ['#FEF08A', '#FACC15', '#EAB308', '#CA8A04'], 'h');
      // Hoher Kragen & dunkle Druckknopfleiste
      pc.rect(13, 19 + bob, 6, 2, '#1E293B');
      pc.rect(15, 21 + bob, 2, 11, '#A16207');
      pc.px(16, 23 + bob, '#0F172A');
      pc.px(16, 26 + bob, '#0F172A');
      pc.px(16, 29 + bob, '#0F172A');
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 20 + bob, 12, 11);
      drawHumanArms(pc, pose, bob, ['#FDE047', '#EAB308', '#CA8A04'], '#F1C27D');
      drawHumanFace(pc, 9 + bob, { cheer: isCheer });
      // Seemanns-Bart (graublond)
      pc.rect(11, 16 + bob, 10, 4, '#CBD5E1');
      pc.rect(12, 18 + bob, 8, 2, '#94A3B8');
      pc.rect(13, 16 + bob, 6, 1, '#F1F5F9');
      if (isCheer) pc.rect(14, 17 + bob, 4, 1, '#991B1B');
      // Elbsegler-Mütze (oder Goldhelm bei Siegerehrung)
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.5);
      } else {
        pc.rect(10, 6 + bob, 12, 5, '#1E293B');
        pc.rect(11, 5 + bob, 10, 2, '#334155');
        pc.rect(10, 9 + bob, 12, 1, '#FACC15'); // Goldene Kordel
        pc.rect(9, 10 + bob, 14, 2, '#090D16'); // Schwarzer Lackschirm
        pc.rect(11, 10 + bob, 6, 1, '#475569'); // Glanz auf Schirm
      }
      // Prop: Baustellen-Funkgerät mit Antenne & grüner LED
      var fkX = 24;
      var fkY = isCheer ? (4 + bob) : (22 + bob);
      pc.rect(fkX + 1, fkY - 5, 1, 5, '#CBD5E1');
      pc.rect(fkX, fkY, 4, 7, '#1E293B');
      pc.rect(fkX + 1, fkY + 1, 2, 2, '#334155');
      pc.px(fkX + 2, fkY + 1, '#34D399'); // Funk-LED
      pc.rect(fkX + 1, fkY + 4, 2, 2, '#64748B');

    } else if (charId === 'elena') {
      // 5. ELPHI-ELENA: HafenCity-Architektin mit Brille, schwarzem Rollkragen, weißem Helm & Planrolle
      drawHumanLegs(pc, pose, bob, ['#27272A', '#18181B', '#09090B'], ['#3F3F46', '#18181B', '#09090B']);
      // Schwarzer Rollkragen + eleganter Architektur-Mantel
      pc.gradRect(10, 19 + bob, 12, 13, ['#3F3F46', '#27272A', '#18181B'], 'h');
      pc.rect(13, 18 + bob, 6, 3, '#18181B'); // Rollkragen
      pc.rect(15, 21 + bob, 2, 11, '#09090B');
      pc.px(14, 23 + bob, '#FACC15'); // Minimalistischer Anstecker
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 19 + bob, 12, 12);
      drawHumanArms(pc, pose, bob, ['#3F3F46', '#27272A', '#18181B'], '#F4C79B');
      // Dunkler Bob-Haarschnitt
      pc.rect(10, 11 + bob, 2, 7, '#1E1B2E');
      pc.rect(20, 11 + bob, 2, 7, '#1E1B2E');
      drawHumanFace(pc, 9 + bob, { skinHi: '#FFE5CC', skin: '#F4C79B', skinShade: '#D2986A', cheer: isCheer });
      // Stylische Architekten-Brille
      pc.rect(12, 12 + bob, 4, 3, '#090D16');
      pc.rect(13, 13 + bob, 2, 1, '#E0F2FE');
      pc.rect(16, 13 + bob, 1, 1, '#090D16');
      pc.rect(17, 12 + bob, 4, 3, '#090D16');
      pc.rect(18, 13 + bob, 2, 1, '#E0F2FE');
      // Weißer Designer-Bauhelm (oder Goldhelm)
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.4);
      } else {
        drawHardHat(pc, 16, 4 + bob, 6.4, {
          hi: '#FFFFFF', light: '#F8FAFC', base: '#E2E8F0', shade: '#94A3B8', dark: '#475569'
        });
      }
      // Prop: Goldene Planrolle
      var prX = 24;
      var prY = isCheer ? (3 + bob) : (19 + bob);
      pc.rect(prX, prY, 4, 11, '#E2E8F0');
      pc.rect(prX + 1, prY, 1, 11, '#FFFFFF');
      pc.rect(prX, prY, 4, 2, '#FACC15');
      pc.rect(prX, prY + 9, 4, 2, '#FACC15');

    } else if (charId === 'moertel') {
      // 6. MÖWE MÖRTEL: Freche Hamburger Baustellen-Silbermöwe mit schiefem Helm, Mini-Warnweste & Kelle!
      var mb = bob;
      // Orange Schwimmfüße (Walk-Animation!)
      if (pose === 'walk1') {
        pc.rect(11, 35 + mb, 2, 5, '#EA580C');
        pc.rect(9, 39 + mb, 6, 2, '#F97316');
        pc.rect(18, 35 + mb, 2, 6, '#C2410C');
        pc.rect(17, 40 + mb, 5, 2, '#EA580C');
      } else if (pose === 'walk2') {
        pc.rect(11, 35 + mb, 2, 6, '#C2410C');
        pc.rect(10, 40 + mb, 5, 2, '#EA580C');
        pc.rect(18, 35 + mb, 2, 5, '#EA580C');
        pc.rect(17, 39 + mb, 6, 2, '#F97316');
      } else {
        pc.rect(12, 35 + mb, 2, 6, '#EA580C');
        pc.rect(10, 40 + mb, 6, 2, '#F97316');
        pc.rect(18, 35 + mb, 2, 6, '#EA580C');
        pc.rect(17, 40 + mb, 6, 2, '#F97316');
      }
      // Schwanzfedern hinten links
      pc.poly([[6, 29 + mb], [12, 27 + mb], [11, 33 + mb], [5, 32 + mb]], '#CBD5E1');
      // Rundlicher weißer Möwenkörper
      pc.oval(16, 28 + mb, 7.2, 8.2, '#F8FAFC');
      pc.oval(15, 27 + mb, 5.5, 6.5, '#FFFFFF');
      pc.oval(19, 30 + mb, 3.8, 5.0, '#CBD5E1');
      // Graue Silbermöwen-Flügel (hochflatternd beim Jubeln!)
      if (isCheer) {
        pc.poly([[4, 15 + mb], [12, 22 + mb], [10, 28 + mb], [3, 20 + mb]], '#94A3B8');
        pc.poly([[4, 15 + mb], [7, 17 + mb], [5, 20 + mb], [3, 18 + mb]], '#1E293B'); // Schwarze Flügelspitze
        pc.poly([[28, 15 + mb], [20, 22 + mb], [22, 28 + mb], [29, 20 + mb]], '#94A3B8');
        pc.poly([[28, 15 + mb], [25, 17 + mb], [27, 20 + mb], [29, 18 + mb]], '#1E293B');
      } else {
        pc.oval(9, 27 + mb, 3.2, 5.6, '#94A3B8');
        pc.rect(7, 30 + mb, 3, 3, '#1E293B');
        pc.oval(23, 27 + mb, 3.2, 5.6, '#64748B');
        pc.rect(22, 30 + mb, 3, 3, '#1E293B');
      }
      // Mini-Warnweste auf der Brust (oder Goldene Warnweste!)
      if (hasGoldenVest) {
        drawGoldenVestOverlay(pc, 11, 22 + mb, 10, 9);
      } else {
        pc.gradRect(11, 22 + mb, 10, 9, ['#F97316', '#EA580C', '#C2410C'], 'h');
        pc.rect(11, 25 + mb, 10, 2, '#FEF08A');
        pc.rect(11, 26 + mb, 10, 1, '#F8FAFC');
        pc.rect(11, 29 + mb, 10, 1, '#F8FAFC');
      }
      // Weißer Möwenkopf
      pc.oval(16, 15 + mb, 5.6, 5.4, '#FFFFFF');
      pc.oval(18, 16 + mb, 3.2, 4.0, '#E2E8F0');
      // Freche Augen
      pc.rect(13, 14 + mb, 2, 2, '#090D16');
      pc.px(13, 14 + mb, '#FFFFFF');
      pc.rect(18, 14 + mb, 2, 2, '#090D16');
      pc.px(18, 14 + mb, '#FFFFFF');
      // Gelb-oranger Schnabel mit rotem Silbermöwen-Fleck!
      pc.poly([[15, 16 + mb], [24, 17 + mb], [15, 19 + mb]], '#FACC15');
      pc.rect(16, 17 + mb, 7, 1, '#F97316');
      pc.px(21, 18 + mb, '#EF4444'); // Typischer roter Fleck am Unterschnabel!
      // Schief sitzender gelber Bauhelm (oder Goldhelm!)
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 15, 5 + mb, 5.8);
      } else {
        drawHardHat(pc, 15, 6 + mb, 5.6, {
          hi: '#FEF08A', light: '#FACC15', base: '#EAB308', shade: '#CA8A04', dark: '#854D0E'
        });
      }
      // Prop: Maurerkelle im rechten Flügel
      var trX = isCheer ? 25 : 24;
      var trY = isCheer ? (11 + mb) : (23 + mb);
      pc.rect(trX, trY + 4, 2, 4, '#92400E'); // Holzgriff
      pc.poly([[trX + 1, trY - 2], [trX + 5, trY + 4], [trX - 2, trY + 4]], '#CBD5E1');
      pc.px(trX + 1, trY, '#FFFFFF');

    } else if (charId === 'bot') {
      // 7. B500B-BOT: 64-Bit-Vermessungs- & Bewehrungs-Roboter
      // Roboter-Beine & Raupenfüße
      var ly = 32 + bob;
      var lOff = pose === 'walk1' ? -1 : (pose === 'walk2' ? 1 : 0);
      pc.gradRect(10, ly + lOff, 4, 7, ['#94A3B8', '#64748B', '#334155'], 'h');
      pc.gradRect(18, ly - lOff, 4, 7, ['#94A3B8', '#64748B', '#334155'], 'h');
      pc.rect(8, ly + 6 + lOff, 7, 4, '#1E293B');
      pc.rect(9, ly + 7 + lOff, 5, 2, '#475569');
      pc.rect(17, ly + 6 - lOff, 7, 4, '#1E293B');
      pc.rect(18, ly + 7 - lOff, 5, 2, '#475569');
      // Gepanzerter Rumpf mit gelb-schwarzen Warnstreifen
      pc.gradRect(9, 20 + bob, 14, 12, ['#CBD5E1', '#64748B', '#475569', '#334155'], 'h');
      // Brust-Display
      pc.rect(12, 22 + bob, 8, 4, '#0F172A');
      pc.rect(13, 23 + bob, 6, 2, '#06B6D4');
      pc.px(14, 23 + bob, '#ECFEFF');
      // Warn-Chevrons unten
      for (var hx = 10; hx < 22; hx += 2) {
        pc.rect(hx, 28 + bob, 2, 3, (hx % 4 === 0) ? '#FACC15' : '#0F172A');
      }
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 9, 20 + bob, 14, 12);
      // Roboter-Arme mit Greifzange
      if (isCheer) {
        pc.rect(5, 11 + bob, 4, 11, '#64748B');
        pc.rect(5, 8 + bob, 4, 3, '#FACC15');
        pc.rect(23, 11 + bob, 4, 11, '#64748B');
        pc.rect(23, 8 + bob, 4, 3, '#FACC15');
      } else {
        pc.rect(6, 21 + bob, 3, 9, '#64748B');
        pc.rect(5, 29 + bob, 4, 3, '#FACC15');
        pc.rect(23, 21 + bob, 3, 9, '#64748B');
        // Greifer rechts
        pc.rect(24, 29 + bob, 4, 2, '#CBD5E1');
        pc.px(27, 28 + bob, '#FACC15');
        pc.px(27, 31 + bob, '#FACC15');
      }
      // Roboter-Kopf mit cyan Laser-Visier
      pc.gradRect(9, 9 + bob, 14, 10, ['#E2E8F0', '#94A3B8', '#64748B', '#475569'], 'h');
      pc.rect(10, 12 + bob, 12, 4, '#090D16');
      pc.rect(11, 13 + bob, 10, 2, '#06B6D4');
      pc.rect(12, 13 + bob, 4, 1, '#A5F3FC'); // Laser-Glanz
      if (isCheer) {
        pc.px(13, 13 + bob, '#FFFFFF');
        pc.px(18, 13 + bob, '#FFFFFF');
      }
      // Gelbe Rundum-Warnleuchte oben (oder Goldener Bauhelm!)
      if (hasGoldenHelmet) {
        drawGoldenHelmetOverlay(pc, 16, 4 + bob, 6.8);
      } else {
        pc.rect(15, 7 + bob, 2, 2, '#334155');
        pc.rect(13, 3 + bob, 6, 4, '#FACC15');
        pc.rect(14, 4 + bob, 4, 2, '#FEF9C3');
        pc.px(15, 4 + bob, '#FFFFFF');
      }

    } else if (charId === 'lukas') {
      // 8. PROFESSOR-LUKAS: Dunkle Haare mit grauen Strähnen, Brille, lockeres Sakko & Beton-Spannungs-Dehnungs-Diagramm!
      drawHumanLegs(pc, pose, bob, ['#475569', '#334155', '#1E293B'], ['#78350F', '#451A03', '#1C0A00']);
      // Lockeres dunkelblau-anthrazit Sakko über hellem Hemd (offener Kragen, kein steifer Schlips)
      pc.gradRect(9, 19 + bob, 14, 13, ['#475E88', '#33486E', '#233454', '#18243C'], 'h');
      // Helles Hemd in der Mitte (V-Öffnung)
      pc.poly([[13, 19 + bob], [19, 19 + bob], [17, 29 + bob], [15, 29 + bob]], '#F1F5F9');
      pc.rect(15, 19 + bob, 2, 2, '#F1C27D'); // Locker offener Hemdkragen
      // Revers (Lapels)
      pc.line(12, 19 + bob, 14, 27 + bob, '#18243C', 2);
      pc.line(19, 19 + bob, 17, 27 + bob, '#18243C', 2);
      // Einstecktuch-Akzent
      pc.rect(11, 22 + bob, 2, 1, '#38BDF8');
      if (hasGoldenVest) drawGoldenVestOverlay(pc, 10, 19 + bob, 12, 12);
      // Sakko-Ärmel
      drawHumanArms(pc, pose, bob, ['#475E88', '#33486E', '#1E2D4A'], '#F1C27D');
      // Gesicht
      drawHumanFace(pc, 9 + bob, { skinHi: '#FCE0C2', skin: '#F1C27D', skinShade: '#C88D55', cheer: isCheer });
      // Dunkle Haare mit ein paar grauen Strähnen!
      pc.oval(16, 9 + bob, 6.2, 3.6, '#1E2430');
      pc.rect(10, 8 + bob, 12, 4, '#242B3A');
      pc.rect(10, 10 + bob, 2, 4, '#1E2430');
      pc.rect(20, 10 + bob, 2, 4, '#1E2430');
      // Markante graue Strähnen an den Schläfen & im Deckhaar!
      pc.rect(10, 11 + bob, 2, 2, '#94A3B8');
      pc.px(11, 10 + bob, '#CBD5E1');
      pc.rect(20, 11 + bob, 2, 2, '#94A3B8');
      pc.px(20, 10 + bob, '#CBD5E1');
      pc.line(13, 7 + bob, 16, 8 + bob, '#CBD5E1', 1);
      pc.line(17, 7 + bob, 19, 9 + bob, '#94A3B8', 1);
      // Brille (dunkler Rahmen, helle Gläser)
      pc.rect(12, 12 + bob, 4, 3, '#0F172A');
      pc.rect(13, 13 + bob, 2, 1, '#BAE6FD');
      pc.px(13, 13 + bob, '#0F172A');
      pc.px(14, 13 + bob, '#E0F2FE');
      pc.rect(16, 13 + bob, 1, 1, '#0F172A');
      pc.rect(17, 12 + bob, 4, 3, '#0F172A');
      pc.rect(18, 13 + bob, 2, 1, '#BAE6FD');
      pc.px(18, 13 + bob, '#0F172A');
      pc.px(19, 13 + bob, '#E0F2FE');
      if (hasGoldenHelmet) drawGoldenHelmetOverlay(pc, 16, 3 + bob, 6.4);

      // SIGNATURE-PROP: Spannungs-Dehnungs-Diagramm von Beton (σ-ε Parabel-Rechteck!) in der Hand!
      var dgX = 21;
      var dgY = isCheer ? (4 + bob) : (20 + bob);
      // Tafel / Diagramm-Karte (10x10)
      pc.rect(dgX, dgY, 10, 10, '#334155');
      pc.rect(dgX + 1, dgY + 1, 8, 8, '#F8FAFC');
      // Koordinatenachsen (σ vertikal links, ε horizontal unten)
      pc.line(dgX + 2, dgY + 2, dgX + 2, dgY + 7, '#0F172A', 1);
      pc.line(dgX + 2, dgY + 7, dgX + 8, dgY + 7, '#0F172A', 1);
      // Beton Parabel-Rechteck-Kurve (EC2 σ_c - ε_c!) in kräftigem Rot-Orange
      pc.px(dgX + 2, dgY + 7, '#DC2626');
      pc.px(dgX + 3, dgY + 5, '#DC2626');
      pc.px(dgX + 4, dgY + 3, '#EF4444');
      pc.px(dgX + 5, dgY + 3, '#EF4444');
      pc.px(dgX + 6, dgY + 3, '#EF4444');
      pc.px(dgX + 7, dgY + 3, '#DC2626');
      // Subtile Füllung unter der Parabel-Rechteck-Kurve
      pc.rect(dgX + 4, dgY + 4, 4, 3, '#FECACA');
      pc.px(dgX + 3, dgY + 6, '#FECACA');
    }

    pc.outline('#090D16');
    return pc;
  }

  // 64-Bit TUHH-Prüfstatiker NPC (32x44) für die Siegerehrung
  function buildInspectorBuffer(pose) {
    pose = pose || 'idle';
    var pc = new PixelCanvas(32, 44);
    var bob = pose === 'walk1' || pose === 'walk2' ? -1 : 0;
    drawHumanLegs(pc, pose, bob, ['#334155', '#1E293B', '#0F172A'], ['#334155', '#0F172A', '#05080F']);
    // Dunkelblauer Prüfingenieur-Anzug + TUHH-Teal-Krawatte
    pc.gradRect(10, 19 + bob, 12, 12, ['#274B7A', '#1E3A5F', '#142944', '#0F1F38'], 'h');
    pc.rect(14, 19 + bob, 4, 6, '#F8FAFC');
    pc.rect(15, 20 + bob, 2, 8, '#2EC4B6');
    pc.px(15, 20 + bob, '#7CE8DE');
    drawHumanArms(pc, pose, bob, ['#274B7A', '#1E3A5F', '#0F1F38'], '#F1C27D');
    drawHumanFace(pc, 9 + bob, { cheer: false });
    // Silbergrauer Schnurrbart & Brille
    pc.rect(13, 16 + bob, 6, 2, '#CBD5E1');
    pc.rect(12, 12 + bob, 4, 3, '#0F172A');
    pc.rect(13, 13 + bob, 2, 1, '#38BDF8');
    pc.rect(17, 12 + bob, 4, 3, '#0F172A');
    pc.rect(18, 13 + bob, 2, 1, '#38BDF8');
    // Weißer TUHH-Prüfhelm mit Teal-Streifen
    drawHardHat(pc, 16, 4 + bob, 6.4, {
      hi: '#FFFFFF', light: '#F1F5F9', base: '#E2E8F0', shade: '#94A3B8', dark: '#64748B'
    });
    pc.rect(14, 4 + bob, 4, 6, '#2EC4B6');
    pc.rect(15, 4 + bob, 2, 5, '#7CE8DE');
    pc.outline('#090D16');
    return pc;
  }

  // =========================================================================
  // 64-BIT TROPHÄEN (32x28 Goldener Bauhelm, 32x32 Goldene Warnweste)
  // =========================================================================
  function buildGoldenHelmetTrophy() {
    var pc = new PixelCanvas(32, 28);
    // Helmkuppel (reich schattiert)
    pc.oval(16, 14, 12.2, 9.8, '#EAB308');
    pc.oval(14, 12, 9.5, 7.6, '#FACC15');
    pc.oval(12, 10, 6.0, 4.6, '#FDE047');
    pc.oval(11, 9, 3.2, 2.2, '#FEF9C3');
    // Schattenseite rechts
    pc.oval(22, 16, 4.5, 5.8, '#CA8A04');
    // Erhabener Mittelgrat
    pc.gradRect(14, 3, 4, 14, ['#FEF9C3', '#FDE047', '#FACC15', '#CA8A04'], 'h');
    pc.rect(10, 6, 2, 10, '#FDE047');
    pc.rect(20, 6, 2, 10, '#CA8A04');
    // Krempe / Schirm mit 2.5D-Bevel
    pc.rect(2, 19, 28, 4, '#CA8A04');
    pc.rect(2, 19, 28, 2, '#FACC15');
    pc.rect(4, 19, 14, 1, '#FEF9C3');
    pc.rect(3, 22, 26, 1, '#92400E');
    // Kinnriemen
    pc.rect(9, 23, 2, 3, '#92400E');
    pc.rect(21, 23, 2, 3, '#92400E');
    pc.rect(9, 25, 14, 2, '#B45309');
    // Funkelstern
    pc.px(8, 7, '#FFFFFF');
    pc.px(7, 7, '#FEF9C3');
    pc.px(9, 7, '#FEF9C3');
    pc.px(8, 6, '#FEF9C3');
    pc.px(8, 8, '#FEF9C3');
    pc.outline('#271A04');
    return pc;
  }

  function buildGoldenVestTrophy() {
    var pc = new PixelCanvas(32, 32);
    // Schulterträger
    pc.gradRect(5, 3, 7, 8, ['#FEF08A', '#FACC15', '#CA8A04'], 'h');
    pc.gradRect(20, 3, 7, 8, ['#FDE047', '#EAB308', '#A16207'], 'h');
    // Hauptkörper der Warnweste
    pc.gradRect(4, 9, 24, 19, ['#FEF08A', '#FACC15', '#EAB308', '#CA8A04'], 'h');
    // V-Ausschnitt aussparen
    for (var vy = 3; vy <= 12; vy++) {
      var half = Math.max(0, Math.round(5 - (vy - 3) * 0.55));
      for (var vx = 16 - half; vx <= 15 + half; vx++) {
        pc.px(vx, vy, null);
      }
    }
    // Reißverschluss Mitte
    pc.rect(15, 12, 2, 16, '#92400E');
    pc.px(15, 13, '#FEF9C3');
    // Senkrechte & waagerechte Reflexstreifen (64-Bit Silberglanz)
    pc.rect(7, 4, 3, 13, '#F8FAFC');
    pc.rect(9, 4, 1, 13, '#CBD5E1');
    pc.rect(22, 4, 3, 13, '#F8FAFC');
    pc.rect(24, 4, 1, 13, '#CBD5E1');
    pc.rect(4, 15, 24, 3, '#F8FAFC');
    pc.rect(4, 17, 24, 1, '#CBD5E1');
    pc.rect(4, 21, 24, 3, '#F8FAFC');
    pc.rect(4, 23, 24, 1, '#CBD5E1');
    // Brusttaschen & Saum
    pc.rect(6, 25, 6, 3, '#A16207');
    pc.rect(20, 25, 6, 3, '#A16207');
    pc.rect(4, 28, 24, 1, '#92400E');
    pc.outline('#1F1604');
    return pc;
  }

  // =========================================================================
  // 64-BIT HAMBURGER WAHRZEICHEN-GEBÄUDE (32x28)
  // =========================================================================
  function buildStage1Sprite() {
    var pc = new PixelCanvas(32, 28);
    // 2.5D Betonfundament mit Schalungsbrettern & Anschlussbewehrung
    // Herausragende B500B-Anschlussstäbe mit Haken
    var xs = [7, 13, 19, 25];
    for (var i = 0; i < xs.length; i++) {
      var bx = xs[i];
      pc.rect(bx, 5, 2, 10, '#F97316');
      pc.rect(bx, 5, 1, 10, '#FDBA74');
      pc.rect(bx - 1, 4, 4, 2, '#EA580C');
      pc.rect(bx - 1, 9, 4, 1, '#CBD5E1'); // Bügel-Verbindung
    }
    // Obere 2.5D-Betonfläche
    pc.poly([[3, 14], [29, 14], [31, 17], [1, 17]], '#94A3B8');
    pc.rect(4, 15, 24, 1, '#CBD5E1');
    // Frontfläche Beton + Körnung
    pc.gradRect(2, 17, 28, 8, ['#64748B', '#475569', '#334155'], 'v');
    for (var gx = 5; gx < 28; gx += 4) {
      pc.px(gx, 19 + (gx % 3), '#94A3B8');
      pc.px(gx + 1, 22 - (gx % 2), '#1E293B');
    }
    // Holzschalung an den Seiten
    pc.rect(1, 16, 2, 9, '#92400E');
    pc.rect(29, 16, 2, 9, '#78350F');
    pc.outline('#090E17');
    return pc;
  }

  function buildDistrictBuilding(districtId, stage) {
    var pc = new PixelCanvas(32, 28);

    if (districtId === 'd1') {
      // B1: Speicherstadt-Giebel & Kaimauer
      if (stage === 2) {
        // Kran links + halbfertiger Backstein-Giebel rechts
        pc.rect(5, 3, 3, 19, '#EAB308');
        pc.rect(2, 3, 13, 2, '#FACC15');
        pc.rect(6, 5, 1, 16, '#854D0E');
        pc.rect(12, 5, 1, 7, '#CBD5E1');
        // Backsteinbau im Bau
        pc.poly([[15, 11], [21, 5], [27, 11]], '#7C3329');
        pc.gradRect(14, 11, 14, 11, ['#993D31', '#7C3329', '#5C261F'], 'h');
        pc.rect(16, 13, 3, 4, '#38BDF8');
        pc.rect(22, 13, 3, 4, '#38BDF8');
        // Kaimauer + Fleet-Wasser
        pc.rect(2, 21, 28, 3, '#64748B');
        pc.rect(2, 24, 28, 2, '#1D4ED8');
        pc.rect(6, 25, 8, 1, '#38BDF8');
      } else {
        // Fertiges Speicherstadt-Kontorhaus mit grünem Kupfer-Türmchen & goldenem Stern!
        pc.rect(15, 1, 2, 3, '#FACC15');
        pc.poly([[13, 7], [16, 3], [19, 7]], '#2EC4B6');
        pc.poly([[8, 13], [16, 6], [24, 13]], '#993D31');
        pc.gradRect(5, 12, 22, 11, ['#A84335', '#7C3329', '#5C261F'], 'h');
        // Erleuchtete Speicher-Bogenfenster
        for (var wx = 8; wx <= 22; wx += 5) {
          pc.rect(wx, 14, 3, 3, '#FDE047');
          pc.px(wx, 14, '#FEF9C3');
          pc.rect(wx, 19, 3, 3, '#FACC15');
        }
        pc.rect(3, 23, 26, 2, '#475569');
        pc.rect(3, 25, 26, 1, '#38BDF8');
      }
    } else if (districtId === 'd2') {
      // B2: St.-Pauli-Bunker / Alter Elbtunnel
      if (stage === 2) {
        pc.rect(5, 2, 3, 18, '#EAB308');
        pc.rect(3, 2, 11, 2, '#FACC15');
        pc.gradRect(6, 9, 20, 15, ['#64748B', '#475569', '#334155'], 'h');
        // Elbtunnel-Bogen mit Schalung & Bewehrung
        pc.oval(16, 21, 5.5, 6.2, '#0F172A');
        pc.rect(10, 21, 12, 4, '#0F172A');
        pc.rect(9, 13, 14, 2, '#38BDF8');
        pc.rect(4, 24, 24, 2, '#1E293B');
      } else {
        // St.-Pauli-Bunker mit begrünter Kuppel/Flaktürmen & leuchtendem Portal
        pc.rect(4, 3, 5, 6, '#34D399');
        pc.rect(23, 3, 5, 6, '#34D399');
        pc.rect(10, 5, 12, 3, '#10B981');
        pc.gradRect(3, 8, 26, 16, ['#94A3B8', '#64748B', '#475569', '#334155'], 'h');
        pc.rect(6, 11, 4, 3, '#FDE047');
        pc.rect(14, 11, 4, 3, '#FDE047');
        pc.rect(22, 11, 4, 3, '#FDE047');
        // Leuchtendes Elbtunnel-Portal
        pc.oval(16, 21, 5, 5, '#1E293B');
        pc.rect(12, 19, 8, 5, '#0F172A');
        pc.rect(14, 20, 4, 3, '#38BDF8');
        pc.rect(2, 24, 28, 2, '#1E293B');
      }
    } else if (districtId === 'd3') {
      // B3: Köhlbrandbrücke Pylon & Schrägseile
      if (stage === 2) {
        pc.line(11, 4, 8, 23, '#94A3B8', 2);
        pc.line(21, 4, 24, 23, '#94A3B8', 2);
        pc.rect(10, 10, 12, 2, '#64748B');
        pc.line(11, 6, 3, 18, '#38BDF8', 1);
        pc.line(21, 6, 29, 18, '#38BDF8', 1);
        pc.rect(2, 18, 28, 3, '#475569');
        pc.rect(2, 20, 28, 2, '#FACC15');
        pc.rect(2, 24, 28, 2, '#1D4ED8');
      } else {
        // Fertige beleuchtete Köhlbrandbrücke
        pc.px(11, 2, '#FACC15');
        pc.px(21, 2, '#FACC15');
        pc.line(11, 3, 8, 23, '#CBD5E1', 2);
        pc.line(21, 3, 24, 23, '#CBD5E1', 2);
        pc.rect(10, 9, 12, 2, '#94A3B8');
        pc.rect(9, 15, 14, 2, '#64748B');
        for (var c = 1; c <= 4; c++) {
          pc.line(11, 5 + c, Math.max(2, 11 - c * 3), 18, '#E2E8F0', 1);
          pc.line(21, 5 + c, Math.min(29, 21 + c * 3), 18, '#E2E8F0', 1);
        }
        pc.rect(2, 18, 28, 3, '#334155');
        for (var lx = 4; lx <= 26; lx += 4) pc.rect(lx, 19, 2, 1, '#FDE047');
        pc.rect(2, 24, 28, 2, '#1D4ED8');
        pc.rect(6, 25, 16, 1, '#38BDF8');
      }
    } else if (districtId === 'd4') {
      // B4: Michel-Turm & Hochhaus
      if (stage === 2) {
        pc.rect(14, 2, 3, 8, '#FACC15');
        pc.rect(10, 3, 12, 2, '#FACC15');
        pc.gradRect(9, 10, 14, 15, ['#64748B', '#475569', '#334155'], 'h');
        pc.rect(11, 12, 10, 2, '#38BDF8');
        pc.rect(11, 17, 10, 2, '#38BDF8');
        pc.rect(5, 24, 22, 2, '#1E293B');
      } else {
        // Hamburger Michel mit Kupferkuppel & goldener Uhr!
        pc.rect(15, 1, 2, 3, '#FACC15');
        pc.poly([[12, 8], [16, 3], [20, 8]], '#2EC4B6');
        pc.rect(13, 8, 6, 4, '#5EEAD4');
        pc.rect(14, 9, 4, 2, '#FDE047'); // Laterne
        pc.gradRect(10, 12, 12, 13, ['#A84335', '#7C3329', '#5C261F'], 'h');
        // Goldene Turmuhr
        pc.oval(16, 16, 2.5, 2.5, '#FACC15');
        pc.px(16, 16, '#090E17');
        // Fenster & Basis
        pc.rect(12, 20, 3, 4, '#FDE047');
        pc.rect(17, 20, 3, 4, '#FDE047');
        pc.rect(6, 24, 20, 2, '#475569');
      }
    } else if (districtId === 'd5') {
      // B5: Elbphilharmonie-Welle
      if (stage === 2) {
        pc.rect(6, 2, 3, 12, '#EAB308');
        pc.rect(4, 2, 12, 2, '#FACC15');
        // Glasaufbau halb fertig
        pc.gradRect(5, 8, 22, 8, ['#38BDF8', '#2563EB', '#1D4ED8'], 'v');
        pc.rect(18, 6, 8, 3, '#7DD3FC');
        pc.rect(4, 16, 24, 2, '#FACC15'); // Plaza
        pc.gradRect(4, 18, 24, 7, ['#993D31', '#7C3329', '#5C261F'], 'h');
      } else {
        // Vollendete Elbphilharmonie!
        // Wellen-Dachlinie
        pc.poly([[3, 10], [6, 4], [11, 8], [16, 6], [21, 8], [26, 3], [29, 9], [29, 15], [3, 15]], '#1D4ED8');
        pc.poly([[4, 10], [6, 5], [11, 9], [16, 7], [21, 9], [26, 4], [28, 9], [28, 12], [4, 12]], '#38BDF8');
        pc.px(6, 3, '#FEF08A');
        pc.px(26, 2, '#FEF08A');
        // Funkelnde Glasfassaden-Fenster
        for (var ex = 6; ex <= 24; ex += 4) {
          pc.rect(ex, 10, 2, 2, '#E0F2FE');
          pc.rect(ex + 1, 13, 2, 2, '#FEF08A');
        }
        // Goldene Plaza-Fuge
        pc.rect(3, 15, 26, 2, '#FACC15');
        pc.rect(5, 15, 22, 1, '#FEF08A');
        // Backstein-Kaispeicher A
        pc.gradRect(3, 17, 26, 8, ['#A84335', '#7C3329', '#5C261F'], 'h');
        for (var kx = 6; kx <= 24; kx += 4) {
          pc.rect(kx, 19, 2, 2, '#FDE68A');
          pc.rect(kx, 22, 2, 2, '#F59E0B');
        }
      }
    } else {
      // Generischer Fallback
      pc.gradRect(6, 6, 20, 19, ['#64748B', '#475569', '#334155'], 'h');
      pc.rect(10, 10, 4, 4, '#FDE047');
      pc.rect(18, 10, 4, 4, '#FDE047');
    }

    pc.outline('#090E17');
    return pc;
  }

  // =========================================================================
  // 64-BIT SPEZIALFELD-ICONS (28x24)
  // =========================================================================
  function buildSpecialIcon(kind) {
    var pc = new PixelCanvas(28, 24);
    if (kind === 'start') {
      // Goldene Euro-Münze + Glanz
      pc.oval(14, 12, 9.5, 9.5, '#EAB308');
      pc.oval(13, 11, 7.6, 7.6, '#FACC15');
      pc.oval(12, 10, 5.2, 5.2, '#FEF08A');
      // €-Symbol
      pc.rect(12, 7, 6, 2, '#92400E');
      pc.rect(11, 9, 2, 6, '#92400E');
      pc.rect(12, 15, 6, 2, '#92400E');
      pc.rect(9, 10, 7, 1, '#92400E');
      pc.rect(9, 13, 7, 1, '#92400E');
    } else if (kind === 'tuhh_event') {
      // 64-Bit Energie-Blitz
      pc.poly([[16, 2], [7, 13], [13, 13], [10, 22], [21, 10], [15, 10]], '#FACC15');
      pc.poly([[15, 4], [9, 12], [14, 12], [12, 19], [18, 11], [14, 11]], '#FEF08A');
      pc.px(14, 6, '#FFFFFF');
    } else if (kind === 'ec2_event') {
      // EC2-Prüf-Klemmbrett mit grünem Häkchen
      pc.gradRect(5, 3, 18, 19, ['#64748B', '#475569', '#334155'], 'h');
      pc.rect(10, 1, 8, 3, '#FACC15');
      pc.rect(7, 6, 14, 14, '#F8FAFC');
      pc.rect(9, 8, 10, 2, '#94A3B8');
      pc.rect(9, 11, 7, 2, '#94A3B8');
      // Grüner Prüfstempel-Haken
      pc.line(10, 16, 13, 18, '#10B981', 2);
      pc.line(13, 18, 19, 12, '#34D399', 2);
    } else if (kind === 'depot') {
      // Stahl-Doppel-T-Träger + Bewehrungsbündel
      pc.gradRect(4, 4, 20, 4, ['#E2E8F0', '#94A3B8', '#64748B'], 'v');
      pc.gradRect(11, 8, 6, 8, ['#CBD5E1', '#64748B', '#334155'], 'h');
      pc.gradRect(4, 16, 20, 4, ['#94A3B8', '#64748B', '#334155'], 'v');
      pc.rect(6, 5, 16, 1, '#FFFFFF');
    } else if (kind === 'bib') {
      // Aufgeschlagenes TUHH-EC2-Skriptbuch
      pc.rect(2, 5, 11, 14, '#1D4ED8');
      pc.rect(15, 5, 11, 14, '#1D4ED8');
      pc.rect(4, 6, 9, 12, '#F8FAFC');
      pc.rect(15, 6, 9, 12, '#E2E8F0');
      pc.rect(13, 6, 2, 13, '#0F172A');
      for (var ly = 8; ly <= 15; ly += 3) {
        pc.rect(5, ly, 6, 1, '#64748B');
        pc.rect(17, ly, 6, 1, '#64748B');
      }
      pc.rect(19, 6, 2, 15, '#EF4444'); // Lesezeichen
    } else if (kind === 'richtfest') {
      // Richtkranz mit Goldkrone & Bändern
      pc.oval(14, 10, 8.2, 8.2, '#10B981');
      pc.oval(14, 10, 7.0, 7.0, '#34D399');
      pc.oval(14, 10, 3.6, 3.6, null);
      pc.rect(10, 2, 8, 3, '#FACC15');
      pc.px(11, 1, '#FEF08A');
      pc.px(14, 1, '#FEF08A');
      pc.px(17, 1, '#FEF08A');
      // Bänder
      pc.rect(10, 17, 3, 6, '#EF4444');
      pc.rect(15, 17, 3, 6, '#F8FAFC');
    } else if (kind === 'baustopp') {
      // Achteckiges rotes Baustopp-Schild mit Absperrbalken
      pc.oval(14, 12, 9.5, 9.5, '#DC2626');
      pc.oval(13, 11, 7.8, 7.8, '#EF4444');
      pc.rect(6, 10, 16, 4, '#F8FAFC');
      pc.rect(9, 10, 3, 4, '#DC2626');
      pc.rect(16, 10, 3, 4, '#DC2626');
    }
    pc.outline('#090E17');
    return pc;
  }

  // =========================================================================
  // SPRITE-CACHE & ÖFFENTLICHE API
  // =========================================================================
  var spriteCache = null;
  var charSpriteCache = {};

  function getCharacterSprite(charIdOrIdx, pose, hasGoldenHelmet, hasGoldenVest, scale) {
    if (typeof document === 'undefined') return null;
    var cid = resolveCharacterId(charIdOrIdx);
    pose = pose || 'idle';
    scale = scale || 3;
    var key = cid + '|' + pose + '|' + (hasGoldenHelmet ? 'H' : '0') + '|' + (hasGoldenVest ? 'V' : '0') + '|s' + scale;
    if (charSpriteCache[key]) return charSpriteCache[key];
    var buf = buildCharacterBuffer(cid, pose, !!hasGoldenHelmet, !!hasGoldenVest);
    var compiled = buf.toCanvas(scale);
    charSpriteCache[key] = compiled;
    return compiled;
  }

  // Rückwärtskompatibler Wrapper (unterstützt characterId ODER alten colorIdx)
  function getWorkerVariant(charOrColorIdx, pose, hasGoldenHelmet, hasGoldenVest) {
    return getCharacterSprite(charOrColorIdx, pose, hasGoldenHelmet, hasGoldenVest, 3);
  }

  function getSprites() {
    if (spriteCache || typeof document === 'undefined') return spriteCache;

    var characters = {};
    for (var i = 0; i < CHARACTERS.length; i++) {
      var cid = CHARACTERS[i].id;
      characters[cid] = {
        idle: getCharacterSprite(cid, 'idle', false, false, 3),
        walk1: getCharacterSprite(cid, 'walk1', false, false, 3),
        walk2: getCharacterSprite(cid, 'walk2', false, false, 3),
        cheer: getCharacterSprite(cid, 'cheer', false, false, 3)
      };
    }

    // Legacy workers map (falls bestehender Code auf sprites.workers[pc.id] zugreift)
    var workers = {};
    var workersWalk1 = {};
    var workersWalk2 = {};
    var workersCheer = {};
    for (var c = 0; c < PLAYER_COLORS.length; c++) {
      var pc = PLAYER_COLORS[c];
      var defId = DEFAULT_CHAR_ORDER[c];
      workers[pc.id] = characters[defId].idle;
      workersWalk1[pc.id] = characters[defId].walk1;
      workersWalk2[pc.id] = characters[defId].walk2;
      workersCheer[pc.id] = characters[defId].cheer;
    }

    var byDistrict = {};
    var dKeys = ['d1', 'd2', 'd3', 'd4', 'd5'];
    for (var d = 0; d < dKeys.length; d++) {
      var dk = dKeys[d];
      byDistrict[dk] = {
        stage2: buildDistrictBuilding(dk, 2).toCanvas(2),
        stage3: buildDistrictBuilding(dk, 3).toCanvas(2)
      };
    }

    var specials = {};
    var sKeys = ['start', 'tuhh_event', 'ec2_event', 'depot', 'bib', 'richtfest', 'baustopp'];
    for (var s = 0; s < sKeys.length; s++) {
      specials[sKeys[s]] = buildSpecialIcon(sKeys[s]).toCanvas(2);
    }

    spriteCache = {
      helmet: buildGoldenHelmetTrophy().toCanvas(3),
      vest: buildGoldenVestTrophy().toCanvas(3),
      characters: characters,
      workers: workers,
      workersWalk1: workersWalk1,
      workersWalk2: workersWalk2,
      workersCheer: workersCheer,
      inspector: buildInspectorBuffer('idle').toCanvas(3),
      inspectorWalk1: buildInspectorBuffer('walk1').toCanvas(3),
      inspectorWalk2: buildInspectorBuffer('walk2').toCanvas(3),
      stage1: buildStage1Sprite().toCanvas(2),
      stage2: buildDistrictBuilding('d4', 2).toCanvas(2),
      stage3: buildDistrictBuilding('d4', 3).toCanvas(2),
      byDistrict: byDistrict,
      specials: specials
    };
    return spriteCache;
  }

  // =========================================================================
  // 64-BIT PIXEL-VIGNETTE FÜR TUHH- & HAMBURG-EREIGNISKARTEN (HD 160x120)
  // =========================================================================
  function renderEventVignette(canvas, card) {
    if (!canvas || !card) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    // 64-Bit Nachthimmel mit feinem Dithering & Sternen
    var skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#070C18');
    skyGrad.addColorStop(0.55, '#13223E');
    skyGrad.addColorStop(1, '#1A2D4F');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Feine Sterne
    ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
    var starCoords = [[12, 10], [34, 16], [58, 8], [88, 14], [116, 9], [142, 18], [74, 22]];
    for (var si = 0; si < starCoords.length; si++) {
      ctx.fillRect(Math.round(starCoords[si][0] * (w / 160)), Math.round(starCoords[si][1] * (h / 120)), 2, 2);
    }

    ctx.save();
    ctx.scale(w / 160, h / 120);

    var id = card.id || '';
    var kind = card.kind || '';

    if (id === 'hh-18' || kind === 'sturmflut') {
      // Sturmflut am Hamburger Fischmarkt
      ctx.fillStyle = '#0F2557';
      ctx.fillRect(0, 68, 160, 52);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, 74, 160, 46);
      // Kaimauer + Warnlaterne links
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 78, 44, 42);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 76, 46, 5);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(14, 44, 4, 32);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath(); ctx.arc(16, 42, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(12, 38, 8, 8);
      // Schäumende 64-Bit Sturmwellen
      for (var wx = 20; wx < 160; wx += 22) {
        var crestY = 58 + ((wx % 44 === 0) ? 0 : 7);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(wx, crestY, 18, 12);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(wx + 2, crestY, 12, 4);
        ctx.fillRect(wx - 3, crestY - 4, 4, 4);
      }
    } else if (id === 'hh-17') {
      // S-Bahn S3 / S5 Harburg über Stahlbrücke
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 88, 160, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 86, 160, 4);
      // S-Bahn Wagen
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(14, 42, 132, 42);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(16, 44, 128, 36);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(16, 68, 128, 8);
      // Fenster mit Lichtschein
      for (var fx = 24; fx <= 104; fx += 26) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(fx - 1, 49, 20, 16);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(fx, 50, 18, 14);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(fx + 2, 51, 5, 11);
      }
      // Scheinwerfer + Gleis-Funken
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.fillRect(138, 52, 22, 22);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(136, 58, 8, 8);
      ctx.fillStyle = '#090E17';
      ctx.fillRect(28, 82, 16, 7);
      ctx.fillRect(114, 82, 16, 7);
    } else if (id === 'tuhh-3' || kind === 'skip') {
      // Rauchender Moodle-Server
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(46, 36, 68, 72);
      ctx.fillStyle = '#334155';
      ctx.fillRect(50, 40, 60, 64);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.strokeRect(47, 37, 66, 70);
      // Server-Blades & rote Alarm-LEDs
      for (var sy = 46; sy <= 88; sy += 14) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(54, sy, 52, 10);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(58, sy + 3, 6, 4);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(68, sy + 3, 4, 4);
        ctx.fillStyle = '#475569';
        ctx.fillRect(78, sy + 3, 24, 4);
      }
      // Rauchwolken
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.fillRect(68, 22, 22, 12);
      ctx.fillRect(82, 12, 26, 12);
      ctx.fillRect(96, 4, 20, 10);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(92, 54, 18, 18);
      ctx.fillStyle = '#090E17';
      ctx.font = 'bold 14px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', 101, 68);
    } else if (id === 'tuhh-11' || id === 'tuhh-6' || kind === 'mensa') {
      // Mensa / Nachtschicht-Kaffee
      ctx.fillStyle = '#334155';
      ctx.fillRect(18, 90, 124, 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(22, 88, 116, 4);
      // Große TUHH-Kaffeetasse
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(48, 44, 52, 46);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(50, 44, 40, 44);
      ctx.fillStyle = '#2EC4B6';
      ctx.fillRect(50, 62, 50, 10);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(54, 46, 40, 8);
      // Henkel
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 5;
      ctx.strokeRect(100, 52, 14, 24);
      // Dampfwolken
      ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
      ctx.fillRect(62, 24, 5, 14);
      ctx.fillRect(65, 14, 5, 12);
      ctx.fillRect(78, 20, 5, 16);
      ctx.fillRect(81, 10, 5, 12);
    } else if (id === 'tuhh-16' || kind === 'asta') {
      // AStA Megafon + Schallwellen
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.moveTo(42, 62); ctx.lineTo(110, 30); ctx.lineTo(110, 92); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(44, 60); ctx.lineTo(106, 36); ctx.lineTo(106, 56); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2EC4B6';
      ctx.fillRect(30, 54, 20, 18);
      ctx.fillRect(36, 72, 10, 24);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(118, 40, 18, 6);
      ctx.fillRect(122, 58, 22, 6);
      ctx.fillRect(118, 76, 18, 6);
    } else if (id === 'tuhh-1' || id === 'tuhh-15' || id === 'tuhh-13' || kind === 'detention') {
      // Prüfungsamt / Roter Prüfungsstempel
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(36, 14, 88, 92);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(38, 16, 84, 88);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(48, 28, 62, 5);
      ctx.fillRect(48, 40, 48, 5);
      ctx.fillRect(48, 52, 56, 4);
      // Stempelbox
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(46, 64, 68, 28);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
      ctx.strokeRect(46, 64, 68, 28);
      ctx.fillStyle = '#DC2626';
      ctx.font = 'bold 16px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PRÜF!', 80, 84);
    } else if (card.delta > 0 || id === 'tuhh-2' || id === 'tuhh-5' || id === 'tuhh-10') {
      // Positives Stipendium / Bonus (Goldener Pokal & Münzregen)
      ctx.fillStyle = '#065F46';
      ctx.fillRect(20, 82, 120, 22);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(20, 80, 120, 6);
      // Goldene Trophäen-Plakette
      ctx.fillStyle = '#CA8A04';
      ctx.fillRect(58, 20, 44, 52);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(62, 24, 36, 44);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(66, 28, 28, 12);
      ctx.fillStyle = '#090E17';
      ctx.font = 'bold 20px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+€', 80, 58);
      // Glitzerfunken
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(36, 30, 6, 6);
      ctx.fillRect(118, 26, 6, 6);
      ctx.fillRect(114, 58, 5, 5);
    } else {
      // Campus-Kompass / Bandwurm-Karte
      ctx.fillStyle = '#13203A';
      ctx.fillRect(20, 18, 120, 84);
      ctx.strokeStyle = '#2EC4B6';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 18, 120, 84);
      // Gitter
      ctx.strokeStyle = 'rgba(46, 196, 182, 0.25)';
      ctx.lineWidth = 1;
      for (var gx = 40; gx < 140; gx += 20) {
        ctx.beginPath(); ctx.moveTo(gx, 18); ctx.lineTo(gx, 102); ctx.stroke();
      }
      // Bandwurm-Route A -> N
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(36, 82); ctx.lineTo(66, 44); ctx.lineTo(96, 72); ctx.lineTo(122, 34);
      ctx.stroke();
      ctx.fillStyle = '#34D399';
      ctx.fillRect(31, 77, 10, 10);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(117, 29, 10, 10);
    }

    ctx.restore();
  }

  // Node-fähiger 64-Bit-Sprite-Selbsttest für tests/verify_ec2.mjs
  function verifyAllSprites() {
    var report = { characters: 0, inspector: 0, trophies: 0, buildings: 0, specials: 0, total: 0 };
    var poses = ['idle', 'walk1', 'walk2', 'cheer'];

    for (var i = 0; i < CHARACTERS.length; i++) {
      var cid = CHARACTERS[i].id;
      for (var p = 0; p < poses.length; p++) {
        var b = buildCharacterBuffer(cid, poses[p], false, false);
        var st = b.toGridStats();
        if (st.width !== 32 || st.height !== 44 || st.filledPixels < 220) {
          throw new Error('Ungültiger 64-Bit-Charakter-Sprite: ' + cid + '/' + poses[p] + ' (' + JSON.stringify(st) + ')');
        }
        report.characters++;
        report.total++;
      }
      // Trophäen-Overlay-Prüfung (Helm + Weste)
      var bg = buildCharacterBuffer(cid, 'cheer', true, true).toGridStats();
      if (bg.width !== 32 || bg.height !== 44 || bg.filledPixels < 240) {
        throw new Error('Ungültige Trophäen-Variante für ' + cid);
      }
      report.total++;
    }

    ['idle', 'walk1', 'walk2'].forEach(function (pose) {
      var st = buildInspectorBuffer(pose).toGridStats();
      if (st.width !== 32 || st.height !== 44 || st.filledPixels < 260) {
        throw new Error('Ungültiger 64-Bit-Prüfstatiker-Sprite: ' + pose);
      }
      report.inspector++;
      report.total++;
    });

    var hSt = buildGoldenHelmetTrophy().toGridStats();
    var vSt = buildGoldenVestTrophy().toGridStats();
    if (hSt.width !== 32 || hSt.height !== 28 || hSt.filledPixels < 200) throw new Error('Goldhelm-Sprite ungültig');
    if (vSt.width !== 32 || vSt.height !== 32 || vSt.filledPixels < 220) throw new Error('Goldweste-Sprite ungültig');
    report.trophies = 2;
    report.total += 2;

    var s1 = buildStage1Sprite().toGridStats();
    if (s1.width !== 32 || s1.height !== 28 || s1.filledPixels < 180) throw new Error('Stage1-Sprite ungültig');
    report.buildings++;
    report.total++;

    ['d1', 'd2', 'd3', 'd4', 'd5'].forEach(function (dk) {
      [2, 3].forEach(function (lvl) {
        var st = buildDistrictBuilding(dk, lvl).toGridStats();
        if (st.width !== 32 || st.height !== 28 || st.filledPixels < 150) {
          throw new Error('Wahrzeichen-Sprite ungültig: ' + dk + ' St.' + lvl);
        }
        report.buildings++;
        report.total++;
      });
    });

    ['start', 'tuhh_event', 'ec2_event', 'depot', 'bib', 'richtfest', 'baustopp'].forEach(function (sk) {
      var st = buildSpecialIcon(sk).toGridStats();
      if (st.width !== 28 || st.height !== 24 || st.filledPixels < 90) {
        throw new Error('Spezialfeld-Sprite ungültig: ' + sk);
      }
      report.specials++;
      report.total++;
    });

    return report;
  }

  var SPRITES = {
    PLAYER_COLORS: PLAYER_COLORS,
    CHARACTERS: CHARACTERS,
    CHARACTER_MAP: CHARACTER_MAP,
    DEFAULT_CHAR_ORDER: DEFAULT_CHAR_ORDER,
    resolveCharacterId: resolveCharacterId,
    getSprites: getSprites,
    getCharacterSprite: getCharacterSprite,
    getWorkerVariant: getWorkerVariant,
    renderEventVignette: renderEventVignette,
    verifyAllSprites: verifyAllSprites
  };

  root.SPRITES = SPRITES;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SPRITES;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
