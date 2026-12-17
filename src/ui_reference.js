(function (root) {
  'use strict';

  var SKIP_INTRO_KEY = 'betonopoly_skip_intro';
  var checkVerifiedState = {};

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function rt(str) {
    return root.MATH_RENDER ? root.MATH_RENDER.renderRichText(str) : escapeHtml(str);
  }

  function getActiveDifficulty(deps) {
    var eng = deps && deps.getEngine ? deps.getEngine() : null;
    var st = eng ? eng.getState() : null;
    if (st && st.difficulty) return st.difficulty;
    var el = typeof document !== 'undefined' ? document.querySelector('input[name="task-difficulty"]:checked') : null;
    return el ? el.value : 'basis';
  }

  function openQuickGuideModal(deps, opts) {
    opts = opts || {};
    var isStart = !!opts.isStartBriefing;
    var savedSkip = false;
    try { savedSkip = root.localStorage && root.localStorage.getItem(SKIP_INTRO_KEY) === '1'; } catch (e) {}

    var html =
      '<div class="guide-hero">' +
        '<strong>🎯 Spielziel:</strong> Sichert Baustellen in den 5 Hamburger EC2-Stadtbezirken, baut sie über 3 Prüfungsstufen (<b>Basis</b> oder <b>Vertiefung · Klausur &amp; Lernkarte</b>) zur <b>Großbaustelle ★</b> aus und holt euch <b>🏆 Goldenen Bauhelm</b> (3 ★ · Koop: 4 ★) sowie <b>🦺 Goldene Warnweste</b> (≥ 55 % EC2-Quote).' +
      '</div>' +
      '<div class="guide-grid">' +
        '<div class="guide-card guide-card-gold">' +
          '<h4>🎲 1. Zug &amp; 3 Baustufen</h4>' +
          '<ul>' +
            '<li><b>Vor dem Wurf (1× frei):</b> Baut eine eigene Baustelle direkt auf <b>Stufe 2</b> oder <b>Stufe 3 ★</b> aus!</li>' +
            '<li><b>Stufe 1 · Fundament:</b> Grundstück per EC2-Kurzfrage sichern (+30.000 € Bonus).</li>' +
            '<li><b>Stufe 2 · Bewehrung:</b> Interaktive 64-Bit Bau-Challenge (+20.000 € Spar-Bonus bei optimaler Länge!).</li>' +
            '<li><b>Stufe 3 · Abnahme ★:</b> ' + rt('Norm-Rechnung ($l_{b,\\mathrm{rqd}}$, $l_{bd}$, $l_0$)') + ' für doppeltes Honorar &amp; Stern!</li>' +
          '</ul>' +
        '</div>' +
        '<div class="guide-card">' +
          '<h4>⚡ 2. Karten, Koop &amp; Peer-Audit</h4>' +
          '<ul>' +
            '<li><b>TUHH-Ereigniskarten:</b> Reale Campus-Szenarien – negative Effekte sind per <b>EC2-Rettungsfrage</b> abwehrbar!</li>' +
            '<li><b>Peer-Audit (Hot-Seat):</b> Patzt ein Team, darf ein anderes Team per Gegenprüfung +30.000 € sichern.</li>' +
            '<li><b>Koop-Modus:</b> Alle Teams bauen gemeinsam an denselben Baustellen ohne Miete!</li>' +
          '</ul>' +
        '</div>' +
        '<div class="guide-card guide-card-emerald">' +
          '<h4>📖 3. EC2-Hilfe &amp; Tasten</h4>' +
          '<ul>' +
            '<li><b>Nichts auswendig lernen:</b> Alle Formeln &amp; Tabellen (Tab. 3.5, 6-8 bis 6-11) stehen im Spiel bereit.</li>' +
            '<li><b>Klick aufs Brett:</b> Inspektor zeigt Thema, Mieten &amp; Eigentümer jedes Felds.</li>' +
            '<li><b>Schnellwerkzeuge:</b> ' + rt('Rechner mit $f_{yd}$, $x^{2/3}$ & $\\sqrt{x}$ sowie Spickzettel') + '.</li>' +
          '</ul>' +
          '<div class="guide-shortcut-row">' +
            '<span class="guide-key">Leertaste = Würfeln</span>' +
            '<span class="guide-key">T = Buch</span>' +
            '<span class="guide-key">C = Rechner</span>' +
            '<span class="guide-key">Esc = Zu</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="guide-footer">' +
        '<label class="guide-skip-lbl">' +
          '<input type="checkbox" id="chk-skip-intro"' + (savedSkip ? ' checked' : '') + ' />' +
          '<span>Kurzanleitung beim nächsten Spielstart überspringen</span>' +
        '</label>' +
        '<button type="button" id="btn-guide-go" class="btn btn-gold">' +
          (isStart ? '🚀 Alles klar – Losbauen!' : '✓ Verstanden &amp; Schließen') +
        '</button>' +
      '</div>';

    var container = isStart
      ? deps.openModal('👷 Kurzanleitung · So funktioniert BETONOPOLY', '<span class="pill pill-gold">Ziel &amp; Ablauf</span>', html, true, true)
      : deps.openOverlayDrawer('👷 Kurzanleitung · So funktioniert BETONOPOLY', html);

    var chk = container.querySelector('#chk-skip-intro');
    if (chk) {
      chk.addEventListener('change', function () {
        try {
          if (root.localStorage) root.localStorage.setItem(SKIP_INTRO_KEY, this.checked ? '1' : '0');
        } catch (e) {}
      });
    }

    container.querySelector('#btn-guide-go').addEventListener('click', function () {
      if (root.SOUND_FX) root.SOUND_FX.playClick();
      if (isStart) {
        deps.closeModal();
        if (typeof opts.onClose === 'function') opts.onClose();
      } else {
        deps.closeOverlayDrawer();
      }
    });
  }

  function openTileInspector(deps, tileIdx) {
    var CB = root.CONTENT_BANK;
    var FMT = root.FORMATTERS || root.PIXEL_ART;
    var tile = CB.BOARD_TILES[tileIdx];
    var st = deps.getEngine() ? deps.getEngine().getState() : null;
    if (!tile) return;

    if (tile.type !== 'site') {
      deps.openOverlayDrawer(tile.name, '<p>' + rt(tile.desc) + '</p>');
      return;
    }
    var dist = CB.DISTRICTS[tile.district];
    var site = st ? st.sites[tileIdx] : { ownerId: null, level: 0 };
    var ownerName = (st && site.ownerId !== null) ? st.players[site.ownerId].name : 'Noch frei (Städtisches Baugrundstück)';
    var html =
      '<p><span class="pill" style="background:' + dist.color + ';color:#090E17">B' + tile.district.slice(1) + ' · ' + escapeHtml(dist.name) + '</span></p>' +
      '<p><b>Fachthema:</b> ' + rt(dist.topic) + '<br/><span class="muted-small">' + rt(dist.skriptRef) + '</span></p>' +
      '<table class="ec2-tbl"><tr><th>Bauherr</th><td>' + escapeHtml(ownerName) + ' (Stufe ' + site.level + '/3)</td></tr>' +
      '<tr><th>Kaufpreis (St. 1)</th><td class="mono">' + FMT.formatEuro(tile.buy) + '</td></tr>' +
      '<tr><th>Ausbau je Stufe</th><td class="mono">' + FMT.formatEuro(tile.upgrade) + '</td></tr>' +
      '<tr><th>Honorar (St. 1 / 2 / 3)</th><td class="mono">' + tile.rent.map(FMT.formatEuroShort).join(' / ') + '</td></tr></table>';
    deps.openOverlayDrawer(tile.name, html);
  }

  function openTrainingMenu(deps, selectedDiff) {
    var CB = root.CONTENT_BANK;
    var activeDiff = selectedDiff === 'vertiefung' ? 'vertiefung' : (selectedDiff === 'basis' ? 'basis' : getActiveDifficulty(deps));
    var pools = CB.getTaskPools ? CB.getTaskPools(activeDiff) : { stage2: CB.CHALLENGES_STAGE2 };
    var diffMeta = (CB.DIFFICULTIES && CB.DIFFICULTIES[activeDiff]) || { label: activeDiff, desc: '' };

    var html =
      '<div class="tabs-bar" id="tr-diff-tabs">' +
        '<button type="button" class="tab-btn' + (activeDiff === 'basis' ? ' active' : '') + '" data-tr-diff="basis">📘 Basis (15)</button>' +
        '<button type="button" class="tab-btn' + (activeDiff === 'vertiefung' ? ' active' : '') + '" data-tr-diff="vertiefung">🔥 Vertiefung · Klausur &amp; Lernkarte (15)</button>' +
      '</div>' +
      '<p class="muted-small" style="margin-top:0"><b>' + escapeHtml(diffMeta.label) + ':</b> ' + escapeHtml(diffMeta.desc) + '</p>' +
      '<div class="depot-grid">';
    var dKeys = ['d1', 'd2', 'd3', 'd4', 'd5'];
    dKeys.forEach(function (dk) {
      var d = CB.DISTRICTS[dk];
      var scenarios = pools.stage2[dk];
      html += '<div class="depot-card" style="border-top:3px solid ' + d.color + '">' +
        '<strong>' + rt(d.challengeName) + '</strong>' +
        '<div class="muted-small">' + rt(d.topic) + '</div>' +
        '<div class="stack-btns" style="margin-top:8px">' +
        scenarios.map(function (sc, idx) {
          return '<button type="button" class="btn btn-xs btn-secondary" data-tr-d="' + dk + '" data-tr-i="' + idx + '">' + (idx + 1) + '. ' + rt(sc.title) + '</button>';
        }).join('') +
        '</div></div>';
    });
    html += '</div><div class="btn-row" style="margin-top:12px"><button type="button" id="btn-train-close" class="btn btn-secondary">✕ Training schließen</button></div>';
    var badge = '<span class="pill ' + (activeDiff === 'vertiefung' ? 'pill-amber' : 'pill-teal') + '">' + escapeHtml(diffMeta.shortLabel || activeDiff) + ' · 5 Bau-Challenges</span>';
    var body = deps.openModal('🎯 Challenge-Training (Direktstart)', badge, html, true, true);
    $('btn-train-close').addEventListener('click', deps.closeModal);

    var dTabs = body.querySelectorAll('[data-tr-diff]');
    for (var dt = 0; dt < dTabs.length; dt++) {
      dTabs[dt].addEventListener('click', function () {
        if (root.SOUND_FX) root.SOUND_FX.playClick();
        openTrainingMenu(deps, this.getAttribute('data-tr-diff'));
      });
    }

    var btns = body.querySelectorAll('[data-tr-d]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var dk = this.getAttribute('data-tr-d');
        var idx = parseInt(this.getAttribute('data-tr-i'), 10);
        deps.presentStage2Challenge(dk, pools.stage2[dk][idx], null, null, function () {
          openTrainingMenu(deps, activeDiff);
        }, true);
      });
    }
  }

  function openHandbookModal(deps) {
    var CB = root.CONTENT_BANK;
    var EC2 = root.EC2_ENGINE;
    var hb = CB.EC2_HANDBOOK_DATA;
    var tab69Rows = hb.tab35.map(function (r) {
      var gutCells = hb.tab69Dias.map(function (d) { return '<td>' + Math.round(EC2.calcLbRqd(d, r.fck, true)) + '</td>'; }).join('');
      var modCells = hb.tab69Dias.map(function (d) { return '<td>' + Math.round(EC2.calcLbRqd(d, r.fck, false)) + '</td>'; }).join('');
      return '<tr><th rowspan="2">' + escapeHtml(r.cls) + '</th><td>gut</td>' + gutCells + '</tr>' +
             '<tr class="row-mod"><td>mäßig</td>' + modCells + '</tr>';
    }).join('');

    var html =
      '<div class="tabs-bar" id="hb-tabs">' +
        '<button type="button" class="tab-btn active" data-tab="hb-formulas">Formeln Gl. 6.8–6.26</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-tab35">' + rt('Tab. 3.5 & 6-9 ($l_{b,\\mathrm{rqd}}$)') + '</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-bond">' + rt('Verbund & $\\alpha$-Beiwerte') + '</button>' +
        '<button type="button" class="tab-btn" data-tab="hb-splice">Stöße (Tab. 6-10 / 6-11)</button>' +
        '<button type="button" id="btn-hb-calc" class="btn btn-sm btn-amber" style="margin-left:auto">🧮 Rechner (C)</button>' +
      '</div>' +
      '<div class="tab-pane" id="hb-formulas">' +
        '<table class="ec2-tbl"><thead><tr><th>Größe</th><th>EC2 + NA(D) Gleichung</th><th>Skript</th></tr></thead><tbody>' +
          hb.formulas.map(function (f) {
            return '<tr><td><b>' + rt(f.name) + '</b></td><td><span class="formula-box">' + rt(f.eq) + '</span></td><td>' + rt(f.ref) + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-tab35">' +
        '<h4>' + rt('Tab. 3.5 ($f_{bd}$) & Tab. 6-8 ($l_{b,\\mathrm{rqd}} / \\varnothing$)') + '</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Beton</th><th>' + rt('$f_{bd}$ gut [N/mm²]') + '</th><th>' + rt('$l_{b,\\mathrm{rqd}}/\\varnothing$ gut') + '</th><th>' + rt('$l_{b,\\mathrm{rqd}}/\\varnothing$ mäßig') + '</th></tr></thead><tbody>' +
          hb.tab35.map(function (r) {
            return '<tr><td><b>' + escapeHtml(r.cls) + '</b></td><td class="mono">' + r.fbd + '</td><td class="mono">' + r.ratioGut + '</td><td class="mono">' + r.ratioMaessig + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
        '<h4 style="margin-top:12px">' + rt('Tab. 6-9: $l_{b,\\mathrm{rqd}}$ [mm] mit $\\sigma_{sd} = f_{yd} = 500/1{,}15 \\approx 435\\text{ N/mm}^2$ (S. 169)') + '</h4>' +
        '<div class="tbl-scroll"><table class="ec2-tbl mono"><thead><tr><th>Beton</th><th>Verbund</th>' +
          hb.tab69Dias.map(function (d) { return '<th>Ø' + d + '</th>'; }).join('') +
        '</tr></thead><tbody>' + tab69Rows + '</tbody></table></div>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-bond">' +
        '<h4>Verbundbedingungen (Abb. 6-16, S. 168)</h4>' +
        '<ul class="clean-list">' +
          '<li><b>' + rt('$45^\\circ \\le \\alpha \\le 90^\\circ$:') + '</b> immer guter Verbund (' + rt('$\\eta_1 = 1{,}0$') + ') für jedes ' + rt('$h$') + '.</li>' +
          '<li><b>' + rt('$h \\le 300\\text{ mm}$:') + '</b> immer guter Verbund (' + rt('$\\eta_1 = 1{,}0$') + ').</li>' +
          '<li><b>' + rt('$300 < h \\le 600\\text{ mm}$:') + '</b> untere 300 mm = gut; oben = mäßig (' + rt('$\\eta_1 = 0{,}7$') + ').</li>' +
          '<li><b>' + rt('$h > 600\\text{ mm}$:') + '</b> oberste 300 mm = mäßig; darunter = gut.</li>' +
          '<li><b>Gleitschalung:</b> immer mäßig (' + rt('$\\eta_1 = 0{,}7$') + ').</li>' +
        '</ul>' +
        '<h4>' + rt('Beiwerte $\\alpha_1$–$\\alpha_5$ (S. 166–167)') + '</h4>' +
        '<ul class="clean-list">' +
          '<li><b>' + rt('$\\alpha_1$ (Form):') + '</b> ' + rt('gerade = $1{,}0$; Winkelhaken/Haken/Schlaufe mit $c_d \\ge 3\\varnothing$ = $0{,}7$; Schlaufe mit $c_d > 3\\varnothing$ & $D \\ge 15\\varnothing$ = $0{,}5$.') + ' <b>Druckstäbe:</b> gebogene Verankerung unzulässig!</li>' +
          '<li><b>' + rt('$\\alpha_3$ (Querbewehrung):') + '</b> ' + rt('$1 - K\\cdot\\lambda \\in [0{,}7;\\,1{,}0]$, $\\lambda = (\\Sigma A_{st} - \\Sigma A_{st,\\min})/A_s$ mit $\\Sigma A_{st,\\min} = 0{,}25\\,A_s$ (Balken) / $0$ (Platten).') + '</li>' +
          '<li><b>' + rt('$\\alpha_4$ (angeschw. Querstab):') + '</b> ' + rt('$0{,}7$ (Zug & Druck).') + '</li>' +
          '<li><b>' + rt('$\\alpha_5$ (Querdruck):') + '</b> ' + rt('$1 - 0{,}04p \\in [0{,}7;\\,1{,}0]$; direkte Lagerung oder allseitig $c \\ge 10\\varnothing = 2/3$; Querzug ($w_k > 0{,}2\\text{ mm}$) $= 1{,}5$.') + '</li>' +
        '</ul>' +
      '</div>' +
      '<div class="tab-pane hidden" id="hb-splice">' +
        '<h4>' + rt('Tab. 6-10: Beiwert $\\alpha_6$ für Übergreifungsstöße (S. 170)') + '</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Stoßart</th><th>Durchmesser</th><th>≤ 33 % gestoßen</th><th>&gt; 33 % gestoßen</th></tr></thead><tbody>' +
          hb.tab610.map(function (r) { return '<tr><td>' + rt(r.kind) + '</td><td>' + rt(r.dia) + '</td><td>' + rt(r.le33) + '</td><td>' + rt(r.gt33) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<p class="muted-small">' + rt('Bei $a \\ge 8\\varnothing$ und $c_1 \\ge 4\\varnothing$ Reduktion: a) $\\alpha_6 = 1{,}0$ · b) $\\alpha_6 = 1{,}4$. Längsversatz $\\ge 0{,}3\\,l_0$; Abstand der Stoßstäbe $\\le 4\\varnothing$ (sonst Differenz zu $l_0$ addieren). Querbewehrung $\\Sigma A_{st} \\ge 1{,}0\\,A_s$ falls $\\varnothing \\ge 20\\text{ mm}$ oder Stoßanteil $\\ge 25\\%$ (Druckstoß: +1 Stab außerhalb bei $4\\varnothing$).') + '</p>' +
        '<h4>Tab. 6-11: Mindestübergreifung Querstäbe bei Matten (S. 183)</h4>' +
        '<table class="ec2-tbl"><thead><tr><th>Stabdurchmesser</th><th>Mindestübergreifungslänge</th></tr></thead><tbody>' +
          hb.tab611.map(function (r) { return '<tr><td>' + rt(r.dia) + '</td><td>' + rt(r.rule) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
      '</div>';

    deps.openOverlayDrawer('📖 EC2-Taschenbuch (Skript Prof. Henze + NA(D))', html);
    $('btn-hb-calc').addEventListener('click', deps.toggleCalculator);
    var tBtns = $('hb-tabs').querySelectorAll('.tab-btn');
    for (var i = 0; i < tBtns.length; i++) {
      tBtns[i].addEventListener('click', function () {
        var target = this.getAttribute('data-tab');
        for (var j = 0; j < tBtns.length; j++) tBtns[j].classList.remove('active');
        this.classList.add('active');
        var panes = $('drawer-body').querySelectorAll('.tab-pane');
        for (var k = 0; k < panes.length; k++) {
          panes[k].classList.toggle('hidden', panes[k].id !== target);
        }
      });
    }
  }

  function openReviewModal(deps, selectedDiff) {
    var CB = root.CONTENT_BANK;
    var hb = CB.EC2_HANDBOOK_DATA;
    var activeDiff = selectedDiff || 'all';
    var allTasks = [];

    ['basis', 'vertiefung'].forEach(function (diffId) {
      var pools = CB.getTaskPools ? CB.getTaskPools(diffId) : {
        ec2Events: CB.EC2_EVENTS, stage1: CB.TASKS_STAGE1, stage2: CB.CHALLENGES_STAGE2, stage3: CB.TASKS_STAGE3
      };
      var diffLbl = diffId === 'vertiefung' ? 'Vertiefung' : 'Basis';
      ['d1', 'd2', 'd3', 'd4', 'd5'].forEach(function (dk) {
        var d = CB.DISTRICTS[dk];
        pools.stage1[dk].forEach(function (t) {
          allTasks.push({ id: t.id, diff: diffId, diffLabel: diffLbl, group: d.name + ' (St.1)', title: t.title, val: t.options[t.answerIdx], ref: t.skriptRef });
        });
        pools.stage2[dk].forEach(function (t) {
          allTasks.push({ id: t.id, diff: diffId, diffLabel: diffLbl, group: d.name + ' (St.2)', title: t.title, val: t.hint, ref: t.skriptRef });
        });
        pools.stage3[dk].forEach(function (t) {
          var v = t.type === 'choice' ? t.options[t.answerIdx] : (t.expected + ' ' + t.unit);
          allTasks.push({ id: t.id, diff: diffId, diffLabel: diffLbl, group: d.name + ' (St.3)', title: t.title, val: v, ref: t.skriptRef });
        });
      });
      pools.ec2Events.forEach(function (e) {
        allTasks.push({ id: e.id, diff: diffId, diffLabel: diffLbl, group: 'EC2-Check', title: e.title, val: e.options[e.answerIdx], ref: e.skriptRef });
      });
    });

    var basisCount = allTasks.filter(function (t) { return t.diff === 'basis'; }).length;
    var vertCount = allTasks.filter(function (t) { return t.diff === 'vertiefung'; }).length;
    var filteredTasks = activeDiff === 'all' ? allTasks : allTasks.filter(function (t) { return t.diff === activeDiff; });

    var html =
      '<div class="tabs-bar" id="rv-diff-tabs">' +
        '<button type="button" class="tab-btn' + (activeDiff === 'all' ? ' active' : '') + '" data-rv-diff="all">📚 Alle (' + allTasks.length + ')</button>' +
        '<button type="button" class="tab-btn' + (activeDiff === 'basis' ? ' active' : '') + '" data-rv-diff="basis">📘 Basis (' + basisCount + ')</button>' +
        '<button type="button" class="tab-btn' + (activeDiff === 'vertiefung' ? ' active' : '') + '" data-rv-diff="vertiefung">🔥 Vertiefung (' + vertCount + ')</button>' +
      '</div>' +
      '<p>Alle Formeln und Aufgaben sind direkt aus <code>CONTENT_BANK</code> geladen. Hake geprüfte Einträge ab und exportiere sie bei Bedarf für eure Prüfnotiz:</p>' +
      '<div class="btn-row" style="margin-bottom:10px"><button type="button" id="btn-copy-md" class="btn btn-sm btn-primary">📋 Checkliste als Markdown kopieren</button><span id="copy-status" class="muted-small"></span></div>' +
      '<div class="tbl-scroll" style="max-height:50vh"><table class="ec2-tbl" id="rv-table"><thead><tr><th>OK</th><th>Niveau</th><th>Bereich</th><th>Aufgabe / Regel</th><th>Soll-Lösung / Formel / Ansatz</th><th>Skript</th></tr></thead><tbody>' +
      hb.formulas.map(function (f, idx) {
        var fid = 'f-' + idx;
        return '<tr><td><input type="checkbox" class="rv-chk" data-rid="' + fid + '"' + (checkVerifiedState[fid] ? ' checked' : '') + '/></td><td><span class="pill">Norm</span></td><td>EC2-Formel</td><td>' + rt(f.name) + '</td><td><span class="formula-box">' + rt(f.eq) + '</span></td><td>' + rt(f.ref) + '</td></tr>';
      }).join('') +
      filteredTasks.map(function (t) {
        var pillCls = t.diff === 'vertiefung' ? 'pill-amber' : 'pill-teal';
        return '<tr><td><input type="checkbox" class="rv-chk" data-rid="' + t.id + '"' + (checkVerifiedState[t.id] ? ' checked' : '') + '/></td><td><span class="pill ' + pillCls + '">' + escapeHtml(t.diffLabel) + '</span></td><td>' + escapeHtml(t.group) + '</td><td>' + rt(t.title) + '</td><td>' + rt(t.val) + '</td><td>' + rt(t.ref) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';

    deps.openOverlayDrawer('🔍 Prüfmodus / Fachkontrolle (EC2 + NA(D))', html);

    var rTabs = $('rv-diff-tabs') ? $('rv-diff-tabs').querySelectorAll('[data-rv-diff]') : [];
    for (var rtIdx = 0; rtIdx < rTabs.length; rtIdx++) {
      rTabs[rtIdx].addEventListener('click', function () {
        if (root.SOUND_FX) root.SOUND_FX.playClick();
        openReviewModal(deps, this.getAttribute('data-rv-diff'));
      });
    }

    var chks = $('drawer-body').querySelectorAll('.rv-chk');
    for (var i = 0; i < chks.length; i++) {
      chks[i].addEventListener('change', function () {
        checkVerifiedState[this.getAttribute('data-rid')] = this.checked;
      });
    }
    $('btn-copy-md').addEventListener('click', function () {
      var lines = ['# BETONOPOLY – Fachliche Prüfung (' + activeDiff + ')', '', '| Status | Niveau | Bereich | Titel | Referenz |', '| :---: | :---: | :--- | :--- | :--- |'];
      filteredTasks.forEach(function (t) {
        lines.push('| ' + (checkVerifiedState[t.id] ? '[x]' : '[ ]') + ' | ' + t.diffLabel + ' | ' + t.group + ' | ' + t.title + ' | ' + t.ref + ' |');
      });
      var md = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(md).then(function () {
          $('copy-status').textContent = '✓ In Zwischenablage kopiert!';
        }).catch(function () { $('copy-status').textContent = 'Export bereit (' + filteredTasks.length + ' Einträge).'; });
      } else {
        $('copy-status').textContent = 'Checkliste erzeugt (' + filteredTasks.length + ' Einträge).';
      }
    });
  }

  function showVictoryScreen(deps) {
    var CB = root.CONTENT_BANK;
    var PA = root.PIXEL_ART;
    var FMT = root.FORMATTERS || PA;
    deps.closeModal();
    deps.closeOverlayDrawer();

    var engine = deps.getEngine();
    var st = engine.getState();
    var info = st.winnerInfo;
    var diffId = st.difficulty || 'basis';
    var diffMeta = (CB.DIFFICULTIES && CB.DIFFICULTIES[diffId]) || { label: 'Basis (Einstieg)', shortLabel: 'Basis', badgeClass: 'pill-teal' };

    var rankRows = info.rankings.map(function (r, idx) {
      var acc = r.player.stats.answered > 0 ? Math.round(r.accuracy * 100) + '%' : '—';
      var isHelmet = info.helmetWinner && info.helmetWinner.id === r.player.id;
      var isVest = info.vestWinner && info.vestWinner.id === r.player.id;
      var cMeta = PA && PA.CHARACTER_MAP && r.player.characterId ? PA.CHARACTER_MAP[r.player.characterId] : null;
      return '<tr>' +
        '<td>' + (idx + 1) + '.</td>' +
        '<td><b>' + escapeHtml(r.player.name) + '</b> ' + (isHelmet ? '🏆' : '') + (isVest ? '🦺' : '') +
          (cMeta ? '<div class="muted-small">' + escapeHtml(cMeta.name) + '</div>' : '') + '</td>' +
        '<td class="mono">' + FMT.formatEuro(r.netWorth) + '</td>' +
        '<td class="mono">' + r.stage3Count + ' ★</td>' +
        '<td class="mono">' + acc + ' (' + r.player.stats.correct + '/' + r.player.stats.answered + ')</td>' +
      '</tr>';
    }).join('');

    var humanPlayers = st.players.filter(function (p) { return !p.isAI; });
    var ampelStats = ['d1', 'd2', 'd3', 'd4', 'd5'].map(function (dk) {
      var d = CB.DISTRICTS[dk];
      var ans = 0, cor = 0;
      humanPlayers.forEach(function (hp) {
        ans += hp.stats.byDistrict[dk].answered;
        cor += hp.stats.byDistrict[dk].correct;
      });
      var pct = ans > 0 ? Math.round((cor / ans) * 100) : null;
      return { dk: dk, d: d, ans: ans, cor: cor, pct: pct };
    });

    var ampelHtml = ampelStats.map(function (a) {
      var tone = a.pct === null ? '#64748B' : (a.pct >= 75 ? '#34D399' : (a.pct >= 45 ? '#F59E0B' : '#E05252'));
      return '<div class="ampel-row">' +
        '<div class="ampel-lbl"><span class="dot" style="background:' + a.d.color + '"></span><b>' + rt(a.d.topic) + '</b></div>' +
        '<div class="ampel-bar-bg"><div class="ampel-bar" style="width:' + (a.pct || 12) + '%;background:' + tone + '"></div></div>' +
        '<span class="mono">' + (a.pct === null ? '0/0' : a.cor + '/' + a.ans + ' (' + a.pct + '%)') + '</span>' +
      '</div>';
    }).join('');

    var mistakesHtml = st.mistakesLog.length === 0
      ? '<p class="muted-small">Keine fachlichen Patzer in dieser Partie – saubere Statik!</p>'
      : '<ul class="clean-list">' + st.mistakesLog.slice(0, 5).map(function (m) {
          return '<li><b>' + rt(m.title) + ':</b> <span class="formula-box">' + rt(m.formula) + '</span> (' + rt(m.skriptRef) + ')</li>';
        }).join('') + '</ul>';

    var cube = CB.DEBRIEFING_CUBE || [];
    var activeCubeIdx = 0; // Startet immer bei 1. Emotionen (Katsarov / Sterzl S. 22)
    var activePromptSubIdx = 0;

    var coopHtml = info.coopSummary
      ? '<div class="coop-banner" style="margin-bottom:8px">🤝 <b>Koop-Ergebnis:</b> ' +
        (info.coopSummary.won ? '✅ KONSORTIUM ERFOLGREICH!' : '⚠️ Ziel knapp verfehlt') +
        ' · Gemeinsam <b>' + info.coopSummary.teamStage3 + '/' + info.coopSummary.targetStage3 + ' ★</b> · Team-Quote: <b>' + Math.round(info.coopSummary.teamAcc * 100) + ' %</b></div>'
      : '';

    var html =
      '<div class="victory-layout">' +
        '<div class="podium-wrap">' +
          coopHtml +
          '<canvas id="victory-podium-canvas" width="540" height="210"></canvas>' +
          '<p class="muted-small" style="text-align:center;margin:6px 0">' + escapeHtml(info.reason) + '</p>' +
          '<table class="ec2-tbl"><thead><tr><th>#</th><th>Unternehmen</th><th>Bauwert</th><th>Großbau</th><th>EC2-Quote</th></tr></thead><tbody>' + rankRows + '</tbody></table>' +
          '<div class="btn-row" style="margin-top:10px;justify-content:center">' +
            '<button type="button" id="btn-vic-replay" class="btn btn-sm btn-amber">🎆 Siegerehrung erneut ansehen</button>' +
          '</div>' +
        '</div>' +
        '<div class="debrief-wrap">' +
          '<h4>🚦 Bauabnahme-Debriefing (5 Fachblöcke)</h4>' +
          ampelHtml +
          '<h4 style="margin-top:10px">📌 Merksätze aus der Partie</h4>' +
          mistakesHtml +
          '<div class="cube-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
              '<strong>🎲 Debriefing Cube (6 Perspektiven – Emotionen zuerst):</strong>' +
              '<button type="button" id="btn-cube-roll" class="btn btn-xs btn-secondary">🎲 Neu würfeln</button>' +
            '</div>' +
            '<div class="cube-tabs" id="debrief-cube-tabs">' +
              cube.map(function (c, idx) {
                return '<button type="button" class="cube-tab-btn' + (idx === 0 ? ' active' : '') + '" data-cube-idx="' + idx + '">' + c.icon + ' ' + escapeHtml(c.label) + '</button>';
              }).join('') +
            '</div>' +
            '<p id="debrief-cube-prompt" class="cube-prompt-text">' + (cube[0] ? rt(cube[0].prompts[0]) : '') + '</p>' +
          '</div>' +
          '<div class="btn-row" style="margin-top:10px">' +
            '<button type="button" id="btn-export-report" class="btn btn-sm btn-primary">📥 Lernbericht (.md)</button>' +
            '<span id="report-export-status" class="muted-small"></span>' +
            '<button type="button" id="btn-vic-menu" class="btn btn-sm btn-gold" style="margin-left:auto">🏠 Neues Spiel / Menü</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var vicBadges = '<span class="pill ' + diffMeta.badgeClass + '">' + escapeHtml(diffMeta.shortLabel) + '</span> <span class="pill pill-gold">Spielende</span>';
    deps.openModal('🏆 Siegerehrung & Bauabnahme-Bericht', vicBadges, html, true, false);

    function renderCubePrompt() {
      if (!cube[activeCubeIdx]) return;
      var prList = cube[activeCubeIdx].prompts;
      var txt = prList[activePromptSubIdx % prList.length];
      var el = $('debrief-cube-prompt');
      if (el) el.innerHTML = rt(txt);
      var tabs = $('debrief-cube-tabs') ? $('debrief-cube-tabs').querySelectorAll('.cube-tab-btn') : [];
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle('active', i === activeCubeIdx);
      }
    }

    var cTabs = $('debrief-cube-tabs') ? $('debrief-cube-tabs').querySelectorAll('.cube-tab-btn') : [];
    for (var i = 0; i < cTabs.length; i++) {
      cTabs[i].addEventListener('click', function () {
        activeCubeIdx = parseInt(this.getAttribute('data-cube-idx'), 10);
        activePromptSubIdx = 0;
        renderCubePrompt();
      });
    }
    if ($('btn-cube-roll')) {
      $('btn-cube-roll').addEventListener('click', function () {
        if (!cube.length) return;
        activeCubeIdx = Math.floor(Math.random() * cube.length);
        activePromptSubIdx = Math.floor(Math.random() * cube[activeCubeIdx].prompts.length);
        renderCubePrompt();
      });
    }

    if ($('btn-export-report')) {
      $('btn-export-report').addEventListener('click', function () {
        var lines = [
          '# BETONOPOLY – Bauabnahme- & Lernbericht',
          '',
          '- **Modus:** ' + st.mode + ' (' + st.maxRounds + ' Runden)',
          '- **Schwierigkeitsgrad:** ' + diffMeta.label,
          '- **Abschluss:** ' + info.reason,
          '',
          '## Rangliste',
          '| # | Team | Bauwert | Großbaustellen ★ | EC2-Quote |',
          '| :---: | :--- | ---: | :---: | :---: |'
        ];
        info.rankings.forEach(function (r, idx) {
          var acc = r.player.stats.answered > 0 ? Math.round(r.accuracy * 100) + ' %' : '—';
          lines.push('| ' + (idx + 1) + ' | ' + r.player.name + ' | ' + FMT.formatEuro(r.netWorth) + ' | ' + r.stage3Count + ' | ' + acc + ' (' + r.player.stats.correct + '/' + r.player.stats.answered + ') |');
        });
        lines.push('', '## 5 EC2-Fachblöcke');
        ampelStats.forEach(function (a) {
          lines.push('- **' + a.d.name + ':** ' + (a.pct === null ? '0/0' : a.cor + '/' + a.ans + ' (' + a.pct + ' %)'));
        });
        if (st.mistakesLog.length) {
          lines.push('', '## Merksätze & Nachbesserungen');
          st.mistakesLog.forEach(function (m) {
            lines.push('- **' + m.title + ':** ' + m.formula + ' (' + m.skriptRef + ')');
          });
        }
        if (cube[activeCubeIdx]) {
          lines.push('', '## Debriefing Cube (' + cube[activeCubeIdx].label + ')', '> ' + cube[activeCubeIdx].prompts[activePromptSubIdx % cube[activeCubeIdx].prompts.length]);
        }
        var md = lines.join('\n');
        try {
          var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'Betonopoly_Lernbericht.md';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          $('report-export-status').textContent = '✓ Betonopoly_Lernbericht.md geladen!';
        } catch (err) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(md);
            $('report-export-status').textContent = '✓ In Zwischenablage kopiert!';
          }
        }
      });
    }

    var pCanvas = $('victory-podium-canvas');
    var pTick = 0;
    function pLoop() {
      pTick++;
      if (!document.body.contains(pCanvas)) return;
      PA.renderVictoryPodium(pCanvas, info.helmetWinner, info.vestWinner, pTick);
      deps.setPodiumRaf(requestAnimationFrame(pLoop));
    }
    pLoop();

    if ($('btn-vic-replay') && deps.replayCeremony) {
      $('btn-vic-replay').addEventListener('click', function () {
        deps.replayCeremony();
      });
    }

    $('btn-vic-menu').addEventListener('click', function () {
      deps.returnToMenu();
    });
  }

  root.UI_REFERENCE = {
    SKIP_INTRO_KEY: SKIP_INTRO_KEY,
    openQuickGuideModal: openQuickGuideModal,
    openTileInspector: openTileInspector,
    openTrainingMenu: openTrainingMenu,
    openHandbookModal: openHandbookModal,
    openReviewModal: openReviewModal,
    showVictoryScreen: showVictoryScreen
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
