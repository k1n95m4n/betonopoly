#!/usr/bin/env node
import assert from 'assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const EC2 = require('../src/ec2_engine.js');
const CB = require('../src/content_bank.js');

console.log('=== 1. Prüfung Verbundfestigkeit f_bd gegen Skript MB I Tab. 3.5 ===');
const tab35 = { 16: 2.00, 20: 2.32, 25: 2.69, 30: 3.04, 35: 3.37, 40: 3.68, 45: 3.99, 50: 4.28 };
for (const [fckStr, expected] of Object.entries(tab35)) {
  const fck = Number(fckStr);
  const got = EC2.calcFbd(fck, true, 16);
  const diff = Math.abs(got - expected);
  assert(diff <= 0.01, `f_bd C${fck} mismatch: got ${got}, expected ${expected}`);
}
console.log('PASS: Alle 8 Betonklassen C16/20–C50/60 exakt (≤ 0,01 N/mm²).');

console.log('=== 2. Prüfung l_b,rqd gegen Skript MB II Tab. 6-9 (S. 169) ===');
const tab69 = {
  16: { gut: [326, 435, 543, 652, 761, 870, 1087, 1359, 1522], maessig: [466, 621, 776, 932, 1087, 1242, 1553, 1941, 2174] },
  20: { gut: [281, 375, 468, 562, 656, 749, 937, 1171, 1311], maessig: [401, 535, 669, 803, 937, 1070, 1338, 1673, 1873] },
  25: { gut: [242, 323, 404, 484, 565, 646, 807, 1009, 1130], maessig: [346, 461, 577, 692, 807, 922, 1153, 1441, 1614] },
  30: { gut: [214, 286, 357, 429, 500, 572, 715, 893, 1001], maessig: [306, 408, 511, 613, 715, 817, 1021, 1276, 1430] },
  35: { gut: [193, 258, 322, 387, 451, 516, 645, 806, 903], maessig: [276, 369, 461, 553, 645, 737, 921, 1152, 1290] },
  40: { gut: [177, 236, 295, 354, 413, 472, 590, 738, 826], maessig: [253, 337, 421, 506, 590, 674, 843, 1054, 1180] },
  45: { gut: [164, 218, 273, 327, 382, 436, 545, 682, 764], maessig: [234, 312, 390, 468, 545, 623, 779, 974, 1091] },
  50: { gut: [153, 203, 254, 305, 356, 407, 508, 636, 712], maessig: [218, 291, 363, 436, 508, 581, 726, 908, 1017] }
};
const dias = [6, 8, 10, 12, 14, 16, 20, 25, 28];
let tab69Count = 0;
for (const [fckStr, rows] of Object.entries(tab69)) {
  const fck = Number(fckStr);
  dias.forEach((dia, idx) => {
    const gutGot = Math.round(EC2.calcLbRqd(dia, fck, true));
    const modGot = Math.round(EC2.calcLbRqd(dia, fck, false));
    assert(Math.abs(gutGot - rows.gut[idx]) <= 1, `Tab 6-9 gut C${fck} Ø${dia}: got ${gutGot}, exp ${rows.gut[idx]}`);
    assert(Math.abs(modGot - rows.maessig[idx]) <= 1, `Tab 6-9 mäßig C${fck} Ø${dia}: got ${modGot}, exp ${rows.maessig[idx]}`);
    tab69Count += 2;
  });
}
console.log(`PASS: Alle ${tab69Count} Tabellenwerte von Tab. 6-9 innerhalb ±1 mm verifiziert.`);

console.log('=== 3. Prüfung EC2 + NA(D) Sonderregeln (S. 164–183) ===');
// Verbot gebogener Druckstäbe
const bentComp = EC2.calcLbd({ dia: 20, fck: 30, isTension: false, form: 'hook90' });
assert.strictEqual(bentComp.valid, false, 'Gebogene Druckstäbe müssen unzulässig sein');

// Mindestverankerungslänge bei kleiner Ausnutzung (C40/50 Ø16, asRatio=0.20)
const minAnch = EC2.calcLbd({ dia: 16, fck: 40, isTension: true, form: 'straight', asRatio: 0.20 });
assert.strictEqual(Math.round(minAnch.lbd), 160, 'l_b,min = 10 Ø = 160 mm');

