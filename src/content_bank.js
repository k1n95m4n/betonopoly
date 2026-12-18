(function (root) {
  'use strict';

  var DISTRICTS = {
    d1: {
      id: 'd1',
      name: 'Verbund-Kai',
      topic: 'Verbund & Verbundbereiche ($f_{bd}$, $\\eta_1$, $\\eta_2$)',
      skriptRef: 'MB II Kap. 6.7.1, 6.7.4–6.7.5 (S. 164, 167–169); MB I Kap. 3.3.2 (S. 45–46)',
      color: '#2EC4B6',
      colorSoft: 'rgba(46, 196, 182, 0.16)',
      challengeType: 'verbund_werkstatt',
      challengeName: 'Verbund-Werkstatt'
    },
    d2: {
      id: 'd2',
      name: 'Verankerungs-Gießerei',
      topic: 'Verankerungslängen $l_{b,\\mathrm{rqd}}$ & $l_{bd}$',
      skriptRef: 'MB II Kap. 6.7.1–6.7.3 (S. 165–169), Tab. 6-8 & 6-9',
      color: '#F59E0B',
      colorSoft: 'rgba(245, 158, 11, 0.16)',
      challengeType: 'verankerungs_schmiede',
      challengeName: 'Verankerungs-Schmiede'
    },
    d3: {
      id: 'd3',
      name: 'Zugkraft-Kranbrücke',
      topic: 'Zugkraftdeckung, Versatzmaß $a_l$ & Auflager',
      skriptRef: 'MB II Kap. 6.6 & 6.7.5 (S. 162–164, 168–169)',
      color: '#E05252',
      colorSoft: 'rgba(224, 82, 82, 0.16)',
      challengeType: 'zugkraft_kran',
      challengeName: 'Zugkraftdeckungs-Kran'
    },
    d4: {
      id: 'd4',
      name: 'Stoß-Hochhaus',
      topic: 'Übergreifungsstöße $l_0$ & Querbewehrung',
      skriptRef: 'MB II Kap. 6.8–6.8.3 (S. 170–174, 182), Tab. 6-10',
      color: '#34D399',
      colorSoft: 'rgba(52, 211, 153, 0.16)',
      challengeType: 'stoss_baustelle',
      challengeName: 'Stoß-Baustelle'
    },
    d5: {
      id: 'd5',
      name: 'Sonderstoß-Werft',
      topic: 'Mattenstöße, Schweißen, Muffen & Stabbündel',
      skriptRef: 'MB II Kap. 6.8.4–6.9.2 (S. 172, 174–183), Tab. 6-11',
      color: '#3B82F6',
      colorSoft: 'rgba(59, 130, 246, 0.16)',
      challengeType: 'sonderstoss_pruefstand',
      challengeName: 'Sonderstoß-Prüfstand'
    }
  };

  // 24-Felder-Kompakt-Rundkurs auf 7x7 Raster (Uhrzeigersinn beginnend unten rechts bei Feld 0)
  var BOARD_TILES = [
    { idx: 0, col: 6, row: 6, type: 'start', name: 'START / Baukasse', short: 'START', desc: 'Hamburger Baukasse (LOS): +200.000 € beim Überqueren (+300.000 € bei Landung) + 1 Taktik-Werkzeug.' },
    { idx: 1, col: 5, row: 6, type: 'site', district: 'd1', name: 'Fischmarkt-Kaimauer', short: 'Fischmarkt', buy: 100000, upgrade: 70000, rent: [35000, 85000, 170000], landmark: 'kaimauer' },
    { idx: 2, col: 4, row: 6, type: 'tuhh_event', name: 'TUHH-Ereignis', short: 'TUHH', desc: 'Ziehe eine Ereigniskarte aus dem Harburger Campus-Alltag.' },
    { idx: 3, col: 3, row: 6, type: 'site', district: 'd1', name: 'Speicherstadt-Fleet', short: 'Speicher', buy: 120000, upgrade: 75000, rent: [40000, 95000, 190000], landmark: 'speicher' },
    { idx: 4, col: 2, row: 6, type: 'depot', name: 'Hamburger Stahlhandel', short: 'Depot', desc: 'Kaufe taktische Baustellen-Werkzeuge für deinen Bauzug.' },
    { idx: 5, col: 1, row: 6, type: 'site', district: 'd1', name: 'Landungsbrücken-Kai', short: 'Brücken-Kai', buy: 140000, upgrade: 80000, rent: [45000, 110000, 210000], landmark: 'kai' },
    { idx: 6, col: 0, row: 6, type: 'bib', name: 'TUHH-Bibliothek', short: 'TUHH-Bib', desc: '„Dein zweites Zuhause“ – Nur zu Besuch oder Nachsitzen bei Baustopp (Auflösung per EC2-Frage oder 80.000 €).' },

    { idx: 7, col: 0, row: 5, type: 'site', district: 'd2', name: 'Alter Elbtunnel', short: 'Elbtunnel', buy: 160000, upgrade: 90000, rent: [55000, 125000, 240000], landmark: 'tunnel' },
    { idx: 8, col: 0, row: 4, type: 'site', district: 'd2', name: 'St.-Pauli-Bunker', short: 'Bunker', buy: 180000, upgrade: 95000, rent: [60000, 135000, 260000], landmark: 'bunker' },
    { idx: 9, col: 0, row: 3, type: 'ec2_event', name: 'EC2-Baustellen-Check', short: 'EC2-Check', desc: 'Der Prüfingenieur kontrolliert die Baustelle: +120.000 € Prämie oder -70.000 € Mängelrüge.' },
    { idx: 10, col: 0, row: 2, type: 'site', district: 'd2', name: 'Überseequartier-Keller', short: 'Übersee', buy: 200000, upgrade: 100000, rent: [65000, 150000, 280000], landmark: 'keller' },
    { idx: 11, col: 0, row: 1, type: 'site', district: 'd3', name: 'Binnenalster-Steg', short: 'Alstersteg', buy: 220000, upgrade: 110000, rent: [75000, 165000, 310000], landmark: 'steg' },
    { idx: 12, col: 0, row: 0, type: 'richtfest', name: 'Landungsbrücken / Richtfest', short: 'Richtfest', desc: 'Freies Richtfest: Prüfkassen-Jackpot (mind. 100.000 €) + optionaler Fern-Ausbau einer eigenen Baustelle!' },

    { idx: 13, col: 1, row: 0, type: 'site', district: 'd3', name: 'Elbbrücken-Pfeiler', short: 'Elbbrücken', buy: 240000, upgrade: 115000, rent: [80000, 175000, 330000], landmark: 'bruecke' },
    { idx: 14, col: 2, row: 0, type: 'tuhh_event', name: 'TUHH-Ereignis', short: 'TUHH', desc: 'Ziehe eine Ereigniskarte aus dem Harburger Campus-Alltag.' },
    { idx: 15, col: 3, row: 0, type: 'site', district: 'd3', name: 'Köhlbrandbrücke', short: 'Köhlbrand', buy: 260000, upgrade: 120000, rent: [85000, 190000, 350000], landmark: 'koehlbrand' },
    { idx: 16, col: 4, row: 0, type: 'site', district: 'd4', name: 'Michel-Glockenturm', short: 'Michel', buy: 280000, upgrade: 130000, rent: [95000, 205000, 380000], landmark: 'michel' },
    { idx: 17, col: 5, row: 0, type: 'site', district: 'd4', name: 'Telemichel', short: 'Telemichel', buy: 300000, upgrade: 135000, rent: [100000, 215000, 400000], landmark: 'turm' },
    { idx: 18, col: 6, row: 0, type: 'baustopp', name: 'PRÜFUNGSAMT / BAUSTOPP', short: 'Baustopp!', desc: 'Gehe direkt in die TUHH-Bibliothek (Feld 6) – gehe nicht über Los! (Abwehrbar mit Prüfstatiker-Einspruch oder Notfall-Frage).' },

    { idx: 19, col: 6, row: 1, type: 'site', district: 'd4', name: 'Tanzende Türme', short: 'Tanz. Türme', buy: 320000, upgrade: 140000, rent: [105000, 230000, 420000], landmark: 'twintower' },
    { idx: 20, col: 6, row: 2, type: 'site', district: 'd5', name: 'HafenCity-Dock', short: 'HafenDock', buy: 340000, upgrade: 150000, rent: [115000, 245000, 450000], landmark: 'dock' },
    { idx: 21, col: 6, row: 3, type: 'ec2_event', name: 'EC2-Baustellen-Check', short: 'EC2-Check', desc: 'Der Prüfingenieur kontrolliert die Baustelle: +120.000 € Prämie oder -70.000 € Mängelrüge.' },
    { idx: 22, col: 6, row: 4, type: 'site', district: 'd5', name: 'Elbphilharmonie-Speicher', short: 'Elphi', buy: 360000, upgrade: 155000, rent: [125000, 260000, 480000], landmark: 'elphi' },
    { idx: 23, col: 6, row: 5, type: 'site', district: 'd5', name: 'Elbtower', short: 'Elbtower', buy: 400000, upgrade: 175000, rent: [145000, 300000, 550000], landmark: 'elbtower' }
  ];

  var TOOLS = {
    feinvermessung: {
      id: 'feinvermessung',
      name: 'Feinvermessung ±1',
      cost: 60000,
      badge: '±1',
      desc: 'Korrigiert dein Würfelergebnis vor dem Zug um −1 oder +1 Feld.'
    },
    muffe: {
      id: 'muffe',
      name: 'Muffen-Kupplung',
      cost: 100000,
      badge: 'UP',
      desc: 'Baut eine beliebige eigene Baustelle sofort per Fern-Ausbau weiter (startet Challenge).'
    },
    einspruch: {
      id: 'einspruch',
      name: 'Prüfstatiker-Einspruch',
      cost: 80000,
      badge: 'ABWEHR',
      desc: 'Wehrt fremdes Bauherren-Honorar oder einen Baustopp am Prüfungsamt komplett ab.'
    },
    schnellbeton: {
      id: 'schnellbeton',
      name: 'Schnellbeton-Turbo',
      cost: 70000,
      badge: '+1..3',
      desc: 'Addiert frei wählbar +1, +2 oder +3 Schritte auf deinen aktuellen Würfelwurf.'
    },
    spickzettel: {
      id: 'spickzettel',
      name: 'EC2-Spickzettel',
      cost: 50000,
      badge: 'TIPP',
      desc: 'Aktiviert 50/50-Filter bzw. Zielbereichs-Markierung in einer Aufgabe (auch im Wettkampf).'
    }
  };

  // Alle 18 TUHH- & Hamburg-Ereigniskarten
  var TUHH_EVENTS = [
    {
      id: 'tuhh-1',
      tag: 'TUHH-Edition',
      title: 'Zweitversuch nicht bestanden!',
      text: 'Zweitversuch nicht bestanden. Zahle 50.000 € Prüfungs- und Wiederholungsgebühr.',
      kind: 'money',
      delta: -50000,
      rescuable: true,
      rescueLabel: 'Einsicht & EC2-Rettungsfrage wagen (Strafe → 0 €)'
    },
    {
      id: 'tuhh-2',
      tag: 'TUHH-Edition',
      title: 'Klausur bestanden!',
      text: 'Du hast die Massivbau-Klausur bestanden! Erhalte 100.000 € Ingenieur-Prämie.',
      kind: 'money',
      delta: 100000,
      rescuable: false
    },
    {
      id: 'tuhh-3',
      tag: 'TUHH-Edition',
      title: 'Moodle ist down!',
      text: 'Moodle ist kurz vor dem Skript-Download abgestürzt. Eine Runde aussetzen.',
      kind: 'skip',
      turns: 1,
      rescuable: true,
      rescueLabel: 'Offline-EC2-Frage lösen → direkt weiterziehen!'
    },
    {
      id: 'tuhh-4',
      tag: 'TUHH-Edition',
      title: 'Baustatik wurde vorgezogen!',
      text: 'Baustatik wurde vorgezogen. Gehe direkt in die TUHH-Bibliothek (Feld 6, nicht über Los).',
      kind: 'goto',
      targetIdx: 6,
      passGo: false,
      rescuable: true,
      rescueLabel: 'EC2-Rettungsfrage lösen → am aktuellen Ort bleiben!'
    },
    {
      id: 'tuhh-5',
      tag: 'TUHH-Edition',
      title: 'Praktikumsplatz in der HafenCity!',
      text: 'Du bekommst einen Werkstudenten-/Praktikumsplatz! Erhalte 20.000 € und 1 Taktik-Werkzeug.',
      kind: 'money_tool',
      delta: 20000,
      rescuable: false
    },
    {
      id: 'tuhh-6',
      tag: 'TUHH-Edition',
      title: 'Gruppenarbeit allein gerettet!',
      text: 'Die Gruppenarbeit hat niemand gemacht. Zahle 10.000 € für Nachtschicht-Kaffee.',
      kind: 'money',
      delta: -10000,
      rescuable: true,
      rescueLabel: 'EC2-Rettungsfrage lösen → Kommilitonen zahlen!'
    },
    {
      id: 'tuhh-7',
      tag: 'TUHH-Edition',
      title: 'Abgabe um 23:59 Uhr!',
      text: 'Upload um 23:59 Uhr – du schaffst es gerade noch! Rückenwind: +60.000 € und 2 Felder vor.',
      kind: 'money_move',
      delta: 60000,
      steps: 2,
      rescuable: false
    },
    {
      id: 'tuhh-8',
      tag: 'TUHH-Campus',
      title: 'Der Bandwurm!',
      text: 'Der Bandwurm – du läufst länger von Gebäude A zu Gebäude N, als die Vorlesung dauert. Gehe 2 Felder zurück.',
      kind: 'move',
      steps: -2,
      rescuable: true,
      rescueLabel: 'EC2-Abkürzung nehmen → auf dem Feld bleiben!'
    },
    {
      id: 'tuhh-9',
      tag: 'TUHH-Campus',
      title: 'E-Gebäude – Falscher Raum!',
      text: 'E-Gebäude – falscher Raum, richtige Panik! Du rennst über den Schwarzenberg-Campus: −30.000 €.',
      kind: 'money',
      delta: -30000,
      rescuable: true,
      rescueLabel: 'EC2-Orientierungsfrage lösen → 0 € Verlust!'
    },
    {
      id: 'tuhh-10',
      tag: 'TUHH-Campus',
      title: 'Audimax – 300 Studierende, 30 bestehen!',
      text: 'Harte Durchfallquote im Audimax – doch du bist unter den besten 30! Erhalte +80.000 € Stipendium.',
      kind: 'money',
      delta: 80000,
      rescuable: false
    },
    {
      id: 'tuhh-11',
      tag: 'TUHH-Campus',
      title: 'Mensa – Jeden Tag ein neues Experiment!',
      text: 'Heute gibt es „Beton-Auflauf spezial“: Entweder +40.000 € Konzentrations-Boost oder −20.000 € Bauchgrummeln!',
      kind: 'mensa',
      rescuable: false
    },
    {
      id: 'tuhh-12',
      tag: 'TUHH-Campus',
      title: 'Lernraum – Alle Plätze belegt, natürlich!',
      text: 'Kein einziger Steckdosenplatz frei! Du weichst zum Richtfest an den Landungsbrücken (Feld 12) aus + 30.000 € Kaffee-Bonus.',
      kind: 'goto',
      targetIdx: 12,
      passGo: true,
      bonus: 30000,
      rescuable: false
    },
    {
      id: 'tuhh-13',
      tag: 'TUHH-Campus',
      title: 'Baustatik – Vorzeichenfehler!',
      text: 'Baustatik – Zahle 100.000 € für einen Rechenfehler im Momentendiagramm.',
      kind: 'money',
      delta: -100000,
      rescuable: true,
      rescueLabel: 'EC2-Gegenrechnung bestehen → Strafe komplett gestrichen!'
    },
    {
      id: 'tuhh-14',
      tag: 'TUHH-Campus',
      title: 'Geo-Labor – Du versinkst im Boden!',
      text: 'Hamburger Elbmarsch-Kleiboden gibt nach! Zahle 40.000 € für nachträgliche Pfahlgründung.',
      kind: 'money',
      delta: -40000,
      rescuable: true,
      rescueLabel: 'EC2-Rettungsfrage lösen → 0 € Verlust!'
    },
    {
      id: 'tuhh-15',
      tag: 'TUHH-Campus',
      title: 'Prüfungsamt – Gehe nicht über Los!',
      text: 'Vorladung im Prüfungsamt wegen fehlender Bauabnahme: Gehe direkt in die TUHH-Bibliothek (Feld 6, kein Los-Geld) & Nachsitzen.',
      kind: 'detention',
      targetIdx: 6,
      rescuable: true,
      rescueLabel: 'Sofort-Prüfung bestehen → am Feld bleiben!'
    },
    {
      id: 'tuhh-16',
      tag: 'TUHH-Campus',
      title: 'AStA – Rettung in letzter Minute!',
      text: 'Der AStA hilft in letzter Sekunde! Du erhältst das Werkzeug „Prüfstatiker-Einspruch“ und +30.000 € Zuschuss.',
      kind: 'asta',
      delta: 30000,
      toolId: 'einspruch',
      rescuable: false
    },
    {
      id: 'hh-17',
      tag: 'Hamburg-Special',
      title: 'S3 / S5 Harburg-S-Bahn-Störung!',
      text: 'Signalstörung zwischen Harburg Rathaus und Elbbrücken! Nimm die HADAG-Fähre 62 (+2 Felder vor) oder zahle 25.000 € fürs Taxi.',
      kind: 'money_move',
      delta: 0,
      steps: 2,
      rescuable: false
    },
    {
      id: 'hh-18',
      tag: 'Hamburg-Special',
      title: 'Sturmflut am Fischmarkt!',
      text: 'Sturmflut-Probe: Hast du Baustellen im Bezirk „Verbund-Kai“? +50.000 € pro Baustelle dort, sonst −30.000 € Hochwasserschutz.',
      kind: 'sturmflut',
      rescuable: true,
      rescueLabel: 'EC2-Frage lösen → Pumpenkosten sparen!'
    }
  ];

  // EC2 Baustellen-Ereignisse & Rettungsfragen (mit sauberem LaTeX/KaTeX)
  var EC2_EVENTS = [
    {
      id: 'ev-1',
      district: 'd1',
      title: 'Gleitschalung am Turmkern',
      prompt: 'Am Elbtower wird im Gleitbauverfahren betoniert. Wie verändert sich die Verbundfestigkeit $f_{bd}$ unabhängig von der Höhenlage?',
      options: [
        'Mäßige Verbundbedingungen: $\\eta_1 = 0{,}7$ (−30 % gegenüber gutem Verbund)',
        'Gute Verbundbedingungen: $\\eta_1 = 1{,}0$ wegen ständiger Verdichtung',
        'Erhöhung um +20 % durch Rüttelreibung ($\\eta_1 = 1{,}2$)',
        'Verbundfestigkeit wird auf null gesetzt (nur Muffen erlaubt)'
      ],
      answerIdx: 0,
      formula: '$f_{bd} = 2{,}25 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ctd},\\quad \\eta_1 = 0{,}7\\text{ bei Gleitbau}$',
      skriptRef: 'MB I S. 45 / MB II Kap. 6.7.4–6.7.5 (S. 168)',
      explanation: 'Bei Gleitschalungen entsteht Relativbewegung zwischen Schalung, Beton und Stahl während des Erhärtens → stets mäßiger Verbund ($\\eta_1 = 0{,}7$).'
    },
    {
      id: 'ev-2',
      district: 'd2',
      title: 'Mindestverankerungslänge $l_{b,\\min}$ beim Druckstab',
      prompt: 'Welcher Wert gilt beim DRUCKSTAB für den Term aus $l_{b,\\mathrm{rqd}}$ in der Mindestverankerungslänge $l_{b,\\min}$?',
      options: [
        '$\\max\\{0{,}6 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$',
        '$\\max\\{0{,}3 \\cdot \\alpha_1 \\cdot \\alpha_4 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$',
        '$\\max\\{0{,}3 \\cdot \\alpha_1 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}};\\; 15\\,\\varnothing;\\; 200\\text{ mm}\\}$',
        'pauschal $25\\,\\varnothing$ unabhängig von der Betonklasse'
      ],
      answerIdx: 0,
      formula: '$l_{b,\\min} = \\max\\{0{,}6 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}\\text{ (Druckstäbe, Gl. 6.17)}$',
      skriptRef: 'MB II Kap. 6.7.2, Gl. 6.17 (S. 165)',
      explanation: 'Für Druckstäbe gilt $0{,}6 \\cdot l_{b,\\mathrm{rqd}}$ (mind. $10\\,\\varnothing$), weil die Stabspitze zusätzlich Druck auf den Beton ausübt und keine Hakenabminderung erlaubt ist.'
    },
    {
      id: 'ev-3',
      district: 'd2',
      title: 'Gebogener Druckstab im Kellereck',
      prompt: 'Auf der Baustelle wurden Druckstäbe im Fundament zur Verankerung als $90^\\circ$-Winkelhaken gebogen. Was sagt EC2?',
      options: [
        'Zulässig mit $\\alpha_1 = 0{,}7$ ab $c_d \\ge 3\\,\\varnothing$',
        'Unzulässig – gebogene Druckstäbe als Verankerung sind verboten!',
        'Zulässig ab Betonklasse C30/37 mit Querbügel',
        'Zulässig, aber nur bis Stabdurchmesser $\\varnothing\\,14\\text{ mm}$'
      ],
      answerIdx: 1,
      formula: '$\\text{Kap. 6.7.3: Verankerungen mit gebogenen Druckstäben sind unzulässig!}$',
      skriptRef: 'MB II Kap. 6.7.3 (S. 167)',
      explanation: 'Ein gekrümmter Druckstab drückt in der Umlenkung nach außen und sprengt die Betondeckung ab → nach EC2 strikt unzulässig!'
    },
    {
      id: 'ev-4',
      district: 'd3',
      title: 'Endauflager-Zugkraft beim Balken',
      prompt: 'Wie groß ist die am Endauflager mindestens zu verankernde Zugkraft $F_{sd}$ bei $N_{Ed} = 0$ (ohne Normalkraft)?',
      options: [
        'Mindestens $0{,}25 \\cdot V_{Ed}$ aus dem halben Fachwerkanteil am Endauflager',
        'Mindestens $0{,}50 \\cdot V_{Ed}$ infolge Fachwerkwirkung und Versatzmaß $a_l$',
        'Genau $1{,}00 \\cdot V_{Ed}$ unabhängig vom gewählten Fachwerkwinkel $\\theta$',
        'Keine Zugkraft ($0\\text{ kN}$), da am gelenkigen Endauflager $M_{Ed} = 0$ ist'
      ],
      answerIdx: 1,
      formula: '$F_{sd} = V_{Ed} \\cdot \\frac{a_l}{z} + N_{Ed} \\ge \\frac{V_{Ed}}{2}\\text{ (EC2 Gl. 9.3DE)}$',
      skriptRef: 'MB II Kap. 6.6.1, Gl. 6.9 (S. 164)',
      explanation: 'Infolge der Fachwerkwirkung (Versatzmaß $a_l$) bleibt auch bei $M = 0$ am Endauflager eine Gurtzugkraft $\\ge 0{,}5 \\cdot V_{Ed}$ zu verankern.'
    },
    {
      id: 'ev-5',
      district: 'd3',
      title: 'Durchlaufende Feldbewehrung zum Auflager',
      prompt: 'Wie viel Prozent der maximalen Feldbewehrung eines Balkens müssen mindestens bis zu den Auflagern durchgeführt werden?',
      options: [
        'Mindestens $10\\,\\%$ der maximalen unteren Feldbewehrung',
        'Mindestens $50\\,\\%$ der maximalen unteren Feldbewehrung',
        'Mindestens $25\\,\\%$ der maximalen unteren Feldbewehrung',
        'Vollständige $100\\,\\%$, da eine Bewehrungsstaffelung unzulässig ist'
      ],
      answerIdx: 2,
      formula: '$A_{s,\\mathrm{Auflager}} \\ge 0{,}25 \\cdot A_{s,\\mathrm{Feld,max}}$',
      skriptRef: 'MB II Kap. 6.7.5 (S. 169)',
      explanation: 'Mindestens $25\\,\\%$ der maximalen Feldbewehrung laufen bis ins Auflager durch (Schutz vor unplanmäßigen Momenten, z. B. Stützensenkung), mit mind. $10\\,\\varnothing$ ($6\\,\\varnothing$ hinter Auflagerrand in D).'
    },
    {
      id: 'ev-6',
      district: 'd4',
      title: 'Lichter Abstand im Übergreifungsstoß',
      prompt: 'Auf dem Plan haben zwei übergreifende Stäbe $\\varnothing\\,20\\text{ mm}$ einen lichten Abstand von $120\\text{ mm}$ statt direkt anzuliegen. Wie reagiert EC2?',
      options: [
        'Unkritisch, bis zu einem lichten Stababstand von $10\\,\\varnothing$ ist kein Zuschlag nötig',
        'Übergreifungsstöße dürfen nur bei direktem Kontakt ($0\\text{ mm}$ Abstand) gebaut werden',
        'Der Wert $l_0$ darf wegen günstiger Betoneinschnürung um $40\\text{ mm}$ gekürzt werden',
        'Ab Abstand $> 4\\,\\varnothing$ ($80\\text{ mm}$) wird $l_0$ um die Differenz ($+40\\text{ mm}$) erhöht'
      ],
      answerIdx: 3,
      formula: '$\\text{Bei } e > 4\\,\\varnothing:\\; \\Delta l_0 = e - 4\\,\\varnothing = 120 - 80 = +40\\text{ mm}$',
      skriptRef: 'MB II Kap. 6.8.5 (S. 182)',
      explanation: 'Bis zu einem lichten Abstand von $4\\,\\varnothing$ ist die Kraftübertragung voll gesichert. Wird $4\\,\\varnothing$ überschritten, ist $l_0$ um genau diesen Mehrbetrag zu vergrößern.'
    },
    {
      id: 'ev-7',
      district: 'd4',
      title: 'Längsversatz bei gestaffelten Stößen',
      prompt: 'Welchen Mindest-Längsversatz müssen zwei benachbarte Übergreifungsstöße einhalten, um als getrennt zu gelten?',
      options: [
        'Mindestens $0{,}1 \\cdot l_0$ zwischen den beiden Stoßenden',
        'Mindestens $0{,}3 \\cdot l_0$ zwischen den beiden Stoßenden',
        'Mindestens $2{,}0 \\cdot l_0$ zwischen den beiden Stoßmitten',
        'Mindestens $4\\,\\varnothing$ unabhängig von der Länge $l_0$'
      ],
      answerIdx: 1,
      formula: '$\\text{Längsversatz} \\ge 0{,}3 \\cdot l_0,\\quad \\text{Stoßabschnitt} = \\pm 0{,}65\\,l_0 = 1{,}3\\,l_0$',
      skriptRef: 'MB II Kap. 6.8 (S. 170) & Abb. 6-31 (S. 182)',
      explanation: 'Nach EC2 Bild 8.8 (Abb. 6-31) gelten Stöße als versetzt, wenn zwischen ihren Stoßenden mindestens $0{,}3 \\cdot l_0$ Abstand liegt (Prüffenster $\\pm 0{,}65\\,l_0$).'
    },
    {
      id: 'ev-8',
      district: 'd4',
      title: 'Mindestübergreifungslänge $l_{0,\\min}$',
      prompt: 'Welcher Ausdruck bestimmt die Mindestübergreifungslänge $l_{0,\\min}$ nach EC2 Gl. (8.11)?',
      options: [
        '$\\max\\{0{,}3 \\cdot \\alpha_1 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing;\\; 100\\text{ mm}\\}$',
        '$\\max\\{0{,}6 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing;\\; 150\\text{ mm}\\}$',
        '$\\max\\{0{,}3 \\cdot \\alpha_1 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}};\\; 15\\,\\varnothing;\\; 200\\text{ mm}\\}$',
        '$\\max\\{0{,}5 \\cdot \\alpha_5 \\cdot l_{b,\\mathrm{rqd}};\\; 20\\,\\varnothing;\\; 300\\text{ mm}\\}$'
      ],
      answerIdx: 2,
      formula: '$l_{0,\\min} = \\max\\{0{,}3 \\cdot \\alpha_1 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}};\\; 15\\,\\varnothing;\\; 200\\text{ mm}\\}\\text{ (Gl. 6.22)}$',
      skriptRef: 'MB II Kap. 6.8, Gl. 6.22 (S. 170)',
      explanation: 'Im Gegensatz zur Verankerung ($10\\,\\varnothing$, kein $200\\text{-mm}$-Fixwert) verlangt der Stoß mindestens $15\\,\\varnothing$ und mindestens $200\\text{ mm}$ (plus Faktor $0{,}3 \\cdot \\alpha_1 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}}$).'
    },
    {
      id: 'ev-9',
      district: 'd5',
      title: 'Stabbündel – zulässige Verankerungsform',
      prompt: 'Ein Bündel aus $3 \\times \\varnothing\\,20\\text{ mm}$ ($\\varnothing_n = 34{,}6\\text{ mm}$) soll am Randunterzug verankert werden. Was ist zwingend zu beachten?',
      options: [
        'Alle 3 Stäbe werden gemeinsam mit einem großen $15\\,\\varnothing$-Haken gebogen',
        '$\\varnothing_n$ wird halbiert, da sich die drei Stäbe gegenseitig im Beton stützen',
        'Stabbündel sind nach EC2 nur bis Einzelstab $\\varnothing\\,16\\text{ mm}$ zulässig',
        'Nur gerade Stabverankerungen sind zulässig und es gilt $c_{\\mathrm{nom}} > \\varnothing_n$'
      ],
      answerIdx: 3,
      formula: '$\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b} \\le 55\\text{ mm};\\quad \\varnothing \\le 28\\text{ mm};\\quad c_{\\mathrm{nom}} > \\varnothing_n\\text{ (nur gerade!)}$',
      skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)',
      explanation: 'Für Stabbündel sind nach Kap. 6.9.2 nur gerade Einzelstab-Verankerungen zulässig, mit $c_{\\mathrm{nom}} > \\varnothing_n$ und $\\varnothing \\le 28\\text{ mm}$.'
    },
    {
      id: 'ev-10',
      district: 'd5',
      title: 'Schweißen vs. Muffen bei dynamischer Brückenlast',
      prompt: 'An der Köhlbrandbrücke wirken nicht vorwiegend ruhende (dynamische) Verkehrslasten. Warum ist Bewehrungsschweißen dort kritisch?',
      options: [
        'Die Wärmeeinflusszone kann den Stahl verspröden und die Ermüdungsfestigkeit senken',
        'Schweißnähte verdoppeln die nötige Betondeckung $c_{\\mathrm{nom}}$ im gesamten Feld',
        'Durch das Schweißen steigt der Stoßbeiwert $\\alpha_6$ automatisch auf $3{,}0$',
        'Geschweißte Bewehrungsstöße dürfen grundsätzlich nur Druckkräfte übertragen'
      ],
      answerIdx: 0,
      formula: '$\\text{DIN EN ISO 17660-1: Wärmeeinflusszone} \\Rightarrow \\text{Versprödung / Ermüdung}$',
      skriptRef: 'MB II Kap. 6.8.4–6.8.5 (S. 174, 177–178)',
      explanation: 'Beim Schweißen droht Versprödung in der Wärmeeinflusszone, weshalb der Einsatz bei dynamischen Lasten eingeschränkt ist – hier bieten Schraubmuffen klare Vorteile.'
    }
  ];

  // =========================================================================
  // STUFE 1 AUFGABEN (Fundament – Konzept & Sichtprüfung, 3 pro Bezirk = 15)
  // =========================================================================
  var TASKS_STAGE1 = {
    d1: [
      {
        id: 's1-d1-1',
        title: 'Verbundmechanismen am Rippenstahl',
        prompt: 'Auf welchem Mechanismus beruht die Kraftübertragung beim gerippten Betonstahl im GZT im Wesentlichen?',
        options: [
          'Reiner Haftverbund durch chemische Klebewirkung des Zementleims am Stahl',
          'Scherverbund über Beton-Konsolen zwischen den schrägen Stahlrippen',
          'Reibungsverbund an der glatten Stahloberfläche ohne Mitwirkung der Rippen',
          'Querkraftverzahnung durch grobe Gesteinskörnung an den Schalungswänden'
        ],
        answerIdx: 1,
        formula: '$\\text{Haftverbund (Adhäsion)} \\rightarrow \\text{Reibungsverbund} \\rightarrow \\text{Scherverbund (Rippenverzahnung)}$',
        skriptRef: 'MB II Kap. 6.7.1 (S. 164) & MB I Kap. 3.3.2 (S. 46)',
        hint: 'Warum haben Betonstähle überhaupt schräge Querrippen ($a_R \\approx 0{,}05\\text{–}0{,}08\\,d_s$)?',
        explanation: 'Der Verbund beruht beim Rippenstahl im Wesentlichen auf dem Scherverbund: Die schrägen Rippen stützen sich über Druckstreben am umgebenden Beton ab (Adhäsion & Reibung sind im GZT vernachlässigbar).'
      },
      {
        id: 's1-d1-2',
        title: 'Große Stabdurchmesser $\\varnothing > 32\\text{ mm}$',
        prompt: 'Wie berücksichtigt die Formel für $f_{bd}$ Stabdurchmesser größer als $32\\text{ mm}$ (z. B. $\\varnothing\\,40\\text{ mm}$)?',
        options: [
          'Der Beiwert $\\eta_2$ steigt auf $1{,}25$ infolge der größeren Stahl-Mantelfläche',
          'Der Verbundbeiwert $\\eta_1$ wird für große Durchmesser pauschal auf $0{,}50$ halbiert',
          'Der Abminderungsbeiwert $\\eta_2 = \\frac{132 - \\varnothing}{100}$ reduziert $f_{bd}$ linear',
          'Durchmesser $> 32\\text{ mm}$ behalten exakt denselben Wert $f_{bd}$ wie $\\varnothing\\,16\\text{ mm}$'
        ],
        answerIdx: 2,
        formula: '$f_{bd} = 2{,}25 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ctd}\\quad \\text{mit } \\eta_2 = \\frac{132 - \\varnothing}{100}\\; (\\varnothing > 32\\text{ mm})$',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.39 (S. 45) & MB II Gl. 6.20 (S. 168)',
        hint: 'Schau dir den Faktor $\\eta_2$ in Gl. (3.39) an: Für $\\varnothing \\le 32\\text{ mm}$ ist $\\eta_2 = 1{,}0$.',
        explanation: 'Bei sehr dicken Stäben ($\\varnothing > 32\\text{ mm}$) steigt das Risiko lokaler Spaltwirkung → $\\eta_2 = \\frac{132 - \\varnothing}{100}$ mindert $f_{bd}$ ab (z. B. $\\eta_2 = 0{,}92$ bei $\\varnothing\\,40$).'
      },
      {
        id: 's1-d1-3',
        title: 'Schrägstehende Stäbe im Bauteil',
        prompt: 'Wann liegen nach EC2 Abb. 6-16 unabhängig von der Bauteilhöhe $h$ IMMER gute Verbundbedingungen ($\\eta_1 = 1{,}0$) vor?',
        options: [
          'Nur bei vertikalen Stäben in Bauteilen mit Gesamthöhe $h \\le 300\\text{ mm}$',
          'Bei jedem horizontalen Stab in einer $450\\text{ mm}$ dicken Decke (obere Lage)',
          'Bei vertikalen Wänden, die im kontinuierlichen Gleitschalungsbau entstehen',
          'Wenn der Stab beim Betonieren unter $45^\\circ \\le \\alpha \\le 90^\\circ$ geneigt liegt'
        ],
        answerIdx: 3,
        formula: '$45^\\circ \\le \\alpha \\le 90^\\circ \\Rightarrow \\eta_1 = 1{,}0\\text{ für jedes } h\\text{ (Abb. 6-16 a)}$',
        skriptRef: 'MB II Kap. 6.7.4, Abb. 6-16 a) (S. 168)',
        hint: 'Steil stehende Stäbe lassen aufsteigendes Bluten/Wasser leicht nach oben entweichen.',
        explanation: 'Unter Steigwinkeln $45^\\circ \\le \\alpha \\le 90^\\circ$ bilden sich unter dem Stab kaum Setzungshohlräume beim Verdichten – daher gilt für jede Höhe $h$ guter Verbund ($\\eta_1 = 1{,}0$).'
      }
    ],
    d2: [
      {
        id: 's1-d2-1',
        title: 'Ausnutzungsgrad $A_{s,\\mathrm{erf}} / A_{s,\\mathrm{vorh}}$',
        prompt: 'Wo wird der Ausnutzungsgrad der Bewehrung ($\\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}}$) nach EC2 korrekt angesetzt?',
        options: [
          'Erst bei $l_{bd}$, während $l_{b,\\min}$ weiter mit $\\sigma_{sd} = f_{yd}$ gerechnet wird',
          'Bereits in $l_{b,\\min}$, sodass die Mindestlänge proportional halbiert werden darf',
          'Überhaupt nicht, da jeder Betonstahl im GZT stets voll mit $f_{yd}$ verankert wird',
          'Ausschließlich bei Betonstahlmatten, nicht jedoch bei geripptem Stabstahl'
        ],
        answerIdx: 0,
        formula: '$l_{b,\\mathrm{rqd}}\\text{ mit }\\sigma_{sd}=f_{yd};\\quad l_{bd} = \\alpha_1\\alpha_2\\alpha_3\\alpha_4\\alpha_5 \\cdot l_{b,\\mathrm{rqd}} \\cdot \\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} \\ge l_{b,\\min}$',
        skriptRef: 'MB II Kap. 6.7.2 & 6.7.5 (S. 165, 168)',
        hint: 'Achte auf die „beachte“-Zeile unter Gl. (6.17) auf Skript S. 165!',
        explanation: '$l_{b,\\mathrm{rqd}}$ in Tabellen (Tab. 6-9) und der Mindestwert $l_{b,\\min}$ müssen stets mit $\\sigma_{sd} = f_{yd}$ bestimmt werden; eine geringere Stahlausnutzung reduziert nur den Produktausdruck für $l_{bd}$.'
      },
      {
        id: 's1-d2-2',
        title: 'Wann gilt $\\alpha_1 = 0{,}7$ bei Haken oder Winkelhaken?',
        prompt: 'Wann darf die Verankerungslänge eines Zugstabs mit Winkelhaken oder Haken um $\\alpha_1 = 0{,}7$ abgemindert werden?',
        options: [
          'Immer pauschal, auch wenn der Stab direkt am Bauteilrand sitzt ($c_d = 1\\,\\varnothing$)',
          'Wenn die maßgebende Betondeckung $c_d \\ge 3\\,\\varnothing$ rechtwinklig zur Biegeebene ist',
          'Ebenso bei gebogenen Druckstäben, sofern seitlich $c_d \\ge 3\\,\\varnothing$ vorliegt',
          'Nur bei hochfestem Beton ab Festigkeitsklasse C50/60 mit enger Verbügelung'
        ],
        answerIdx: 1,
        formula: '$\\text{Zugstab gebogen (b, c, d): } \\alpha_1 = 0{,}7\\text{ für } c_d \\ge 3\\,\\varnothing,\\text{ sonst } \\alpha_1 = 1{,}0$',
        skriptRef: 'MB II Kap. 6.7.3 Tabelle & Abb. 6-20 (S. 166, 170)',
        hint: 'In der Krümmung entsteht Spaltzug – ohne ausreichend Betondeckung $c_d$ platzt der Beton ab!',
        explanation: 'Nur wenn genügend Beton seitlich/unten das Abplatzen verhindert ($c_d \\ge 3\\,\\varnothing$), darf $\\alpha_1 = 0{,}7$ angesetzt werden; bei kleinem $c_d$ bleibt $\\alpha_1 = 1{,}0$.'
      },
      {
        id: 's1-d2-3',
        title: 'Querbewehrung im Verankerungsbereich',
        prompt: 'Wie groß muss die Querbewehrung $A_{st}$ im Verankerungsbereich eines Balkens zur Aufnahme von Querzugspannungen mindestens sein?',
        options: [
          'Mindestens $100\\,\\%$ der Querschnittsfläche aller verankerten Stäbe zusammen',
          'Bei Balken gilt $\\Sigma A_{st,\\min} = 0$, da Querbewehrung nur bei Platten nötig ist',
          'Mindestens $0{,}25 \\cdot A_s$ eines verankerten Stabes ($\\frac{1}{4}$ der Stabfläche)',
          'Mindestens $10\\,\\%$ der gesamten umschließenden Betonquerschnittsfläche'
        ],
        answerIdx: 2,
        formula: '$\\Sigma A_{st,\\min} = 0{,}25 \\cdot A_s\\text{ (für Balken; }0\\text{ für Platten)}$',
        skriptRef: 'MB II Kap. 6.7.3 & 6.7.5 (S. 166, 168)',
        hint: 'Dieser Basiswert $\\Sigma A_{st,\\min} = 0{,}25 \\cdot A_s$ taucht auch in $\\lambda$ für den Beiwert $\\alpha_3$ wieder auf!',
        explanation: 'Die Krafteinleitung erzeugt Spaltzug/Querzug. Balken benötigen mindestens $A_{st} = 0{,}25 \\cdot A_s$ eines verankerten Stabes als Querbewehrung (meist durch die Bügel abgedeckt).'
      }
    ],
    d3: [
      {
        id: 's1-d3-1',
        title: 'Versatzmaß $a_l$ bei Platten vs. Balken',
        prompt: 'Welches Versatzmaß $a_l$ gilt nach Skript Kap. 6.6.1 generell bei Platten (ohne Querkraftbewehrung)?',
        options: [
          'Generell $a_l = 0{,}5 \\cdot z \\cdot \\cot\\theta$ mit festem Risswinkel $\\theta = 21{,}8^\\circ$',
          'Generell $a_l = 0$, da schubbewehrungsfreie Platten keinen Risswinkel besitzen',
          'Generell $a_l = 2{,}0 \\cdot h$ über die volle Plattendicke im Auflagerbereich',
          'Generell $a_l = d$ (entsprechend der statischen Nutzhöhe der Platte)'
        ],
        answerIdx: 3,
        formula: '$\\text{Balken: } a_l = 0{,}5 \\cdot z \\cdot (\\cot\\theta - \\cot\\alpha);\\quad \\text{Platten: } a_l = d$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8 (S. 164)',
        hint: 'Bei Platten ohne Bügel bildet sich der Schubriss unter ca. $45^\\circ$ über die Nutzhöhe $d$.',
        explanation: 'Während bei Balken mit Fachwerkmodell $a_l = 0{,}5 \\cdot z \\cdot (\\cot\\theta - \\cot\\alpha)$ gilt, wird bei Platten generell $a_l = d$ angesetzt.'
      },
      {
        id: 's1-d3-2',
        title: 'Ab welchem Punkt muss ein abgestufter Stab verankert werden?',
        prompt: 'Ab welchem Punkt muss ein abgestufter Biegezugstab gemäß Zugkraftdeckungslinie für seine volle Zugkraft verankert werden?',
        options: [
          'Ab der um $a_l$ verschobenen Stelle, an der der Stab statisch nicht mehr nötig ist',
          'Direkt ab der rechnerischen Nullstelle von $M_{Ed} / z$ ohne Versatzmaß $a_l$',
          'Erst ab dem vorderen Rand des Endauflagers in Richtung Feldmitte gemessen',
          'Grundsätzlich bereits ab der Feldmitte über die gesamte Übergreifungslänge $l_0$'
        ],
        answerIdx: 0,
        formula: '$F_s(x) = \\frac{M_{Ed}(x \\pm a_l)}{z} + N_{Ed}\\text{ (Abb. 6-13)}$',
        skriptRef: 'MB II Kap. 6.6–6.6.1, Abb. 6-13 (S. 163–164)',
        hint: 'Die gelbe Fläche der $F_s$-Linie in Abb. 6-13 ist gegenüber $M/z$ horizontal um $a_l$ verbreitert.',
        explanation: 'Durch schräge Schubrisse wird die $M/z$-Linie um das Versatzmaß $a_l$ nach außen verschoben. Erst ab diesem theoretischen Endpunkt beginnt die Verankerungslänge $l_{bd}$.'
      },
      {
        id: 's1-d3-3',
        title: 'Gerade Verankerung am Zwischenauflager',
        prompt: 'Wie lang muss die Verankerungslänge eines geraden unteren Feldstabes am Zwischenauflager mindestens sein (mit/ohne Berechnung)?',
        options: [
          'Mindestens $40\\,\\varnothing$ unabhängig von Betonklasse und Auflagerbreite',
          'Mindestens $10\\,\\varnothing$ nach EC2 (in D: $6\\,\\varnothing$ hinter dem Auflagerrand)',
          'Keine Verankerung nötig, da über Zwischenauflagern unten nur Druck herrscht',
          'Mindestens $2\\,\\varnothing$ hinter der Stützenachse bei jeder Feldbewehrung'
        ],
        answerIdx: 1,
        formula: '$\\text{Gerade Stäbe am Zwischenauflager: } \\ge 10\\,\\varnothing\\text{ (in D: } 6\\,\\varnothing\\text{ hinter Auflagerrand)}$',
        skriptRef: 'MB II Kap. 6.7.5, Abb. 6-19 (S. 169)',
        hint: 'Schau dir den Text oberhalb von Abb. 6-19 auf S. 169 an (Schutz bei Auflagersetzung/Explosion)!',
        explanation: 'Mind. $25\\,\\%$ der Feldbewehrung laufen zum Zwischenauflager und verankern dort mit $\\ge 10\\,\\varnothing$ (in D $\\ge 6\\,\\varnothing$ hinter dem Auflagerrand) oder werden kraftschlüssig gestoßen.'
      }
    ],
    d4: [
      {
        id: 's1-d4-1',
        title: 'Warum gilt $l_0 > l_{bd}$ beim Übergreifungsstoß?',
        prompt: 'Warum ist die erforderliche Übergreifungslänge $l_0$ grundsätzlich größer als die Verankerungslänge $l_{bd}$ eines Einzelstabes?',
        options: [
          'Weil die Stahlstreckgrenze $f_{yd}$ im Stoßbereich pauschal um $50\\,\\%$ abfällt',
          'Weil der Beton zwischen zwei Stäben überhaupt keine Druckstreben ausbilden kann',
          'Weil die Kraftübertragung einseitig über den Beton erfolgt (Spaltzug, $\\alpha_6$)',
          'Weil der Formbeiwert $\\alpha_1$ bei jedem Übergreifungsstoß stets $2{,}0$ beträgt'
        ],
        answerIdx: 2,
        formula: '$l_0 = \\alpha_1 \\cdot \\alpha_5 \\cdot \\alpha_6 \\cdot l_{b,\\mathrm{rqd}} \\ge l_{0,\\min}\\quad (\\alpha_6 \\in [1{,}0; 2{,}0])$',
        skriptRef: 'MB II Kap. 6.8, Gl. 6.21 (S. 170)',
        hint: 'Zwei eng nebeneinander endende Zugstäbe erzeugen im Beton erhöhte einseitige Spaltzugkräfte.',
        explanation: 'Da zwei Stäbe ihre Kräfte nur einseitig über denselben umgebenden Betonbereich austauschen und Spaltkräfte konzentriert auftreten, verlängert der Faktor $\\alpha_6$ die Verankerungslänge.'
      },
      {
        id: 's1-d4-2',
        title: 'Maximaler Stoßanteil bei versetzter Anordnung',
        prompt: 'Welche „Sollte“-Regel gilt nach Skript S. 170 für versetzt angeordnete Übergreifungsstöße auf Zug?',
        options: [
          'Es sollten stets $100\\,\\%$ der Stäbe im selben Schnitt gemeinsam gestoßen werden',
          'Es dürfen höchstens $5\\,\\%$ der Zugstäbe im gesamten Bauteil gestoßen werden',
          'Eine versetzte Anordnung erhöht den Beiwert $\\alpha_6$ automatisch auf $2{,}0$',
          'Der Stoßanteil je Schnitt soll maximal $50\\,\\%$ betragen (ideal $\\le 33\\,\\%$)'
        ],
        answerIdx: 3,
        formula: '$\\text{Versetzte Anordnung: Stoßanteil überall } \\le 50\\,\\%\\text{ (gering belastete Bereiche)}$',
        skriptRef: 'MB II Kap. 6.8, Regeln zu Übergreifungsstößen (S. 170)',
        hint: 'Das reduziert die Querzug-Spaltwirkung im Beton erheblich und senkt meist auch $\\alpha_6$.',
        explanation: 'Stöße sollen möglichst in gering belasteten Bereichen und versetzt angeordnet werden (Stoßanteil im betrachteten Schnitt max. $50\\,\\%$, bei $\\le 33\\,\\%$ sinkt $\\alpha_6$).'
      },
      {
        id: 's1-d4-3',
        title: 'Druckstoß vs. Zugstoß',
        prompt: 'Wie groß ist der Beiwert $\\alpha_6$ bei einem reinen DRUCKSTOSS (unabhängig vom Stoßanteil und Durchmesser)?',
        options: [
          '$\\alpha_6 = 1{,}0$ unabhängig vom Stoßanteil und Stabdurchmesser',
          '$\\alpha_6 = 2{,}0$ sobald der Stoßanteil mehr als $33\\,\\%$ beträgt',
          '$\\alpha_6 = 1{,}4$ für alle Druckstäbe mit $\\varnothing \\ge 16\\text{ mm}$',
          'Reine Druckstöße dürfen nicht übergreifend, sondern nur geschweißt erfolgen'
        ],
        answerIdx: 0,
        formula: '$\\text{Tab. 6-10: Druckstoß} \\Rightarrow \\alpha_6 = 1{,}0\\; (\\le 33\\,\\%\\text{ und } > 33\\,\\%)$',
        skriptRef: 'MB II Kap. 6.8, Tab. 6-10 (S. 170)',
        hint: 'Im Druckstoß drückt das Stabende stirnseitig mit auf den Beton statt Risse aufzuziehen.',
        explanation: 'Laut Tab. 6-10 beträgt $\\alpha_6$ beim Druckstoß stets $1{,}0$ – dennoch braucht ein Druckstoß ab $\\varnothing \\ge 20\\text{ mm}$ oder Stoßanteil $\\ge 25\\,\\%$ je einen Zusatz-Querstab außerhalb des Stoßes ($4\\,\\varnothing$)!'
      }
    ],
    d5: [
      {
        id: 's1-d5-1',
        title: 'Direkte vs. indirekte Bewehrungsstöße',
        prompt: 'Wodurch unterscheiden sich direkte und indirekte Bewehrungsstöße in der Tragwirkung?',
        options: [
          'Direkt bedeutet Stoß in zwei Mattenebenen; indirekt bedeutet verschränkte Matten',
          'Direkt: Kraftfluss über Muffe/Schweißnaht; Indirekt: Kraftfluss über den Beton',
          'Direkte Stöße benötigen stets die doppelte Übergreifungslänge $l_0$ im Beton',
          'Indirekte Stöße sind deutlich teurer und erst ab $\\varnothing > 40\\text{ mm}$ erlaubt'
        ],
        answerIdx: 1,
        formula: '$\\text{Indirekt (Übergreifung, meist günstiger)} \\;\\text{vs.}\\; \\text{Direkt (Schweißen / Muffe)}$',
        skriptRef: 'MB II Kap. 6.8.5 (S. 181)',
        hint: 'Welches Verfahren wird wegen der Kosten in der Baupraxis größtenteils bevorzugt?',
        explanation: 'Beim direkten Stoß fließt die Kraft unmittelbar durch eine Kupplung oder Schweißnaht; beim indirekten Übergreifungsstoß wird sie über Verbund durch den umgebenden Beton übertragen.'
      },
      {
        id: 's1-d5-2',
        title: 'Betonstahlmatten – Verschränkung vs. 2-Ebenen-Stoß',
        prompt: 'Was passiert bei Lagermatten, wenn der hauptsächlich verwendete Zwei-Ebenen-Stoß versehentlich in MEHR als zwei Stoßebenen überlagert wird?',
        options: [
          'Die Verbundfestigkeit $f_{bd}$ verdoppelt sich durch die dichtere Stahlpackung',
          'Der Beiwert $\\alpha_7$ darf pauschal auf das Minimum $0{,}4$ abgemindert werden',
          'Der innere Hebelarm $z$ nimmt stark ab und Stahlausnutzung/Rissbreite steigen',
          'Es entsteht kein Nachteil, solange die Betondeckung $c_{\\mathrm{nom}} \\ge 20\\text{ mm}$ bleibt'
        ],
        answerIdx: 2,
        formula: '$\\text{Max. 2 Stoßebenen bei Mattenstößen (Kap. 6.1.2.2 \\& 6.8.6)}$',
        skriptRef: 'MB II Kap. 6.1.2.2 (S. 153) & Kap. 6.8.6 (S. 172)',
        hint: 'Vier Lagen Mattenstähle übereinander verschieben den Schwerpunkt der oberen Bewehrung nach unten!',
        explanation: 'Bei mehr als zwei Stoßebenen sinkt der innere Hebelarm $z$ deutlich (und bei Ausnutzung $\\ge 80\\,\\%$ muss ohnehin die min. stat. Höhe sowie $+25\\,\\%\\;\\sigma_s$ im Rissnachweis angesetzt werden).'
      },
      {
        id: 's1-d5-3',
        title: 'Schrauben, Klemmen & Stützenschuhe',
        prompt: 'Wodurch werden mechanische Verbindungen (Schraubmuffen, Klemmanschlüsse, Stützenschuhe) in Deutschland baurechtlich geregelt?',
        options: [
          'Direkt und abschließend durch den Beiwert $\\alpha_7$ in EC2 Tab. 8.3DE',
          'Gar nicht – sie gelten auf der Baustelle als freie Konstruktion ohne Nachweis',
          'Ausschließlich durch die Schweißnorm DIN EN ISO 17660-1 für Betonstahl',
          'Durch Allgemeine Bauaufsichtliche Zulassungen (abZ), nicht im Detail im EC2'
        ],
        answerIdx: 3,
        formula: '$\\text{Mechanische Verbindungen} \\Rightarrow \\text{Allgemeine Bauaufsichtliche Zulassung (abZ)}$',
        skriptRef: 'MB II Kap. 6.8.5 (S. 177–178)',
        hint: 'Sie werden bei hohen Bewehrungsgraden, engen Betonierabschnitten und Fertigteilen genutzt.',
        explanation: 'EC2 behandelt mechanische Muffen/Stützenschuhe nicht im Detail; ihre Bemessung und Verwendbarkeit regelt die jeweilige Allgemeine Bauaufsichtliche Zulassung.'
      }
    ]
  };

  // =========================================================================
  // STUFE 2 INTERAKTIVE 32-BIT CANVAS-CHALLENGES (3 Varianten je Bezirk = 15)
  // =========================================================================
  var CHALLENGES_STAGE2 = {
    d1: [
      {
        id: 'c2-d1-1',
        title: 'Unterzug am Fischmarkt ($h = 700\\text{ mm}$)',
        concrete: 'C30/37',
        fck: 30,
        hMm: 700,
        barDistFromBottomMm: 560,
        angleDeg: 0,
        isSlipform: false,
        prompt: 'Ein horizontaler Zugstab ($\\varnothing\\,16$) liegt $140\\text{ mm}$ unter der Oberkante des $h = 700\\text{ mm}$ hohen Unterzugs (Betonierrichtung von unten nach oben). Klicke die korrekte Verbundzone an und stelle $f_{bd}$ ein!',
        hint: 'Bei $h > 600\\text{ mm}$ gehören nur die obersten $300\\text{ mm}$ zur mäßigen Verbundzone ($\\eta_1 = 0{,}7$; C30/37: $3{,}04 \\cdot 0{,}7 \\approx 2{,}13\\text{ N/mm}^2$).',
        skriptRef: 'MB II Abb. 6-16 d) & Gl. 6.20 (S. 168)'
      },
      {
        id: 'c2-d1-2',
        title: 'Speicherstadt-Deckenplatte ($h = 250\\text{ mm}$)',
        concrete: 'C25/30',
        fck: 25,
        hMm: 250,
        barDistFromBottomMm: 205,
        angleDeg: 0,
        isSlipform: false,
        prompt: 'In einer $250\\text{ mm}$ dicken Speicher-Deckenplatte liegt der obere Zulagestab bei $y = 205\\text{ mm}$ über Unterkante. Wähle seine Verbundzone und berechne $f_{bd}$!',
        hint: 'Bei Bauteilen mit $h \\le 300\\text{ mm}$ herrschen ÜBERALL gute Verbundbedingungen ($\\eta_1 = 1{,}0$; C25/30: $0{,}315 \\cdot 25^{2/3} = 2{,}69\\text{ N/mm}^2$).',
        skriptRef: 'MB II Abb. 6-16 b) (S. 168) & MB I Tab. 3.5 (S. 45)'
      },
      {
        id: 'c2-d1-3',
        title: 'Kaimauer-Balken ($h = 500\\text{ mm}$)',
        concrete: 'C35/45',
        fck: 35,
        hMm: 500,
        barDistFromBottomMm: 60,
        angleDeg: 0,
        isSlipform: false,
        prompt: 'Der Kaimauer-Balken ($h = 500\\text{ mm}$, C35/45) hat seine untere Hauptbewehrung $60\\text{ mm}$ über der Schalung. Klicke den Bereich des Stabes im Querschnitt an und stelle $f_{bd}$ ein!',
        hint: 'Bei $300 < h \\le 600\\text{ mm}$ sind die unteren $300\\text{ mm}$ guter Verbund ($\\eta_1 = 1{,}0 \\Rightarrow$ C35/45: $3{,}37\\text{ N/mm}^2$).',
        skriptRef: 'MB II Abb. 6-16 c) (S. 168) & MB I Tab. 3.5 (S. 45)'
      }
    ],
    d2: [
      {
        id: 'c2-d2-1',
        title: 'Endauflager Alter Elbtunnel (Zugstab $\\varnothing\\,16$)',
        concrete: 'C30/37',
        fck: 30,
        dia: 16,
        isTension: true,
        isGoodBond: true,
        cdMm: 60,
        bendDiaFactor: 4,
        requiredForm: 'hook90',
        allowAnyBentTension: true,
        isDirectSupport: true,
        asRatio: 1.0,
        prompt: 'Verankere den ZUGSTAB $\\varnothing\\,16$ (C30/37, guter Verbund, direkte Auflagerung $\\alpha_5 = \\frac{2}{3}$, $c_d = 60\\text{ mm} \\ge 3\\,\\varnothing$) platzsparend am Tunnelauflager: Wähle einen Winkelhaken/Haken ($\\alpha_1 = 0{,}7$), aktiviere direkte Lagerung und ziehe den Stab auf die nötige Länge $l_{bd}$!',
        hint: '$l_{b,\\mathrm{rqd}} = 572\\text{ mm}$; mit $\\alpha_1 = 0{,}7$ und $\\alpha_5 = \\frac{2}{3}$ ergibt sich $l_{bd} = 0{,}7 \\cdot \\frac{2}{3} \\cdot 572 \\approx 267\\text{ mm}$ ($\\ge l_{b,\\min} = \\max\\{0{,}3\\cdot 0{,}7\\cdot 572;\\; 160\\} = 160\\text{ mm}$).',
        skriptRef: 'MB II Kap. 6.7.2–6.7.3 & Tab. 6-9 (S. 165–169)'
      },
      {
        id: 'c2-d2-2',
        title: 'St.-Pauli-Bunker Stützenfuß (DRUCKSTAB $\\varnothing\\,20$)',
        concrete: 'C25/30',
        fck: 25,
        dia: 20,
        isTension: false,
        isGoodBond: true,
        cdMm: 80,
        bendDiaFactor: 7,
        requiredForm: 'straight',
        allowAnyBentTension: false,
        isDirectSupport: false,
        asRatio: 1.0,
        prompt: 'ACHTUNG DRUCKSTAB $\\varnothing\\,20$ (C25/30, guter Verbund): Auf dem Bauplan ist fast kein Platz. Wähle die zulässige Verankerungsform und stelle $l_{bd}$ ein!',
        hint: 'Gebogene Druckstäbe sind UNZULÄSSIG (Absprenggefahr)! Wähle „Gerade“ ($\\alpha_1 = 1{,}0$, $\\alpha_5 = 1{,}0$) $\\Rightarrow l_{b,\\mathrm{rqd}} = 807\\text{ mm}$ ($= l_{bd} \\ge l_{b,\\min} = 0{,}6 \\cdot 807 = 484\\text{ mm}$).',
        skriptRef: 'MB II Kap. 6.7.3 Anmerkung & Gl. 6.17 (S. 165–167)'
      },
      {
        id: 'c2-d2-3',
        title: 'Überseequartier-Keller Schlaufen-Ecke (Zugstab $\\varnothing\\,12$)',
        concrete: 'C30/37',
        fck: 30,
        dia: 12,
        isTension: true,
        isGoodBond: true,
        cdMm: 45,
        bendDiaFactor: 15,
        requiredForm: 'loop',
        allowAnyBentTension: false,
        isDirectSupport: false,
        asRatio: 1.0,
        prompt: 'Schlaufenverankerung am Zugstab $\\varnothing\\,12$ (C30/37, guter Verbund, $c_d = 45\\text{ mm} > 3\\,\\varnothing$, $D = 15\\,\\varnothing$): Wähle die Schlaufenverankerung (Sonderregel $\\alpha_1 = 0{,}5$) und stelle $l_{bd}$ ein!',
        hint: 'Schlaufe mit $c_d > 3\\,\\varnothing$ & $D \\ge 15\\,\\varnothing$ erlaubt $\\alpha_1 = 0{,}5$! $l_{b,\\mathrm{rqd}} = 429\\text{ mm} \\Rightarrow 0{,}5 \\cdot 429 = 215\\text{ mm}$ ($\\ge l_{b,\\min} = \\max\\{0{,}3\\cdot 0{,}5\\cdot 429;\\; 120\\} = 120\\text{ mm}$).',
        skriptRef: 'MB II Kap. 6.7.3 (S. 166) & Tab. 6-9 (S. 169)'
      }
    ],
    d3: [
      {
        id: 'c2-d3-1',
        title: 'Binnenalster-Steg Balken ($\\theta = 26{,}6^\\circ$ / $\\cot\\theta = 2{,}0$)',
        isSlab: false,
        zMm: 500,
        dMm: 555,
        cotTheta: 2.0,
        cotAlpha: 0,
        vEdKn: 240,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Balken mit vertikalen Bügeln ($\\alpha = 90^\\circ$), $z = 500\\text{ mm}$, $\\cot\\theta = 2{,}0$, $V_{Ed} = 240\\text{ kN}$. Verschiebe die Zugkraftlinie um das korrekte Versatzmaß $a_l$, führe mind. $25\\,\\%$ der 4 Feldstäbe bis zum Auflager und prüfe $F_{sd}$!',
        hint: '$a_l = 0{,}5 \\cdot z \\cdot \\cot\\theta = 0{,}5 \\cdot 500 \\cdot 2{,}0 = 500\\text{ mm}$. $F_{sd} = 240 \\cdot \\frac{500}{500} = 240\\text{ kN}$ ($\\ge 0{,}5 \\cdot 240 = 120\\text{ kN}$). Mind. 1 von 4 Stäben ($= 25\\,\\%$) bis Auflager!',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164) & S. 169'
      },
      {
        id: 'c2-d3-2',
        title: 'Elbbrücken-Plattenstreifen ($a_l$ bei Platten)',
        isSlab: true,
        zMm: 225,
        dMm: 250,
        cotTheta: 1.0,
        cotAlpha: 0,
        vEdKn: 140,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Plattenstreifen (kein Balken!) mit statischer Nutzhöhe $d = 250\\text{ mm}$ ($z = 225\\text{ mm}$) und $V_{Ed} = 140\\text{ kN}$. Stelle das Versatzmaß $a_l$ für Platten ein, sichere den Auflager-Anteil und lies $F_{sd}$ ab!',
        hint: 'Bei Platten gilt generell $a_l = d = 250\\text{ mm}$! $F_{sd} = \\max\\{140 \\cdot \\frac{250}{225};\\; 0{,}5 \\cdot 140\\} = 155{,}6\\text{ kN}$.',
        skriptRef: 'MB II Kap. 6.6.1 (S. 164)'
      },
      {
        id: 'c2-d3-3',
        title: 'Köhlbrandbrücken-Träger (steile Druckstrebe $\\cot\\theta = 1{,}0$)',
        isSlab: false,
        zMm: 600,
        dMm: 667,
        cotTheta: 1.0,
        cotAlpha: 0,
        vEdKn: 300,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Träger mit steiler Druckstrebe $\\theta = 45^\\circ$ ($\\cot\\theta = 1{,}0$, $z = 600\\text{ mm}$, Bügel $\\alpha = 90^\\circ$, $V_{Ed} = 300\\text{ kN}$). Stelle $a_l$, den Mindest-Stabanteil und die maßgebende Auflagerkraft $F_{sd}$ ein!',
        hint: '$a_l = 0{,}5 \\cdot 600 \\cdot 1{,}0 = 300\\text{ mm}$. Rechnerisch wäre $V_{Ed} \\cdot \\frac{a_l}{z} = 150\\text{ kN}$ – das entspricht genau der Untergrenze $0{,}5 \\cdot V_{Ed} = 150\\text{ kN}$!',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)'
      }
    ],
    d4: [
      {
        id: 'c2-d4-1',
        title: 'Michel-Glockenturm Zugstoß ($4 \\times \\varnothing\\,20\\text{ mm}$, C30/37)',
        concrete: 'C30/37',
        fck: 30,
        dia: 20,
        isTension: true,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: false,
        prompt: '4 Zugstäbe $\\varnothing\\,20$ (C30/37, guter Verbund, enger Abstand $a < 8\\,\\varnothing$) müssen gestoßen werden. Optimiere den Stoß auf möglichst kurze Länge ($\\le 33\\,\\%$ gestoßen statt $100\\,\\%$), prüfe $\\alpha_6$, stelle $l_0$ ein und entscheide über Zusatz-Querbewehrung!',
        hint: '1 von 4 Stäben je Schnitt ($= 25\\,\\% \\le 33\\,\\%$) $\\Rightarrow \\alpha_6 = 1{,}4$ (statt $2{,}0$!). $l_0 = 1{,}4 \\cdot 715 = 1001\\text{ mm}$. Da $\\varnothing \\ge 20\\text{ mm}$ & Stoßanteil $= 25\\,\\%$ $\\Rightarrow \\Sigma A_{st} \\ge 1{,}0\\,A_s$ aktivieren!',
        skriptRef: 'MB II Kap. 6.8–6.8.1, Tab. 6-10 & Tab. 6-9 (S. 169–171)'
      },
      {
        id: 'c2-d4-2',
        title: 'Telemichel Schlanker Zugstoß ($\\varnothing\\,12$, weiter Abstand)',
        concrete: 'C30/37',
        fck: 30,
        dia: 12,
        isTension: true,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: true,
        prompt: 'Zugstoß $\\varnothing\\,12$ (C30/37, guter Verbund) mit großem Abstand $a \\ge 8\\,\\varnothing$ und $c_1 \\ge 4\\,\\varnothing$! Wähle die passende Stoßanordnung ($\\le 33\\,\\%$, um $\\alpha_6 = 1{,}0$ zu erreichen), prüfe $l_0$ ($\\ge l_{0,\\min}$) und die Querbewehrungsregel!',
        hint: 'Bei $\\varnothing < 16\\text{ mm}$ und $a \\ge 8\\,\\varnothing$, $c_1 \\ge 4\\,\\varnothing$ reduziert Fußnote a) Tab. 6-10 auf $\\alpha_6 = 1{,}0 \\Rightarrow l_0 = 1{,}0 \\cdot 429 = 429\\text{ mm}$. Bei $\\varnothing < 20\\text{ mm}$ reicht vorhandene Querbewehrung!',
        skriptRef: 'MB II Kap. 6.8 Tab. 6-10 Fußnote a) & Kap. 6.8.1 (S. 170–171)'
      },
      {
        id: 'c2-d4-3',
        title: 'Tanzende Türme Stützen-Druckstoß ($4 \\times \\varnothing\\,25$, C35/45)',
        concrete: 'C35/45',
        fck: 35,
        dia: 25,
        isTension: false,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: false,
        prompt: 'DRUCKSTOSS einer Hochhausstütze ($\\varnothing\\,25$, C35/45, guter Verbund, alle 4 Stäbe am Fuß gestoßen). Bestimme $\\alpha_6$ für Druck, stelle $l_0$ ein und schalte die nach Abb. 6-22 b) nötige Querbewehrung ein!',
        hint: 'Druckstoß: $\\alpha_6 = 1{,}0$! $l_{b,\\mathrm{rqd}}(\\varnothing\\,25,\\text{ C35/45, gut}) = 806\\text{ mm} \\Rightarrow l_0 = 806\\text{ mm}$. Da $\\varnothing \\ge 20\\text{ mm}$ & Druckstoß: $\\Sigma A_{st} \\ge 1{,}0\\,A_s$ PLUS je 1 Zusatzstab im Abstand $4\\,\\varnothing$ außerhalb des Stoßes!',
        skriptRef: 'MB II Tab. 6-10 (S. 170) & Abb. 6-22 b) (S. 171)'
      }
    ],
    d5: [
      {
        id: 'c2-d5-1',
        title: 'Stabbündel am Elbtower ($3 \\times \\varnothing\\,20\\text{ mm}$)',
        subtype: 'bundle',
        concrete: 'C30/37',
        fck: 30,
        dia: 20,
        nb: 3,
        proposedCoverMm: 28,
        proposedBent: true,
        prompt: 'Inspektion am Elbtower: Ein Stabbündel aus $3 \\times \\varnothing\\,20\\text{ mm}$ wurde mit $c_{\\mathrm{nom}} = 28\\text{ mm}$ und Winkelhaken geplant. Berechne $\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b}$, prüfe die Bewehrungsfehler auf dem Plan und wähle die normgerechte Ausführung!',
        hint: '$\\varnothing_n = 20 \\cdot \\sqrt{3} = 34{,}6\\text{ mm}$ ($\\le 55\\text{ mm}$ OK). Fehler 1: $c_{\\mathrm{nom}} = 28\\text{ mm} \\le \\varnothing_n$ (muss $> 35\\text{ mm}$!). Fehler 2: Gebogene Bündelverankerung unzulässig → nur gerade Einzelstab-Verankerung!',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)'
      },
      {
        id: 'c2-d5-2',
        title: 'HafenCity-Dock 2-Ebenen-Mattenstoß',
        subtype: 'mesh',
        concrete: 'C25/30',
        fck: 25,
        dia: 10,
        asVorhCm2m: 6.4,
        sqMm: 150,
        prompt: 'Zwei-Ebenen-Stoß einer Lagermatte ($\\varnothing\\,10\\text{ mm}$, C25/30, guter Verbund, $a_{s,\\mathrm{vorh}} = 6{,}4\\text{ cm}^2/\\text{m}$, $s_q = 150\\text{ mm}$). Bestimme $\\alpha_7$, stelle $l_0$ ein und wähle die Mindestübergreifungslänge der Querstäbe nach Tab. 6-11!',
        hint: '$\\alpha_7 = 0{,}4 + \\frac{6{,}4}{8} = 1{,}2$. $l_{b,\\mathrm{rqd}} = 404\\text{ mm} \\Rightarrow l_0 = 1{,}2 \\cdot 404 = 485\\text{ mm}$. Querstäbe $8{,}5 < \\varnothing\\,10 \\le 12\\text{ mm} \\Rightarrow \\ge 350\\text{ mm}$ und mind. 2 Mattenmaschen!',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 & Tab. 6-11 (S. 182–183)'
      },
      {
        id: 'c2-d5-3',
        title: 'Elphi-Kaispeicher Brückenanschluss (Schweißen vs. Muffe)',
        subtype: 'coupler',
        concrete: 'C40/50',
        fck: 40,
        dia: 28,
        prompt: 'Dynamisch beanspruchte Kranausleger-Konsole am Kaispeicher: Auf dem Plan soll $\\varnothing\\,28$ im Biegebereich geschweißt ($a < 4\\,\\varnothing$ auf Außenseite) werden. Identifiziere den Normfehler und wähle die sichere Alternative!',
        hint: 'Schweißen auf der Außenseite im Biegebereich ($a < 4\\,\\varnothing$) verlangt $D \\ge 100\\,\\varnothing$ (Innenseite $500\\,\\varnothing$!) und ist bei dynamischen Lasten kritisch → Schraubmuffe / Klemmanschluss mit abZ!',
        skriptRef: 'MB II Kap. 6.5 (S. 161), Kap. 6.8.4–6.8.5 (S. 174–178)'
      }
    ]
  };

  // =========================================================================
  // STUFE 3 AUFGABEN (Bauabnahme – EC2 Berechnung & Prüfungsfalle, 3/Bezirk)
  // =========================================================================
  var TASKS_STAGE3 = {
    d1: [
      {
        id: 's3-d1-1',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Bauabnahme Fischmarkt-Kaimauer',
        prompt: 'Berechne $f_{bd}\\;[\\text{N/mm}^2]$ für einen oberen Stab in einem $h = 750\\text{ mm}$ hohen Balken aus C30/37 ($120\\text{ mm}$ unter OK, $\\varnothing\\,20\\text{ mm}$). Gib den Wert auf 2 Nachkommastellen an.',
        expected: 2.13,
        tolPct: 2.5,
        formula: '$f_{bd} = 0{,}315 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ck}^{2/3} = 0{,}315 \\cdot 0{,}7 \\cdot 1{,}0 \\cdot 30^{2/3} = 2{,}13\\text{ N/mm}^2$',
        skriptRef: 'MB II Kap. 6.7.4–6.7.5, Gl. 6.20 (S. 168) & MB I Tab. 3.5 (S. 45)',
        hint: '$120\\text{ mm}$ unter OK bei $h = 750\\text{ mm}$ liegt in den obersten $300\\text{ mm} \\Rightarrow \\eta_1 = 0{,}7$!',
        explanation: 'Weil $h > 600\\text{ mm}$ und der Stab in den obersten $300\\text{ mm}$ liegt, gilt $\\eta_1 = 0{,}7$: $f_{bd} = 0{,}7 \\cdot 3{,}04 = 2{,}13\\text{ N/mm}^2$.'
      },
      {
        id: 's3-d1-2',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Bauabnahme Speicherstadt-Fleet ($\\varnothing\\,40\\text{ mm}$)',
        prompt: 'Großer Stab $\\varnothing\\,40\\text{ mm}$ in C25/30 unter GUTEN Verbundbedingungen ($\\eta_1 = 1{,}0$): Berechne $f_{bd}\\;[\\text{N/mm}^2]$ unter Berücksichtigung von $\\eta_2$!',
        expected: 2.48,
        tolPct: 2.5,
        formula: '$\\eta_2 = \\frac{132 - 40}{100} = 0{,}92;\\quad f_{bd} = 0{,}315 \\cdot 1{,}0 \\cdot 0{,}92 \\cdot 25^{2/3} = 2{,}48\\text{ N/mm}^2$',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.39 (S. 45)',
        hint: 'Vergiss bei $\\varnothing = 40\\text{ mm} > 32\\text{ mm}$ den Faktor $\\eta_2 = \\frac{132 - \\varnothing}{100} = 0{,}92$ nicht!',
        explanation: 'Aus Tab. 3.5 beträgt $f_{bd}(\\text{C25/30},\\;\\varnothing \\le 32) = 2{,}69\\text{ N/mm}^2$. Multipliziert mit $\\eta_2 = 0{,}92$ ergibt sich $2{,}48\\text{ N/mm}^2$.'
      },
      {
        id: 's3-d1-3',
        type: 'choice',
        title: 'Bauabnahme Landungsbrücken-Kai (Rippeneinfluss)',
        prompt: 'Bei der Abnahme wird ein glatter Rundstahl statt eines gerippten B500-Stabes entdeckt. Warum darf die volle Tab.-3.5-Verbundspannung $f_{bd}$ NICHT angesetzt werden?',
        options: [
          'Glattstahl erhält unabhängig von der Bauteilhöhe immer $\\eta_1 = 0{,}7$ statt $1{,}0$',
          'Tab. 3.5 gilt nur für Rippenstahl mit bezogener Rippenfläche $f_R$ (Scherverbund)',
          'Glattstahl besitzt $f_{yk} = 1000\\text{ N/mm}^2$ und überlastet die Betondruckzone',
          'Bei glatten Rundstählen verdoppelt sich automatisch die Betondeckung $c_{\\mathrm{nom}}$'
        ],
        answerIdx: 1,
        formula: '$f_{bd} = 2{,}25 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ctd}\\text{ gilt nur für Betonrippenstahl }(f_R)$',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.38–3.39 (S. 45–46)',
        hint: 'Adhäsion und Reibung ohne Rippen übertragen nur minimale Kräfte.',
        explanation: 'Der hohe Rechenwert $f_{bd}$ ($2{,}25 \\cdot f_{ctd}$) basiert auf der mechanischen Verzahnung der Querrippen (bezogene Rippenfläche $f_R$) am Beton.'
      }
    ],
    d2: [
      {
        id: 's3-d2-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Alter Elbtunnel',
        prompt: 'Berechne den Grundwert $l_{b,\\mathrm{rqd}}\\;[\\text{mm}]$ für einen Stab $\\varnothing\\,20\\text{ mm}$ in C30/37 bei MÄSSIGEN Verbundbedingungen (Tab. 6-9 / Gl. 6.19)!',
        expected: 1021,
        tolPct: 2.0,
        formula: '$l_{b,\\mathrm{rqd}} = \\frac{\\varnothing \\cdot f_{yd}}{4 \\cdot f_{bd}} = \\frac{20 \\cdot 434{,}78}{4 \\cdot 0{,}7 \\cdot 3{,}041} = 1021\\text{ mm}$',
        skriptRef: 'MB II Tab. 6-9 & Gl. 6.19 (S. 168–169)',
        hint: 'Guter Verbund $\\varnothing\\,20$ in C30/37 ist $715\\text{ mm}$; mäßiger Verbund $= \\frac{715}{0{,}7}$.',
        explanation: 'Exakt nach Skript Tab. 6-9 (S. 169) beträgt $l_{b,\\mathrm{rqd}}$ für C30/37, $\\varnothing\\,20\\text{ mm}$ und mäßigen Verbund $1021\\text{ mm}$ (statt $715\\text{ mm}$ bei gutem Verbund).'
      },
      {
        id: 's3-d2-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme St.-Pauli-Bunker (Mindestlänge)',
        prompt: 'Ein gerader Zugstab $\\varnothing\\,16\\text{ mm}$ (C40/50, guter Verbund: $l_{b,\\mathrm{rqd}} = 472\\text{ mm}$) ist stark überdimensioniert ($\\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} = 0{,}20$, $\\alpha_1 = \\alpha_4 = 1{,}0$). Wie groß ist $l_{bd}\\;[\\text{mm}]$ unter Beachtung von $l_{b,\\min}$?',
        expected: 160,
        tolPct: 2.0,
        formula: '$0{,}20 \\cdot 472 = 94\\text{ mm} < l_{b,\\min} = \\max\\{0{,}3 \\cdot 1{,}0 \\cdot 472;\\; 10 \\cdot 16\\} = \\max\\{142;\\; 160\\} = 160\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.7.2, Gl. 6.15–6.16 (S. 165)',
        hint: 'Rechne erst $0{,}20 \\cdot 472 = 94\\text{ mm}$ und vergleiche dann mit $l_{b,\\min} = \\max\\{0{,}3 \\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$!',
        explanation: 'Auch bei sehr kleiner Ausnutzung ($20\\,\\%$) darf $l_{b,\\min}$ nicht unterschritten werden: $\\max\\{0{,}3 \\cdot 472 = 142\\text{ mm};\\; 10 \\cdot 16 = 160\\text{ mm}\\} = 160\\text{ mm}$ ist maßgebend!'
      },
      {
        id: 's3-d2-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Überseequartier-Keller (Haken + Querdruck)',
        prompt: 'Zugstab $\\varnothing\\,16\\text{ mm}$ (C25/30, guter Verbund: $l_{b,\\mathrm{rqd}} = 646\\text{ mm}$) mit Winkelhaken ($c_d = 55\\text{ mm} \\ge 3\\,\\varnothing \\Rightarrow \\alpha_1 = 0{,}7$) am direkten Auflager ($\\alpha_5 = \\frac{2}{3}$), $\\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} = 1{,}0$. Wie groß ist $l_{bd}\\;[\\text{mm}]$?',
        expected: 301,
        tolPct: 2.5,
        formula: '$l_{bd} = 0{,}7 \\cdot \\frac{2}{3} \\cdot 646 = 301\\text{ mm} \\ge l_{b,\\min} = 160\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.7.2–6.7.3 & Tab. 6-9 (S. 165–169)',
        hint: 'Multipliziere $646\\text{ mm}$ mit $\\alpha_1 = 0{,}7$ und $\\alpha_5 = \\frac{2}{3}$ und prüfe $l_{b,\\min} = 160\\text{ mm}$.',
        explanation: 'Winkelhaken ($\\alpha_1 = 0{,}7$) plus direkte Lagerung ($\\alpha_5 = \\frac{2}{3}$) halbieren die nötige Länge nahezu auf $301\\text{ mm}$ (deutlich über $l_{b,\\min} = 160\\text{ mm}$).'
      }
    ],
    d3: [
      {
        id: 's3-d3-1',
        type: 'numeric',
        unit: 'kN',
        title: 'Bauabnahme Binnenalster-Steg',
        prompt: 'Balken mit vertikalen Bügeln ($\\alpha = 90^\\circ$), $z = 450\\text{ mm}$, $\\cot\\theta = 2{,}5$, $V_{Ed} = 180\\text{ kN}$, $N_{Ed} = 0$. Berechne die am Endauflager zu verankernde Zugkraft $F_{sd}\\;[\\text{kN}]$!',
        expected: 225,
        tolPct: 2.0,
        formula: '$a_l = 0{,}5 \\cdot z \\cdot \\cot\\theta = 562{,}5\\text{ mm};\\quad F_{sd} = 180 \\cdot \\frac{562{,}5}{450} = 225\\text{ kN}$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)',
        hint: 'Setze $a_l = 0{,}5 \\cdot z \\cdot \\cot\\theta$ in $F_{sd} = V_{Ed} \\cdot \\frac{a_l}{z}$ ein – das kürzt sich elegant zu $0{,}5 \\cdot V_{Ed} \\cdot \\cot\\theta$!',
        explanation: 'Für $\\alpha = 90^\\circ$ und $N_{Ed} = 0$ vereinfacht sich $F_{sd}$ zu $0{,}5 \\cdot V_{Ed} \\cdot \\cot\\theta = 0{,}5 \\cdot 180 \\cdot 2{,}5 = 225\\text{ kN}$ ($\\ge 0{,}5 \\cdot 180 = 90\\text{ kN}$).'
      },
      {
        id: 's3-d3-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Elbbrücken-Pfeiler (Versatzmaß)',
        prompt: 'Ein Balken hat $z = 540\\text{ mm}$, vertikale Bügel ($\\cot\\alpha = 0$) und eine Druckstrebenneigung $\\cot\\theta = 1{,}8$. Berechne das Versatzmaß $a_l\\;[\\text{mm}]$!',
        expected: 486,
        tolPct: 2.0,
        formula: '$a_l = 0{,}5 \\cdot z \\cdot (\\cot\\theta - \\cot\\alpha) = 0{,}5 \\cdot 540 \\cdot 1{,}8 = 486\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8 (S. 164)',
        hint: 'Bei Bügeln senkrecht zur Bauteilachse ($\\alpha = 90^\\circ$) ist $\\cot\\alpha = 0$.',
        explanation: 'Mit $a_l = 0{,}5 \\cdot 540 \\cdot 1{,}8 = 486\\text{ mm}$ verschiebt sich die Zugkraftdeckungslinie um fast einen halben Meter zum Auflager hin.'
      },
      {
        id: 's3-d3-3',
        type: 'choice',
        title: 'Bauabnahme Köhlbrandbrücke (Zugkraft-Falle)',
        prompt: 'An einem Einfeldträger mit $V_{Ed} = 320\\text{ kN}$ wird eine steile Druckstrebe und geneigte Bügel ($\\alpha = 60^\\circ$) angesetzt, sodass $V_{Ed} \\cdot \\frac{a_l}{z} = 68\\text{ kN}$ ergibt ($N_{Ed} = 0$). Mit welcher Kraft $F_{sd}$ muss das Endauflager verankert werden?',
        options: [
          '$68\\text{ kN}$ – genau der rechnerische Wert aus dem Fachwerkmodell genügt',
          '$320\\text{ kN}$ – es muss immer die volle Auflagerkraft $V_{Ed}$ verankert werden',
          '$160\\text{ kN}$ – die Mindestkraft $0{,}5 \\cdot V_{Ed}$ nach Gl. (6.9) wird maßgebend',
          '$0\\text{ kN}$ – am gelenkigen Endauflager wirkt keine Gurtzugkraft mehr'
        ],
        answerIdx: 2,
        formula: '$F_{sd} = \\max\\left\\{V_{Ed} \\cdot \\frac{a_l}{z} + N_{Ed};\\; 0{,}5 \\cdot V_{Ed}\\right\\} = \\max\\{68;\\; 160\\} = 160\\text{ kN}$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.9 (S. 164)',
        hint: 'Schau dir die rechte Ungleichung von Gl. (6.9) / EC2 Gl. 9.3DE an!',
        explanation: 'Unabhängig von geneigten Bügeln oder steilen Druckstreben fordert EC2 Gl. 9.3DE am Endauflager stets mindestens $F_{sd} \\ge 0{,}5 \\cdot V_{Ed} = 160\\text{ kN}$.'
      }
    ],
    d4: [
      {
        id: 's3-d4-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Michel-Glockenturm (100-%-Zugstoß)',
        prompt: 'Zugstoß von $4 \\times \\varnothing\\,20\\text{ mm}$ in C30/37, guter Verbund ($l_{b,\\mathrm{rqd}} = 715\\text{ mm}$), ALLE 4 Stäbe im selben Schnitt gestoßen, enger Abstand ($a = 4\\,\\varnothing$, $c_1 = 2\\,\\varnothing$), $\\alpha_1 = \\alpha_5 = 1{,}0$, volle Ausnutzung. Berechne $l_0\\;[\\text{mm}]$!',
        expected: 1430,
        tolPct: 2.0,
        formula: '$\\varnothing \\ge 16\\text{ mm},\\; \\text{Stoßanteil } 100\\,\\% > 33\\,\\% \\Rightarrow \\alpha_6 = 2{,}0;\\quad l_0 = 2{,}0 \\cdot 715 = 1430\\text{ mm}$',
        skriptRef: 'MB II Tab. 6-10 & Tabelle C30/37 (S. 170, 173)',
        hint: 'Schau in Tab. 6-10 für $\\varnothing \\ge 16\\text{ mm}$, Stoßanteil $> 33\\,\\%$ (ohne Reduktions-Abstände)!',
        explanation: 'Nach Tab. 6-10 beträgt $\\alpha_6 = 2{,}0 \\Rightarrow l_0 = 2{,}0 \\cdot 715 = 1430\\text{ mm}$ ($= 143\\text{ cm}$ in der Stoßtabelle auf S. 173).'
      },
      {
        id: 's3-d4-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Telemichel (Abstands-Reduktion $\\alpha_6$)',
        prompt: 'Selber Zugstoß $\\varnothing\\,20\\text{ mm}$, C30/37, guter Verbund ($l_{b,\\mathrm{rqd}} = 715\\text{ mm}$), $> 33\\,\\%$ gestoßen – diesmal jedoch mit großem Abstand $a = 9\\,\\varnothing \\ge 8\\,\\varnothing$ UND Randabstand $c_1 = 5\\,\\varnothing \\ge 4\\,\\varnothing$! Berechne das reduzierte $l_0\\;[\\text{mm}]$!',
        expected: 1001,
        tolPct: 2.0,
        formula: '$a \\ge 8\\,\\varnothing \\land c_1 \\ge 4\\,\\varnothing \\Rightarrow \\text{Fußnote b) } \\alpha_6 = 1{,}4 \\Rightarrow l_0 = 1{,}4 \\cdot 715 = 1001\\text{ mm}$',
        skriptRef: 'MB II Tab. 6-10 Fußnote b) & Tabelle S. 173',
        hint: 'Prüfe die Fußnote unter Tab. 6-10 auf S. 170: „b) $\\alpha_6 = 1{,}4$“ statt $2{,}0$!',
        explanation: 'Sind beide Abstandsbedingungen ($a \\ge 8\\,\\varnothing$ und $c_1 \\ge 4\\,\\varnothing$) erfüllt, darf $\\alpha_6$ von $2{,}0$ auf $1{,}4$ reduziert werden $\\Rightarrow l_0 = 1001\\text{ mm}$ ($100\\text{ cm}$ in Tab. S. 173).'
      },
      {
        id: 's3-d4-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Tanzende Türme ($l_{0,\\min}$)',
        prompt: 'Zugstoß $\\varnothing\\,12\\text{ mm}$ in C45/55, guter Verbund ($l_{b,\\mathrm{rqd}} = 327\\text{ mm}$), Stoßanteil $\\le 33\\,\\%$, enger Abstand ($\\alpha_6 = 1{,}2$), jedoch $\\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} = 0{,}40$ ($\\alpha_1 = \\alpha_5 = 1{,}0$). Wie groß ist $l_0\\;[\\text{mm}]$ unter Beachtung von $l_{0,\\min}$?',
        expected: 200,
        tolPct: 2.0,
        formula: '$157\\text{ mm} < l_{0,\\min} = \\max\\{0{,}3 \\cdot 1{,}2 \\cdot 327 = 118;\\; 15 \\cdot 12 = 180;\\; 200\\} = 200\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.8, Gl. 6.21–6.22 (S. 170)',
        hint: 'Vergleiche den abgeminderten Wert mit allen drei Termen von $l_{0,\\min}$ in Gl. (6.22)!',
        explanation: 'Rechnerisch ergäben sich nur $157\\text{ mm}$ und $15\\,\\varnothing = 180\\text{ mm}$ – das absolute Mindestmaß von $200\\text{ mm}$ nach Gl. (6.22) wird maßgebend!'
      }
    ],
    d5: [
      {
        id: 's3-d5-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme HafenCity-Dock (2-Ebenen-Mattenstoß)',
        prompt: 'Zwei-Ebenen-Stoß einer Betonstahlmatte $\\varnothing\\,10\\text{ mm}$ in C30/37, guter Verbund ($l_{b,\\mathrm{rqd}} = 357\\text{ mm}$), mit $a_{s,\\mathrm{vorh}} = 8{,}0\\text{ cm}^2/\\text{m}$ ($s_q = 150\\text{ mm}$). Berechne $l_0\\;[\\text{mm}]$ nach Gl. (6.24)!',
        expected: 500,
        tolPct: 2.5,
        formula: '$\\alpha_7 = 0{,}4 + \\frac{8{,}0}{8} = 1{,}4;\\quad l_0 = 1{,}4 \\cdot 357 = 500\\text{ mm} \\ge l_{0,\\min}$',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 (S. 182)',
        hint: 'Berechne zuerst $\\alpha_7 = 0{,}4 + \\frac{a_{s,\\mathrm{vorh}}}{8}$ (mit $a_{s,\\mathrm{vorh}}$ in $\\text{cm}^2/\\text{m}$) und multipliziere mit $357\\text{ mm}$.',
        explanation: 'Mit $\\alpha_7 = 0{,}4 + 1{,}0 = 1{,}4$ ergibt sich $l_0 = 1{,}4 \\cdot 357 = 500\\text{ mm}$ ($\\ge l_{0,\\min} = \\max\\{0{,}3 \\cdot 500;\\; 200;\\; 150\\} = 200\\text{ mm}$).'
      },
      {
        id: 's3-d5-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Elbphilharmonie-Speicher (Stabbündel)',
        prompt: 'Ein Stabbündel besteht aus $n_b = 4$ Stäben $\\varnothing\\,25\\text{ mm}$ (lotrechte Druckstütze). Berechne den Vergleichsdurchmesser $\\varnothing_n\\;[\\text{mm}]$ und prüfe die Zulässigkeit ($\\varnothing_n \\le 55\\text{ mm}$)!',
        expected: 50,
        tolPct: 2.0,
        formula: '$\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b} = 25 \\cdot \\sqrt{4} = 50{,}0\\text{ mm}\\; (\\le 55\\text{ mm } \\&\\; n_b \\le 4\\text{ bei Druck})$',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)',
        hint: 'Bei lotrechten Stäben unter Druck darf $n_b$ bis zu $4$ betragen; Formel: $\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b}$.',
        explanation: '$\\varnothing_n = 25 \\cdot \\sqrt{4} = 50\\text{ mm}$ ($\\le 55\\text{ mm}$, $\\varnothing \\le 28\\text{ mm}$, $n_b \\le 4$ für lotrechte Druckstäbe). Die Betondeckung muss $c_{\\mathrm{nom}} > 50\\text{ mm}$ sein.'
      },
      {
        id: 's3-d5-3',
        type: 'choice',
        title: 'Bauabnahme Elbtower (Bündel-Falle)',
        prompt: 'Am Elbtower plant ein Kollege ein Zug-Stabbündel aus $n_b = 4 \\times \\varnothing\\,25\\text{ mm}$ im waagerechten Unterzug ($\\varnothing_n = 50\\text{ mm} \\le 55\\text{ mm}$). Besteht das Detail die Bauabnahme?',
        options: [
          'JA – solange $\\varnothing_n \\le 55\\text{ mm}$ und Einzelstab $\\varnothing \\le 28\\text{ mm}$ eingehalten sind',
          'JA – sofern alle vier Stäbe gemeinsam mit einem Endhaken gebogen werden',
          'NEIN – in waagerechten Zugunterzügen darf generell nur $n_b = 1$ liegen',
          'NEIN – außer bei Druckstützen/Stößen sind höchstens $n_b \\le 3$ Stäbe zulässig'
        ],
        answerIdx: 3,
        formula: '$n_b \\le 4\\text{ nur für lotrechte Druckstäbe und Übergreifungsstöße; sonst } n_b \\le 3!$',
        skriptRef: 'MB II Kap. 6.9.2 (S. 183)',
        hint: 'Lies die Bedingung für $n_b$ direkt unter Gl. (6.26) auf Skript S. 183 genau!',
        explanation: '4 Stäbe im Bündel sind ausschließlich für lotrechte Druckstäbe oder Stäbe in einem Übergreifungsstoß zulässig – im waagerechten Zugunterzug gilt $n_b \\le 3$!'
      }
    ]
  };

  // =========================================================================
  // SCHWIERIGKEITSGRADE & VERTIEFUNG-POOL (55 AUFGABEN: LERNKARTE & KLAUSUR)
  // =========================================================================
  var DIFFICULTIES = {
    basis: {
      id: 'basis',
      label: 'Basis (Einstieg)',
      shortLabel: 'Basis',
      badgeClass: 'pill-teal',
      desc: 'Bewährte EC2-Grundlagen (Stufe 1–3 & Checks) – ideal zum Einstieg.',
      timers: { mc: 45, challenge: 75, stage3: 75 }
    },
    vertiefung: {
      id: 'vertiefung',
      label: 'Vertiefung (Klausur & Lernkarte)',
      shortLabel: 'Vertiefung',
      badgeClass: 'pill-amber',
      desc: 'Anspruchsvolle Mehrstufen-, Rückwärts- & Kraftfluss-Aufgaben auf Massivbau-II-Lernkarten-Niveau.',
      timers: { mc: 60, challenge: 120, stage3: 120 }
    }
  };

  var EC2_EVENTS_HARD = [
    {
      id: 'hev-1',
      district: 'd1',
      title: 'Versuchsprognose vs. Normbemessung (Lernkarte)',
      prompt: 'Für den Versuchsbalken ($1\\,\\varnothing\\,16$, C30/37, $l_0 = 800\\text{ mm}$) ergibt die Nachrechnung mit Mittelwerten ($f_{bm} = 2{,}25\\,f_{ctm}$ ohne $\\gamma_C$) rechnerisch $l_{0,m} \\approx 429\\text{ mm}$. Warum ist das trotzdem KEINE zulässige Bemessung?',
      options: [
        'Weil Mittelwerte ausschließlich für geschweißte Matten gelten und Stäbe stets mit $f_{ck} = 10\\text{ N/mm}^2$ bemessen werden',
        'Weil $\\gamma_C$, $5\\,\\%$-Fraktile und die Spaltgefahr ($s = 300 > 150\\text{ mm}$) unberücksichtigt bleiben',
        'Weil im Laborversuch die Stahlstreckgrenze pauschal auf $f_{yk} = 250\\text{ N/mm}^2$ halbiert werden muss',
        'Weil bei konstantem Biegemoment im mittleren Feldbereich überhaupt keine Verbundspannungen wirken'
      ],
      answerIdx: 1,
      formula: '$f_{bm} = 2{,}25\\,f_{ctm} \\neq f_{bd} = 2{,}25\\,f_{ctk;0{,}05}/\\gamma_C\\quad (\\text{Spaltgefahr bei } s > 150\\text{ mm})$',
      skriptRef: 'Lernkarte MB II (S. 3) & MB I Tab. 3.5 (S. 45)',
      hint: 'Vergleiche das Bemessungskonzept (Fraktile + Teilsicherheitsbeiwert $\\gamma_C$) mit Mittelwerten und prüfe den Bügelabstand.',
      explanation: 'Mittelwerte bilden weder die Streuung der Betonzugfestigkeit ($5\\,\\%$-Fraktile) noch $\\gamma_C = 1{,}5$ ab. Zudem begünstigt der große Bügelabstand ($300 > 150\\text{ mm}$) ein schlagartiges Spaltversagen.'
    },
    {
      id: 'hev-2',
      district: 'd1',
      title: 'Verankerung & Stoß im mäßigen Verbund optimieren',
      prompt: 'In einer $400\\text{ mm}$ dicken Decke liegt die obere Stützbewehrung zwangsläufig im mäßigen Verbund ($\\eta_1 = 0{,}7$, $+43\\,\\%$ Länge). Welche Maßnahme verkürzt $l_{bd}$ bzw. $l_0$ normgerecht?',
      options: [
        'Kleinere Stabdurchmesser bei gleichem $A_s$ wählen oder Stoß in gering beanspruchte Zone legen',
        'Obere Zugbewehrung im Stützbereich einfach in die untere Lage mit gutem Verbund verlegen',
        'Stabdurchmesser von $\\varnothing\\,12$ auf $\\varnothing\\,25$ erhöhen, um eine größere Einzelstab-Mantelfläche zu nutzen',
        'Betondeckung am oberen Rand auf $10\\text{ mm}$ verringern, damit der Stab näher am Kernbeton liegt'
      ],
      answerIdx: 0,
      formula: '$l_{bd},\\,l_0 \\propto \\varnothing \\cdot \\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} \\quad (\\text{zusätzlich: Stoßversatz } \\le 33\\,\\%\\text{, } \\alpha_1 = 0{,}7\\text{ oder Muffe})$',
      skriptRef: 'MB II Kap. 6.7.3–6.7.5 & 6.8.2 (S. 165–168, 179)',
      hint: 'Die obere Lage wird durch das negative Stützmoment erzwungen – prüfe stattdessen die Faktoren $\\varnothing$, $A_{s,\\mathrm{erf}}/A_{s,\\mathrm{vorh}}$, $\\alpha_1$ und $\\alpha_6$.',
      explanation: 'Die obere Stützbewehrung kann nicht in die untere Druckzone verlegt werden. Stattdessen verkürzen kleinere Stabdurchmesser ($l_{b,\\mathrm{rqd}} \\propto \\varnothing$), eine geringere Ausnutzung $A_{s,\\mathrm{erf}}/A_{s,\\mathrm{vorh}}$ (Lage nahe Momentennullpunkt), Stoßversatz ($\\le 33\\,\\%$), Winkelhaken ($c_d \\ge 3\\,\\varnothing$) oder Muffen die Länge wirksam.'
    },
    {
      id: 'hev-3',
      district: 'd2',
      title: 'Haken-Abminderungsfalle bei kleiner Randdeckung',
      prompt: 'Ein Zugstab $\\varnothing\\,20\\text{ mm}$ endet mit einem $90^\\circ$-Winkelhaken; die seitliche Betondeckung beträgt $c_1 = 40\\text{ mm}$ und der halbe Stababstand $a/2 = 75\\text{ mm}$. Welcher Formbeiwert $\\alpha_1$ gilt?',
      options: [
        '$\\alpha_1 = 0{,}5$, weil jeder Winkelhaken das Betoneck konstruktiv umschließt und sichert',
        '$\\alpha_1 = 0{,}7$, sobald die Betondeckung am Bauteilrand mindestens $2\\,\\varnothing$ beträgt',
        '$\\alpha_1 = 0{,}85$, gemittelt zwischen geradem Stabende und der vollen Hakenabminderung',
        '$\\alpha_1 = 1{,}0$, weil $c_d = 40\\text{ mm} < 3\\,\\varnothing = 60\\text{ mm}$ nicht genügt'
      ],
      answerIdx: 3,
      formula: '$c_d = \\min\\{a/2;\\; c_1\\} = 40\\text{ mm} < 3\\,\\varnothing = 60\\text{ mm} \\Rightarrow \\alpha_1 = 1{,}0$',
      skriptRef: 'MB II Kap. 6.7.3 & Abb. 6-20 (S. 166, 170)',
      hint: 'Prüfe zuerst das maßgebende $c_d$ rechtwinklig zur Biegeebene und vergleiche mit $3\\,\\varnothing$.',
      explanation: 'Rechtwinklig zur Biegeebene ist $c_d = \\min\\{a/2;\\; c_1\\} = 40\\text{ mm} < 3\\,\\varnothing = 60\\text{ mm}$. Ohne ausreichende Deckung droht Abplatzen → Abminderung auf $0{,}7$ entfällt ($\\alpha_1 = 1{,}0$).'
    },
    {
      id: 'hev-4',
      district: 'd2',
      title: 'Maßgebendes Betondeckungsmaß $c_d$ (Abb. 6-20)',
      prompt: 'Für einen geraden Zugstab (untere Lage) liegen vor: Betondeckung nach unten $c = 35\\text{ mm}$, seitlich $c_1 = 45\\text{ mm}$ und lichter Stababstand $a = 50\\text{ mm}$. Wie groß ist $c_d$ nach EC2 Abb. 6-20?',
      options: [
        '$c_d = 45\\text{ mm}$ aus dem Randabstand zur seitlichen Schalung',
        '$c_d = 35\\text{ mm}$ aus der maßgebenden unteren Betondeckung',
        '$c_d = 25\\text{ mm}$ wegen des halben lichten Stababstandes $a/2$',
        '$c_d = 50\\text{ mm}$ aus dem vollen lichten Abstand zwischen Stäben'
      ],
      answerIdx: 2,
      formula: '$c_d = \\min\\left\\{\\frac{a}{2};\\; c_1;\\; c\\right\\} = \\min\\{25;\\; 45;\\; 35\\} = 25\\text{ mm}$',
      skriptRef: 'MB II Abb. 6-20 (S. 170)',
      hint: 'Bei geraden Stäben gehen alle drei möglichen Spalt-Ebenen ($a/2$, $c_1$, $c$) in das Minimum ein.',
      explanation: 'Nach Abb. 6-20 gilt für gerade Stäbe $c_d = \\min\\{a/2;\\; c_1;\\; c\\}$. Da $a/2 = 25\\text{ mm}$ am kleinsten ist, bestimmt der horizontale Spaltriss zwischen den Stäben $c_d$.'
    },
    {
      id: 'hev-5',
      district: 'd3',
      title: 'Verankerungsbeginn: Direktes vs. indirektes Auflager',
      prompt: 'Worin unterscheiden sich direktes und indirektes Endauflager bei der rechnerischen Verankerungslänge $l_{bd}$ nach EC2?',
      options: [
        'Am indirekten Auflager entfällt die rechnerische $25\\,\\%$-Mindestfeldbewehrung im Endbereich komplett',
        'Direkt: ab Vorderkante mit $\\alpha_5 = \\frac{2}{3}$; Indirekt: ab Achse mit $\\alpha_5 = 1{,}0$',
        'Am direkten Auflager muss $l_{bd}$ grundsätzlich erst hinter dem hinteren Auflagerrand beginnen',
        'Indirekte Auflager erlauben im Anschlussknoten das Abbiegen von Druckstäben nach oben hin'
      ],
      answerIdx: 1,
      formula: '$\\text{Direkt: } \\alpha_5 = \\frac{2}{3}\\text{ ab Vorderkante; Indirekt: } \\alpha_5 = 1{,}0\\text{ ab Achse}$',
      skriptRef: 'MB II Kap. 6.7.3 & 6.7.5 (S. 166, 169)',
      hint: 'Achte auf die Querdruck-Wirkung der Lagerpressung im Vergleich zu einem quer verlaufenden Unterzug.',
      explanation: 'Direkter Querdruck von unten stützt die Verankerung ab Vorderkante ($\\alpha_5 = 2/3$); beim indirekten Auflager fehlt dieser günstige Querdruck und die Einleitung beginnt erst ab Bauteilachse.'
    },
    {
      id: 'hev-6',
      district: 'd4',
      title: 'Querbewehrung im Versuchsbalken ($\\varnothing\\,12/300$)',
      prompt: 'Im Versuchsbalken der Lernkarte ($1\\,\\varnothing\\,16$ gestoßen, $l_0 = 800\\text{ mm}$) liegen Bügel $\\varnothing\\,12/300\\text{ mm}$. Welche Aussage zur Querbewehrung im Stoß trifft nach Norm zu?',
      options: [
        'Bügelquerschnitt reicht aus, doch $s = 300\\text{ mm}$ überschreitet das Maß $150\\text{ mm}$',
        'Im Bereich konstanten Moments ($V = 0$) braucht ein Stoß keinerlei Bügel',
        'Bei nur einem gestoßenen $\\varnothing\\,16$ bleiben Bügelabstände bis $s \\le 400\\text{ mm}$ normgerecht',
        'Die $2\\,\\varnothing\\,8$ oberen Montagestäbe zählen voll als Stoß-Querbewehrung'
      ],
      answerIdx: 0,
      formula: '$\\varnothing \\ge 16\\text{ mm } \\&\\; \\text{Anteil} \\ge 25\\,\\% \\Rightarrow \\Sigma A_{st} \\ge A_s,\\; \\text{äußere Drittel},\\; s \\le 150\\text{ mm}$',
      skriptRef: 'Lernkarte MB II (S. 3) & MB II Kap. 6.8.1 (S. 171)',
      hint: 'Prüfe die drei Bedingungen für Stoß-Querbewehrung bei $\\varnothing \\ge 16\\text{ mm}$: Fläche, Lage in Dritteln und Stababstand $s$.',
      explanation: 'Ein zweischnittiger Bügel $\\varnothing\\,12$ liefert $226\\text{ mm}^2 > A_s(\\varnothing\\,16) = 201\\text{ mm}^2$, scheitert aber am Konstruktionsdetail: Bei $\\varnothing \\ge 16\\text{ mm}$ verlangt EC2 Querbewehrung in den äußeren Stoßdritteln mit $s \\le 150\\text{ mm}$.'
    },
    {
      id: 'hev-7',
      district: 'd4',
      title: 'Beiwert $\\alpha_6$ für Platte $\\varnothing\\,8/150$ (100 % gestoßen)',
      prompt: 'In einer Deckenplatte ($c_1 = 40\\text{ mm}$) werden Stäbe $\\varnothing\\,8\\text{ mm}$ im Abstand $150\\text{ mm}$ zu $100\\,\\%$ im selben Schnitt gestoßen. Welcher Beiwert $\\alpha_6$ gilt nach Tab. 6-10?',
      options: [
        '$\\alpha_6 = 1{,}4$, weil mehr als $33\\,\\%$ der Zugstäbe im selben Schnitt gestoßen werden',
        '$\\alpha_6 = 2{,}0$, weil bei $100\\,\\%$-Stößen in Platten grundsätzlich der Maximalwert greift',
        '$\\alpha_6 = 1{,}0$, da $\\varnothing < 16\\text{ mm}$, $a \\ge 8\\,\\varnothing$ und $c_1 \\ge 4\\,\\varnothing$ gelten',
        '$\\alpha_6 = 1{,}2$, weil dünne Plattenstäbe pauschal als versetzte Stöße behandelt werden dürfen'
      ],
      answerIdx: 2,
      formula: '$a = 150 - 2\\cdot 8 = 134\\text{ mm} \\ge 8\\,\\varnothing = 64\\text{ mm};\\; c_1 = 40 \\ge 32\\text{ mm} \\Rightarrow \\text{Fußnote a) } \\alpha_6 = 1{,}0$',
      skriptRef: 'Lernkarte MB II (S. 3) & MB II Tab. 6-10 (S. 170)',
      hint: 'Rechne den lichten Abstand $a$ zwischen zwei Stößen sowie $8\\,\\varnothing$ und $4\\,\\varnothing$ aus und lies die Fußnote a) zu Tab. 6-10.',
      explanation: 'Trotz $100\\,\\%$-Stoßanteil liegt ein lichter Stoßabstand von $a = 134\\text{ mm} \\ge 8\\,\\varnothing$ ($64\\text{ mm}$) und $c_1 \\ge 4\\,\\varnothing$ ($32\\text{ mm}$) vor. Damit greift Fußnote a) in Tab. 6-10: $\\alpha_6 = 1{,}0$.'
    },
    {
      id: 'hev-8',
      district: 'd4',
      title: 'Physikalischer Grund für $\\alpha_6 = 2{,}0$ vs. $1{,}0$',
      prompt: 'Warum springt $\\alpha_6$ bei $\\varnothing \\ge 16\\text{ mm}$ und $> 33\\,\\%$ Zugstoßanteil auf $2{,}0$, während ein reiner Druckstoß immer bei $\\alpha_6 = 1{,}0$ bleibt?',
      options: [
        'Weil Zugstäbe im Betonstahlwerk grundsätzlich eine geringere Streckgrenze besitzen',
        'Weil bei Druckstößen in Stützen automatisch Schraubmuffen vorausgesetzt werden dürfen',
        'Weil die Verbundfestigkeit $f_{bd}$ bei Druckbelastung pauschal dreimal höher angesetzt wird',
        'Weil Zugstöße Spaltzug im gerissenen Beton bündeln; Druck wirkt über Stirndruck'
      ],
      answerIdx: 3,
      formula: '$\\text{Zugstoß: } \\Sigma\\text{Spaltzug im Rissbereich } (\\alpha_6 \\le 2{,}0) \\;|\\; \\text{Druckstoß: Spitzendruck } (\\alpha_6 = 1{,}0)$',
      skriptRef: 'Lernkarte MB II (S. 3) & MB II Tab. 6-10 (S. 170)',
      hint: 'Vergleiche den Risszustand des umgebenden Betons und die Kraftübertragung an der Stabstirnfläche.',
      explanation: 'Im Zugstoß überlagern sich die Spaltzugkeile dicht benachbarter Stöße im bereits biegegerissenen Beton. Unter Druck fehlen Biegezugrisse und die Stabstirn überträgt direkt Druck in den Beton.'
    },
    {
      id: 'hev-9',
      district: 'd4',
      title: 'Rolle der $2\\,\\varnothing\\,8$ im Versuchsbalken',
      prompt: 'Im Versuchsbalken der Lernkarte liegen unten $2\\,\\varnothing\\,8$ durchlaufend und in der Mitte $1\\,\\varnothing\\,16$ gestoßen. Wie sind die $2\\,\\varnothing\\,8$ zu bewerten?',
      options: [
        'Sie sind die alleinige statische Hauptzugbewehrung und machen den $\\varnothing\\,16$ überflüssig',
        'Konstruktive Montagestäbe für den Korb, erhöhen aber $A_s$ rechnerisch um rund $50\\,\\%$',
        'Sie dienen als reine Druckbewehrung zur Vermeidung von Knicken in der Zugzone',
        'Sie ersetzen die geforderte Stoß-Querbewehrung der Bügel in den äußeren Dritteln'
      ],
      answerIdx: 1,
      formula: '$A_{s,\\varnothing 16} = 201\\text{ mm}^2,\\quad A_{s,2\\varnothing 8} = 101\\text{ mm}^2 \\;(\\approx +50\\,\\%\\text{ Zugquerschnitt!})$',
      skriptRef: 'Lernkarte MB II (S. 1–2) & MB II Kap. 6.8 (S. 170)',
      hint: 'Vergleiche die Querschnittsflächen $A_s$ von $2\\,\\varnothing\\,8$ und $1\\,\\varnothing\\,16$ sowie ihre Aufgabe für die Bügelecken.',
      explanation: 'Die $2\\,\\varnothing\\,8$ fixieren konstruktiv die Bügelecken als Montagestäbe. Im Versuch tragen sie jedoch rund $101\\text{ mm}^2$ ($\\approx 50\\,\\%$ von $\\varnothing\\,16$) mit und entlasten den gestoßenen Stab ungewollt.'
    },
    {
      id: 'hev-10',
      district: 'd5',
      title: 'Schweißen vs. Warmbiegen an Baustellen-Stählen',
      prompt: 'Ein Eisenflechter möchte einen gebogenen B500B-Stab ($\\varnothing\\,25$) auf der Baustelle mit dem Brenner über $500\\,^\\circ\\text{C}$ erwärmen und nachrichten. Was folgt nach EC2?',
      options: [
        'Zulässig bis $800\\,^\\circ\\text{C}$, sofern mit Wasser abgekühlt wird',
        'Zulässig, allerdings verdoppelt sich die nötige Verankerungslänge $l_{bd}$',
        'Unzulässig, weil Erwärmung entfestigt ($f_{yk}$ sinkt auf bis zu $250\\text{ N/mm}^2$ ab)',
        'Erlaubt bei geringen Stahlausnutzungen $A_{s,\\mathrm{erf}} / A_{s,\\mathrm{vorh}} \\le 0{,}50$ am Endauflager'
      ],
      answerIdx: 2,
      formula: '$\\text{Erwärmung } \\ge 500\\,^\\circ\\text{C} \\Rightarrow \\text{Verlust der Kaltverfestigung } (f_{yk} \\to 250\\text{ N/mm}^2)$',
      skriptRef: 'MB II Kap. 6.5 (S. 161)',
      hint: 'Denke an die Herstellung kaltverformter bzw. wärmebehandelter B500B-Stähle und die Temperaturgrenze im Skript.',
      explanation: 'Bei Erwärmung ab $500\\,^\\circ\\text{C}$ verliert B500B seine Gefügestruktur bzw. Verfestigung – die Streckgrenze kann auf $\\approx 250\\text{ N/mm}^2$ abfallen, weshalb Warmbiegen unzulässig ist.'
    }
  ];

  // =========================================================================
  // STUFE 1 VERTIEFUNG (Kraftfluss, Herleitung & Norm-Reflexion, 15 Aufgaben)
  // =========================================================================
  var TASKS_STAGE1_HARD = {
    d1: [
      {
        id: 'h1-d1-1',
        title: 'Gleichgewicht & Wahl „viele dünne“ vs. „wenige dicke“ Stäbe',
        prompt: 'Aus dem Gleichgewicht am verankerten Stab folgt $l_{b,\\mathrm{rqd}} = \\frac{\\varnothing}{4} \\cdot \\frac{\\sigma_{sd}}{f_{bd}}$. Was folgt daraus bei gleicher Stahlfläche $A_s$ für die Bewehrungswahl?',
        options: [
          'Wenige dicke Stäbe verankern deutlich kürzer als viele dünne Stäbe gleicher Stahlfläche',
          'Die Verankerungslänge hängt ausschließlich von $f_{bd}$ ab und ist vom Stabdurchmesser unabhängig',
          'Viele dünne Stäbe verankern kürzer (größeres Verhältnis $u/A_s = 4/\\varnothing$)',
          'Dicke Stäbe ab $\\varnothing\\,25\\text{ mm}$ übertragen die gesamte Zugkraft über Stirndruck statt Verbund'
        ],
        answerIdx: 2,
        formula: '$\\pi\\varnothing \\cdot l_{b,\\mathrm{rqd}} \\cdot f_{bd} = \\frac{\\pi\\varnothing^2}{4}\\sigma_{sd} \\Rightarrow l_{b,\\mathrm{rqd}} = \\frac{\\varnothing}{4}\\frac{\\sigma_{sd}}{f_{bd}}$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Gl. 6.14 (S. 165)',
        hint: 'Setze die Stabzugkraft $A_s \\cdot \\sigma_{sd}$ mit der Mantelfläche $u \\cdot l_{b,\\mathrm{rqd}} \\cdot f_{bd}$ gleich und löse nach $l_{b,\\mathrm{rqd}}$ auf.',
        explanation: 'Dünnere Stäbe besitzen pro Querschnittsfläche deutlich mehr Verbundmantel ($4/\\varnothing$) und bauen ihre Zugkraft entsprechend auf kürzerer Länge ab – bei sehr vielen dünnen Stäben sinkt jedoch der lichte Abstand.'
      },
      {
        id: 'h1-d1-2',
        title: 'Fertigteil-Wand liegend betoniert (Einbau vs. Betonierlage)',
        prompt: 'Eine $450\\text{ mm}$ dicke Stahlbetonwand wird im Fertigteilwerk LIEGEND betoniert und später stehend eingebaut. Welcher Verbund gilt für die Bewehrungslage $400\\text{ mm}$ über dem Schalungsboden?',
        options: [
          'Mäßiger Verbund ($\\eta_1 = 0{,}7$) infolge Wasserblutens beim liegenden Betonieren',
          'Guter Verbund ($\\eta_1 = 1{,}0$), weil die Wand im fertigen Bauwerk vertikal aufgestellt wird',
          'Guter Verbund ($\\eta_1 = 1{,}0$), da Fertigteilwände grundsätzlich unabhängig von der Lage mit $\\eta_1 = 1{,}0$ rechnen',
          'Mäßiger Verbund gilt nach Abb. 6-16 erst ab einer Gesamthöhe über $600\\text{ mm}$ im Endzustand'
        ],
        answerIdx: 0,
        formula: '$\\text{Lage BEIM BETONIEREN entscheidet: } 300 < h = 450 \\le 600\\text{ mm},\\; y = 400 > 300\\text{ mm} \\Rightarrow \\eta_1 = 0{,}7$',
        skriptRef: 'Lernkarte MB II (S. 2) & MB II Abb. 6-16 (S. 168)',
        hint: 'Überlege, in welchem Prozess (Herstellung oder Endzustand) sich Setzungslunker unter den Rippen bilden.',
        explanation: 'Maßgebend ist immer die Lage beim Betonieren (nicht im fertigen Bauwerk): Unter horizontal liegenden Stäben im oberen Bereich der $450\\text{ mm}$-Schicht sammelt sich Setzungs-/Blutwasser → $\\eta_1 = 0{,}7$.'
      },
      {
        id: 'h1-d1-3',
        title: 'Realistischer Verlauf von $\\sigma_s(x)$ und $\\tau_b(x)$',
        prompt: 'Wie verlaufen Stahlspannung $\\sigma_s(x)$ und Verbundspannung $\\tau_b(x)$ entlang eines gezogenen Verankerungsstabes im ungerissenen Übergang qualitativ?',
        options: [
          '$\\tau_b$ ist direkt am freien Stabende maximal und am Einleitungsbeginn null',
          '$\\sigma_s$ steigt über die gesamte Verankerungslänge bis zum freien Ende linear an',
          'Sowohl $\\sigma_s$ als auch $\\tau_b$ bleiben über die volle Länge $l_{bd}$ konstant groß',
          '$\\tau_b$ erreicht am Einleitungsbeginn ihr Maximum; EC2 mittelt auf $f_{bd}$'
        ],
        answerIdx: 3,
        formula: '$\\frac{\\mathrm{d}\\sigma_s}{\\mathrm{d}x} = \\frac{4}{\\varnothing}\\,\\tau_b(x) \\;\\longrightarrow\\; \\text{EC2-Idealisation: } \\tau_b \\equiv f_{bd} = \\text{const.}$',
        skriptRef: 'Lernkarte MB II (S. 2) & MB I Kap. 3.3.2 (S. 45–46)',
        hint: 'Am Beginn der Verankerung ist der Schlupf zwischen Stahl und Beton am größten; die Ableitung von $\\sigma_s(x)$ liefert $\\tau_b(x)$.',
        explanation: 'Wegen des größten Schlupfes am Anfang der Verankerungsstrecke entsteht dort die höchste Verbundspannung $\\tau_b$, bevor sich beide abbauen. EC2 idealisiert dies plastisch auf konstantes $f_{bd}$.'
      }
    ],
    d2: [
      {
        id: 'h1-d2-1',
        title: 'Basis-EC2 ($\\alpha_2, \\alpha_3$) vs. NA(DE)',
        prompt: 'Im Basis-EC2 mindern $\\alpha_2$ (Betondeckung) und $\\alpha_3$ (nicht angeschweißte Querbewehrung) $l_{bd}$ ab, während der deutsche NA(DE) beide zu $1{,}0$ setzt. Was ist der Hauptgrund?',
        options: [
          'In Deutschland treten wegen enger Bügel keine Spaltzugkräfte im Beton auf',
          'Streuungen der tatsächlichen Betondeckung auf der Baustelle und einfachere Tabellen',
          'Weil der deutsche NA(DE) für $f_{yd}$ immer den doppelten Sicherheitsbeiwert ansetzt',
          'Weil $\\alpha_2$ und $\\alpha_3$ in anderen Ländern ausschließlich für Spannbeton gelten'
        ],
        answerIdx: 1,
        formula: '$\\text{NA(DE): } \\alpha_2 = 1{,}0,\\; \\alpha_3 = 1{,}0 \\;|\\; \\text{Basis-EC2: } \\alpha_2,\\alpha_3 \\in [0{,}7; 1{,}0]$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Kap. 6.7.3 (S. 166)',
        hint: 'Denke an Ausführungsgenauigkeiten (Abstandhalter) und die Übersichtlichkeit von Bemessungstafeln (Tab. 6-9).',
        explanation: 'Ausführungstoleranzen der Betondeckung können eine berechnete Abminderung schnell aufzehren; zudem erspart $\\alpha_2 = \\alpha_3 = 1{,}0$ Fallunterscheidungen in Bemessungstafeln.'
      },
      {
        id: 'h1-d2-2',
        title: 'Geometrie-Ableitung am Versuchsbalken (Lernkarte)',
        prompt: 'Der Versuchsbalken ($b = 200\\text{ mm}$, $h = 300\\text{ mm}$) hat $c_{\\mathrm{nom}} = 20\\text{ mm}$ auf den Bügel $\\varnothing\\,12$ (Bügelaußenmaß $160\\times 260\\text{ mm}$) und unten mittig $1\\,\\varnothing\\,16$. Wie groß sind untere Deckung $c_{\\mathrm{unten}}$ und Nutzhöhe $d$?',
        options: [
          '$c_{\\mathrm{unten}} = 32\\text{ mm}$ bis Unterkante $\\varnothing\\,16$ und $d = 260\\text{ mm}$',
          '$c_{\\mathrm{unten}} = 20\\text{ mm}$ bis Unterkante $\\varnothing\\,16$ und $d = 272\\text{ mm}$',
          '$c_{\\mathrm{unten}} = 40\\text{ mm}$ bis Unterkante $\\varnothing\\,16$ und $d = 252\\text{ mm}$',
          '$c_{\\mathrm{unten}} = 32\\text{ mm}$ bis Unterkante $\\varnothing\\,16$ und $d = 280\\text{ mm}$'
        ],
        answerIdx: 0,
        formula: '$c_{\\mathrm{unten}} = c_{\\mathrm{nom}} + \\varnothing_{\\text{Bü}} = 20 + 12 = 32\\text{ mm};\\quad d = 300 - 32 - \\frac{16}{2} = 260\\text{ mm}$',
        skriptRef: 'Lernkarte MB II (S. 1–2) & MB II Kap. 6.7 (S. 165)',
        hint: 'Addiere zur Bügeldeckung den Bügeldurchmesser und ziehe zusätzlich den halben Längsstab $\\varnothing\\,16/2$ von $h$ ab.',
        explanation: 'Auf den Bügel liegen $20\\text{ mm}$, der Bügelschenkel misst $12\\text{ mm}$ ($\\Rightarrow c_{\\mathrm{unten}} = 32\\text{ mm}$). Bis zur Stabachse von $\\varnothing\\,16$ fehlen weitere $8\\text{ mm}$, also $d = 300 - 40 = 260\\text{ mm}$.'
      },
      {
        id: 'h1-d2-3',
        title: 'Normabweichungen am Versuchsbalken kritisch bewerten',
        prompt: 'Der Versuchsbalken unterschreitet nach Norm Endverankerung, Bügelabstand und Stoß-Querbewehrung. Welche Abweichung ist fürs Stoßversagen gewollt, und welche gefährdet die Versuchsaussage?',
        options: [
          'Gewollt ist ein Auflagerbruch am Ende; gefährlich wäre nur das Biegeversagen im Stoßbereich',
          'Alle normativen Abweichungen sind rein rechnerisch ohne jede Auswirkung auf den Balkenversuch',
          'Gewollt ist weniger Stoß-Querbewehrung; kritisch wäre ein vorzeitiger Auflagerbruch',
          'Gewollt ist das vorzeitige Fließen der oberen $2\\,\\varnothing\\,8$; der Stoß unten bleibt unkritisch'
        ],
        answerIdx: 2,
        formula: '$\\text{Versuchsziel: Stoßversagen beobachten} \\;\\bot\\; \\text{Aussage gefährdet durch Auflager-/Schubbruch}$',
        skriptRef: 'Lernkarte MB II (S. 3–4) & MB II Kap. 6.7.5 (S. 169)',
        hint: 'Welcher Versagensmechanismus soll im Vierpunkt-Biegeversuch untersucht werden, und welches Vorzeitversagen würde ihn verdecken?',
        explanation: 'Da der Stoß untersucht werden soll, ist der große Bügelabstand im Bereich $V=0$ bewusst gewählt. Eine zu kurze Endverankerung am Auflager würde hingegen den Balken vor Erreichen der Stoßtragfähigkeit zum Versagen bringen.'
      }
    ],
    d3: [
      {
        id: 'h1-d3-1',
        title: 'Stoßlage im Versuchsbalken & erster Biegeriss',
        prompt: 'Der Versuchsbalken wird durch zwei symmetrische Einzellasten im Drittelspunkt ($a = 1{,}0\\text{ m}$) belastet; der $800\\text{-mm}$-Stoß liegt mittig dazwischen. Wo entstehen Querkraft $V$, Moment $M$ und der erste Biegeriss?',
        options: [
          'Im Stoß wirkt maximale Querkraft $V_{\\max}$; der erste Biegeriss entsteht am Endauflager',
          'Im Stoß gilt $M = 0$ und $V = V_{\\max}$; der erste Riss liegt in der Stoßmitte',
          'Beide Einzellasten wirken außerhalb der Stützweite; Risse treten ausschließlich über den Bügeln auf',
          'Im Stoß ist $M = M_{\\max}$ konstant und $V = 0$; erster Riss meist am Stoßende'
        ],
        answerIdx: 3,
        formula: '$\\text{Konstantmomentenbereich: } V = 0,\\; M = F\\cdot a;\\quad \\text{Steifigkeitssprung am Stoßende}$',
        skriptRef: 'Lernkarte MB II (S. 1, 3) & MB II Kap. 6.6 (S. 163)',
        hint: 'Zeichne gedanklich $M$- und $V$-Linie unter zwei gleichen Einzellasten und achte auf den Wechsel von $2\\,A_s$ (Stoß) auf $1\\,A_s$.',
        explanation: 'Zwischen den beiden gleichen Lasten ist das Biegemoment konstant maximal und die Querkraft null. An den Stoßenden fällt die Bewehrung abrupt auf $1\\,\\varnothing\\,16$ ab → dort entsteht typischerweise der erste Biegeriss.'
      },
      {
        id: 'h1-d3-2',
        title: 'Einfluss geneigter Bügel ($\\alpha < 90^\\circ$) auf $a_l$',
        prompt: 'Wie verändert sich das Versatzmaß $a_l = 0{,}5\\,z\\,(\\cot\\theta - \\cot\\alpha)$ eines Balkens mit $\\cot\\theta = 1{,}5$, wenn statt vertikaler Bügel ($90^\\circ$) um $\\alpha = 60^\\circ$ geneigte Bügel eingesetzt werden?',
        options: [
          '$a_l$ wächst von $0{,}75\\,z$ auf über $1{,}04\\,z$ (Addition von $\\cot 60^\\circ$)',
          '$a_l$ sinkt von $0{,}75\\,z$ auf ca. $0{,}46\\,z$, da geneigte Bügel Zugkraft umlenken',
          '$a_l$ bleibt konstant bei $0{,}75\\,z$, weil für das Versatzmaß allein der Druckstrebenwinkel $\\theta$ zählt',
          '$a_l$ wird durch die Bügelneigung gleich $d$ wie bei schubbewehrungsfreien Platten'
        ],
        answerIdx: 1,
        formula: '$\\cot 60^\\circ \\approx 0{,}577 \\Rightarrow a_l = 0{,}5\\,z\\,(1{,}5 - 0{,}577) \\approx 0{,}46\\,z$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8 (S. 164)',
        hint: 'Berechne $\\cot 60^\\circ = 1/\\tan 60^\\circ$ und setze ihn in Gl. (6.8) ein.',
        explanation: 'Geneigte Bügel ($\\cot\\alpha > 0$) tragen einen Teil der horizontalen Gleichgewichtskomponente ab und verringern dadurch den horizontalen Versatz $a_l$ zwischen $M/z$ und $F_s$.'
      },
      {
        id: 'h1-d3-3',
        title: 'Warum $F_{sd} \\ge 0{,}5\\,V_{Ed}$ am Endauflager?',
        prompt: 'Bei sehr steiler Druckstrebe ($\\cot\\theta = 1{,}0$) und geneigten Bügeln ergäbe $V_{Ed}\\cdot\\frac{a_l}{z}$ weniger als $0{,}5\\,V_{Ed}$. Warum fordert EC2 trotzdem mindestens $F_{sd} \\ge 0{,}5\\,V_{Ed}$?',
        options: [
          'Wegen Streuung der Rissneigung und direkter Abstützung am Auflagerknoten',
          'Weil am gelenkigen Endauflager immer das volle Feldmoment $M_{\\max}/z$ verankert werden muss',
          'Weil sonst der Beton im Auflagerknoten selbst unter reinem Druck sofort auf Zug zerreißt',
          'Weil in Deutschland nach NA(D) grundsätzlich nur vertikale Bügel ($\\cot\\alpha = 0$) erlaubt sind'
        ],
        answerIdx: 0,
        formula: '$F_{sd} = V_{Ed} \\cdot \\frac{a_l}{z} + N_{Ed} \\ge \\frac{V_{Ed}}{2}\\text{ (EC2 Gl. 9.3DE)}$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.9 (S. 164)',
        hint: 'Überlege, was passiert, wenn sich die letzte Druckstrebe flacher als angesetzt direkt auf das Auflager abstützt.',
        explanation: 'Selbst wenn das gewählte Fachwerkmodell rechnerisch weniger ergibt, erzwingt die sichere Knotenausbildung am Endauflager gegen unerwartet flache Druckstreben eine Mindestzugkraft von $0{,}5\\,V_{Ed}$.'
      }
    ],
    d4: [
      {
        id: 'h1-d4-1',
        title: 'Kraftfluss im Übergreifungsstoß ($l_0 \\neq 2\\,l_{b,\\mathrm{rqd}}$)',
        prompt: 'Warum ist ein Übergreifungsstoß NICHT als „zwei Verankerungen hintereinander“ ($l_0 = 2\\,l_{b,\\mathrm{rqd}}$) zu verstehen, und wie verhalten sich die Stabkräfte im Stoß?',
        options: [
          'Die Zugkraft fließt nacheinander erst in den Beton und dann in den Folgestab',
          'In der Stoßmitte wird die Summe null; an beiden Enden ist sie $2\\,F_s$',
          'Beide Stäbe übertragen parallel über schräge Druckstreben ($F_{s1}+F_{s2}=F_s$)',
          'Die Verbundspannung ist ausschließlich in der Stoßmitte maximal und an beiden Stoßenden genau null'
        ],
        answerIdx: 2,
        formula: '$F_{s1}(x) + F_{s2}(x) = F_s = \\text{const.},\\quad \\tau_b(x)\\text{ an den Stoßenden max.}$',
        skriptRef: 'Lernkarte MB II (S. 2–3) & MB II Kap. 6.8 (S. 170)',
        hint: 'Freischnitt an beliebiger Stelle $x$ im Stoß: Gleichgewicht in Längsrichtung liefert sofort die Summe der Stahlkräfte.',
        explanation: 'Im Übergreifungsstoß verlaufen Ab- und Aufbau der Spannungen gleichzeitig über schräge Betondruckstreben. Das Längsgleichgewicht fordert an jedem Schnitt $F_{s1}(x)+F_{s2}(x)=F_s$.'
      },
      {
        id: 'h1-d4-2',
        title: 'Bügelbedarf trotz $V = 0$ & Spaltriss-Geometrie',
        prompt: 'Im Konstantmomentenbereich gilt $V = 0$. Warum braucht der Stoß dort trotzdem Bügel, und welche Bügelschenkel kreuzen den horizontalen bzw. vertikalen Spaltriss?',
        options: [
          'Nur zur Korb-Montage; Spaltrisse kreuzen den Stab ausschließlich unter $45^\\circ$ zur Balkenlängsachse',
          'Nur bei Druckstößen nötig; die untere Betondeckung nimmt den Querzug auf',
          'Wegen Schwindspannungen; der obere Schenkel schneidet beide Risse direkt',
          'Druckstreben erzeugen Querzug: vertikale Schenkel kreuzen Horizontal-, untere den Vertikalriss'
        ],
        answerIdx: 3,
        formula: '$\\text{Druckstreben zwischen Stäben} \\Rightarrow \\text{Spaltzug} \\Rightarrow \\text{Bügelschenkel senkrecht zum Riss}$',
        skriptRef: 'Lernkarte MB II (S. 2–3) & MB II Kap. 6.8.1 (S. 171)',
        hint: 'Skizziere die Kraftumlenkung zwischen zwei nebeneinander liegenden Stäben im Querschnitt und prüfe, wo sich ein Riss öffnet.',
        explanation: 'Unabhängig von $V$ erzeugen die schrägen Druckstreben im Stoß Querzugkräfte. Liegen Stäbe nebeneinander, kreuzt der untere Bügelschenkel den vertikalen Riss nach unten und die vertikalen Schenkel mögliche seitliche Spaltrisse.'
      },
      {
        id: 'h1-d4-3',
        title: 'Lage der Querbewehrung in den äußeren Stoßdritteln',
        prompt: 'Warum fordert EC2 bei $\\varnothing \\ge 16\\text{ mm}$, dass die Stoß-Querbewehrung speziell in den ÄUSSEREN DRITTELN der Übergreifungslänge mit $s \\le 150\\text{ mm}$ liegt?',
        options: [
          'Weil der umschließende Beton in der Stoßmitte im Versuch stets vollständig ungerissen bleibt',
          'Weil Spannungsgradient $\\mathrm{d}\\sigma_s/\\mathrm{d}x$ und Spaltkräfte an den Enden maximal sind',
          'Weil das äußere Biegemoment über den gesamten Stoß ausschließlich an beiden äußeren Enden angreift',
          'Weil in der Stoßmitte bereits die konstruktiven Montagestäbe sämtlichen Spaltzug übernehmen können'
        ],
        answerIdx: 1,
        formula: '$\\tau_b(x) \\propto \\frac{\\mathrm{d}\\sigma_s}{\\mathrm{d}x}\\text{ an den Stoßenden max.} \\Rightarrow \\text{Bügel in äußeren Dritteln}$',
        skriptRef: 'Lernkarte MB II (S. 2–3) & MB II Kap. 6.8.1 (S. 171)',
        hint: 'Verbinde die Verbunden-Spannungsverteilung $\\tau_b(x)$ über $l_0$ aus Schritt 2 mit der lokalen Größe des Spaltzugs.',
        explanation: 'Da die Stahlspannung am jeweiligen Stabende steil ansteigt, konzentrieren sich Verbund- und Spaltzugspannungen auf die äußeren Stoßdrittel – genau dort muss die Querbewehrung den Riss vernähen.'
      }
    ],
    d5: [
      {
        id: 'h1-d5-1',
        title: 'Hoch ausgenutzter 2-Ebenen-Mattenstoß ($\\ge 80\\,\\%$)',
        prompt: 'Welche Zusatzmaßnahme schreibt EC2 vor, wenn ein Zwei-Ebenen-Mattenstoß in der Hauptbewehrung zu mindestens $80\\,\\%$ der Streckgrenze ausgenutzt wird?',
        options: [
          'Kleinstes $d$ ansetzen und $\\sigma_s$ im Rissbreitennachweis um $+25\\,\\%$ erhöhen',
          'Die Übergreifungslänge $l_0$ darf pauschal um $\\alpha_7 = 0{,}5$ gekürzt werden',
          'Auf die Querbewehrung nach Tab. 6-11 darf ab $80\\,\\%$ komplett verzichtet werden',
          'Es müssen mindestens drei Mattenlagen in derselben Ebene direkt übereinander angeordnet werden'
        ],
        answerIdx: 0,
        formula: '$\\text{Ausnutzung } \\ge 80\\,\\% \\Rightarrow d_{\\min}\\text{ ansetzen } \\&\\; \\sigma_{s,\\text{Riss}} = 1{,}25\\cdot\\sigma_s$',
        skriptRef: 'MB II Kap. 6.1.2.2 (S. 153) & Kap. 6.8.6 (S. 172)',
        hint: 'Schau in die Regeln zum Zwei-Ebenen-Mattenstoß auf S. 153 und S. 172 des Skripts.',
        explanation: 'Bei hoher Ausnutzung ($\\ge 80\\,\\%$) fallen geringerer Hebelarm der zurückliegenden Ebene und konzentrierte Rissbildung an der Stoßkante ins Gewicht: kleinstes $d$ ansetzen und $+25\\,\\%$ Stahlspannung im Rissbreitennachweis!'
      },
      {
        id: 'h1-d5-2',
        title: 'Abstand einer Schweißung vom Biegebereich',
        prompt: 'Ab welchem Mindestabstand $a$ vom Beginn einer Krümmung darf an Betonstahl B500B ohne verschärften Biegerollendurchmesser ($100\\,\\varnothing$ / $500\\,\\varnothing$) geschweißt werden?',
        options: [
          'Bereits ab $a \\ge 1{,}0\\,\\varnothing$ auf der Innenseite',
          'Ab $a \\ge 2{,}0\\,\\varnothing$, sofern C30/37 vorliegt',
          'Mindestens $a \\ge 4\\,\\varnothing$ vom Beginn der Biegung entfernt',
          'Schweißen an gebogenen Stäben erfordert immer $a \\ge 20\\,\\varnothing$'
        ],
        answerIdx: 2,
        formula: '$a \\ge 4\\,\\varnothing\\text{ (sonst } D \\ge 100\\,\\varnothing\\text{ außen bzw. } 500\\,\\varnothing\\text{ innen)}$',
        skriptRef: 'MB II Kap. 6.5 (S. 161) & Kap. 6.8.4 (S. 174)',
        hint: 'Vergleiche den Grenzwert in der Skizze zum Schweißen im Biegebereich auf Skript S. 161.',
        explanation: 'Innerhalb von $a < 4\\,\\varnothing$ um eine Biegung überlagern sich Kaltverformungs-Eigenspannungen und Wärmeeinflusszone extrem ungünstig (Sonderbiegerollen bis $500\\,\\varnothing$).'
      },
      {
        id: 'h1-d5-3',
        title: 'Verbund- und Deckungsregeln bei Stabbündeln',
        prompt: 'Warum verlangt EC2 für ein Stabbündel ($\\varnothing_n = \\varnothing\\sqrt{n_b}$) erhöhte Betondeckung $c_{\\mathrm{nom}} > \\varnothing_n$ und nur gerade Einzelstab-Verankerungen?',
        options: [
          'Weil Bündelstäbe grundsätzlich glatt gewalzt sind und gar keine Querrippen besitzen',
          'Weil sich der Vergleichsdurchmesser bei Bündeln mathematisch um den Faktor $\\sqrt{n_b}$ halbiert',
          'Weil Stabbündel nach Norm ausschließlich in vorgespannten Fertigteil-Hohlplatten erlaubt sind',
          'Weil im Zwickel Beton fehlt und starke Spaltwirkung rund um $\\varnothing_n$ entsteht'
        ],
        answerIdx: 3,
        formula: '$\\varnothing_n = \\varnothing\\cdot\\sqrt{n_b} \\le 55\\text{ mm};\\quad c_{\\mathrm{nom}} > \\varnothing_n;\\quad \\eta_2(\\varnothing_n)\\text{ beachten!}$',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)',
        hint: 'Vergleiche Umfang von $n_b$ Einzelstäben mit einem umhüllenden Kreis $\\varnothing_n$ sowie das Verhalten beim Biegen eines Bündels.',
        explanation: 'Im Berührungszwickel umfließt Beton die Stäbe schlechter und ein gebogenes Bündel würde massiv absprengen. Daher gilt $\\varnothing_n$ als Ersatzstab inkl. $c_{\\mathrm{nom}} > \\varnothing_n$ und nur gestaffelte gerade Verankerung.'
      }
    ]
  };

  // =========================================================================
  // STUFE 2 VERTIEFUNG (15 INTERAKTIVE 64-BIT CANVAS-CHALLENGES)
  // =========================================================================
  var CHALLENGES_STAGE2_HARD = {
    d1: [
      {
        id: 'h2-d1-1',
        difficulty: 'vertiefung',
        title: 'Brücken-Unterzug mit Großstab ($h = 800\\text{ mm}$, $\\varnothing\\,40$)',
        concrete: 'C35/45',
        fck: 35,
        dia: 40,
        hMm: 800,
        barDistFromBottomMm: 420,
        angleDeg: 0,
        isSlipform: false,
        hideZoneGuide: true,
        fbdTol: 0.08,
        prompt: 'In einem $h = 800\\text{ mm}$ hohen Brücken-Unterzug (C35/45) liegt ein großer horizontaler Zugstab $\\varnothing\\,40\\text{ mm}$ bei $y = 420\\text{ mm}$ über Unterkante (keine Grenzlinien eingeblendet). Bestimme Verbundzone und $f_{bd}$ inkl. $\\eta_2$!',
        hint: 'Prüfe zuerst den Abstand zur Betonieroberfläche nach Abb. 6-16 ($h > 600\\text{ mm}$) und wende Gl. (3.39) für $\\varnothing > 32\\text{ mm}$ an: $f_{bd} = 0{,}315\\cdot\\eta_1\\cdot\\eta_2\\cdot f_{ck}^{2/3}$.',
        skriptRef: 'MB II Abb. 6-16 d) & Gl. 6.20 (S. 168); MB I Gl. 3.39 (S. 45)'
      },
      {
        id: 'h2-d1-2',
        difficulty: 'vertiefung',
        title: 'Elbtower-Kern im Gleitbauverfahren ($h = 500\\text{ mm}$)',
        concrete: 'C40/50',
        fck: 40,
        dia: 16,
        hMm: 500,
        barDistFromBottomMm: 80,
        angleDeg: 0,
        isSlipform: true,
        hideZoneGuide: true,
        fbdTol: 0.08,
        prompt: 'Der Wandabschnitt ($h = 500\\text{ mm}$, C40/50) wird im GLEITSCHALUNGSVERFAHREN betoniert; der Stab $\\varnothing\\,16$ liegt nur $80\\text{ mm}$ über dem Schalungsfuß. Bestimme den maßgebenden Verbund und $f_{bd}$!',
        hint: 'Achte auf die Bauart (Gleitschalung) in Skript Kap. 6.7.4–6.7.5 (S. 168): Sie überschreibt die reine Höhenregel!',
        skriptRef: 'MB II Kap. 6.7.4–6.7.5 (S. 168) & MB I Tab. 3.5 (S. 45)'
      },
      {
        id: 'h2-d1-3',
        difficulty: 'vertiefung',
        title: 'Schrägstab im hohen Wandkopf ($h = 900\\text{ mm}$, $\\alpha = 60^\\circ$)',
        concrete: 'C20/25',
        fck: 20,
        dia: 16,
        hMm: 900,
        barDistFromBottomMm: 780,
        angleDeg: 60,
        isSlipform: false,
        hideZoneGuide: true,
        fbdTol: 0.08,
        prompt: 'In einer $h = 900\\text{ mm}$ hohen Wand (C20/25) liegt eine Schrägbewehrung $\\varnothing\\,16$ nur $120\\text{ mm}$ unter Oberkante, jedoch unter einem Winkel $\\alpha = 60^\\circ$ zur Horizontalen geneigt. Wähle Zone & $f_{bd}$!',
        hint: 'Prüfe Abb. 6-16 a) auf Skript S. 168 für Stabneigungen $45^\\circ \\le \\alpha \\le 90^\\circ$ und berechne $f_{bd} = 0{,}315\\cdot\\eta_1\\cdot 20^{2/3}$.',
        skriptRef: 'MB II Abb. 6-16 a) (S. 168) & MB I Tab. 3.5 (S. 45)'
      }
    ],
    d2: [
      {
        id: 'h2-d2-1',
        difficulty: 'vertiefung',
        title: 'Randdeckung-Falle am Endauflager ($c_d = 45\\text{ mm} < 3\\,\\varnothing$)',
        concrete: 'C25/30',
        fck: 25,
        dia: 20,
        isTension: true,
        isGoodBond: true,
        cdMm: 45,
        bendDiaFactor: 7,
        requiredForm: 'hook90',
        allowAnyBentTension: true,
        isDirectSupport: true,
        asRatio: 1.0,
        prompt: 'Zugstab $\\varnothing\\,20$ (C25/30, guter Verbund, direkte Auflagerung) wird mit Winkelhaken verankert, besitzt aber nur $c_d = 45\\text{ mm}$ Betondeckung! Prüfe die $\\alpha_1$-Bedingung, aktiviere direkte Lagerung und stelle $l_{bd}$ ein!',
        hint: 'Prüfe die Bedingung $c_d \\ge 3\\,\\varnothing$ für $\\alpha_1 = 0{,}7$ in der Tabelle auf S. 166 – welche Faktoren bleiben in $l_{bd} = \\alpha_1\\cdot\\alpha_5\\cdot l_{b,\\mathrm{rqd}}$ übrig?',
        skriptRef: 'MB II Kap. 6.7.3 & Tab. 6-9 (S. 166, 169)'
      },
      {
        id: 'h2-d2-2',
        difficulty: 'vertiefung',
        title: 'Versuchsbalken-Endverankerung (Lernkarte: geringe Ausnutzung)',
        concrete: 'C30/37',
        fck: 30,
        dia: 16,
        isTension: true,
        isGoodBond: true,
        cdMm: 32,
        bendDiaFactor: 4,
        requiredForm: 'straight',
        allowAnyBentTension: false,
        isDirectSupport: true,
        asRatio: 0.15,
        prompt: 'Endverankerung wie im Versuchsbalken: Gerader Zugstab $\\varnothing\\,16$ (C30/37, guter Verbund), direkte Auflagerung, jedoch nur $15\\,\\%$ Ausnutzung ($A_{s,\\mathrm{erf}}/A_{s,\\mathrm{vorh}} = 0{,}15$). Bestimme die maßgebende Länge $l_{bd}$!',
        hint: 'Berechne sowohl den abgeminderten Ausdruck mit $0{,}15$ als auch $l_{b,\\min} = \\max\\{0{,}3\\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$ nach Gl. (6.16) (immer mit unreduziertem $l_{b,\\mathrm{rqd}}$!).',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Gl. 6.15–6.16 (S. 165)'
      },
      {
        id: 'h2-d2-3',
        difficulty: 'vertiefung',
        title: 'Druckstab im mäßigen Verbund & $45\\,\\%$ Ausnutzung',
        concrete: 'C25/30',
        fck: 25,
        dia: 20,
        isTension: false,
        isGoodBond: false,
        cdMm: 80,
        bendDiaFactor: 7,
        requiredForm: 'straight',
        allowAnyBentTension: false,
        isDirectSupport: false,
        asRatio: 0.45,
        maxLenMm: 1450,
        prompt: 'DRUCKSTAB $\\varnothing\\,20$ (C25/30) im MÄSSIGEN Verbund ($\\eta_1 = 0{,}7$) mit Ausnutzungsgrad $A_{s,\\mathrm{erf}}/A_{s,\\mathrm{vorh}} = 0{,}45$. Wähle die zulässige Form und stelle $l_{bd}$ korrekt ein!',
        hint: 'Lies Tab. 6-9 für mäßigen Verbund ab, prüfe das Hakenverbot für Druckstäbe und vergleiche $0{,}45\\cdot l_{b,\\mathrm{rqd}}$ mit $l_{b,\\min} = \\max\\{0{,}6\\cdot l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$ (Gl. 6.17).',
        skriptRef: 'MB II Kap. 6.7.2–6.7.3 & Tab. 6-9 (S. 165–169)'
      }
    ],
    d3: [
      {
        id: 'h2-d3-1',
        difficulty: 'vertiefung',
        title: 'Balken mit geneigten Bügeln ($\\cot\\alpha = 0{,}6$) & Zugkraft $N_{Ed}$',
        isSlab: false,
        zMm: 500,
        dMm: 555,
        cotTheta: 2.0,
        cotAlpha: 0.6,
        vEdKn: 200,
        nEdKn: 50,
        totalFieldBars: 4,
        requiredSharePct: 25,
        prompt: 'Unterzug ($z = 500\\text{ mm}$, $\\cot\\theta = 2{,}0$) mit GENEIGTEN BÜGELN ($\\cot\\alpha = 0{,}6$), Querkraft $V_{Ed} = 200\\text{ kN}$ UND Zugnormalkraft $N_{Ed} = +50\\text{ kN}$! Berechne $a_l$, führe mind. $25\\,\\%$ der Bewehrung durch und bestimme $F_{sd}$!',
        hint: 'Verwende Gl. (6.8) $a_l = 0{,}5\\,z\\,(\\cot\\theta - \\cot\\alpha)$ und Gl. (6.9) $F_{sd} = V_{Ed}\\cdot\\frac{a_l}{z} + N_{Ed} \\ge 0{,}5\\,V_{Ed}$.',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)'
      },
      {
        id: 'h2-d3-2',
        difficulty: 'vertiefung',
        title: 'Auflageranteil nach Zugkraft ($4$ Stäbe à $100\\text{ kN}$, $0{,}5\\,V_{Ed}$)',
        isSlab: false,
        zMm: 600,
        dMm: 667,
        cotTheta: 1.6,
        cotAlpha: 0.8,
        vEdKn: 360,
        nEdKn: 0,
        totalFieldBars: 4,
        requiredSharePct: 50,
        prompt: 'Träger mit geneigten Bügeln ($z = 600\\text{ mm}$, $\\cot\\theta = 1{,}6$, $\\cot\\alpha = 0{,}8$, $V_{Ed} = 360\\text{ kN}$, $N_{Ed} = 0$). Die 4 unteren Feldstäbe tragen je $100\\text{ kN}$ Zugkraft. Bestimme $a_l$, die maßgebende Auflagerkraft $F_{sd}$ und wie viel Prozent der 4 Stäbe dafür bis ins Auflager durchlaufen müssen!',
        hint: 'Prüfe bei $F_{sd}$ unbedingt die Untergrenze $0{,}5\\,V_{Ed}$! Berechne dann, wie viele der $100\\text{-kN}$-Stäbe diese Kraft aufnehmen können ($\\ge 25\\,\\%$-Regel allein genügt nicht!).',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 & Kap. 6.7.5 (S. 164, 169)'
      },
      {
        id: 'h2-d3-3',
        difficulty: 'vertiefung',
        title: 'Plattenstreifen mit Zugnormalkraft ($N_{Ed} = +45\\text{ kN}$)',
        isSlab: true,
        zMm: 288,
        dMm: 320,
        cotTheta: 1.0,
        cotAlpha: 0,
        vEdKn: 160,
        nEdKn: 45,
        totalFieldBars: 4,
        requiredSharePct: 25,
        prompt: 'Schubbewehrungsfreier Plattenstreifen ($d = 320\\text{ mm}$, $z = 288\\text{ mm}$, $V_{Ed} = 160\\text{ kN}$) unter Zwang-Zugnormalkraft $N_{Ed} = +45\\text{ kN}$. Stelle $a_l$ für Platten ein, sichere den Auflageranteil und berechne $F_{sd}$!',
        hint: 'Bei Platten ist $a_l = d$ (Gl. 6.8); danach in Gl. (6.9) zusätzlich $+N_{Ed}$ addieren.',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)'
      }
    ],
    d4: [
      {
        id: 'h2-d4-1',
        difficulty: 'vertiefung',
        title: 'Lernkarten-Versuchsbalken: Zugstoß ($\\varnothing\\,16$, C30/37, 100 %)',
        concrete: 'C30/37',
        fck: 30,
        dia: 16,
        isTension: true,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: true,
        requireStaggered: false,
        requireUnstaggered: true,
        expectedShare: 100,
        prompt: 'Versuchsbalken-Stoß nach Lernkarte: Alle statischen Zugstäbe $\\varnothing\\,16$ (C30/37, guter Verbund) liegen UNVERSETZT im selben Schnitt ($100\\,\\% > 33\\,\\%$), erfüllen aber $a \\ge 8\\,\\varnothing$ und $c_1 = 84\\text{ mm} \\ge 4\\,\\varnothing$. Bestimme $\\alpha_6$ (Fußnote b), $l_0$ und die nötige Querbewehrung!',
        hint: 'Behalte die unversetzte $100\\,\\%$-Anordnung bei, prüfe Tab. 6-10 Fußnote b) für große Abstände und kontrolliere die Querbewehrungsbedingung ($\\varnothing \\ge 16\\text{ mm}$ bzw. Stoßanteil $\\ge 25\\,\\%$).',
        skriptRef: 'Lernkarte MB II (S. 1–3) & MB II Tab. 6-10 (S. 170–171)'
      },
      {
        id: 'h2-d4-2',
        difficulty: 'vertiefung',
        title: 'Mäßiger Verbund & Stababstandszuschlag ($e = 110\\text{ mm}$)',
        concrete: 'C35/45',
        fck: 35,
        dia: 20,
        isTension: true,
        isGoodBond: false,
        barCount: 4,
        largeSpacing: false,
        clearGapMm: 110,
        prompt: 'Oberer Zugstoß $\\varnothing\\,20$ in C35/45 bei MÄSSIGEM Verbund (enger Abstand zwischen Nachbarstößen), bei dem die Stoßpartner selbst einen lichten Abstand von $e = 110\\text{ mm} > 4\\,\\varnothing$ aufweisen! Optimiere versetzt ($\\le 33\\,\\%$), wähle $\\alpha_6$, berechne $l_0$ inkl. Abstandszuschlag und schalte die Querbewehrung ein!',
        hint: 'Bestimme $l_{b,\\mathrm{rqd}}$ für C35/45 mäßigen Verbund aus Tab. 6-9, multipliziere mit $\\alpha_6$ (Tab. 6-10) und addiere den Mehrabstand $\\Delta l_0 = e - 4\\,\\varnothing$ (Kap. 6.8.5, S. 182).',
        skriptRef: 'MB II Tab. 6-9/6-10 & Kap. 6.8.5 (S. 169–171, 182)'
      },
      {
        id: 'h2-d4-3',
        difficulty: 'vertiefung',
        title: 'Stützen-Druckstoß im mäßigen Verbund ($80\\,\\%$ Ausnutzung)',
        concrete: 'C25/30',
        fck: 25,
        dia: 20,
        isTension: false,
        isGoodBond: false,
        barCount: 4,
        largeSpacing: false,
        asRatio: 0.80,
        prompt: 'Fertigteil-Stütze im MÄSSIGEN Verbund (C25/30, $\\varnothing\\,20$, DRUCKSTOSS, $100\\,\\%$ am Fuß gestoßen) bei $A_{s,\\mathrm{erf}}/A_{s,\\mathrm{vorh}} = 0{,}80$. Bestimme $\\alpha_6$, $l_0$ (Prüfung gegen $l_{0,\\min}$) und alle nach Abb. 6-22 b) nötigen Querstäbe!',
        hint: 'Wähle $\\alpha_6$ für Druck aus Tab. 6-10, multipliziere $l_{b,\\mathrm{rqd}}$ (C25/30, mäßig) mit $0{,}80$, prüfe $l_{0,\\min}$ und aktiviere beide Druckstoß-Querbewehrungen nach Abb. 6-22 b).',
        skriptRef: 'MB II Tab. 6-10 & Abb. 6-22 b) (S. 170–171)'
      }
    ],
    d5: [
      {
        id: 'h2-d5-1',
        difficulty: 'vertiefung',
        title: 'Zug-Stabbündel im Unterzug ($4 \\times \\varnothing\\,25\\text{ mm}$)',
        subtype: 'bundle',
        concrete: 'C35/45',
        fck: 35,
        dia: 25,
        nb: 4,
        isVerticalCompressionOrSplice: false,
        proposedCoverMm: 45,
        proposedBent: false,
        neutralDiaN: 35.0,
        expectedFix: 'ok',
        fixOptions: [
          { value: 'keep4', label: 'Mit 4 × Ø 25 mm belassen und nur cₙₒₘ auf 51 mm erhöhen' },
          { value: 'ok', label: 'Auf max. 3 Stäbe je Bündel reduzieren + gerade Einzelstab-Verankerung + cₙₒₘ > Øₙ' },
          { value: 'hook4', label: 'Bündel mit gemeinsamen 15 Ø-Haken verankern' }
        ],
        prompt: 'Planprüfung am waagerechten Zug-Unterzug: Geplant ist ein Bündel aus $4 \\times \\varnothing\\,25\\text{ mm}$ mit $c_{\\mathrm{nom}} = 45\\text{ mm}$. Berechne den Ersatzdurchmesser $\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b}$ und wähle die normgerechte Korrektur nach Kap. 6.9.2!',
        hint: 'Prüfe Gl. (6.26) und die zulässige Bündelzahl $n_b$ direkt darunter (Unterschied waagerechter Zugunterzug vs. lotrechte Druckstütze) sowie $c_{\\mathrm{nom}} > \\varnothing_n$.',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)'
      },
      {
        id: 'h2-d5-2',
        difficulty: 'vertiefung',
        title: 'Mattenstoß im mäßigen Verbund ($\\varnothing\\,12$, $a_{s,\\mathrm{vorh}} = 11{,}2$)',
        subtype: 'mesh',
        concrete: 'C30/37',
        fck: 30,
        dia: 12,
        isGoodBond: false,
        asVorhCm2m: 11.2,
        sqMm: 150,
        hideLbRqd: true,
        prompt: 'Zwei-Ebenen-Stoß einer Lagermatte $\\varnothing\\,12\\text{ mm}$ (C30/37, MÄSSIGER Verbund, $a_{s,\\mathrm{vorh}} = 11{,}2\\text{ cm}^2/\\text{m}$, $s_q = 150\\text{ mm}$). Berechne $\\alpha_7$, schlage $l_{b,\\mathrm{rqd}}$ in Tab. 6-9 nach, stelle $l_0$ ein und wähle den Querstoß nach Tab. 6-11!',
        hint: 'Berechne $\\alpha_7 = 0{,}4 + a_{s,\\mathrm{vorh}}/8$ (Obergrenze $2{,}0$), entnimm $l_{b,\\mathrm{rqd}}$ (C30/37, $\\varnothing\\,12$, mäßig) aus dem Taschenbuch (T) und prüfe Tab. 6-11 für $\\varnothing\\,12$.',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 & Tab. 6-11 (S. 169, 182–183)'
      },
      {
        id: 'h2-d5-3',
        difficulty: 'vertiefung',
        title: 'Hoch ausgenutzter Mattenstoß in 3 Ebenen ($\\ge 80\\,\\%$)',
        subtype: 'coupler',
        concrete: 'C30/37',
        fck: 30,
        dia: 10,
        questionLabel: 'Auf der Deckenbaustelle überlagern sich 3 Matten-Stoßebenen bei $\\ge 80\\,\\%$ Ausnutzung. Was ist zwingend?',
        choices: [
          { value: 'three_ok', label: '3 Stoßebenen belassen und nur l₀ um 10 % vergrößern' },
          { value: 'two_planes', label: 'Max. 2 Stoßebenen einhalten, kleinstes d ansetzen & +25 % σₛ im Rissnachweis' },
          { value: 'weld_mesh', label: 'Alle Mattenkreuzungen auf der Baustelle zusätzlich verschweißen' }
        ],
        correctChoice: 'two_planes',
        visualLabelGood: '2 Ebenen, d_min & +25% σ_s',
        visualLabelBad: '3 Ebenen (≥ 80 % Ausn.!)',
        visualSub: 'Lagermatte Ø 10 · Ausnutzung ≥ 80 %',
        damageLabel: 'HEBELARM-VERLUST & RISSBILDUNG!',
        okFeedback: 'Normgerecht! Maximal 2 Stoßebenen zulässig; bei Ausnutzung $\\ge 80\\,\\%$ sind die minimale statische Nutzhöhe $d$ und $+25\\,\\%$ Stahlspannung im Rissbreitennachweis anzusetzen (S. 153, 172).',
        errFeedback: 'Regelverstoß! Mehr als 2 Stoßebenen reduzieren den Hebelarm $z$ stark und sind unzulässig; bei $\\ge 80\\,\\%$ Ausnutzung greifen zwingend $d_{\\min}$ und $+25\\,\\%\\;\\sigma_s$ (Kap. 6.1.2.2 & 6.8.6).',
        prompt: 'Bauleitung am HafenCity-Dock: Eine Lagermatte ($\\ge 80\\,\\%$ Ausnutzung) liegt im Stoßknoten versehentlich in 3 Stoßebenen übereinander. Welche normgerechte Vorgabe rettet den Nachweis?',
        hint: 'Prüfe die konstruktiven Grenzen für Mattenstöße und hohe Ausnutzung ($\\ge 80\\,\\%$) in Skript Kap. 6.1.2.2 (S. 153) & 6.8.6 (S. 172).',
        skriptRef: 'MB II Kap. 6.1.2.2 (S. 153) & Kap. 6.8.6 (S. 172)'
      }
    ]
  };

  // =========================================================================
  // STUFE 3 VERTIEFUNG (MEHRSTUFEN- & RÜCKWÄRTSRECHNUNGEN, 15 AUFGABEN)
  // =========================================================================
  var TASKS_STAGE3_HARD = {
    d1: [
      {
        id: 'h3-d1-1',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Kombiniertes $\\eta_1 \\cdot \\eta_2$ (C30/37, $\\varnothing\\,40\\text{ mm}$)',
        prompt: 'Ein großer Stab $\\varnothing\\,40\\text{ mm}$ liegt in einem $h = 550\\text{ mm}$ hohen Balken (C30/37) bei $y = 440\\text{ mm}$ über Unterkante. Berechne $f_{bd}\\;[\\text{N/mm}^2]$ auf 2 Nachkommastellen!',
        expected: 1.96,
        tolPct: 2.0,
        formula: '$\\eta_1 = 0{,}7\\; (y > 300),\\; \\eta_2 = \\frac{132-40}{100} = 0{,}92 \\Rightarrow f_{bd} = 0{,}7 \\cdot 0{,}92 \\cdot 3{,}041 = 1{,}96\\text{ N/mm}^2$',
        skriptRef: 'MB II Abb. 6-16 c) & Gl. 6.20 (S. 168); MB I Gl. 3.39 (S. 45)',
        hint: 'Prüfe zuerst den Verbundbereich für $300 < h \\le 600\\text{ mm}$ und berücksichtige dann auch $\\eta_2$ für $\\varnothing > 32\\text{ mm}$.',
        explanation: 'Da $440\\text{ mm} > 300\\text{ mm}$ (bei $h = 550\\text{ mm}$), gilt $\\eta_1 = 0{,}7$; wegen $\\varnothing = 40 > 32\\text{ mm}$ zusätzlich $\\eta_2 = 0{,}92$. Damit sinkt $f_{bd}$ von $3{,}04$ auf $1{,}96\\text{ N/mm}^2$.'
      },
      {
        id: 'h3-d1-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Versuchsprognose mit Mittelwert $f_{bm}$ (Lernkarte S. 3)',
        prompt: 'Für die Versuchsprognose am Versuchsbalken (C30/37, $f_{ctm} = 2{,}90\\text{ N/mm}^2$, guter Verbund, ohne $\\gamma_C$) gilt $f_{bm} = 2{,}25 \\cdot f_{ctm}$. Berechne den mittleren Grundwert $l_{b,\\mathrm{rqd},m}\\;[\\text{mm}]$ für $\\varnothing\\,16\\text{ mm}$ bei Erreichen von $f_{yk} = 500\\text{ N/mm}^2$!',
        expected: 307,
        tolPct: 2.5,
        formula: '$f_{bm} = 2{,}25 \\cdot 2{,}90 = 6{,}525\\text{ N/mm}^2 \\Rightarrow l_{b,\\mathrm{rqd},m} = \\frac{16 \\cdot 500}{4 \\cdot 6{,}525} = 307\\text{ mm}$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Gl. 6.14 (S. 165)',
        hint: 'Setze $f_{bm} = 2{,}25 \\cdot f_{ctm}$ statt $f_{bd}$ und $\\sigma_s = f_{yk} = 500\\text{ N/mm}^2$ in die Grundwertformel $l_{b,\\mathrm{rqd}} = \\frac{\\varnothing\\cdot\\sigma_s}{4\\cdot f_{bm}}$ ein.',
        explanation: 'Mit Mittelwerten verdoppelt sich die Verbundfestigkeit ($6{,}525$ vs. $3{,}04\\text{ N/mm}^2$), sodass rechnerisch bereits $307\\text{ mm}$ ($1{,}4\\cdot 307 = 429\\text{ mm}$) für Fließen genügen – als Bemessung jedoch unzulässig!'
      },
      {
        id: 'h3-d1-3',
        type: 'choice',
        title: 'Einfluss der Betonfestigkeit auf $l_{b,\\mathrm{rqd}}/\\varnothing$',
        prompt: 'Wie verändert sich die bezogene Verankerungslänge $l_{b,\\mathrm{rqd}}/\\varnothing$ nach Tab. 6-8 näherungsweise, wenn statt C20/25 die doppelt so druckfeste Klasse C40/50 gewählt wird?',
        options: [
          'Sie halbiert sich exakt um $50\\,\\%$, weil $f_{bd}$ linear mit $f_{ck}$ wächst',
          'Sie bleibt unverändert, weil die Verbundspannung nur vom Stabdurchmesser abhängt',
          'Sie sinkt um ca. $37\\,\\%$ (Faktor $2^{-2/3} \\approx 0{,}63$, von $47\\,\\varnothing$ auf $30\\,\\varnothing$)',
          'Sie sinkt lediglich um ca. $12\\,\\%$ entsprechend der Wurzel der Druckfestigkeit'
        ],
        answerIdx: 2,
        formula: '$f_{bd} \\propto f_{ck}^{2/3} \\Rightarrow l_{b,\\mathrm{rqd}} \\propto f_{ck}^{-2/3};\\quad 2^{-2/3} \\approx 0{,}63\\; (-37\\,\\%)$',
        skriptRef: 'Lernkarte MB II (S. 2) & MB II Tab. 6-8 / Gl. 6.20 (S. 168–169)',
        hint: 'Betrachte den Exponenten von $f_{ck}$ in Gl. (6.20) oder vergleiche die Werte von C20/25 und C40/50 in Tab. 6-8.',
        explanation: 'Weil $f_{bd}$ mit $f_{ck}^{2/3}$ wächst, sinkt $l_{b,\\mathrm{rqd}}$ bei Verdopplung von $f_{ck}$ nur im Verhältnis $2^{-2/3} \\approx 0{,}63$ (Tab. 6-8: von $47\\,\\varnothing$ auf $30\\,\\varnothing$ bei gutem Verbund).'
      }
    ],
    d2: [
      {
        id: 'h3-d2-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Basis-EC2 $\\alpha_2$-Vergleich am Versuchsbalken (Lernkarte S. 3)',
        prompt: 'Für den geraden, gestoßenen $\\varnothing\\,16$ im Versuchsbalken (C30/37, guter Verbund, $l_{b,\\mathrm{rqd}} = 572\\text{ mm}$) beträgt die untere Betondeckung $c_d = 32\\text{ mm}$. Nach Basis-EC2 gilt $\\alpha_2 = 1 - 0{,}15\\cdot\\frac{c_d - \\varnothing}{\\varnothing} \\in [0{,}7;\\,1{,}0]$. Welche Verankerungslänge $l_{bd,\\text{Basis}} = \\alpha_2\\cdot l_{b,\\mathrm{rqd}}\\;[\\text{mm}]$ ergäbe der Basis-EC2?',
        expected: 486,
        tolPct: 2.0,
        formula: '$\\alpha_2 = 1 - 0{,}15 \\cdot \\frac{32 - 16}{16} = 0{,}85 \\Rightarrow l_{bd,\\text{Basis}} = 0{,}85 \\cdot 572 = 486\\text{ mm}$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Kap. 6.7.3 (S. 166)',
        hint: 'Setze $c_d = 32\\text{ mm}$ und $\\varnothing = 16\\text{ mm}$ in die angegebene $\\alpha_2$-Formel ein und multipliziere mit $l_{b,\\mathrm{rqd}}$.',
        explanation: 'Der Basis-EC2 würde mit $\\alpha_2 = 0{,}85$ eine $15\\,\\%$ kürzere Länge ($486\\text{ mm}$ bzw. $l_0 = 680\\text{ mm}$) erlauben – der NA(DE) verzichtet wegen möglicher Ausführungsstreuung der Deckung auf diesen Vorteil.'
      },
      {
        id: 'h3-d2-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Versuchsbalken-Endverankerung $l_{bd,\\mathrm{dir}}$ (Lernkarte S. 3)',
        prompt: 'Am direkten Endauflager des Versuchsbalkens ($1\\,\\varnothing\\,16$, C30/37, guter Verbund, $l_{b,\\mathrm{rqd}} = 572\\text{ mm}$, gerade) wirkt die Zugkraft $F_{Ed} = 13{,}0\\text{ kN}$ bei voller Stabtragkraft $F_{s,\\max} = 87{,}4\\text{ kN}$ ($\\alpha_1 = 1{,}0$, $\\alpha_5 = \\frac{2}{3}$). Berechne $l_{bd,\\mathrm{dir}}\\;[\\text{mm}]$!',
        expected: 172,
        tolPct: 2.5,
        formula: '$l_{bd,\\text{red}} = \\frac{2}{3}\\cdot 572\\cdot\\frac{13{,}0}{87{,}4} = 57\\text{ mm} < l_{b,\\min} = \\max\\{0{,}3\\cdot 572;\\; 160\\} = 172\\text{ mm}$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Gl. 6.15–6.16 (S. 165)',
        hint: 'Berechne sowohl den abgeminderten Ausdruck mit $\\alpha_5 \\cdot (F_{Ed}/F_{s,\\max})$ als auch beide Terme der Mindestverankerungslänge $l_{b,\\min}$!',
        explanation: 'Obwohl die reine Zugkraft rechnerisch nur $57\\text{ mm}$ erfordern würde, wird der Term $0{,}3 \\cdot l_{b,\\mathrm{rqd}} = 172\\text{ mm}$ in $l_{b,\\min}$ maßgebend (noch vor $10\\,\\varnothing = 160\\text{ mm}$).'
      },
      {
        id: 'h3-d2-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Basis-EC2 Querbewehrungsbeiwert $\\alpha_3$ (Balken)',
        prompt: 'Für eine Vergleichsrechnung nach Basis-EC2 ($\\alpha_3 = 1 - K\\cdot\\lambda \\in [0{,}7;\\,1{,}0]$ mit $K = 0{,}10$ für Balken, $\\Sigma A_{st,\\min} = 0{,}25\\,A_s$) wird ein gerader Zugstab $\\varnothing\\,20\\text{ mm}$ ($A_s = 3{,}14\\text{ cm}^2$, C30/37 guter Verbund: $l_{b,\\mathrm{rqd}} = 715\\text{ mm}$, $\\alpha_1 = \\alpha_5 = 1{,}0$, volle Ausnutzung) durch Bügel $\\Sigma A_{st} = 7{,}07\\text{ cm}^2$ umschlossen. Berechne $l_{bd}\\;[\\text{mm}]$!',
        expected: 572,
        tolPct: 2.0,
        formula: '$\\lambda = \\frac{7{,}07 - 0{,}25\\cdot 3{,}14}{3{,}14} = 2{,}00 \\Rightarrow \\alpha_3 = 1 - 0{,}10\\cdot 2{,}00 = 0{,}80 \\Rightarrow l_{bd} = 0{,}80\\cdot 715 = 572\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.7.3 (S. 166–167)',
        hint: 'Berechne zuerst $\\Sigma A_{st,\\min} = 0{,}25\\,A_s$, dann $\\lambda = (\\Sigma A_{st} - \\Sigma A_{st,\\min})/A_s$ (im Taschenbuch Tab. Verbund & $\\alpha$-Beiwerte) und schließlich $\\alpha_3 \\cdot l_{b,\\mathrm{rqd}}$.',
        explanation: 'Mit $\\lambda = 2{,}0$ sinkt $\\alpha_3$ auf $0{,}80$, sodass sich nach Basis-EC2 $l_{bd} = 0{,}80\\cdot 715 = 572\\text{ mm}$ ergibt (im NA(D) bleibt $\\alpha_3 = 1{,}0$).'
      }
    ],
    d3: [
      {
        id: 'h3-d3-1',
        type: 'numeric',
        unit: 'kN',
        title: 'Versuchsbalken: $M_{Rd} \\to V_{Ed} \\to F_{Ed}$ (Lernkarte S. 3)',
        prompt: 'Der Versuchsbalken erreicht bei Vierpunkt-Biegung (Lastabstand $a = 1{,}00\\text{ m}$ vom Auflager) eine Biegetragfähigkeit von $M_{Rd} = 21{,}6\\text{ kNm}$ ($z = 247\\text{ mm}$, vertikale Bügel $\\alpha = 90^\\circ$, $\\cot\\theta = 1{,}2$, $N_{Ed} = 0$). Berechne die am Endauflager zu verankernde Zugkraft $F_{Ed}\\;[\\text{kN}]$ auf 1 Nachkommastelle!',
        expected: 13.0,
        tolPct: 3.0,
        formula: '$V_{Ed} = \\frac{M_{Rd}}{a} = 21{,}6\\text{ kN};\\quad a_l = 0{,}5\\,z\\,\\cot\\theta = 0{,}6\\,z \\Rightarrow F_{Ed} = 21{,}6\\cdot 0{,}6 = 13{,}0\\text{ kN}$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Gl. 6.8–6.9 (S. 164)',
        hint: 'Bestimme zuerst $V_{Ed} = M_{Rd}/a$ aus dem Vierpunkt-Biegeversuch, ermittle $a_l = 0{,}5\\,z\\,\\cot\\theta$ und prüfe $F_{Ed} = V_{Ed}\\cdot\\frac{a_l}{z} \\ge 0{,}5\\,V_{Ed}$.',
        explanation: 'Aus $M_{Rd}/a$ folgt $V_{Ed} = 21{,}6\\text{ kN}$. Mit $\\cot\\theta = 1{,}2$ gilt $a_l/z = 0{,}6 > 0{,}5$, sodass $F_{Ed} = 0{,}6\\cdot 21{,}6 = 13{,}0\\text{ kN}$ maßgebend wird.'
      },
      {
        id: 'h3-d3-2',
        type: 'numeric',
        unit: 'kN',
        title: 'Endauflager-Zugkraft mit geneigten Bügeln & $N_{Ed}$',
        prompt: 'Ein Balken ($z = 500\\text{ mm}$) hat geneigte Bügel ($\\cot\\alpha = 0{,}50$), eine Druckstrebenneigung $\\cot\\theta = 2{,}0$, $V_{Ed} = 220\\text{ kN}$ und eine Zugnormalkraft $N_{Ed} = +45\\text{ kN}$. Berechne $F_{sd}\\;[\\text{kN}]$!',
        expected: 210,
        tolPct: 2.0,
        formula: '$a_l = 0{,}5\\cdot 500\\cdot(2{,}0 - 0{,}5) = 375\\text{ mm};\\quad F_{sd} = 220\\cdot\\frac{375}{500} + 45 = 165 + 45 = 210\\text{ kN}$',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)',
        hint: 'Setze beide Neigungen in Gl. (6.8) für $a_l$ ein, addiere in Gl. (6.9) $N_{Ed}$ und prüfe gegen $0{,}5\\,V_{Ed}$.',
        explanation: 'Durch $\\cot\\alpha = 0{,}5$ verkürzt sich $a_l$ auf $375\\text{ mm}$ ($165\\text{ kN}$ Fachwerkanteil); zusammen mit der Zugnormalkraft $N_{Ed} = +45\\text{ kN}$ ergeben sich $210\\text{ kN}$ ($> 110\\text{ kN}$).'
      },
      {
        id: 'h3-d3-3',
        type: 'choice',
        title: 'Erforderliche Auflagerplattenbreite am Versuchsbalken',
        prompt: 'Am Versuchsbalken steht der Stab hinter der Auflagerachse noch $100\\text{ mm}$ über ($l_{bd,\\mathrm{dir}} = 172\\text{ mm}$ ab Auflagervorderkante bei mittiger Linienlagerung). Wie breit muss die Auflagerplatte $t$ mindestens sein?',
        options: [
          'Mindestens $t \\ge 144\\text{ mm}$, damit ab Vorderkante $\\ge 172\\text{ mm}$ verbleiben',
          'Mindestens $t \\ge 72\\text{ mm}$, da die Verankerung erst hinter der Auflagerachse zählt',
          'Mindestens $t \\ge 344\\text{ mm}$ entsprechend der doppelten Verankerungslänge $2\\,l_{bd}$',
          'Die Breite $t$ ist beliebig, da ein Linienlager rechnerisch die Breite null besitzt'
        ],
        answerIdx: 0,
        formula: '$\\frac{t}{2} + 100\\text{ mm} \\ge l_{bd,\\mathrm{dir}} = 172\\text{ mm} \\Rightarrow t \\ge 2\\cdot(172 - 100) = 144\\text{ mm}$',
        skriptRef: 'Lernkarte MB II (S. 1, 3) & MB II Kap. 6.7.5 (S. 169)',
        hint: 'Beachte, dass der Balken auf jeder Seite um $t/2$ vor der Auflagerachse beginnt und der Stab ab dieser Vorderkante $l_{bd,\\mathrm{dir}}$ braucht.',
        explanation: 'Bei mittiger Lagerung steht von der Auflagervorderkante bis zum Stabende die Länge $t/2 + 100\\text{ mm}$ zur Verfügung. Für $172\\text{ mm}$ muss $t/2 \\ge 72\\text{ mm}$, also $t \\ge 144\\text{ mm}$ betragen.'
      }
    ],
    d4: [
      {
        id: 'h3-d4-1',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Rückwärtsrechnung: Übertragbare Stahlspannung $\\sigma_{sd}$',
        prompt: 'Drei Zugstäbe $\\varnothing\\,16\\text{ mm}$ (C30/37, guter Verbund: $f_{bd} = 3{,}041\\text{ N/mm}^2$) werden im selben Schnitt ($100\\,\\% > 33\\,\\%$) bei engem Abstand ($\\alpha_6 = 2{,}0$, $\\alpha_1 = \\alpha_5 = 1{,}0$) mit nur $l_{0,\\mathrm{vorh}} = 800\\text{ mm}$ gestoßen. Welche Stahlspannung $\\sigma_{sd}\\;[\\text{N/mm}^2]$ überträgt der Stoß nach Norm?',
        expected: 304,
        tolPct: 2.5,
        formula: '$l_{0,\\mathrm{vorh}} = \\alpha_6\\cdot\\frac{\\varnothing\\cdot\\sigma_{sd}}{4\\cdot f_{bd}} \\Rightarrow \\sigma_{sd} = \\frac{800}{2{,}0}\\cdot\\frac{4\\cdot 3{,}041}{16} = 304\\text{ N/mm}^2$',
        skriptRef: 'Lernkarte MB II (S. 2) & MB II Gl. 6.21 / Tab. 6-10 (S. 170)',
        hint: 'Stelle $l_0 = \\alpha_6 \\cdot l_{b,\\mathrm{rqd}}(\\sigma_{sd})$ nach der unbekannten Stahlspannung $\\sigma_{sd}$ um (bei $l_{0,\\mathrm{vorh}} = 800\\text{ mm}$).',
        explanation: 'Während bei $1\\,\\varnothing\\,16$ mit großem Randabstand ($\\alpha_6 = 1{,}4$) exakt $434{,}5\\text{ N/mm}^2 \\approx f_{yd}$ erreicht werden ($800\\text{ mm}$ ist kein Zufall!), sinkt die übertragbare Spannung bei engem $3\\,\\varnothing\\,16$-Stoß ($\\alpha_6 = 2{,}0$) auf $304\\text{ N/mm}^2$.'
      },
      {
        id: 'h3-d4-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Mehrstufiger Zugstoß (Mäßiger Verbund + Ausnutzung + $e > 4\\,\\varnothing$)',
        prompt: 'Zugstoß $\\varnothing\\,20\\text{ mm}$ in C30/37 bei MÄSSIGEM Verbund ($l_{b,\\mathrm{rqd}} = 1021\\text{ mm}$), versetzt angeordnet ($\\le 33\\,\\%$), enger Nachbarabstand, Ausnutzungsgrad $\\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} = 0{,}85$ und ein lichter Abstand der Stoßstäbe von $e = 130\\text{ mm}$. Berechne $l_0\\;[\\text{mm}]$!',
        expected: 1265,
        tolPct: 2.0,
        formula: '$\\alpha_6 = 1{,}4;\\; \\Delta l_0 = 130 - 4\\cdot 20 = 50\\text{ mm} \\Rightarrow l_0 = 1{,}4\\cdot 1021\\cdot 0{,}85 + 50 = 1265\\text{ mm}$',
        skriptRef: 'MB II Tab. 6-9/6-10 & Kap. 6.8.5 (S. 169–170, 182)',
        hint: 'Bestimme $\\alpha_6$ aus Tab. 6-10, multipliziere mit $l_{b,\\mathrm{rqd}}$ (mäßig!) und $0{,}85$, prüfe $l_{0,\\min}$ und addiere schließlich den Stababstandszuschlag $e - 4\\,\\varnothing$.',
        explanation: 'Auf die abgeminderte Übergreifungslänge $1{,}4\\cdot 1021\\cdot 0{,}85 = 1215\\text{ mm}$ ($> l_{0,\\min} = 429\\text{ mm}$) wird der Mehrabstand $130 - 80 = +50\\text{ mm}$ aufgeschlagen → $1265\\text{ mm}$.'
      },
      {
        id: 'h3-d4-3',
        type: 'choice',
        title: '4-Fälle-Vergleich für $\\alpha_6$ (Lernkarte Schritt 5)',
        prompt: 'Bestimme die Beiwertfolge $\\alpha_6$ (Tab. 6-10) für drei Fälle in einem $200\\text{ mm}$ breiten Balken ($c_1 = 32\\text{ mm}$): (A) Versuchsbalken $1\\,\\varnothing\\,16$ mittig ($c_1 = 84\\text{ mm}$); (B) $3\\,\\varnothing\\,16$ unten im selben Schnitt ($a = 44\\text{ mm}$); (C) $3\\,\\varnothing\\,16$ um $\\ge 1{,}3\\,l_0$ versetzt ($\\le 33\\,\\%$)!',
        options: [
          '(A) $2{,}0$ · (B) $2{,}0$ · (C) $1{,}0$',
          '(A) $1{,}4$ · (B) $2{,}0$ · (C) $1{,}4$',
          '(A) $1{,}0$ · (B) $1{,}4$ · (C) $1{,}2$',
          '(A) $1{,}4$ · (B) $1{,}4$ · (C) $1{,}0$'
        ],
        answerIdx: 1,
        formula: '$(\\text{A})\\; a \\ge 8\\,\\varnothing \\land c_1 \\ge 4\\,\\varnothing \\Rightarrow 1{,}4;\\quad (\\text{B})\\; \\text{eng, } >33\\,\\% \\Rightarrow 2{,}0;\\quad (\\text{C})\\; \\text{eng, } \\le 33\\,\\% \\Rightarrow 1{,}4$',
        skriptRef: 'Lernkarte MB II (S. 3) & MB II Tab. 6-10 (S. 170)',
        hint: 'Prüfe für jeden Fall zuerst den Stoßanteil je Prüffenster ($\\pm 0{,}65\\,l_0$), dann $\\varnothing \\ge 16\\text{ mm}$ und schließlich die Fußnotenbedingungen $a \\ge 8\\,\\varnothing$ und $c_1 \\ge 4\\,\\varnothing$.',
        explanation: 'Fall A erfüllt $c_1 = 84 \\ge 64\\text{ mm}$ und besitzt keinen Nachbarstoß ($\\Rightarrow$ Fußnote b: $1{,}4$). Fall B hat $a = 44 < 128\\text{ mm}$ ($2{,}0$); durch Längsversatz $\\ge 1{,}3\\,l_0$ sinkt in Fall C der Anteil auf $33\\,\\%$ ($\\Rightarrow 1{,}4$).'
      }
    ],
    d5: [
      {
        id: 'h3-d5-1',
        type: 'numeric',
        unit: 'mm',
        title: '2-Ebenen-Mattenstoß im mäßigen Verbund ($\\varnothing\\,12$)',
        prompt: 'Zwei-Ebenen-Mattenstoß $\\varnothing\\,12\\text{ mm}$ in C25/30 bei MÄSSIGEM Verbund ($l_{b,\\mathrm{rqd}} = 692\\text{ mm}$) mit $a_{s,\\mathrm{vorh}} = 9{,}6\\text{ cm}^2/\\text{m}$ und $s_q = 150\\text{ mm}$. Berechne $l_0\\;[\\text{mm}]$!',
        expected: 1107,
        tolPct: 2.0,
        formula: '$\\alpha_7 = 0{,}4 + \\frac{9{,}6}{8} = 1{,}60;\\quad l_0 = 1{,}60 \\cdot 692 = 1107\\text{ mm} \\ge l_{0,\\min}$',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 & Tab. 6-9 (S. 169, 182)',
        hint: 'Ermittle $\\alpha_7 = 0{,}4 + a_{s,\\mathrm{vorh}}/8$ und wende den Wert für mäßigen Verbund an.',
        explanation: 'Mit $\\alpha_7 = 1{,}60$ und dem erhöhten Grundwert $l_{b,\\mathrm{rqd}} = 692\\text{ mm}$ im mäßigen Verbund ergibt sich $l_0 = 1107\\text{ mm}$.'
      },
      {
        id: 'h3-d5-2',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Verbundfestigkeit eines Stabbündels ($\\varnothing_n > 32\\text{ mm}$)',
        prompt: 'Ein Zug-Stabbündel besteht aus $3 \\times \\varnothing\\,25\\text{ mm}$ in C35/45 bei GUTEM Verbund ($\\eta_1 = 1{,}0$). Berechne unter Verwendung von $\\varnothing_n = \\varnothing\\sqrt{n_b}$ und $\\eta_2(\\varnothing_n)$ die maßgebende Verbundfestigkeit $f_{bd}\\;[\\text{N/mm}^2]$ auf 2 Nachkommastellen!',
        expected: 2.99,
        tolPct: 2.5,
        formula: '$\\varnothing_n = 25\\sqrt{3} = 43{,}30\\text{ mm};\\; \\eta_2 = \\frac{132 - 43{,}30}{100} = 0{,}887 \\Rightarrow f_{bd} = 0{,}887\\cdot 3{,}371 = 2{,}99\\text{ N/mm}^2$',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183) & MB I Gl. 3.39 (S. 45)',
        hint: 'Bestimme zuerst den Vergleichsdurchmesser $\\varnothing_n$ ($> 32\\text{ mm}$!) und setze ihn in den Abminderungsfaktor $\\eta_2 = \\frac{132 - \\varnothing_n}{100}$ ein.',
        explanation: 'Obwohl der Einzelstab nur $\\varnothing\\,25\\text{ mm}$ misst, überschreitet der Vergleichsdurchmesser $\\varnothing_n = 43{,}3\\text{ mm}$ die Grenze $32\\text{ mm}$, sodass $\\eta_2 = 0{,}887$ anzusetzen ist.'
      },
      {
        id: 'h3-d5-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Mindestübergreifung Mattenstoß ($s_q$-Grenzwert)',
        prompt: 'Zwei-Ebenen-Stoß einer leichten Matte $\\varnothing\\,6\\text{ mm}$ in C45/55 bei gutem Verbund ($l_{b,\\mathrm{rqd}} = 164\\text{ mm}$) mit $a_{s,\\mathrm{vorh}} = 3{,}2\\text{ cm}^2/\\text{m}$ und Querstababstand $s_q = 250\\text{ mm}$. Wie groß ist $l_0\\;[\\text{mm}]$?',
        expected: 250,
        tolPct: 2.0,
        formula: '$\\alpha_7 = \\max\\{1{,}0;\\; 0{,}4 + 0{,}4\\} = 1{,}0;\\; l_0 = \\max\\{164;\\; 0{,}3\\cdot 164;\\; s_q=250;\\; 200\\} = 250\\text{ mm}$',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.23–6.25 (S. 172, 182)',
        hint: 'Prüfe die Untergrenze von $\\alpha_7 \\in (1{,}0;\\, 2{,}0)$ und alle Terme der Mindestübergreifungslänge $l_{0,\\min} = \\max\\{0{,}3\\alpha_7 l_{b,\\mathrm{rqd}};\\; s_q;\\; 200\\text{ mm}\\}$!',
        explanation: 'Für $a_{s,\\mathrm{vorh}} = 3{,}2$ wird die Untergrenze $\\alpha_7 = 1{,}0$ maßgebend ($164\\text{ mm}$). Wegen des großen Querstababstands $s_q = 250\\text{ mm}$ bestimmt $l_{0,\\min} = s_q = 250\\text{ mm}$ den Stoß!'
      }
    ]
  };

  function getTaskPools(difficulty) {
    if (difficulty === 'vertiefung') {
      return {
        difficulty: 'vertiefung',
        ec2Events: EC2_EVENTS_HARD,
        stage1: TASKS_STAGE1_HARD,
        stage2: CHALLENGES_STAGE2_HARD,
        stage3: TASKS_STAGE3_HARD
      };
    }
    return {
      difficulty: 'basis',
      ec2Events: EC2_EVENTS,
      stage1: TASKS_STAGE1,
      stage2: CHALLENGES_STAGE2,
      stage3: TASKS_STAGE3
    };
  }

  // =========================================================================
  // EC2-TASCHENBUCH DATEN (Tabellen exakt nach Skript S. 45, 164-174, 182-183)
  // =========================================================================
  var EC2_HANDBOOK_DATA = {
    tab35: [
      { cls: 'C16/20', fck: 16, fbd: '2,00', lbGut16: 870, lbMaessig16: 1242, ratioGut: 54, ratioMaessig: 78 },
      { cls: 'C20/25', fck: 20, fbd: '2,32', lbGut16: 749, lbMaessig16: 1070, ratioGut: 47, ratioMaessig: 67 },
      { cls: 'C25/30', fck: 25, fbd: '2,69', lbGut16: 646, lbMaessig16: 922, ratioGut: 40, ratioMaessig: 58 },
      { cls: 'C30/37', fck: 30, fbd: '3,04', lbGut16: 572, lbMaessig16: 817, ratioGut: 36, ratioMaessig: 51 },
      { cls: 'C35/45', fck: 35, fbd: '3,37', lbGut16: 516, lbMaessig16: 737, ratioGut: 32, ratioMaessig: 46 },
      { cls: 'C40/50', fck: 40, fbd: '3,68', lbGut16: 472, lbMaessig16: 674, ratioGut: 30, ratioMaessig: 42 },
      { cls: 'C45/55', fck: 45, fbd: '3,99', lbGut16: 436, lbMaessig16: 623, ratioGut: 27, ratioMaessig: 39 },
      { cls: 'C50/60', fck: 50, fbd: '4,28', lbGut16: 407, lbMaessig16: 581, ratioGut: 25, ratioMaessig: 36 }
    ],
    tab69Dias: [6, 8, 10, 12, 14, 16, 20, 25, 28],
    tab610: [
      { kind: 'Zugstoß', dia: '$\\varnothing < 16\\text{ mm}$', le33: '1,2 a)', gt33: '1,4 a)' },
      { kind: 'Zugstoß', dia: '$\\varnothing \\ge 16\\text{ mm}$', le33: '1,4 a)', gt33: '2,0 b)' },
      { kind: 'Druckstoß', dia: 'alle $\\varnothing$', le33: '1,0', gt33: '1,0' }
    ],
    tab611: [
      { dia: '$\\varnothing \\le 6\\text{ mm}$', rule: '$\\ge 150\\text{ mm}$, mind. 1 Mattenmasche' },
      { dia: '$6\\text{ mm} < \\varnothing \\le 8{,}5\\text{ mm}$', rule: '$\\ge 250\\text{ mm}$, mind. 2 Mattenmaschen' },
      { dia: '$8{,}5\\text{ mm} < \\varnothing \\le 12\\text{ mm}$', rule: '$\\ge 350\\text{ mm}$, mind. 2 Mattenmaschen' },
      { dia: '$\\varnothing > 12\\text{ mm}$', rule: '$\\ge 500\\text{ mm}$, mind. 2 Mattenmaschen' }
    ],
    formulas: [
      { name: 'Stahlfestigkeit (B500)', eq: '$f_{yd} = \\frac{f_{yk}}{\\gamma_S} = \\frac{500}{1{,}15} \\approx 435\\text{ N/mm}^2$', ref: 'Skript S. 36, 165' },
      { name: 'Verbundfestigkeit $f_{bd}$', eq: '$f_{bd} = 2{,}25 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ctd} = 0{,}315 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ck}^{2/3}$', ref: 'Gl. 6.20, S. 168' },
      { name: 'Abminderung $\\varnothing > 32\\text{ mm}$', eq: '$\\eta_2 = 1{,}0\\;(\\varnothing \\le 32)\\;\\text{ bzw. }\\;\\eta_2 = \\frac{132 - \\varnothing}{100}\\;(\\varnothing > 32)$', ref: 'MB I Gl. 3.39, S. 45' },
      { name: 'Grundwert $l_{b,\\mathrm{rqd}}$', eq: '$l_{b,\\mathrm{rqd}} = \\frac{\\varnothing \\cdot \\sigma_{sd}}{4 \\cdot f_{bd}}\\quad (\\text{Tab. 6-9 mit } \\sigma_{sd} = f_{yd})$', ref: 'Gl. 6.14/6.19, S. 165' },
      { name: 'Verankerungslänge $l_{bd}$', eq: '$l_{bd} = \\alpha_1 \\alpha_2 \\alpha_3 \\alpha_4 \\alpha_5 \\cdot l_{b,\\mathrm{rqd}} \\cdot \\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} \\ge l_{b,\\min}$', ref: 'Gl. 6.15, S. 165' },
      { name: 'Mindestlänge $l_{b,\\min}$', eq: '$\\text{Zug: } \\max\\{0{,}3\\,\\alpha_1\\alpha_4 l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\} \\;|\\; \\text{Druck: } \\max\\{0{,}6\\,l_{b,\\mathrm{rqd}};\\; 10\\,\\varnothing\\}$', ref: 'Gl. 6.16–6.17, S. 165' },
      { name: 'Versatzmaß $a_l$ & $F_{sd}$', eq: '$a_l = 0{,}5\\,z\\,(\\cot\\theta - \\cot\\alpha)\\;[\\text{Platte: } d];\\quad F_{sd} = V_{Ed}\\frac{a_l}{z} + N_{Ed} \\ge \\frac{V_{Ed}}{2}$', ref: 'Gl. 6.8–6.9, S. 164' },
      { name: 'Übergreifung $l_0$', eq: '$l_0 = \\alpha_1 \\alpha_5 \\alpha_6 \\cdot l_{b,\\mathrm{rqd}} \\cdot \\frac{A_{s,\\mathrm{erf}}}{A_{s,\\mathrm{vorh}}} \\ge l_{0,\\min} = \\max\\{0{,}3\\,\\alpha_1\\alpha_6 l_{b,\\mathrm{rqd}};\\; 15\\,\\varnothing;\\; 200\\text{ mm}\\}$', ref: 'Gl. 6.21–6.22, S. 170' },
      { name: '2-Ebenen-Mattenstoß', eq: '$l_0 = \\alpha_7 \\cdot l_{b,\\mathrm{rqd}} \\ge l_{0,\\min};\\quad 1{,}0 < \\alpha_7 = 0{,}4 + \\frac{a_{s,\\mathrm{vorh}}}{8} < 2{,}0$', ref: 'Gl. 6.23–6.25, S. 172, 182' },
      { name: 'Stabbündel', eq: '$\\varnothing_n = \\varnothing \\cdot \\sqrt{n_b} \\le 55\\text{ mm}\\; (\\varnothing \\le 28\\text{ mm},\\; n_b \\le 3\\text{ bzw. }4\\text{ bei Druck/Stoß, nur gerade!})$', ref: 'Gl. 6.26, S. 183' }
    ]
  };

  // 6 Perspektiven nach The Debriefing Cube (Katsarov et al., S. 22 & S. 365–368) – Emotionen zuerst!
  var DEBRIEFING_CUBE = [
    {
      id: 'emotions',
      icon: '❤️',
      label: '1. Emotionen',
      prompts: [
        'Welche Baustellen-Situation oder EC2-Falle hat euch am meisten überrascht, gefreut oder kurz frustriert – und warum?',
        'Wie hat sich der Moment angefühlt, als ein Schadensbild (z. B. gebogener Druckstab oder Längsriss) ausgelöst wurde?'
      ]
    },
    {
      id: 'process',
      icon: '⚙️',
      label: '2. Ablauf',
      prompts: [
        'An welchem Wendepunkt der Partie hat sich euer Bauplan geändert – und welche Rolle spielten Werkzeuge vs. EC2-Wissen?',
        'Wo im Betonquerschnitt (z. B. dicker Unterzug vs. dünne Platte) habt ihr mäßige Verbundbereiche zuerst übersehen?'
      ]
    },
    {
      id: 'goal',
      icon: '🎯',
      label: '3. Ziel',
      prompts: [
        'Wie habt ihr Sicherheit (Norm einhalten) und Wirtschaftlichkeit ($l_{bd}$ bzw. $l_0$ nicht unnötig lang) gegeneinander abgewogen?',
        'Wie kann ein Tragwerksplaner durch Stoßversatz und Stababstand ($a \\ge 8\\,\\varnothing$, $c_1 \\ge 4\\,\\varnothing$) die Übergreifungslänge um bis zu $50\\,\\%$ verkürzen?'
      ]
    },
    {
      id: 'group',
      icon: '🤝',
      label: '4. Teamdynamik',
      prompts: [
        'Wie hat euch das Peer-Audit bzw. die gemeinsame Diskussion im Team geholfen, knifflige Beiwerte ($\\alpha_1$–$\\alpha_7$) schneller zu durchschauen?',
        'Welche Rollen haben sich in eurer Gruppe ganz natürlich ergeben (Rechner, Nachschlagewerk-Profi, Detail-Prüfer)?'
      ]
    },
    {
      id: 'communication',
      icon: '💬',
      label: '5. Fachsprache',
      prompts: [
        'Erklärt einem Kommilitonen in zwei Sätzen: Warum wirkt ein Haken auf Zug entlastend ($\\alpha_1 = 0{,}7$), ist aber auf Druck nach EC2 strikt unzulässig?',
        'Warum reichen am Endauflager weder $M/z = 0$ noch bloße Geradstäbe ohne $25\\,\\%$-Mindestbewehrung und Versatzmaß $a_l$ aus?'
      ]
    },
    {
      id: 'takeaway',
      icon: '📌',
      label: '6. Klausur-Transfer',
      prompts: [
        'Was ist euer wichtigster „What now?“-Merksatz aus dieser Partie für die nächste Stahlbetonbau-II-Übung oder Klausur?',
        'Welche eine Formel oder Tabelle (Tab. 3.5, 6-9, 6-10 oder 6-11) wollt ihr nach diesem Spiel gezielt noch einmal im Skript nachschlagen?'
      ]
    }
  ];

  var DEBRIEFING_PROMPTS = DEBRIEFING_CUBE.map(function (c) { return c.prompts[0]; });

  var CONTENT_BANK = {
    DISTRICTS: DISTRICTS,
    BOARD_TILES: BOARD_TILES,
    TOOLS: TOOLS,
    DIFFICULTIES: DIFFICULTIES,
    TUHH_EVENTS: TUHH_EVENTS,
    EC2_EVENTS: EC2_EVENTS,
    EC2_EVENTS_HARD: EC2_EVENTS_HARD,
    TASKS_STAGE1: TASKS_STAGE1,
    TASKS_STAGE1_HARD: TASKS_STAGE1_HARD,
    CHALLENGES_STAGE2: CHALLENGES_STAGE2,
    CHALLENGES_STAGE2_HARD: CHALLENGES_STAGE2_HARD,
    TASKS_STAGE3: TASKS_STAGE3,
    TASKS_STAGE3_HARD: TASKS_STAGE3_HARD,
    getTaskPools: getTaskPools,
    EC2_HANDBOOK_DATA: EC2_HANDBOOK_DATA,
    DEBRIEFING_CUBE: DEBRIEFING_CUBE,
    DEBRIEFING_PROMPTS: DEBRIEFING_PROMPTS
  };

  root.CONTENT_BANK = CONTENT_BANK;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONTENT_BANK;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
