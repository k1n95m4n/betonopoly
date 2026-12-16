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

  // 32-Bit Bauarbeiter (exakt 16x22): Idle, 2 Lauf-Frames & Jubel-Pose
  var WORKER_GRID = [
    '.....OOOOOO.....',
    '...OOHHLLHHOO...',
    '..OHHHLLLLHHHO..',
    '..OHHHHHHHHHHO..',
    '.OKKKHHHHHHKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OSSESSSSESSO..',
    '..OSSSSPPSSSSO..',
    '...OSSSSSSSSO...',
    '..OOVVVVVVVVOO..',
    '.OTOVVYYYYVVOTO.',
    '.OTOVVVVVVVVOTO.',
    '.OTOVVYYYYVVOTO.',
    '.OSOVVNNNNVVOSO.',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '..OOBBB..BBBOO..',
    '..OOBBQ..QBBOO..',
    '..OOBBB..BBBOO..',
    '..OODDD..DDDOO..',
    '.OOOOOO..OOOOOO.'
  ];
  var WORKER_WALK1_GRID = [
    '.....OOOOOO.....',
    '...OOHHLLHHOO...',
    '..OHHHLLLLHHHO..',
    '..OHHHHHHHHHHO..',
    '.OKKKHHHHHHKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OSSESSSSESSO..',
    '..OSSSSPPSSSSO..',
    '...OSSSSSSSSO...',
    '.OOOVVVVVVVVOO..',
    'OTTOVVYYYYVVOTO.',
    'OS.OVVVVVVVVOTO.',
    '...OVVYYYYVVOSO.',
    '...OVVNNNNVVO...',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '.OOBBB....BBBOO.',
    '.OOBQ......QBBO.',
    '.OODD......BBBO.',
    '.OOOO......DDDO.',
    '...........OOOO.'
  ];
  var WORKER_WALK2_GRID = [
    '.....OOOOOO.....',
    '...OOHHLLHHOO...',
    '..OHHHLLLLHHHO..',
    '..OHHHHHHHHHHO..',
    '.OKKKHHHHHHKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OSSESSSSESSO..',
    '..OSSSSPPSSSSO..',
    '...OSSSSSSSSO...',
    '..OOVVVVVVVVOOO.',
    '.OTOVVYYYYVVOTTO',
    '.OTOVVVVVVVVO.SO',
    '.OSOVVYYYYVVO...',
    '...OVVNNNNVVO...',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '.OOBBB....BBBOO.',
    '.OBBQ......QBOO.',
    '.OBBB......DDOO.',
    '.ODDD......OOOO.',
    '.OOOO...........'
  ];
  var WORKER_CHEER_GRID = [
    '.OO..OOOOOO..OO.',
    'OSSOOHHLLHHOOSSO',
    'OTTOHHLLLLHHOTTO',
    '.OTOHHHHHHHHOTO.',
    '.OKKKHHHHHHKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OSSESSSSESSO..',
    '..OSSSWWWWSSSO..',
    '...OSSSSSSSSO...',
    '..OOVVVVVVVVOO..',
    '..OOVVYYYYVVOO..',
    '..OOVVVVVVVVOO..',
    '..OOVVYYYYVVOO..',
    '..OOVVNNNNVVOO..',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '..OOBBB..BBBOO..',
    '..OOBBQ..QBBOO..',
    '..OODDD..DDDOO..',
    '.OOOOOO..OOOOOO.',
    '................'
  ];

  // TUHH-Prüfstatiker (exakt 16x22) für die Siegerehrung
  var INSPECTOR_GRID = [
    '.....OOOOOO.....',
    '...OOWWLLWWOO...',
    '..OWWWTTTTWWWO..',
    '..OWWWWWWWWWWO..',
    '.OKKKWWWWWWKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OOGGOGGOGGOO..',
    '..OSSMMMMMMSSO..',
    '...OMMMMMMMMO...',
    '..OOCCTTTTCCOO..',
    '.OCOCCTTTTCCOCO.',
    '.OCOCCCTTCCCOCO.',
    '.OCOCCTTTTCCOCO.',
    '.OSOCCNNNNCCOSO.',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '..OOBBB..BBBOO..',
    '..OOBBQ..QBBOO..',
    '..OOBBB..BBBOO..',
    '..OODDD..DDDOO..',
    '.OOOOOO..OOOOOO.'
  ];
  var INSPECTOR_WALK1_GRID = [
    '.....OOOOOO.....',
    '...OOWWLLWWOO...',
    '..OWWWTTTTWWWO..',
    '..OWWWWWWWWWWO..',
    '.OKKKWWWWWWKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OOGGOGGOGGOO..',
    '..OSSMMMMMMSSO..',
    '...OMMMMMMMMO...',
    '.OOOCCTTTTCCOO..',
    'OCCOCCTTTTCCOCO.',
    'OS.OCCCTTCCCOCO.',
    '...OCCTTTTCCOSO.',
    '...OCCNNNNCCO...',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '.OOBBB....BBBOO.',
    '.OOBQ......QBBO.',
    '.OODD......BBBO.',
    '.OOOO......DDDO.',
    '...........OOOO.'
  ];
  var INSPECTOR_WALK2_GRID = [
    '.....OOOOOO.....',
    '...OOWWLLWWOO...',
    '..OWWWTTTTWWWO..',
    '..OWWWWWWWWWWO..',
    '.OKKKWWWWWWKKKO.',
    'OOKKKKKKKKKKKKOO',
    '..OSSSSSSSSSSO..',
    '..OOGGOGGOGGOO..',
    '..OSSMMMMMMSSO..',
    '...OMMMMMMMMO...',
    '..OOCCTTTTCCOOO.',
    '.OCOCCTTTTCCOCCO',
    '.OCOCCCTTCCCO.SO',
    '.OSOCCTTTTCCO...',
    '...OCCNNNNCCO...',
    '..OODDDGGDDDOO..',
    '..OOBBQBBQBBOO..',
    '.OOBBB....BBBOO.',
    '.OBBQ......QBOO.',
    '.OBBB......DDOO.',
    '.ODDD......OOOO.',
    '.OOOO...........'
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
  var workerVariantCache = {};

  function buildWorkerPalette(pc, hasGoldenHelmet, hasGoldenVest) {
    return {
      'O': '#090D16',
      'H': hasGoldenHelmet ? '#FACC15' : pc.hex,
      'L': hasGoldenHelmet ? '#FEF9C3' : pc.light,
      'K': hasGoldenHelmet ? '#B45309' : pc.dark,
      'S': '#F1C27D',
      'P': '#C88D55',
      'E': '#0F172A',
      'W': '#FFFFFF',
      'V': hasGoldenVest ? '#FACC15' : pc.hex,
      'N': hasGoldenVest ? '#A16207' : pc.dark,
      'Y': hasGoldenVest ? '#FFFFFF' : '#E2E8F0',
      'T': '#475569',
      'G': '#FACC15',
      'B': '#2A374B',
      'Q': '#475569',
      'D': '#111827'
    };
  }

  function getWorkerVariant(colorIdxOrId, pose, hasGoldenHelmet, hasGoldenVest) {
    if (typeof document === 'undefined') return null;
    var pc = typeof colorIdxOrId === 'number'
      ? (PLAYER_COLORS[colorIdxOrId] || PLAYER_COLORS[0])
      : (PLAYER_COLORS.filter(function (c) { return c.id === colorIdxOrId; })[0] || PLAYER_COLORS[0]);
    pose = pose || 'idle';
    var key = pc.id + '|' + pose + '|' + (hasGoldenHelmet ? 'H' : '0') + '|' + (hasGoldenVest ? 'V' : '0');
    if (workerVariantCache[key]) return workerVariantCache[key];
    var grid = pose === 'cheer' ? WORKER_CHEER_GRID :
               pose === 'walk1' ? WORKER_WALK1_GRID :
               pose === 'walk2' ? WORKER_WALK2_GRID : WORKER_GRID;
    var compiled = compileSprite(grid, buildWorkerPalette(pc, !!hasGoldenHelmet, !!hasGoldenVest), 3);
    workerVariantCache[key] = compiled;
    return compiled;
  }

  function getSprites() {
    if (spriteCache || typeof document === 'undefined') return spriteCache;
    var workers = {};
    var workersWalk1 = {};
    var workersWalk2 = {};
    var workersCheer = {};
    for (var i = 0; i < PLAYER_COLORS.length; i++) {
      var pc = PLAYER_COLORS[i];
      var pal = buildWorkerPalette(pc, false, false);
      workers[pc.id] = compileSprite(WORKER_GRID, pal, 2);
      workersWalk1[pc.id] = compileSprite(WORKER_WALK1_GRID, pal, 2);
      workersWalk2[pc.id] = compileSprite(WORKER_WALK2_GRID, pal, 2);
      workersCheer[pc.id] = compileSprite(WORKER_CHEER_GRID, pal, 3);
    }

    var inspPal = {
      'O': '#090D16', 'W': '#F1F5F9', 'L': '#FFFFFF', 'T': '#2EC4B6', 'K': '#94A3B8',
      'S': '#F1C27D', 'G': '#38BDF8', 'M': '#CBD5E1', 'C': '#1E3A5F', 'N': '#0F1F38',
      'D': '#111827', 'B': '#334155', 'Q': '#475569'
    };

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
      workersCheer: workersCheer,
      inspector: compileSprite(INSPECTOR_GRID, inspPal, 3),
      inspectorWalk1: compileSprite(INSPECTOR_WALK1_GRID, inspPal, 3),
      inspectorWalk2: compileSprite(INSPECTOR_WALK2_GRID, inspPal, 3),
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
    WORKER_CHEER_GRID: WORKER_CHEER_GRID,
    INSPECTOR_GRID: INSPECTOR_GRID,
    INSPECTOR_WALK1_GRID: INSPECTOR_WALK1_GRID,
    INSPECTOR_WALK2_GRID: INSPECTOR_WALK2_GRID,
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
    getWorkerVariant: getWorkerVariant,
    renderEventVignette: renderEventVignette
  };

  root.SPRITES = SPRITES;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SPRITES;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