// Tab 6-10 alpha_6
assert.strictEqual(EC2.calcAlpha6(true, 12, 25, false), 1.2);
assert.strictEqual(EC2.calcAlpha6(true, 12, 50, false), 1.4);
assert.strictEqual(EC2.calcAlpha6(true, 12, 50, true), 1.0);
assert.strictEqual(EC2.calcAlpha6(true, 20, 25, false), 1.4);
assert.strictEqual(EC2.calcAlpha6(true, 20, 50, false), 2.0);
assert.strictEqual(EC2.calcAlpha6(true, 20, 50, true), 1.4);
assert.strictEqual(EC2.calcAlpha6(false, 25, 100, false), 1.0);

// Stichprobe Übergreifungstabelle S. 173 (C30/37, Ø20, >33%, gut): 143 cm (enger Abst.) / 100 cm (a>=8Ø & c1>=4Ø)
const l0Tight = EC2.calcL0({ dia: 20, fck: 30, isGoodBond: true, isTension: true, spliceSharePct: 100, largeSpacing: false });
const l0Wide = EC2.calcL0({ dia: 20, fck: 30, isGoodBond: true, isTension: true, spliceSharePct: 100, largeSpacing: true });
assert.strictEqual(Math.round(l0Tight.l0 / 10), 143);
assert.strictEqual(Math.round(l0Wide.l0 / 10), 100);

// Versatzmaß & Endauflager
const sh = EC2.calcShiftAndSupport({ zMm: 450, cotTheta: 2.5, cotAlpha: 0, vEdKn: 180 });
assert.strictEqual(Math.round(sh.alMm), 563); // 562.5
assert.strictEqual(Math.round(sh.fsdKn), 225);
const shMin = EC2.calcShiftAndSupport({ zMm: 500, cotTheta: 1.0, cotAlpha: 0.6, vEdKn: 320 });
assert.strictEqual(Math.round(shMin.fsdKn), 160); // 0.5 * V_Ed maßgebend

// Mattenstoß & Bündel
const m2 = EC2.calcMeshL0(8.0, 150, 10, 30, true);
assert(Math.abs(m2.alpha7 - 1.4) < 1e-6);
assert.strictEqual(Math.round(m2.l0), 500);
const b3 = EC2.calcBundleDia(20, 3, false);
assert(b3.valid && Math.abs(b3.diaN - 34.641) < 0.05);
const b4Ten = EC2.calcBundleDia(25, 4, false);
assert.strictEqual(b4Ten.valid, false, '4 Stäbe im Zug-Unterzug unzulässig');
const b4Comp = EC2.calcBundleDia(25, 4, true);
assert.strictEqual(b4Comp.valid, true, '4 Stäbe in Druckstütze zulässig');

// Lernkarte- & Vertiefung-Helfer (alpha2, f_ctm, f_bm, Rückwärtsrechnung sigma_sd)
assert(Math.abs(EC2.calcAlpha2BasisEC2(32, 16) - 0.85) < 1e-6, 'Basis-EC2 alpha2(cd=32, Ø16)=0.85');
assert(Math.abs(EC2.calcFctm(30) - 2.90) <= 0.01, 'f_ctm(C30/37) ≈ 2.90 N/mm²');
assert(Math.abs(EC2.calcFbm(30, true, 16) - 6.525) <= 0.02, 'f_bm(C30/37 gut) ≈ 6.525 N/mm²');
assert(Math.abs(EC2.calcMaxSigmaSdForL0(800, 16, 30, true, 1, 1, 2.0) - 304.1) <= 0.5, 'sigma_sd(l0=800, alpha6=2.0)');
assert(Math.abs(EC2.calcMaxSigmaSdForL0(800, 16, 30, true, 1, 1, 1.4) - 434.5) <= 0.5, 'sigma_sd(l0=800, alpha6=1.4) ≈ f_yd');
console.log('PASS: Alle NA(D)-Sonderregeln (α₁–α₇, a_l, F_sd, Bündel, Matten) & Lernkarte-Helfer verifiziert.');

