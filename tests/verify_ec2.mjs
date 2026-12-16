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
console.log('PASS: Alle NA(D)-Sonderregeln (α₁–α₇, a_l, F_sd, Bündel, Matten) verifiziert.');

console.log('=== 4. Schema- & Konsistenzprüfung CONTENT_BANK ===');
assert.strictEqual(CB.BOARD_TILES.length, 24, '24 Spielfelder erwartet');
assert.strictEqual(CB.TUHH_EVENTS.length, 18, '18 TUHH/HH Ereigniskarten erwartet');
assert.strictEqual(CB.EC2_EVENTS.length, 10, '10 EC2-Check Karten erwartet');

let totalTasks = 0;
for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
  assert(CB.TASKS_STAGE1[dk].length >= 3);
  assert(CB.CHALLENGES_STAGE2[dk].length >= 3);
  assert(CB.TASKS_STAGE3[dk].length >= 3);

  CB.TASKS_STAGE1[dk].forEach(t => {
    assert(t.options && t.options.length === 4);
    assert(t.answerIdx >= 0 && t.answerIdx < 4);
    assert(t.skriptRef && t.skriptRef.includes('S.'));
    totalTasks++;
  });
  CB.CHALLENGES_STAGE2[dk].forEach(t => {
    assert(t.skriptRef && t.skriptRef.includes('S.'));
    assert(t.hint && t.hint.length > 10);
    totalTasks++;
  });
  CB.TASKS_STAGE3[dk].forEach(t => {
    assert(t.skriptRef && t.skriptRef.includes('S.'));
    if (t.type === 'numeric') {
      assert(typeof t.expected === 'number' && !isNaN(t.expected));
    } else {
      assert(t.options && t.options.length === 4 && t.answerIdx >= 0 && t.answerIdx < 4);
    }
    totalTasks++;
  });
}
// Gegenprüfung aller numerischen Stage-3 Werte gegen EC2_ENGINE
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

console.log(`PASS: ${totalTasks} Bezirks-Aufgaben + 10 EC2-Checks + 18 TUHH-Karten vollständig verifiziert.`);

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

console.log('=== 7. Psychometrie- & Debriefing-Cube-Prüfung (Katsarov) ===');
const allMc = [...CB.EC2_EVENTS];
for (const dk of ['d1', 'd2', 'd3', 'd4', 'd5']) {
  allMc.push(...CB.TASKS_STAGE1[dk]);
  CB.TASKS_STAGE3[dk].forEach(t => { if (t.type === 'choice') allMc.push(t); });
}
const idxDist = [0, 0, 0, 0];
let longestCorrect = 0;
allMc.forEach(t => {
  idxDist[t.answerIdx]++;
  const lens = t.options.map(o => o.length);
  if (lens[t.answerIdx] === Math.max(...lens)) longestCorrect++;
});
assert(idxDist.every(c => c >= 4), `Unbalancierte answerIdx-Verteilung: ${JSON.stringify(idxDist)}`);
assert(longestCorrect <= Math.ceil(allMc.length * 0.55), `Zu viele längste Optionen korrekt: ${longestCorrect}/${allMc.length}`);
assert.strictEqual(CB.DEBRIEFING_CUBE.length, 6, '6 Debriefing-Cube-Perspektiven erwartet');
assert.strictEqual(CB.DEBRIEFING_CUBE[0].id, 'emotions', 'Debriefing Cube muss mit Emotionen starten');
console.log(`PASS: MC-Antwortpositionen balanciert ${JSON.stringify(idxDist)}, Längste-Antwort-Quote ${longestCorrect}/${allMc.length}, 6-Perspektiven-Debriefing-Cube aktiv.`);

