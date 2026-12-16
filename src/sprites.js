(function (root) {
  'use strict';

  var PLAYER_COLORS = [
    { id: 'teal', name: 'Stahl-Teal', hex: '#2EC4B6', dark: '#0F6B64', light: '#7CE8DE' },
    { id: 'amber', name: 'Schweiß-Amber', hex: '#F59E0B', dark: '#92400E', light: '#FDE68A' },
    { id: 'crimson', name: 'Signal-Rot', hex: '#E05252', dark: '#881D1D', light: '#FCA5A5' },
    { id: 'emerald', name: 'Bau-Smaragd', hex: '#34D399', dark: '#065F46', light: '#A7F3D0' }
  ];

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

  // Goldener Bauhelm (16x14)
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
    'O': '#271A04', 'W': '#FEF9C3', 'Y': '#FDE047', 'G': '#FACC15', 'D': '#B45309'
  };

  // Goldene Warnweste (16x16)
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
    'O': '#1F1604', 'G': '#FACC15', 'W': '#FEF08A', 'D': '#A16207', 'Y': '#FDE047', 'R': '#F8FAFC', 'S': '#CBD5E1'
  };

  // 32-Bit Bauarbeiter (12x16): Idle + 2 Lauf-Frames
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
  var WORKER_WALK1_GRID = [
    '...OOOOOO...',
    '..OHHHHHHO..',
    '.OHHHLLHHHO.',
    '.OOOOOOOOOO.',
    '..OSSSSSSO..',
    '..OSESSEEO..',
    '...OSSSSO...',
    '.OOVVVVVVO..',
    'OSOVYYYYVVO.',
    '.OOVVVVVVVSO',
    '..OVVVVVVO..',
    '..OBBBBBBO..',
    '.OBB...BBO..',
    '.ODD....BBO.',
    '.OOO....DDO.',
    '........OOO.'
  ];
  var WORKER_WALK2_GRID = [
    '...OOOOOO...',
    '..OHHHHHHO..',
    '.OHHHLLHHHO.',
    '.OOOOOOOOOO.',
    '..OSSSSSSO..',
    '..OSESSEEO..',
    '...OSSSSO...',
    '..OVVVVVVOO.',
    '.OVVYYYYVOSO',
    'OSVVVVVVVOO.',
    '..OVVVVVVO..',
    '..OBBBBBBO..',
    '..OBB...BBO.',
    '.OBB....DDO.',
    '.ODD....OOO.',
    '.OOO........'
  ];

  // Ausbaustufe 1: Fundament + Anschlussbewehrung (exakt 16x14!)
  var STAGE1_GRID = [
    '................',
    '................',
    '....R....R....R.',
    '....R....R....R.',
    '...RRR..RRR..RRR',
    '....R....R....R.',
    '..OCCCCCCCCCCCCO',
    '.OCLLLLLLLLLLCCO',
    '.OCCDDDDDDDDDCCO',
    '.OCCCCCCCCCCCCCO',
    '.OCDDDDDDDDDDDCO',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // Generische Stufe 2 & 3 Fallback-Sprites (exakt 16x14)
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

  // 5 Bezirksspezifische Hamburger Wahrzeichen-Sprites (jeweils exakt 16x14)
  // D1: Verbund-Kai -> Speicherstadt-Giebel & Kaimauer
  var D1_STAGE2_GRID = [
    '....YYYY........',
    '....Y..Y..OO....',
    '....Y..Y.OBBO...',
    '..RRRR..OBBBBO..',
    '..R..R.OBBBBBBO.',
    '..R..R.OBWBBWBO.',
    '.OCCCCOOBBBBBBOO',
    '.OCLLCCOBBBBBBO.',
    '.OCCCCCOBWBBWBO.',
    '.OCDDDDDBBBBBBO.',
    '.OWWWWWWWWWWWWO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var D1_STAGE3_GRID = [
    '.......GG.......',
    '......OSSO......',
    '.....OBBBBO.....',
    '....OBBWWBBO....',
    '...OBBBBBBBBO...',
    '..OBBWWBBWWBBO..',
    '..OBBBBBBBBBBO..',
    '.OOBBWWBBWWBBOO.',
    '.OBBBBBBBBBBBBO.',
    '.OBBWWBBBBWWBBO.',
    '.OCCCCCCCCCCCCO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // D2: Verankerungs-Gießerei -> St.-Pauli-Bunker / Elbtunnel-Portal
  var D2_STAGE2_GRID = [
    '....YYYY........',
    '....Y..Y........',
    '..OOOOOOOOOOOO..',
    '.OCCCCCCCCCCCCO.',
    '.OCLCCCCCCCCLCO.',
    '.OCCCROOOORCCCO.',
    '.OCCCR....RCCCO.',
    '.OCCCC....CCCCO.',
    '.OCDDD....DDDCO.',
    '.OCDDD....DDDCO.',
    '.OCCCCCCCCCCCCO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var D2_STAGE3_GRID = [
    '..GG........GG..',
    '.OOOO......OOOO.',
    '.OCCOOOOOOOOCCO.',
    '.OCLLCCCCCCLLCO.',
    '.OCWWCCWWCCWWCO.',
    '.OCCCCCCCCCCCCO.',
    '.OCCCOOOOOOCCCO.',
    '.OCCCO....OCCCO.',
    '.OCDDDO..ODDDCO.',
    '.OCCCCO..OCCCCO.',
    '.OCDDDDDDDDDDCO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // D3: Zugkraft-Kranbrücke -> Köhlbrandbrücke Pylon & Schrägseile
  var D3_STAGE2_GRID = [
    '.....OO..OO.....',
    '.....OC..CO.....',
    '....OCY..YCO....',
    '....OC....CO....',
    '...OC.CCCC.CO...',
    '..OC..C..C..CO..',
    '.OC...C..C...CO.',
    'OC.RRRRRRRRRR.CO',
    'OCCCCCCCCCCCCCCO',
    'OCDDDDDDDDDDDDCO',
    '....OC....CO....',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var D3_STAGE3_GRID = [
    '.....GG..GG.....',
    '.....OO..OO.....',
    '....OCY..YCO....',
    '...OC.Y..Y.CO...',
    '..OC..CCCC..CO..',
    '.OC..YC..CY..CO.',
    'OC..Y.C..C.Y..CO',
    'O.YY..C..C..YY.O',
    'OCCCCCCCCCCCCCCO',
    'OCWWCCWWWWCCWWCO',
    '....OC....CO....',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // D4: Stoß-Hochhaus -> Michel-Turm / Tanzende Türme
  var D4_STAGE2_GRID = [
    '......YYYY......',
    '......Y..Y......',
    '.....ORRRRO.....',
    '.....OR..RO.....',
    '....OCCCCCCOO...',
    '....OCLCCCCCO...',
    '....OCCCCCCCO...',
    '...OCCCCCCCCCO..',
    '...OCLLCCCLLCO..',
    '...OCCCCCCCCCO..',
    '...OCDDDDDDDCO..',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var D4_STAGE3_GRID = [
    '.......GG.......',
    '......OTTO......',
    '.....OTTTTO.....',
    '.....OTWWTO.....',
    '....OOTTTTOO....',
    '....OBBBBBBO....',
    '....OBBWWBBO....',
    '...OBBBBBBBBO...',
    '...OBBWWWWBBO...',
    '..OOBBBBBBBBOO..',
    '..OBBWWBBWWBBO..',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // D5: Sonderstoß-Werft -> Elbphilharmonie-Welle
  var D5_STAGE2_GRID = [
    '....YYYY........',
    '....Y..Y...SS...',
    '....SS....S..S..',
    '..SS..SSSS..RR..',
    '.OSSSSSSSSSSRRO.',
    '.OSSWWSSSSWWSSO.',
    '.OSSSSSSSSSSSSO.',
    '.OGGGGGGGGGGGGO.',
    '.OBBBBBBBBBBBBO.',
    '.OBBWWBBBBWWBBO.',
    '.OBDDDDDDDDDDBO.',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];
  var D5_STAGE3_GRID = [
    '..GG........GG..',
    '.OSSO......OSSO.',
    'OSSSSOO..OOSSSSO',
    'OSSWWSSSSSSWWSSO',
    'OSSSSSSWWSSSSSSO',
    'OSSWWSSSSSSWWSSO',
    'OGGGGGGGGGGGGGGO',
    'OBBBBBBBBBBBBBBO',
    'OBBWWBBWWBBWWBBO',
    'OBBBBBBBBBBBBBBO',
    'OBDDDDDDDDDDDDBO',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................'
  ];

  // 7 Spezialfeld-Icons (jeweils exakt 14x12)
  var SPECIAL_GRIDS = {
    start: [
      '....OOOOOO....',
      '..OOGGGGGGOO..',
      '.OGGWGGGGGGGO.',
      '.OGWGGYYGGGGO.',
      '.OGGGYGGYGGGO.',
      '.OGGGYGGGGGGO.',
      '.OGGGYGGYGGGO.',
      '.OGGGGYYGGGGO.',
      '.OGGDDDDDDGGO.',
      '..OOGGGGGGOO..',
      '....OOOOOO....',
      '..............'
    ],
    tuhh_event: [
      '......OOOO....',
      '.....OYYYO....',
      '....OYYYO.....',
      '...OYYYO......',
      '..OYYYYOOOO...',
      '..OYYYYYYYO...',
      '.....OYYYO....',
      '....OYYYO.....',
      '...OYYYO......',
      '..OYYYO.......',
      '..OOOO........',
      '..............'
    ],
    ec2_event: [
      '...OOOOOOOO...',
      '..OCCCCCCCCO..',
      '..OCWWWWWWCO..',
      '..OCWBBBBWCO..',
      '..OCWWWWWWCO..',
      '..OCWBBGGWCO..',
      '..OCWWWGGWCO..',
      '..OCWBBBBWCO..',
      '..OCWWWWWWCO..',
      '..OCCCCCCCCO..',
      '...OOOOOOOO...',
      '..............'
    ],
    depot: [
      '..............',
      '.OOOOOOOOOOOO.',
      '.OSSSSSSSSSSO.',
      '.OOSCCCCCCSOO.',
      '...OSCCCCSO...',
      '...OSCCCCSO...',
      '...OSCCCCSO...',
      '...OSCCCCSO...',
      '.OOSCCCCCCSOO.',
      '.OSSSSSSSSSSO.',
      '.OOOOOOOOOOOO.',
      '..............'
    ],
    bib: [
      '..............',
      '.OOOOO..OOOOO.',
      'OBWWWBOOBWWWBO',
      'OBWBBWBOOBBWBO',
      'OBWWWBOOBWWWBO',
      'OBWBBWBOOBBWBO',
      'OBWWWBOOBWWWBO',
      'OBWBBWBOOBBWBO',
      'OBWWWBOOBWWWBO',
      '.OOOOO..OOOOO.',
      '..............',
      '..............'
    ],
    richtfest: [
      '....OOOOOO....',
      '..OOGGGGGGOO..',
      '.OGGEEYYEEGGO.',
      '.OGEEO..OEEGO.',
      '.OGEO....OEGO.',
      '.OGEEO..OEEGO.',
      '.OGGEEYYEEGGO.',
      '..OOGGGGGGOO..',
      '....OR..RO....',
      '...ORR..RRO...',
      '...OO....OO...',
      '..............'
    ],
    baustopp: [
      '....OOOOOO....',
      '..OORRRRRROO..',
      '.ORRRRRRRRRRO.',
      '.ORRWWWWWWRRO.',
      '.ORRWWRRWWRRO.',
      '.ORRRRRRRRRRO.',
      '.ORRWWRRWWRRO.',
      '.ORRWWWWWWRRO.',
      '.ORRRRRRRRRRO.',
      '..OORRRRRROO..',
      '....OOOOOO....',
      '..............'
    ]
  };

  var spriteCache = null;

  function getSprites() {
    if (spriteCache || typeof document === 'undefined') return spriteCache;
    var workers = {};
    var workersWalk1 = {};
    var workersWalk2 = {};
    for (var i = 0; i < PLAYER_COLORS.length; i++) {
      var pc = PLAYER_COLORS[i];
      var pal = {
        'O': '#090D16', 'H': pc.hex, 'L': pc.light, 'S': '#F1C27D',
        'E': '#0F172A', 'V': pc.hex, 'Y': '#F8FAFC', 'B': '#334155', 'D': '#0F172A'
      };
      workers[pc.id] = compileSprite(WORKER_GRID, pal, 2);
      workersWalk1[pc.id] = compileSprite(WORKER_WALK1_GRID, pal, 2);
      workersWalk2[pc.id] = compileSprite(WORKER_WALK2_GRID, pal, 2);
    }

    var bPal2 = { 'O': '#090E17', 'C': '#475569', 'L': '#94A3B8', 'D': '#1E293B', 'R': '#38BDF8', 'Y': '#FACC15', 'B': '#7C3329', 'W': '#38BDF8', 'S': '#1D4ED8', 'G': '#FACC15' };
    var bPal3 = { 'O': '#090E17', 'B': '#7C3329', 'C': '#475569', 'L': '#94A3B8', 'D': '#1E293B', 'W': '#FDE047', 'G': '#FACC15', 'S': '#38BDF8', 'T': '#2EC4B6', 'Y': '#CBD5E1' };

    var byDistrict = {
      d1: { stage2: compileSprite(D1_STAGE2_GRID, bPal2, 2), stage3: compileSprite(D1_STAGE3_GRID, bPal3, 2) },
      d2: { stage2: compileSprite(D2_STAGE2_GRID, bPal2, 2), stage3: compileSprite(D2_STAGE3_GRID, bPal3, 2) },
      d3: { stage2: compileSprite(D3_STAGE2_GRID, bPal2, 2), stage3: compileSprite(D3_STAGE3_GRID, bPal3, 2) },
      d4: { stage2: compileSprite(D4_STAGE2_GRID, bPal2, 2), stage3: compileSprite(D4_STAGE3_GRID, bPal3, 2) },
      d5: { stage2: compileSprite(D5_STAGE2_GRID, bPal2, 2), stage3: compileSprite(D5_STAGE3_GRID, bPal3, 2) }
    };

    var specPal = {
      'O': '#090E17', 'G': '#FACC15', 'W': '#F8FAFC', 'Y': '#FDE047', 'D': '#B45309',
      'C': '#475569', 'B': '#3B82F6', 'S': '#94A3B8', 'E': '#34D399', 'R': '#EF4444'
    };
    var specials = {};
    for (var sk in SPECIAL_GRIDS) {
      specials[sk] = compileSprite(SPECIAL_GRIDS[sk], specPal, 2);
    }

    spriteCache = {
      helmet: compileSprite(GOLDEN_HELMET_GRID, GOLD_PALETTE, 3),
      vest: compileSprite(GOLDEN_VEST_GRID, VEST_PALETTE, 3),
      workers: workers,
      workersWalk1: workersWalk1,
      workersWalk2: workersWalk2,
      stage1: compileSprite(STAGE1_GRID, { 'O': '#090E17', 'C': '#64748B', 'L': '#94A3B8', 'D': '#334155', 'R': '#F97316' }, 2),
      stage2: compileSprite(STAGE2_GRID, { 'O': '#090E17', 'C': '#475569', 'L': '#94A3B8', 'D': '#1E293B', 'R': '#38BDF8', 'Y': '#FACC15' }, 2),
      stage3: compileSprite(STAGE3_GRID, { 'O': '#090E17', 'B': '#334155', 'L': '#64748B', 'W': '#FDE047', 'G': '#FACC15' }, 2),
      byDistrict: byDistrict,
      specials: specials
    };
    return spriteCache;
  }

  // 32-Bit Pixel-Vignette für TUHH- & Hamburg-Ereigniskarten (96x72)
  function renderEventVignette(canvas, card) {
    if (!canvas || !card) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    // Nachthimmel-Basis
    ctx.fillStyle = '#0B1324';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#13203A';
    ctx.fillRect(0, 0, w, Math.round(h * 0.55));

    var id = card.id || '';
    var kind = card.kind || '';

    if (id === 'hh-18' || kind === 'sturmflut') {
      // Sturmflut-Welle am Fischmarkt
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, 40, w, 32);
      ctx.fillStyle = '#38BDF8';
      for (var wx = 0; wx < w; wx += 14) {
        ctx.fillRect(wx, 34 + (wx % 28 === 0 ? 0 : 4), 10, 6);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(wx + 2, 34 + (wx % 28 === 0 ? 0 : 4), 5, 2);
        ctx.fillStyle = '#38BDF8';
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 50, 26, 22);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(8, 36, 4, 14);
    } else if (id === 'hh-17') {
      // S-Bahn S3 / S5 Harburg
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 56, w, 6);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(10, 26, 76, 28);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(10, 42, 76, 5);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(16, 30, 14, 10);
      ctx.fillRect(36, 30, 14, 10);
      ctx.fillRect(56, 30, 14, 10);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(78, 34, 6, 6);
      ctx.fillStyle = '#090E17';
      ctx.fillRect(20, 54, 10, 5);
      ctx.fillRect(66, 54, 10, 5);
    } else if (id === 'tuhh-3' || kind === 'skip') {
      // Rauchender Moodle-Server
      ctx.fillStyle = '#334155';
      ctx.fillRect(28, 22, 40, 44);
      ctx.strokeStyle = '#64748B';
      ctx.strokeRect(28, 22, 40, 44);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(34, 30, 8, 4);
      ctx.fillRect(34, 42, 8, 4);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(42, 10, 12, 8);
      ctx.fillRect(50, 4, 14, 7);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(46, 34, 16, 12);
    } else if (id === 'tuhh-11' || id === 'tuhh-6' || kind === 'mensa') {
      // Mensa / Nachtschicht-Kaffee
      ctx.fillStyle = '#475569';
      ctx.fillRect(14, 54, 68, 6);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(30, 28, 30, 26);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(34, 30, 22, 6);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 3;
      ctx.strokeRect(60, 34, 8, 12);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(38, 16, 3, 9);
      ctx.fillRect(48, 12, 3, 12);
    } else if (id === 'tuhh-16' || kind === 'asta') {
      // AStA Megafon + Schild
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(26, 38); ctx.lineTo(66, 20); ctx.lineTo(66, 54); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2EC4B6';
      ctx.fillRect(20, 34, 12, 10);
      ctx.fillRect(24, 44, 6, 14);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(72, 26, 10, 4);
      ctx.fillRect(74, 36, 12, 4);
      ctx.fillRect(72, 46, 10, 4);
    } else if (id === 'tuhh-1' || id === 'tuhh-15' || id === 'tuhh-13' || kind === 'detention') {
      // Roter Prüfungsstempel / Warnung
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(22, 10, 52, 54);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(28, 18, 36, 3);
      ctx.fillRect(28, 26, 28, 3);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 36, 40, 18);
      ctx.fillStyle = '#EF4444';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PRÜF!', 48, 49);
    } else if (card.delta > 0 || id === 'tuhh-2' || id === 'tuhh-5' || id === 'tuhh-10') {
      // Positives Stipendium / Bonus (Goldener Stern & Kran)
      ctx.fillStyle = '#34D399';
      ctx.fillRect(14, 48, 68, 14);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(38, 14, 20, 26);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(42, 18, 12, 8);
      ctx.fillStyle = '#090E17';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+€', 48, 36);
    } else {
      // Campus-Kompass / Bandwurm-Karte
      ctx.strokeStyle = '#2EC4B6';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 14, 64, 44);
      ctx.strokeStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(24, 46); ctx.lineTo(42, 26); ctx.lineTo(58, 42); ctx.lineTo(72, 22);
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(69, 19, 6, 6);
    }
  }

  var ALL_GRIDS = {
    GOLDEN_HELMET_GRID: GOLDEN_HELMET_GRID,
    GOLDEN_VEST_GRID: GOLDEN_VEST_GRID,
    WORKER_GRID: WORKER_GRID,
    WORKER_WALK1_GRID: WORKER_WALK1_GRID,
    WORKER_WALK2_GRID: WORKER_WALK2_GRID,
    STAGE1_GRID: STAGE1_GRID,
    STAGE2_GRID: STAGE2_GRID,
    STAGE3_GRID: STAGE3_GRID,
    D1_STAGE2_GRID: D1_STAGE2_GRID,
    D1_STAGE3_GRID: D1_STAGE3_GRID,
    D2_STAGE2_GRID: D2_STAGE2_GRID,
    D2_STAGE3_GRID: D2_STAGE3_GRID,
    D3_STAGE2_GRID: D3_STAGE2_GRID,
    D3_STAGE3_GRID: D3_STAGE3_GRID,
    D4_STAGE2_GRID: D4_STAGE2_GRID,
    D4_STAGE3_GRID: D4_STAGE3_GRID,
    D5_STAGE2_GRID: D5_STAGE2_GRID,
    D5_STAGE3_GRID: D5_STAGE3_GRID
  };

  var SPRITES = {
    PLAYER_COLORS: PLAYER_COLORS,
    ALL_GRIDS: ALL_GRIDS,
    SPECIAL_GRIDS: SPECIAL_GRIDS,
    getSprites: getSprites,
    renderEventVignette: renderEventVignette
  };

  root.SPRITES = SPRITES;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SPRITES;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