console.log('=== 4. Schema- & Konsistenzprüfung CONTENT_BANK (Basis + Vertiefung = 110 Aufgaben) ===');
assert.strictEqual(CB.BOARD_TILES.length, 24, '24 Spielfelder erwartet');
assert.strictEqual(CB.TUHH_EVENTS.length, 18, '18 TUHH/HH Ereigniskarten erwartet');
assert.strictEqual(CB.EC2_EVENTS.length, 10, '10 Basis EC2-Check Karten erwartet');
assert.strictEqual(CB.EC2_EVENTS_HARD.length, 10, '10 Vertiefung EC2-Check Karten erwartet');
assert(CB.DIFFICULTIES && CB.DIFFICULTIES.basis && CB.DIFFICULTIES.vertiefung, 'DIFFICULTIES Metadaten fehlen');
assert.strictEqual(CB.DIFFICULTIES.basis.timers.mc, 45);
assert.strictEqual(CB.DIFFICULTIES.basis.timers.stage3, 75);
assert.strictEqual(CB.DIFFICULTIES.vertiefung.timers.mc, 60);
assert.strictEqual(CB.DIFFICULTIES.vertiefung.timers.stage3, 120);
assert.strictEqual(typeof CB.getTaskPools, 'function', 'CB.getTaskPools fehlt');

const seenIds = new Set();
function validatePool(poolLabel, pools) {
  let count = 0;
  pools.ec2Events.forEach(t => {
    assert(t.id && !seenIds.has(t.id), `Doppelte/fehlende ID: ${t.id}`);
    seenIds.add(t.id);
    assert(t.options && t.options.length === 4 && t.answerIdx >= 0 && t.answerIdx < 4, `${t.id}: 4 Optionen erwartet`);
    assert(t.skriptRef && (t.skriptRef.includes('S.') || t.skriptRef.includes('Lernkarte')), `${t.id}: skriptRef fehlt`);
    count++;
  });
  for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
    assert(pools.stage1[dk].length >= 3, `${poolLabel} stage1 ${dk}`);
    assert(pools.stage2[dk].length >= 3, `${poolLabel} stage2 ${dk}`);
    assert(pools.stage3[dk].length >= 3, `${poolLabel} stage3 ${dk}`);

    pools.stage1[dk].forEach(t => {
      assert(t.id && !seenIds.has(t.id), `Doppelte/fehlende ID: ${t.id}`);
      seenIds.add(t.id);
      assert(t.options && t.options.length === 4 && t.answerIdx >= 0 && t.answerIdx < 4, `${t.id}: 4 Optionen erwartet`);
      assert(t.skriptRef && (t.skriptRef.includes('S.') || t.skriptRef.includes('Lernkarte')), `${t.id}: skriptRef fehlt`);
      count++;
    });
    pools.stage2[dk].forEach(t => {
      assert(t.id && !seenIds.has(t.id), `Doppelte/fehlende ID: ${t.id}`);
      seenIds.add(t.id);
      assert(t.skriptRef && (t.skriptRef.includes('S.') || t.skriptRef.includes('Lernkarte')), `${t.id}: skriptRef fehlt`);
      assert(t.hint && t.hint.length > 10, `${t.id}: hint fehlt`);
      count++;
    });
    pools.stage3[dk].forEach(t => {
      assert(t.id && !seenIds.has(t.id), `Doppelte/fehlende ID: ${t.id}`);
      seenIds.add(t.id);
      assert(t.skriptRef && (t.skriptRef.includes('S.') || t.skriptRef.includes('Lernkarte')), `${t.id}: skriptRef fehlt`);
      if (t.type === 'numeric') {
        assert(typeof t.expected === 'number' && !isNaN(t.expected), `${t.id}: numeric expected fehlt`);
      } else {
        assert(t.options && t.options.length === 4 && t.answerIdx >= 0 && t.answerIdx < 4, `${t.id}: 4 Optionen erwartet`);
      }
      count++;
    });
  }
  return count;
}

