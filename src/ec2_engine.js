(function (root) {
  'use strict';

  var FYK = 500;
  var GAMMA_S = 1.15;
  var FYD = FYK / GAMMA_S; // ~434.7826 N/mm² (angezeigt als 435 N/mm²; reproduziert Skript Tab. 6-9 exakt)
  var GAMMA_C = 1.5;
  var ALPHA_CC = 0.85;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  /**
   * Bemessungswert der Betondruckfestigkeit f_cd nach EC2 + NA(D)
   */
  function calcFcd(fck) {
    return (ALPHA_CC * fck) / GAMMA_C;
  }

  /**
   * Bemessungswert der Verbundfestigkeit f_bd [N/mm²] (Skript MB II Gl. 6.20, MB I Gl. 3.39 / Tab. 3.5)
   * f_bd = 2.25 * eta_1 * eta_2 * f_ctd = 0.315 * eta_1 * eta_2 * f_ck^(2/3)
   */
  function calcFbd(fck, isGoodBond, dia) {
    if (isGoodBond === undefined) isGoodBond = true;
    if (dia === undefined) dia = 16;
    var eta1 = isGoodBond ? 1.0 : 0.7;
    var eta2 = dia <= 32 ? 1.0 : (132 - dia) / 100;
    return 0.315 * eta1 * eta2 * Math.pow(fck, 2 / 3);
  }

  /**
   * Verbundbedingungen nach Skript MB II Abb. 6-16 (S. 168) / MB I Abb. 3.36
   * @returns {{ good: boolean, eta1: number, label: string, reason: string }}
   */
  function classifyBondZone(opts) {
    var hMm = opts.hMm || 250;
    var distFromBottomMm = opts.distFromBottomMm || 40;
    var angleDeg = opts.angleDeg || 0;
    var isSlipform = !!opts.isSlipform;

    if (isSlipform) {
      return {
        good: false,
        eta1: 0.7,
        label: 'Mäßiger Verbund (η₁ = 0,7)',
        reason: 'Bei Gleitschalung tritt während des Erhärtens Relativbewegung auf → stets mäßige Verbundbedingungen (η₁ = 0,7, Skript S. 168).'
      };
    }
    if (angleDeg >= 45 && angleDeg <= 90) {
      return {
        good: true,
        eta1: 1.0,
        label: 'Guter Verbund (η₁ = 1,0)',
        reason: 'Stabneigung 45° ≤ α ≤ 90° zur Horizontalen beim Betonieren → immer gute Verbundbedingungen für jedes h (Abb. 6-16 a, S. 168).'
      };
    }
    if (hMm <= 300) {
      return {
        good: true,
        eta1: 1.0,
        label: 'Guter Verbund (η₁ = 1,0)',
        reason: 'Bauteilhöhe h ≤ 300 mm → der gesamte Querschnitt weist gute Verbundbedingungen auf (Abb. 6-16 b, S. 168).'
      };
    }
    if (hMm <= 600) {
      var goodMid = distFromBottomMm <= 300;
      return goodMid
        ? {
            good: true,
            eta1: 1.0,
            label: 'Guter Verbund (η₁ = 1,0)',
            reason: 'Bei 300 < h ≤ 600 mm liegen die unteren 300 mm im guten Verbundbereich (Abb. 6-16 c, S. 168).'
          }
        : {
            good: false,
            eta1: 0.7,
            label: 'Mäßiger Verbund (η₁ = 0,7)',
            reason: 'Bei 300 < h ≤ 600 mm hat der obere Bereich (> 300 mm über Unterkante) infolge Betonabsetzens mäßigen Verbund (Abb. 6-16 c, S. 168).'
          };
    }
    // hMm > 600
    var distFromTop = hMm - distFromBottomMm;
    var goodHigh = distFromTop >= 300;
    return goodHigh
      ? {
          good: true,
          eta1: 1.0,
          label: 'Guter Verbund (η₁ = 1,0)',
          reason: 'Bei h > 600 mm gelten nur die obersten 300 mm als mäßig; darunter liegt guter Verbund vor (Abb. 6-16 d, S. 168).'
        }
      : {
          good: false,
          eta1: 0.7,
          label: 'Mäßiger Verbund (η₁ = 0,7)',
          reason: 'Bei h > 600 mm liegen die oberen 300 mm unter der Betonieroberfläche im mäßigen Verbundbereich (Abb. 6-16 d, S. 168).'
        };
  }

  /**
   * Grundwert der Verankerungslänge l_b,rqd [mm] mit σ_sd = f_yd (Gl. 6.14 / 6.18 / 6.19, Tab. 6-9)
   */
  function calcLbRqd(dia, fck, isGoodBond) {
    if (isGoodBond === undefined) isGoodBond = true;
    var fbd = calcFbd(fck, isGoodBond, dia);
    return (dia * FYD) / (4 * fbd);
  }

  /**
   * Beiwert α_3 für nicht angeschweißte Querbewehrung (Skript S. 166-167)
   */
  function calcAlpha3(K, sumAst, sumAstMin, asBar) {
    if (!asBar || asBar <= 0) return 1.0;
    var lambda = (sumAst - sumAstMin) / asBar;
    return clamp(1 - K * lambda, 0.7, 1.0);
  }

  /**
   * Bemessungswert der Verankerungslänge l_bd [mm] (Gl. 6.15-6.17, Skript S. 165-167)
   */
  function calcLbd(params) {
    var dia = params.dia || 16;
    var fck = params.fck || 30;
    var isGoodBond = params.isGoodBond !== false;
    var isTension = params.isTension !== false;
    var form = params.form || 'straight'; // 'straight' | 'hook90' | 'hook150' | 'loop' | 'welded'
    var cdMm = params.cdMm !== undefined ? params.cdMm : 3 * dia;
    var bendDiaFactor = params.bendDiaFactor || (dia < 20 ? 4 : 7);
    var asRatio = params.asRatio !== undefined ? params.asRatio : 1.0;

    if (!isTension && form !== 'straight' && form !== 'welded') {
      return {
        valid: false,
        reason: 'Verankerungen mit gebogenen Druckstäben sind nach EC2 unzulässig (Gefahr des Betonabsprengens, Skript S. 167)!',
        lbRqd: calcLbRqd(dia, fck, isGoodBond),
        lbMin: 0,
        lbd: 0
      };
    }

    var lbRqd = calcLbRqd(dia, fck, isGoodBond);

    // alpha_1
    var alpha1 = 1.0;
    if (isTension) {
      if (form === 'loop' && cdMm > 3 * dia && bendDiaFactor >= 15) {
        alpha1 = 0.5;
      } else if ((form === 'hook90' || form === 'hook150' || form === 'loop') && cdMm >= 3 * dia) {
        alpha1 = 0.7;
      }
    }

    var alpha2 = 1.0; // Im NA(D)/Skript Tab. S. 166 nicht abmindernd angesetzt (= 1,0)
    var alpha3 = isTension ? clamp(params.alpha3 !== undefined ? params.alpha3 : 1.0, 0.7, 1.0) : 1.0;
    var alpha4 = (form === 'welded' || params.hasWeldedTransverse) ? 0.7 : 1.0;

    var alpha5 = 1.0;
    if (isTension) {
      if (params.alpha5 !== undefined) {
        alpha5 = params.alpha5;
      } else if (params.hasTransverseTension) {
        alpha5 = 1.5;
      } else if (params.isDirectSupport || params.hasConfiningCover10d) {
        alpha5 = 2 / 3;
      } else if (params.transversePressureMPa > 0) {
        alpha5 = clamp(1 - 0.04 * params.transversePressureMPa, 0.7, 1.0);
      }
    }

    // Mindestverankerungslänge l_b,min IMMER mit σ_sd = f_yd (Skript S. 165)
    var lbMin = isTension
      ? Math.max(0.3 * alpha1 * alpha4 * lbRqd, 10 * dia)
      : Math.max(0.6 * lbRqd, 10 * dia);

    var rawLbd = alpha1 * alpha2 * alpha3 * alpha4 * alpha5 * lbRqd * asRatio;
    var lbd = Math.max(rawLbd, lbMin);

    return {
      valid: true,
      fbd: calcFbd(fck, isGoodBond, dia),
      lbRqd: lbRqd,
      alpha1: alpha1,
      alpha2: alpha2,
      alpha3: alpha3,
      alpha4: alpha4,
      alpha5: alpha5,
      rawLbd: rawLbd,
      lbMin: lbMin,
      lbd: lbd
    };
  }

  /**
   * Versatzmaß a_l und zu verankernde Endauflager-Zugkraft F_sd (Gl. 6.8-6.9, Skript S. 164)
   */
  function calcShiftAndSupport(params) {
    var zMm = params.zMm || 450;
    var dMm = params.dMm || Math.round(zMm / 0.9);
    var cotTheta = params.cotTheta !== undefined ? params.cotTheta : 2.0;
    var cotAlpha = params.cotAlpha !== undefined ? params.cotAlpha : 0;
    var vEdKn = params.vEdKn || 0;
    var nEdKn = params.nEdKn || 0;
    var isSlab = !!params.isSlab;

    var alMm = isSlab ? dMm : Math.max(0, 0.5 * zMm * (cotTheta - cotAlpha));
    var fsdRawKn = vEdKn * (alMm / zMm) + nEdKn;
    var fsdMinKn = 0.5 * vEdKn;
    var fsdKn = Math.max(fsdRawKn, fsdMinKn);

    return {
      alMm: alMm,
      fsdRawKn: fsdRawKn,
      fsdMinKn: fsdMinKn,
      fsdKn: fsdKn,
      minSupportFieldSharePct: 25,
      minStraightSupportLenMm: 10 * (params.dia || 16),
      minStraightBehindEdgeDeMm: 6 * (params.dia || 16)
    };
  }

  /**
   * Beiwert α_6 für Übergreifungsstöße (Skript Tab. 6-10 / EC2 Tab. 8.3DE, S. 170)
   */
  function calcAlpha6(isTension, dia, spliceSharePct, largeSpacing) {
    if (!isTension) return 1.0;
    var smallShare = spliceSharePct <= 33;
    if (dia < 16) {
      if (largeSpacing) return 1.0;
      return smallShare ? 1.2 : 1.4;
    } else {
      if (largeSpacing) return smallShare ? 1.0 : 1.4;
      return smallShare ? 1.4 : 2.0;
    }
  }

  /**
   * Bemessungswert der Übergreifungslänge l_0 [mm] (Gl. 6.21-6.22, Skript S. 170 & 182)
   */
  function calcL0(params) {
    var dia = params.dia || 16;
    var fck = params.fck || 30;
    var isGoodBond = params.isGoodBond !== false;
    var isTension = params.isTension !== false;
    var spliceSharePct = params.spliceSharePct !== undefined ? params.spliceSharePct : 50;
    var largeSpacing = !!params.largeSpacing; // a >= 8*Ø && c1 >= 4*Ø
    var form = params.form || 'straight';
    var cdMm = params.cdMm !== undefined ? params.cdMm : 3 * dia;
    var bendDiaFactor = params.bendDiaFactor || (dia < 20 ? 4 : 7);
    var asRatio = params.asRatio !== undefined ? params.asRatio : 1.0;
    var clearGapMm = params.clearGapMm !== undefined ? params.clearGapMm : 0; // Abstand der übergreifenden Stäbe

    if (!isTension && form !== 'straight') {
      return {
        valid: false,
        reason: 'Gebogene Stäbe im Druckstoß sind unzulässig (Skript S. 167)!',
        l0: 0
      };
    }

    var lbRqd = calcLbRqd(dia, fck, isGoodBond);
    var alpha1 = 1.0;
    if (isTension) {
      if (form === 'loop' && cdMm > 3 * dia && bendDiaFactor >= 15) {
        alpha1 = 0.5;
      } else if ((form === 'hook90' || form === 'hook150' || form === 'loop') && cdMm >= 3 * dia) {
        alpha1 = 0.7;
      }
    }
    var alpha5 = params.alpha5 !== undefined ? params.alpha5 : 1.0;
    var alpha6 = calcAlpha6(isTension, dia, spliceSharePct, largeSpacing);

    var l0Min = Math.max(0.3 * alpha1 * alpha6 * lbRqd, 15 * dia, 200);
    var rawL0 = alpha1 * alpha5 * alpha6 * lbRqd * asRatio;
    var gapAdd = clearGapMm > 4 * dia ? clearGapMm - 4 * dia : 0;
    var l0 = Math.max(rawL0, l0Min) + gapAdd;

    // Querbewehrung im Stoßbereich (Kap. 6.8.1, S. 171)
    var needsExtraTransverse = !(dia < 20 && spliceSharePct < 25);
    var needsStirrupStyle = spliceSharePct > 50 && !!(params.neighborDistMm !== undefined && params.neighborDistMm <= 10 * dia);
    var needsCompressionOuterBars = !isTension && needsExtraTransverse;

    return {
      valid: true,
      lbRqd: lbRqd,
      alpha1: alpha1,
      alpha5: alpha5,
      alpha6: alpha6,
      l0Min: l0Min,
      rawL0: rawL0,
      gapAdd: gapAdd,
      l0: l0,
      needsExtraTransverse: needsExtraTransverse,
      needsStirrupStyle: needsStirrupStyle,
      needsCompressionOuterBars: needsCompressionOuterBars
    };
  }

  /**
   * 2-Ebenen-Stoß von Betonstahlmatten (Kap. 6.8.6, Gl. 6.23-6.25, S. 172 & 182)
   */
  function calcMeshAlpha7(asVorhCm2m) {
    return clamp(0.4 + asVorhCm2m / 8, 1.0, 2.0);
  }

  function calcMeshL0(asVorhCm2m, sqMm, dia, fck, isGoodBond) {
    if (isGoodBond === undefined) isGoodBond = true;
    var lbRqd = calcLbRqd(dia, fck, isGoodBond);
    var alpha7 = calcMeshAlpha7(asVorhCm2m);
    var l0Min = Math.max(0.3 * alpha7 * lbRqd, sqMm || 150, 200);
    var l0 = Math.max(alpha7 * lbRqd, l0Min);
    return {
      alpha7: alpha7,
      lbRqd: lbRqd,
      l0Min: l0Min,
      l0: l0
    };
  }

  /**
   * Mindestübergreifungslänge Querbewehrung von Matten (Tab. 6-11, S. 183)
   */
  function getMeshTransverseMinLap(dia) {
    if (dia <= 6) return { minMm: 150, minMeshes: 1 };
    if (dia <= 8.5) return { minMm: 250, minMeshes: 2 };
    if (dia <= 12) return { minMm: 350, minMeshes: 2 };
    return { minMm: 500, minMeshes: 2 };
  }

  /**
   * Stabbündel Vergleichsdurchmesser (Kap. 6.9.2, Gl. 6.26, S. 183)
   */
  function calcBundleDia(dia, nb, isVerticalCompressionOrSplice) {
    var diaN = dia * Math.sqrt(nb);
    var maxNb = isVerticalCompressionOrSplice ? 4 : 3;
    var valid = dia <= 28 && nb >= 2 && nb <= maxNb && diaN <= 55;
    var reasons = [];
    if (dia > 28) reasons.push('Einzelstab-Ø im Bündel muss ≤ 28 mm sein');
    if (nb > maxNb) reasons.push('Max. Stabzahl im Bündel hier nb ≤ ' + maxNb);
    if (diaN > 55) reasons.push('Vergleichsdurchmesser Ø_n = ' + round1(diaN) + ' mm überschreitet 55 mm');
    return {
      diaN: diaN,
      valid: valid,
      onlyStraightAnchorage: true,
      minCoverRequiredMm: Math.ceil(diaN) + 1,
      reasons: reasons
    };
  }

  /**
   * Basis-EC2 Beiwert α_2 (Betondeckung, Tab. 8.2; im NA(D) = 1,0 gesetzt)
   */
  function calcAlpha2BasisEC2(cdMm, dia, isStraight) {
    var ref = isStraight === false ? 3 * dia : dia;
    return clamp(1 - 0.15 * (cdMm - ref) / dia, 0.7, 1.0);
  }

  /**
   * Mittlere Betonzugfestigkeit f_ctm [N/mm²] nach EC2 Tab. 3.1 (für f_ck ≤ 50 MPa)
   */
  function calcFctm(fck) {
    return 0.30 * Math.pow(fck, 2 / 3);
  }

  /**
   * Mittlere Verbundfestigkeit f_bm [N/mm²] für Versuchsprognosen ohne γ_C (Lernkarte S. 3)
   */
  function calcFbm(fck, isGoodBond, dia) {
    var eta1 = isGoodBond === false ? 0.7 : 1.0;
    var d = dia || 16;
    var eta2 = d <= 32 ? 1.0 : (132 - d) / 100;
    return 2.25 * eta1 * eta2 * calcFctm(fck);
  }

  /**
   * Rückwärtsrechnung der nach Norm übertragbaren Stahlspannung σ_sd [N/mm²] bei gegebener Stoßlänge l_0
   */
  function calcMaxSigmaSdForL0(l0Mm, dia, fck, isGoodBond, alpha1, alpha5, alpha6) {
    var fbd = calcFbd(fck, isGoodBond !== false, dia);
    var prod = (alpha1 || 1) * (alpha5 || 1) * (alpha6 || 1);
    return (l0Mm / prod) * (4 * fbd / dia);
  }

  var EC2_ENGINE = {
    FYK: FYK,
    GAMMA_S: GAMMA_S,
    FYD: FYD,
    GAMMA_C: GAMMA_C,
    ALPHA_CC: ALPHA_CC,
    clamp: clamp,
    round1: round1,
    round2: round2,
    calcFcd: calcFcd,
    calcFbd: calcFbd,
    classifyBondZone: classifyBondZone,
    calcLbRqd: calcLbRqd,
    calcAlpha3: calcAlpha3,
    calcLbd: calcLbd,
    calcShiftAndSupport: calcShiftAndSupport,
    calcAlpha6: calcAlpha6,
    calcL0: calcL0,
    calcMeshAlpha7: calcMeshAlpha7,
    calcMeshL0: calcMeshL0,
    getMeshTransverseMinLap: getMeshTransverseMinLap,
    calcBundleDia: calcBundleDia,
    calcAlpha2BasisEC2: calcAlpha2BasisEC2,
    calcFctm: calcFctm,
    calcFbm: calcFbm,
    calcMaxSigmaSdForL0: calcMaxSigmaSdForL0
  };

  root.EC2_ENGINE = EC2_ENGINE;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EC2_ENGINE;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