const basisPools = CB.getTaskPools('basis');
const vertPools = CB.getTaskPools('vertiefung');
const basisCount = validatePool('basis', basisPools);
const vertCount = validatePool('vertiefung', vertPools);
assert.strictEqual(basisCount, 55, 'Basis-Pool muss 55 Aufgaben umfassen');
assert.strictEqual(vertCount, 55, 'Vertiefung-Pool muss 55 Aufgaben umfassen');
assert.strictEqual(seenIds.size, 110, 'Insgesamt 110 eindeutige Aufgaben-IDs erwartet');

// Gegenprüfung aller numerischen Stage-3 Basis-Werte gegen EC2_ENGINE
assert(Math.abs(EC2.calcFbd(30, false, 20) - 2.13) <= 0.01); // s3-d1-1
assert(Math.abs(EC2.calcFbd(25, true, 40) - 2.48) <= 0.01);  // s3-d1-2
assert(Math.abs(EC2.calcLbRqd(20, 30, false) - 1021) <= 1);   // s3-d2-1
assert.strictEqual(Math.round(EC2.calcLbd({ dia: 16, fck: 40, isGoodBond: true, isTension: true, form: 'straight', asRatio: 0.20 }).lbd), 160); // s3-d2-2
assert(Math.abs(EC2.calcLbd({ dia: 16, fck: 25, isGoodBond: true, isTension: true, form: 'hook90', cdMm: 55, isDirectSupport: true }).lbd - 301) <= 1); // s3-d2-3
assert(Math.abs(EC2.calcShiftAndSupport({ zMm: 450, cotTheta: 2.5, cotAlpha: 0, vEdKn: 180 }).fsdKn - 225) <= 0.5); // s3-d3-1
assert(Math.abs(EC2.calcShiftAndSupport({ zMm: 540, cotTheta: 1.8, cotAlpha: 0, vEdKn: 100 }).alMm - 486) <= 0.5); // s3-d3-2
assert.strictEqual(Math.round(EC2.calcL0({ dia: 20, fck: 30, isGoodBond: true, isTension: true, spliceSharePct: 100, largeSpacing: false }).l0), 1430); // s3-d4-1
assert.strictEqual(Math.round(EC2.calcL0({ dia: 20, fck: 30, isGoodBond: true, isTension: true, spliceSharePct: 100, largeSpacing: true }).l0), 1001);  // s3-d4-2
assert.strictEqual(Math.round(EC2.calcL0({ dia: 12, fck: 45, isGoodBond: true, isTension: true, spliceSharePct: 25, largeSpacing: false, asRatio: 0.40 }).l0), 200); // s3-d4-3
assert(Math.abs(EC2.calcMeshL0(8.0, 150, 10, 30, true).l0 - 500) <= 1); // s3-d5-1
assert(Math.abs(EC2.calcBundleDia(25, 4, true).diaN - 50) <= 0.1); // s3-d5-2

// Gegenprüfung aller 12 numerischen Stage-3 Vertiefung-Werte gegen EC2_ENGINE
const findHardS3 = (id) => {
  for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
    const found = CB.TASKS_STAGE3_HARD[dk].find(t => t.id === id);
    if (found) return found;
  }
  throw new Error(`Missing hard stage3 task ${id}`);
};
const assertHardNum = (id, calcVal) => {
  const t = findHardS3(id);
  const tol = Math.max(0.05, Math.abs(t.expected) * ((t.tolPct || 2.5) / 100));
  assert(Math.abs(calcVal - t.expected) <= tol, `${id}: calc=${calcVal}, expected=${t.expected}, tol=${tol}`);
};
assertHardNum('h3-d1-1', EC2.calcFbd(30, false, 40));
assertHardNum('h3-d1-2', (16 * 500) / (4 * EC2.calcFbm(30, true, 16)));
assertHardNum('h3-d2-1', EC2.calcAlpha2BasisEC2(32, 16) * EC2.calcLbRqd(16, 30, true));
assertHardNum('h3-d2-2', EC2.calcLbd({ dia: 16, fck: 30, isGoodBond: true, isTension: true, form: 'straight', asRatio: 13.0 / 87.4, isDirectSupport: true }).lbd);
assertHardNum('h3-d2-3', EC2.calcLbd({ dia: 20, fck: 30, isGoodBond: true, isTension: true, form: 'straight', alpha3: EC2.calcAlpha3(0.10, 7.07, 0.25 * 3.14, 3.14) }).lbd);
assertHardNum('h3-d3-1', EC2.calcShiftAndSupport({ zMm: 247, cotTheta: 1.2, cotAlpha: 0, vEdKn: 21.6 / 1.0, nEdKn: 0 }).fsdKn);
assertHardNum('h3-d3-2', EC2.calcShiftAndSupport({ zMm: 500, cotTheta: 2.0, cotAlpha: 0.5, vEdKn: 220, nEdKn: 45 }).fsdKn);
assertHardNum('h3-d4-1', EC2.calcMaxSigmaSdForL0(800, 16, 30, true, 1, 1, 2.0));
assertHardNum('h3-d4-2', EC2.calcL0({ dia: 20, fck: 30, isGoodBond: false, isTension: true, spliceSharePct: 33, largeSpacing: false, asRatio: 0.85, clearGapMm: 130 }).l0);
assertHardNum('h3-d5-1', EC2.calcMeshL0(9.6, 150, 12, 25, false).l0);
assertHardNum('h3-d5-2', EC2.calcFbd(35, true, EC2.calcBundleDia(25, 3, false).diaN));
assertHardNum('h3-d5-3', EC2.calcMeshL0(3.2, 250, 6, 45, true).l0);

console.log(`PASS: ${basisCount} Basis + ${vertCount} Vertiefung = ${seenIds.size} Aufgaben + alle 24 numerischen Stage-3-Ziele + 18 TUHH-Karten verifiziert.`);

console.log('=== 5. Prüfung CSP-sicherer Rechner-Parser (src/calc_parser.js) ===');
const CALC = require('../src/calc_parser.js');
assert(Math.abs(CALC.evaluateExpression('(500/1.15)') - 434.7826087) < 1e-4);
assert(Math.abs(CALC.evaluateExpression('0.315 * (10 + 15) - 2,5') - 5.375) < 1e-6);
assert.strictEqual(CALC.evaluateExpression('-12 + (3 * 4)'), 0);
assert.throws(() => CALC.evaluateExpression('10/0'), /Division durch 0/);
assert.throws(() => CALC.evaluateExpression('alert(1)'), /Unerlaubtes Zeichen/);
assert.throws(() => CALC.evaluateExpression('2 + (3'), /Klammer/);
console.log('PASS: CALC_PARSER rechnet korrekt und blockiert unerlaubte Eingaben.');

console.log('=== 6. Prüfung 64-Bit Sprite-Engine & 8 spielbare Charaktere (src/sprites.js) ===');
const SPR = require('../src/sprites.js');
assert.strictEqual(SPR.CHARACTERS.length, 8, 'Exakt 8 spielbare 64-Bit-Charaktere erwartet');
const expectedChars = ['fiete', 'klara', 'svenja', 'hinnerk', 'elena', 'moertel', 'bot', 'lukas'];
expectedChars.forEach(cid => {
  assert(SPR.CHARACTER_MAP[cid], `Charakter '${cid}' fehlt in SPR.CHARACTER_MAP`);
});
const sprReport = SPR.verifyAllSprites();
assert(sprReport.total >= 63, `Erwartet >= 63 64-Bit-Sprites, erhalten: ${sprReport.total}`);
console.log(`PASS: Alle ${sprReport.total} 64-Bit Pixel-Sprites (${SPR.CHARACTERS.length} Charaktere × 4 Posen + Trophäen-Overlays, Prüfstatiker, 11 Wahrzeichen & 7 Spezialfeld-Icons) verifiziert.`);

console.log('=== 7. Psychometrie- & Debriefing-Cube-Prüfung (Basis, Vertiefung & Gesamt) ===');
function checkPsychometry(label, pools) {
  const mc = [...pools.ec2Events];
  for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
    mc.push(...pools.stage1[dk]);
    pools.stage3[dk].forEach(t => { if (t.type === 'choice') mc.push(t); });
  }
  const idxDist = [0, 0, 0, 0];
  let longestCorrect = 0;
  mc.forEach(t => {
    idxDist[t.answerIdx]++;
    const lens = t.options.map(o => o.length);
    if (lens[t.answerIdx] === Math.max(...lens)) longestCorrect++;
  });
  assert(idxDist.every(c => c >= 4), `${label} unbalancierte answerIdx-Verteilung: ${JSON.stringify(idxDist)}`);
  assert(longestCorrect <= Math.ceil(mc.length * 0.55), `${label} zu viele längste Optionen korrekt: ${longestCorrect}/${mc.length}`);
  return { count: mc.length, idxDist, longestCorrect };
}
const pBasis = checkPsychometry('Basis', basisPools);
const pVert = checkPsychometry('Vertiefung', vertPools);
const allMcMerged = {
  ec2Events: [...basisPools.ec2Events, ...vertPools.ec2Events],
  stage1: Object.fromEntries(['d1','d2','d3','d4','d5'].map(dk => [dk, [...basisPools.stage1[dk], ...vertPools.stage1[dk]]])),
  stage3: Object.fromEntries(['d1','d2','d3','d4','d5'].map(dk => [dk, [...basisPools.stage3[dk], ...vertPools.stage3[dk]]]))
};
const pTotal = checkPsychometry('Gesamt', allMcMerged);
assert.strictEqual(CB.DEBRIEFING_CUBE.length, 6, '6 Debriefing-Cube-Perspektiven erwartet');
assert.strictEqual(CB.DEBRIEFING_CUBE[0].id, 'emotions', 'Debriefing Cube muss mit Emotionen starten');
console.log(`PASS: Psychometrie Basis ${JSON.stringify(pBasis.idxDist)} (${pBasis.longestCorrect}/${pBasis.count}), Vertiefung ${JSON.stringify(pVert.idxDist)} (${pVert.longestCorrect}/${pVert.count}), Gesamt ${JSON.stringify(pTotal.idxDist)} (${pTotal.longestCorrect}/${pTotal.count}).`);

console.log('=== 8. Prüfung GAME_ENGINE Schwierigkeits-Routing & Autosave-Fallback ===');
globalThis.CONTENT_BANK = CB;
const GE = require('../src/game_engine.js');
const engVert = GE.createGameEngine();
engVert.initGame({ mode: 'solo', maxRounds: 8, learningMode: false, difficulty: 'vertiefung', players: [{ name: 'Test' }] });
assert.strictEqual(engVert.getState().difficulty, 'vertiefung');
for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
  assert(engVert.pickTask(dk, 1).id.startsWith('h1-'), `Vertiefung Stage1 ${dk} muss h1-* liefern`);
  assert(engVert.pickTask(dk, 2).id.startsWith('h2-'), `Vertiefung Stage2 ${dk} muss h2-* liefern`);
  assert(engVert.pickTask(dk, 3).id.startsWith('h3-'), `Vertiefung Stage3 ${dk} muss h3-* liefern`);
}
assert(engVert.pickRescueOrEc2Event(engVert.getCurrentPlayer(), 'd2').id.startsWith('hev-'), 'Vertiefung EC2-Deck muss hev-* liefern');

const engBasis = GE.createGameEngine();
engBasis.initGame({ mode: 'solo', maxRounds: 8, learningMode: true, difficulty: 'basis', players: [{ name: 'Basis' }] });
assert.strictEqual(engBasis.getState().difficulty, 'basis');
assert(!engBasis.pickTask('d1', 1).id.startsWith('h'), 'Basis Stage1 darf keine h*-Aufgabe liefern');
assert(!engBasis.pickTask('d4', 2).id.startsWith('h'), 'Basis Stage2 darf keine h*-Aufgabe liefern');

const legacySnap = JSON.parse(JSON.stringify({ state: engBasis.getState() }));
delete legacySnap.state.difficulty;
engBasis.restoreState(legacySnap);
assert.strictEqual(engBasis.getState().difficulty, 'basis', 'Legacy-Autosave ohne difficulty muss auf basis fallen');
console.log('PASS: GAME_ENGINE trennt Basis/Vertiefung-Aufgabenpools sauber und sichert Legacy-Autosaves.');


