(function (root) {
  'use strict';

  var DISTRICTS = {
    d1: {
      id: 'd1',
      name: 'Verbund-Kai',
      topic: 'Verbund & Verbundbereiche',
      skriptRef: 'MB II Kap. 6.7.1, 6.7.4–6.7.5 (S. 164, 167–169); MB I Kap. 3.3.2 (S. 45–46)',
      color: '#2EC4B6',
      colorSoft: 'rgba(46, 196, 182, 0.16)',
      challengeType: 'verbund_werkstatt',
      challengeName: 'Verbund-Werkstatt'
    },
    d2: {
      id: 'd2',
      name: 'Verankerungs-Gießerei',
      topic: 'Verankerungslängen l_b,rqd & l_bd',
      skriptRef: 'MB II Kap. 6.7.1–6.7.3 (S. 165–169), Tab. 6-8 & 6-9',
      color: '#F59E0B',
      colorSoft: 'rgba(245, 158, 11, 0.16)',
      challengeType: 'verankerungs_schmiede',
      challengeName: 'Verankerungs-Schmiede'
    },
    d3: {
      id: 'd3',
      name: 'Zugkraft-Kranbrücke',
      topic: 'Zugkraftdeckung, Versatzmaß & Auflager',
      skriptRef: 'MB II Kap. 6.6 & 6.7.5 (S. 162–164, 168–169)',
      color: '#E05252',
      colorSoft: 'rgba(224, 82, 82, 0.16)',
      challengeType: 'zugkraft_kran',
      challengeName: 'Zugkraftdeckungs-Kran'
    },
    d4: {
      id: 'd4',
      name: 'Stoß-Hochhaus',
      topic: 'Übergreifungsstöße l_0 & Querbewehrung',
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

  // Alle 18 TUHH- & Hamburg-Ereigniskarten (inkl. sämtlicher Karten aus der Gruppen-Vorlage!)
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

  // EC2 Baustellen-Ereignisse & Rettungsfragen (auch für Gegenprüfung & Befreiung aus der Bib)
  var EC2_EVENTS = [
    {
      id: 'ev-1',
      district: 'd1',
      title: 'Gleitschalung am Turmkern',
      prompt: 'Am Elbtower wird im Gleitbauverfahren betoniert. Wie verändert sich die Verbundfestigkeit f_bd unabhängig von der Höhenlage?',
      options: [
        'Mäßige Verbundbedingungen: η₁ = 0,7 (−30 % gegenüber gutem Verbund)',
        'Gute Verbundbedingungen: η₁ = 1,0 wegen ständiger Verdichtung',
        'Erhöhung um +20 % durch Rüttelreibung (η₁ = 1,2)',
        'Verbundfestigkeit wird auf null gesetzt (nur Muffen erlaubt)'
      ],
      answerIdx: 0,
      formula: 'f_bd = 2,25 · η₁ · η₂ · f_ctd, η₁ = 0,7 bei Gleitbau',
      skriptRef: 'MB I S. 45 / MB II Kap. 6.7.4–6.7.5 (S. 168)',
      explanation: 'Bei Gleitschalungen entsteht Relativbewegung zwischen Schalung, Beton und Stahl während des Erhärtens → stets mäßiger Verbund (η₁ = 0,7).'
    },
    {
      id: 'ev-2',
      district: 'd2',
      title: 'Mindestverankerungslänge l_b,min beim Druckstab',
      prompt: 'Welcher Wert gilt beim DRUCKSTAB für den Term aus l_b,rqd in der Mindestverankerungslänge l_b,min?',
      options: [
        'max{0,6 · l_b,rqd; 10 Ø}',
        'max{0,3 · α₁ · α₄ · l_b,rqd; 10 Ø}',
        'max{0,3 · α₁ · α₆ · l_b,rqd; 15 Ø; 200 mm}',
        'pauschal 25 Ø unabhängig von der Betonklasse'
      ],
      answerIdx: 0,
      formula: 'l_b,min = max{0,6 · l_b,rqd; 10 Ø} (Druckstäbe, Gl. 6.17)',
      skriptRef: 'MB II Kap. 6.7.2, Gl. 6.17 (S. 165)',
      explanation: 'Für Druckstäbe gilt 0,6·l_b,rqd (mind. 10 Ø), weil die Stabspitze zusätzlich Druck auf den Beton ausübt und keine Hakenabminderung erlaubt ist.'
    },
    {
      id: 'ev-3',
      district: 'd2',
      title: 'Gebogener Druckstab im Kellereck',
      prompt: 'Auf der Baustelle wurden Druckstäbe im Fundament zur Verankerung als 90°-Winkelhaken gebogen. Was sagt EC2?',
      options: [
        'Zulässig mit α₁ = 0,7 ab c_d ≥ 3 Ø',
        'Unzulässig – gebogene Druckstäbe als Verankerung sind verboten!',
        'Zulässig ab Betonklasse C30/37 mit Querbügel',
        'Zulässig, aber nur bis Stabdurchmesser Ø 14 mm'
      ],
      answerIdx: 1,
      formula: 'Anmerkung Kap. 6.7.3: Verankerungen mit gebogenen Druckstäben unzulässig',
      skriptRef: 'MB II Kap. 6.7.3 (S. 167)',
      explanation: 'Ein gekrümmter Druckstab drückt in der Umlenkung nach außen und sprengt die Betondeckung ab → nach EC2 strikt unzulässig!'
    },
    {
      id: 'ev-4',
      district: 'd3',
      title: 'Endauflager-Zugkraft beim Balken',
      prompt: 'Wie groß ist die am Endauflager mindestens zu verankernde Zugkraft F_sd bei N_Ed = 0 (ohne Normalkraft)?',
      options: [
        'Mindestens 0,25 · V_Ed',
        'Mindestens 0,50 · V_Ed (F_sd = V_Ed · a_l/z ≥ 0,5 · V_Ed)',
        'Genau 1,00 · V_Ed unabhängig vom Fachwerkwinkel θ',
        'Null, da am gelenkigen Endauflager M_Ed = 0 ist'
      ],
      answerIdx: 1,
      formula: 'F_sd = V_Ed · a_l/z + N_Ed ≥ V_Ed / 2 (EC2 Gl. 9.3DE)',
      skriptRef: 'MB II Kap. 6.6.1, Gl. 6.9 (S. 164)',
      explanation: 'Infolge der Fachwerkwirkung (Versatzmaß a_l) bleibt auch bei M = 0 am Endauflager eine Gurtzugkraft ≥ 0,5 · V_Ed zu verankern.'
    },
    {
      id: 'ev-5',
      district: 'd3',
      title: 'Durchlaufende Feldbewehrung zum Auflager',
      prompt: 'Wie viel Prozent der maximalen Feldbewehrung eines Balkens müssen mindestens bis zu den Auflagern durchgeführt werden?',
      options: [
        'Mindestens 10 % der Feldbewehrung',
        'Mindestens 25 % der maximalen Feldbewehrung',
        'Mindestens 50 % der Feldbewehrung',
        '100 % – Bewehrungsstaffelung ist bei Balken verboten'
      ],
      answerIdx: 1,
      formula: 'Mind. 25 % der max. Feldbewehrung bis zum Auflager durchführen',
      skriptRef: 'MB II Kap. 6.7.5 (S. 169)',
      explanation: 'Mindestens 25 % der maximalen Feldbewehrung laufen bis ins Auflager durch (Schutz vor unplanmäßigen Momenten, z. B. Stützensenkung), mit mind. 10 Ø (6 Ø hinter Auflagerrand in D).'
    },
    {
      id: 'ev-6',
      district: 'd4',
      title: 'Lichter Abstand im Übergreifungsstoß',
      prompt: 'Auf dem Plan haben zwei übergreifende Stäbe Ø 20 mm einen lichten Abstand von 120 mm statt direkt anzuliegen. Wie reagiert EC2?',
      options: [
        'Kein Problem, bis 10 Ø ist kein Zuschlag nötig',
        'Ab Abstand > 4 Ø (= 80 mm) muss l_0 um die Überschreitung (+40 mm) vergrößert werden',
        'Übergreifungsstöße dürfen nur bei 0 mm Kontaktabstand gebaut werden',
        'l_0 darf wegen günstiger Betoneinschnürung um 40 mm gekürzt werden'
      ],
      answerIdx: 1,
      formula: 'Bei e > 4 Ø: l_0 um (e − 4 Ø) erhöhen (120 − 80 = +40 mm)',
      skriptRef: 'MB II Kap. 6.8.5 (S. 182)',
      explanation: 'Bis zu einem lichten Abstand von 4 Ø ist die Kraftübertragung voll gesichert. Wird 4 Ø überschritten, ist l_0 um genau diesen Mehrbetrag zu vergrößern.'
    },
    {
      id: 'ev-7',
      district: 'd4',
      title: 'Längsversatz bei gestaffelten Stößen',
      prompt: 'Welchen Mindest-Längsversatz müssen zwei benachbarte Übergreifungsstöße einhalten, um als getrennt zu gelten?',
      options: [
        'Mindestens 0,3 · l_0 zwischen den Stoßenden (Stoßabschnitt = 1,3 · l_0)',
        'Mindestens 0,1 · l_0',
        'Mindestens 2,0 · l_0',
        'Mindestens 4 Ø unabhängig von l_0'
      ],
      answerIdx: 0,
      formula: 'Längsversatz ≥ 0,3 · l_0; betrachteter Stoßabschnitt = ±0,65 · l_0 = 1,3 · l_0',
      skriptRef: 'MB II Kap. 6.8 (S. 170) & Abb. 6-31 (S. 182)',
      explanation: 'Nach EC2 Bild 8.8 (Abb. 6-31) gelten Stöße als versetzt, wenn zwischen ihren Stoßenden mindestens 0,3·l_0 Abstand liegt (Prüffenster ±0,65 l_0).'
    },
    {
      id: 'ev-8',
      district: 'd4',
      title: 'Mindestübergreifungslänge l_0,min',
      prompt: 'Welcher Absolutwert darf bei Übergreifungsstößen l_0,min nach EC2 Gl. (8.11) niemals unterschritten werden?',
      options: [
        'max{0,3 · α₁ · α₆ · l_b,rqd; 15 Ø; 200 mm}',
        'max{0,3 · α₁ · l_b,rqd; 10 Ø; 100 mm}',
        'max{0,6 · l_b,rqd; 10 Ø}',
        'pauschal 300 mm'
      ],
      answerIdx: 0,
      formula: 'l_0,min = max{0,3 · α₁ · α₆ · l_b,rqd; 15 Ø; 200 mm} (Gl. 6.22)',
      skriptRef: 'MB II Kap. 6.8, Gl. 6.22 (S. 170)',
      explanation: 'Im Gegensatz zur Verankerung (10 Ø, kein 200-mm-Fixwert) verlangt der Stoß mindestens 15 Ø und mindestens 200 mm (plus Faktor 0,3·α₁·α₆·l_b,rqd).'
    },
    {
      id: 'ev-9',
      district: 'd5',
      title: 'Stabbündel – zulässige Verankerungsform',
      prompt: 'Ein Bündel aus 3×Ø 20 mm (Ø_n = 34,6 mm) soll am Randunterzug verankert werden. Was ist zwingend zu beachten?',
      options: [
        'Nur gerade Stabverankerungen sind zulässig und c_nom > Ø_n!',
        'Alle 3 Stäbe werden gemeinsam mit einem großen 15 Ø-Haken gebogen',
        'Ø_n wird halbiert, da sich die drei Stäbe gegenseitig stützen',
        'Stabbündel sind nur bis Einzelstab Ø 16 mm zulässig'
      ],
      answerIdx: 0,
      formula: 'Ø_n = Ø · √n_b ≤ 55 mm; Ø ≤ 28 mm; c_nom > Ø_n; nur gerade Verankerung',
      skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)',
      explanation: 'Für Stabbündel sind nach Kap. 6.9.2 nur gerade Einzelstab-Verankerungen zulässig, mit c_nom > Ø_n und Ø ≤ 28 mm.'
    },
    {
      id: 'ev-10',
      district: 'd5',
      title: 'Schweißen vs. Muffen bei dynamischer Brückenlast',
      prompt: 'An der Köhlbrandbrücke wirken nicht vorwiegend ruhende (dynamische) Verkehrslasten. Warum ist Bewehrungsschweißen dort kritisch?',
      options: [
        'Wärmeeinflusszone kann Stahl verspröden; geschweißte Bewehrung ist bei dynamischen Lasten stark eingeschränkt → eher mechanische Muffenkopplung',
        'Schweißen erhöht die Betondeckung unzulässig',
        'Schweißen vergrößert α₆ auf 3,0',
        'Schweißstöße dürfen grundsätzlich nur Druckkräfte übertragen'
      ],
      answerIdx: 0,
      formula: 'DIN EN ISO 17660-1; Wärmeeinflusszone → Versprödung / Ermüdung',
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
          'Scherverbund über Beton-Konsolen zwischen den Stahlrippen (Adhäsion & Reibung weitgehend vernachlässigbar)',
          'Reiner Haftverbund durch chemische Klebewirkung des Zementleims',
          'Magnetische Anziehung zwischen Zuschlag und Bewehrung',
          'Reibungsverbund ohne Mitwirkung der Querrippen'
        ],
        answerIdx: 0,
        formula: 'Haftverbund (Adhäsion) → Reibungsverbund → Scherverbund (Rippenverzahnung)',
        skriptRef: 'MB II Kap. 6.7.1 (S. 164) & MB I Kap. 3.3.2 (S. 46)',
        hint: 'Warum haben Betonstähle überhaupt schräge Querrippen (a_R ≈ 0,05–0,08 d_s)?',
        explanation: 'Der Verbund beruht beim Rippenstahl im Wesentlichen auf dem Scherverbund: Die schrägen Rippen stützen sich über Druckstreben am umgebenden Beton ab.'
      },
      {
        id: 's1-d1-2',
        title: 'Große Stabdurchmesser Ø > 32 mm',
        prompt: 'Wie berücksichtigt die Formel für f_bd Stabdurchmesser größer als 32 mm (z. B. Ø 40 mm)?',
        options: [
          'Abminderungsbeiwert η₂ = (132 − Ø) / 100 reduziert f_bd (z. B. η₂ = 0,92 bei Ø 40)',
          'η₂ steigt auf 1,25 durch die größere Mantelfläche',
          'Es wird nur η₁ auf 0,50 halbiert',
          'Durchmesser > 32 mm haben exakt dieselbe Verbundfestigkeit wie Ø 16 mm'
        ],
        answerIdx: 0,
        formula: 'f_bd = 2,25 · η₁ · η₂ · f_ctd mit η₂ = (132 − Ø)/100 für Ø > 32 mm',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.39 (S. 45) & MB II Gl. 6.20 (S. 168)',
        hint: 'Schau dir den Faktor η₂ in Gl. (3.39) an: Für Ø ≤ 32 mm ist η₂ = 1,0.',
        explanation: 'Bei sehr dicken Stäben (Ø > 32 mm) steigt das Risiko lokaler Spaltwirkung und ungleichmäßiger Verbundspannungen → η₂ = (132 − Ø)/100 mindert f_bd ab.'
      },
      {
        id: 's1-d1-3',
        title: 'Schrägstehende Stäbe im Bauteil',
        prompt: 'Wann liegen nach EC2 Abb. 6-16 unabhängig von der Bauteilhöhe h IMMER gute Verbundbedingungen (η₁ = 1,0) vor?',
        options: [
          'Wenn der Stab beim Betonieren unter einem Winkel von 45° ≤ α ≤ 90° zur Horizontalen geneigt ist',
          'Nur bei vertikalen Stäben mit h ≤ 300 mm',
          'Bei jedem horizontalen Stab in einer Deckenplatte von 450 mm Dicke (oben)',
          'Im Gleitschalungsbau bei vertikalen Wänden'
        ],
        answerIdx: 0,
        formula: '45° ≤ α ≤ 90° → gute Verbundbedingungen für jeden Wert h (Abb. 6-16 a)',
        skriptRef: 'MB II Kap. 6.7.4, Abb. 6-16 a) (S. 168)',
        hint: 'Steil stehende Stäbe lassen aufsteigendes Bluten/Wasser leicht nach oben entweichen.',
        explanation: 'Unter Steigwinkeln 45° ≤ α ≤ 90° bilden sich unter dem Stab kaum Setzungshohlräume beim Verdichten – daher gilt für jede Höhe h guter Verbund (η₁ = 1,0).'
      }
    ],
    d2: [
      {
        id: 's1-d2-1',
        title: 'Ausnutzungsgrad A_s,erf / A_s,vorh',
        prompt: 'Wo wird der Ausnutzungsgrad der Bewehrung (A_s,erf / A_s,vorh) nach EC2 korrekt angesetzt?',
        options: [
          'Erst bei l_bd (wobei l_b,min weiterhin mit σ_sd = f_yd aus l_b,rqd berechnet wird!)',
          'Bereits bei l_b,min – man darf l_b,min direkt halbieren',
          'Überhaupt nicht – Stahl wird immer mit f_yd verankert',
          'Nur bei Betonstahlmatten, nie bei Stabstahl'
        ],
        answerIdx: 0,
        formula: 'l_b,rqd mit σ_sd = f_yd; l_bd = α₁..α₅ · l_b,rqd · (A_s,erf/A_s,vorh) ≥ l_b,min',
        skriptRef: 'MB II Kap. 6.7.2 & 6.7.5 (S. 165, 168)',
        hint: 'Achte auf die „beachte“-Zeile unter Gl. (6.17) auf Skript S. 165!',
        explanation: 'l_b,rqd in Tabellen (Tab. 6-9) und der Mindestwert l_b,min müssen stets mit σ_sd = f_yd bestimmt werden; eine geringere Stahlausnutzung reduziert nur den Produktausdruck für l_bd.'
      },
      {
        id: 's1-d2-2',
        title: 'Wann gilt α₁ = 0,7 bei Haken oder Winkelhaken?',
        prompt: 'Wann darf die Verankerungslänge eines Zugstabs mit Winkelhaken oder Haken um α₁ = 0,7 abgemindert werden?',
        options: [
          'Wenn die maßgebende Betondeckung c_d ≥ 3 Ø rechtwinklig zur Biegeebene beträgt',
          'Immer pauschal, auch wenn der Stab direkt am Bauteilrand sitzt (c_d = 1 Ø)',
          'Auch bei Druckstäben, sofern c_d ≥ 3 Ø',
          'Nur bei Verwendung von C50/60'
        ],
        answerIdx: 0,
        formula: 'Zugstab gebogen (b, c, d): α₁ = 0,7 für c_d ≥ 3 Ø, sonst α₁ = 1,0',
        skriptRef: 'MB II Kap. 6.7.3 Tabelle & Abb. 6-20 (S. 166, 170)',
        hint: 'In der Krümmung entsteht Spaltzug – ohne ausreichend Betondeckung c_d platzt der Beton ab!',
        explanation: 'Nur wenn genügend Beton seitlich/unten das Abplatzen verhindert (c_d ≥ 3 Ø), darf α₁ = 0,7 angesetzt werden; bei kleinem c_d bleibt α₁ = 1,0.'
      },
      {
        id: 's1-d2-3',
        title: 'Querbewehrung im Verankerungsbereich',
        prompt: 'Wie groß muss die Querbewehrung A_st im Verankerungsbereich eines Balkens zur Aufnahme von Querzugspannungen mindestens sein?',
        options: [
          'Mindestens ¼ der Querschnittsfläche eines verankerten Stabes (A_st ≥ 0,25 · A_s)',
          'Mindestens 100 % der Fläche aller verankerten Stäbe zusammen',
          'Bei Balken ΣA_st,min = 0 (nur bei Platten nötig)',
          'Mindestens 10 % der Betonquerschnittsfläche'
        ],
        answerIdx: 0,
        formula: 'ΣA_st,min = 0,25 · A_s (für Balken; 0 für Platten)',
        skriptRef: 'MB II Kap. 6.7.3 & 6.7.5 (S. 166, 168)',
        hint: 'Dieser Basiswert ΣA_st,min = 0,25·A_s taucht auch in λ für den Beiwert α₃ wieder auf!',
        explanation: 'Die Krafteinleitung erzeugt Spaltzug/Querzug. Balken benötigen mindestens A_st = 0,25 · A_s eines verankerten Stabes als Querbewehrung (meist durch die Bügel abgedeckt).'
      }
    ],
    d3: [
      {
        id: 's1-d3-1',
        title: 'Versatzmaß a_l bei Platten vs. Balken',
        prompt: 'Welches Versatzmaß a_l gilt nach Skript Kap. 6.6.1 generell bei Platten (ohne Querkraftbewehrung)?',
        options: [
          'Generell a_l = d (statische Nutzhöhe)',
          'Generell a_l = 0,5 · z · cot θ mit θ = 21,8°',
          'a_l = 0, da Platten keinen Risswinkel haben',
          'a_l = 2,0 · h'
        ],
        answerIdx: 0,
        formula: 'Balken: a_l = 0,5·z·(cot θ − cot α); Platten: generell a_l = d',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8 (S. 164)',
        hint: 'Bei Platten ohne Bügel bildet sich der Schubriss unter ca. 45° über die Nutzhöhe d.',
        explanation: 'Während bei Balken mit Fachwerkmodell a_l = 0,5·z·(cot θ − cot α) gilt, wird bei Platten generell a_l = d angesetzt.'
      },
      {
        id: 's1-d3-2',
        title: 'Ab welchem Punkt muss ein abgestufter Stab verankert werden?',
        prompt: 'Ab welchem Punkt muss ein abgestufter Biegezugstab gemäß Zugkraftdeckungslinie für seine volle Zugkraft verankert werden?',
        options: [
          'Ab der Stelle, an der der Stab statisch nicht mehr erforderlich ist (inkl. Versatzmaß a_l der M/z-Linie!)',
          'Ab der rechnerischen Nullstelle von M_Ed / z ohne Versatzmaß',
          'Erst ab dem Endauflager-Rand',
          'Immer in Feldmitte auf Länge l_0'
        ],
        answerIdx: 0,
        formula: 'F_s(x) = M_Ed(x ± a_l) / z + N_Ed (Abb. 6-13)',
        skriptRef: 'MB II Kap. 6.6–6.6.1, Abb. 6-13 (S. 163–164)',
        hint: 'Die gelbe Fläche der F_s-Linie in Abb. 6-13 ist gegenüber M/z horizontal um a_l verbreitert.',
        explanation: 'Durch schräge Schubrisse wird die M/z-Linie um das Versatzmaß a_l nach außen verschoben. Erst ab diesem theoretischen Endpunkt beginnt die Verankerungslänge l_bd.'
      },
      {
        id: 's1-d3-3',
        title: 'Gerade Verankerung am Zwischenauflager',
        prompt: 'Wie lang muss die Verankerungslänge eines geraden unteren Feldstabes am Zwischenauflager mindestens sein (mit/ohne Berechnung)?',
        options: [
          'Mindestens 10 Ø nach EC2 (bzw. 6 Ø hinter dem Auflagerrand in Deutschland ohne Berechnung)',
          'Mindestens 40 Ø in jedem Fall',
          'Gar nicht, da über Zwischenauflagern nur Druck herrscht',
          'Mindestens 2 Ø hinter der Stützenachse'
        ],
        answerIdx: 0,
        formula: 'Gerade Stäbe am Zwischenauflager: ≥ 10 Ø (in D: 6 Ø hinter Auflagerrand)',
        skriptRef: 'MB II Kap. 6.7.5, Abb. 6-19 (S. 169)',
        hint: 'Schau dir den Text oberhalb von Abb. 6-19 auf S. 169 an (Schutz bei Auflagersetzung/Explosion)!',
        explanation: 'Mind. 25 % der Feldbewehrung laufen zum Zwischenauflager und verankern dort mit ≥ 10 Ø (in D ≥ 6 Ø hinter dem Auflagerrand) oder werden kraftschlüssig gestoßen.'
      }
    ],
    d4: [
      {
        id: 's1-d4-1',
        title: 'Warum gilt l_0 > l_bd beim Übergreifungsstoß?',
        prompt: 'Warum ist die erforderliche Übergreifungslänge l_0 grundsätzlich größer als die Verankerungslänge l_bd eines Einzelstabes?',
        options: [
          'Weil die Kraftübertragung zwischen den beiden Stäben nur auf einer Seite des Stabes über den Beton erfolgt (zusätzlicher Beiwert α₆)',
          'Weil die Stahlfestigkeit im Stoß um 50 % abfällt',
          'Weil Beton im Stoßbereich keine Druckspannungen aufnehmen kann',
          'Weil α₁ beim Stoß immer 2,0 ist'
        ],
        answerIdx: 0,
        formula: 'l_0 = α₁ · α₅ · α₆ · l_b,rqd ≥ l_0,min (mit α₆ ≥ 1,0..2,0)',
        skriptRef: 'MB II Kap. 6.8, Gl. 6.21 (S. 170)',
        hint: 'Zwei eng nebeneinander endende Zugstäbe erzeugen im Beton erhöhte einseitige Spaltzugkräfte.',
        explanation: 'Da zwei Stäbe ihre Kräfte über denselben umgebenden Betonbereich austauschen und Spaltkräfte konzentriert auftreten, verlängert der Faktor α₆ die Verankerungslänge.'
      },
      {
        id: 's1-d4-2',
        title: 'Maximaler Stoßanteil bei versetzter Anordnung',
        prompt: 'Welche „Sollte“-Regel gilt nach Skript S. 170 für versetzt angeordnete Übergreifungsstöße auf Zug?',
        options: [
          'Der Stoßanteil in einem Querschnitt soll überall maximal 50 % betragen (besser ≤ 33 %)',
          'Es müssen immer 100 % der Stäbe am selben Schnitt gestoßen werden',
          'Höchstens 5 % der Stäbe dürfen gestoßen werden',
          'Versetzte Anordnung erhöht α₆ auf 2,0'
        ],
        answerIdx: 0,
        formula: 'versetzte Anordnung: Stoßanteil überall max. 50 % (gering belastete Bereiche)',
        skriptRef: 'MB II Kap. 6.8, Regeln zu Übergreifungsstößen (S. 170)',
        hint: 'Das reduziert die Querzug-Spaltwirkung im Beton erheblich und senkt meist auch α₆.',
        explanation: 'Stöße sollen möglichst in gering belasteten Bereichen und versetzt angeordnet werden (Stoßanteil im betrachteten Schnitt max. 50 %, bei ≤ 33 % sinkt α₆).'
      },
      {
        id: 's1-d4-3',
        title: 'Druckstoß vs. Zugstoß',
        prompt: 'Wie groß ist der Beiwert α₆ bei einem reinen DRUCKSTOSS (unabhängig vom Stoßanteil und Durchmesser)?',
        options: [
          'α₆ = 1,0 (auch bei 100 % Stoßanteil!)',
          'α₆ = 2,0 ab 50 % Stoßanteil',
          'α₆ = 1,4 für Ø ≥ 16 mm',
          'Druckstöße müssen immer geschweißt werden'
        ],
        answerIdx: 0,
        formula: 'Tab. 6-10: Druckstoß → α₆ = 1,0 (≤ 33 % und > 33 %)',
        skriptRef: 'MB II Kap. 6.8, Tab. 6-10 (S. 170)',
        hint: 'Im Druckstoß drückt das Stabende stirnseitig mit auf den Beton statt Risse aufzuziehen.',
        explanation: 'Laut Tab. 6-10 beträgt α₆ beim Druckstoß stets 1,0 – dennoch braucht ein Druckstoß ab Ø ≥ 20 mm oder Stoßanteil ≥ 25 % je einen Zusatz-Querstab außerhalb des Stoßes (4 Ø)!'
      }
    ],
    d5: [
      {
        id: 's1-d5-1',
        title: 'Direkte vs. indirekte Bewehrungsstöße',
        prompt: 'Wodurch unterscheiden sich direkte und indirekte Bewehrungsstöße in der Tragwirkung?',
        options: [
          'Direkter Stoß: Kraftfluss direkt über Verbindungsmittel (Schweißen/Muffe); Indirekter Stoß: Kraftfluss über den umgebenden Beton (Übergreifung)',
          'Direkter Stoß bedeutet Stoß in zwei Ebenen; Indirekter Stoß bedeutet Verschränkung',
          'Direkte Stöße benötigen doppelte Übergreifungslänge l_0',
          'Indirekte Stöße sind teurer und nur bei Ø > 40 mm erlaubt'
        ],
        answerIdx: 0,
        formula: 'Indirekt (Übergreifung, i. d. R. günstiger) vs. Direkt (Schweißen / Muffe)',
        skriptRef: 'MB II Kap. 6.8.5 (S. 181)',
        hint: 'Welches Verfahren wird wegen der Kosten in der Baupraxis größtenteils bevorzugt?',
        explanation: 'Beim direkten Stoß fließt die Kraft durch eine Kupplung oder Schweißnaht; beim indirekten Übergreifungsstoß wird sie über Verbund durch den Beton übertragen.'
      },
      {
        id: 's1-d5-2',
        title: 'Betonstahlmatten – Verschränkung vs. 2-Ebenen-Stoß',
        prompt: 'Was passiert bei Lagermatten, wenn der hauptsächlich verwendete Zwei-Ebenen-Stoß versehentlich in MEHR als zwei Stoßebenen überlagert wird?',
        options: [
          'Der innere Hebelarm z nimmt deutlich ab (und die Stahlausnutzung/Rissbreite wird kritisch)',
          'Die Verbundfestigkeit verdoppelt sich automatisch',
          'Es darf α₇ = 0,4 angesetzt werden',
          'Nichts, beliebig viele Matten dürfen im Kreuzstoß übereinander liegen'
        ],
        answerIdx: 0,
        formula: 'Max. 2 Stoßebenen bei Mattenstößen (Kap. 6.1.2.2 & 6.8.6)',
        skriptRef: 'MB II Kap. 6.1.2.2 (S. 153) & Kap. 6.8.6 (S. 172)',
        hint: 'Vier Lagen Mattenstähle übereinander verschieben den Schwerpunkt der oberen Bewehrung nach unten!',
        explanation: 'Bei mehr als zwei Stoßebenen sinkt der innere Hebelarm z deutlich (und bei Ausnutzung ≥ 80 % muss ohnehin die min. stat. Höhe sowie +25 % σ_s im Rissnachweis angesetzt werden).'
      },
      {
        id: 's1-d5-3',
        title: 'Schrauben, Klemmen & Stützenschuhe',
        prompt: 'Wodurch werden mechanische Verbindungen (Schraubmuffen, Klemmanschlüsse, Stützenschuhe) in Deutschland baurechtlich geregelt?',
        options: [
          'Durch Allgemeine Bauaufsichtliche Zulassungen (abZ), nicht im Detail durch DIN EN 1992-1-1',
          'Direkt durch α₇ in EC2 Tab. 8.3DE',
          'Gar nicht – sie gelten als freie Baustellenkonstruktion',
          'Ausschließlich durch DIN EN ISO 17660-1 (Schweißen)'
        ],
        answerIdx: 0,
        formula: 'Mechanische Verbindungen: Allgemeine Bauaufsichtliche Zulassung (abZ)',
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
        title: 'Unterzug am Fischmarkt (h = 700 mm)',
        concrete: 'C30/37',
        fck: 30,
        hMm: 700,
        barDistFromBottomMm: 560, // 140 mm unter OK -> oberste 300 mm -> mäßig!
        angleDeg: 0,
        isSlipform: false,
        prompt: 'Ein horizontaler Zugstab (Ø 16) liegt 140 mm unter der Oberkante des h = 700 mm hohen Unterzugs (Betonierrichtung von unten nach oben). Klicke die korrekte Verbundzone an und stelle f_bd ein!',
        hint: 'Bei h > 600 mm gehören nur die obersten 300 mm zur mäßigen Verbundzone (η₁ = 0,7; C30/37: 3,04 · 0,7 ≈ 2,13 N/mm²).',
        skriptRef: 'MB II Abb. 6-16 d) & Gl. 6.20 (S. 168)'
      },
      {
        id: 'c2-d1-2',
        title: 'Speicherstadt-Deckenplatte (h = 250 mm)',
        concrete: 'C25/30',
        fck: 25,
        hMm: 250,
        barDistFromBottomMm: 205, // oben, aber h <= 300 mm -> gut!
        angleDeg: 0,
        isSlipform: false,
        prompt: 'In einer 250 mm dicken Speicher-Deckenplatte liegt der obere Zulagestab bei y = 205 mm über Unterkante. Wähle seine Verbundzone und berechne f_bd!',
        hint: 'Bei Bauteilen mit h ≤ 300 mm herrschen ÜBERALL gute Verbundbedingungen (η₁ = 1,0; C25/30: 0,315 · 25^(2/3) = 2,69 N/mm²).',
        skriptRef: 'MB II Abb. 6-16 b) (S. 168) & MB I Tab. 3.5 (S. 45)'
      },
      {
        id: 'c2-d1-3',
        title: 'Kaimauer-Balken (h = 500 mm)',
        concrete: 'C35/45',
        fck: 35,
        hMm: 500,
        barDistFromBottomMm: 60, // in unteren 300 mm -> gut!
        angleDeg: 0,
        isSlipform: false,
        prompt: 'Der Kaimauer-Balken (h = 500 mm, C35/45) hat seine untere Hauptbewehrung 60 mm über der Schalung. Klicke den Bereich des Stabes im Querschnitt an und stelle f_bd ein!',
        hint: 'Bei 300 < h ≤ 600 mm sind die unteren 300 mm guter Verbund (η₁ = 1,0 → C35/45: 3,37 N/mm²).',
        skriptRef: 'MB II Abb. 6-16 c) (S. 168) & MB I Tab. 3.5 (S. 45)'
      }
    ],
    d2: [
      {
        id: 'c2-d2-1',
        title: 'Endauflager Alter Elbtunnel (Zugstab Ø 16)',
        concrete: 'C30/37',
        fck: 30,
        dia: 16,
        isTension: true,
        isGoodBond: true,
        cdMm: 60, // >= 3*16 = 48 -> alpha1 = 0.7 möglich!
        bendDiaFactor: 4,
        requiredForm: 'hook90', // Winkelhaken gefordert wegen Platzmangel
        allowAnyBentTension: true,
        isDirectSupport: true, // alpha5 = 2/3
        asRatio: 1.0,
        prompt: 'Verankere den ZUGSTAB Ø 16 (C30/37, guter Verbund, direkte Auflagerung α₅ = 2/3, c_d = 60 mm ≥ 3 Ø) platzsparend am Tunnelauflager: Wähle einen Winkelhaken/Haken (α₁ = 0,7), aktiviere direkte Lagerung und ziehe den Stab auf die nötige Länge l_bd!',
        hint: 'l_b,rqd = 572 mm; mit α₁ = 0,7 und α₅ = 2/3 ergibt sich l_bd = 0,7 · (2/3) · 572 ≈ 267 mm (≥ l_b,min = max{0,3·0,7·572; 160} = 160 mm).',
        skriptRef: 'MB II Kap. 6.7.2–6.7.3 & Tab. 6-9 (S. 165–169)'
      },
      {
        id: 'c2-d2-2',
        title: 'St.-Pauli-Bunker Stützenfuß (DRUCKSTAB Ø 20)',
        concrete: 'C25/30',
        fck: 25,
        dia: 20,
        isTension: false,
        isGoodBond: true,
        cdMm: 80,
        bendDiaFactor: 7,
        requiredForm: 'straight', // Gebogene Druckstäbe verboten!
        allowAnyBentTension: false,
        isDirectSupport: false,
        asRatio: 1.0,
        prompt: 'ACHTUNG DRUCKSTAB Ø 20 (C25/30, guter Verbund): Auf dem Bauplan ist fast kein Platz. Wähle die zulässige Verankerungsform und stelle l_bd ein!',
        hint: 'Gebogene Druckstäbe sind UNZULÄSSIG (Absprenggefahr)! Wähle „Gerade“ (α₁ = 1,0, α₅ = 1,0) → l_b,rqd = 807 mm (= l_bd ≥ l_b,min = 0,6·807 = 484 mm).',
        skriptRef: 'MB II Kap. 6.7.3 Anmerkung & Gl. 6.17 (S. 165–167)'
      },
      {
        id: 'c2-d2-3',
        title: 'Überseequartier-Keller Schlaufen-Ecke (Zugstab Ø 12)',
        concrete: 'C30/37',
        fck: 30,
        dia: 12,
        isTension: true,
        isGoodBond: true,
        cdMm: 45, // > 3*12 = 36 mm!
        bendDiaFactor: 15, // D >= 15 Ø -> alpha1 = 0.5 bei Schlaufe!
        requiredForm: 'loop',
        allowAnyBentTension: false,
        isDirectSupport: false,
        asRatio: 1.0,
        prompt: 'Schlaufenverankerung am Zugstab Ø 12 (C30/37, guter Verbund, c_d = 45 mm > 3 Ø, D = 15 Ø): Wähle die Schlaufenverankerung (Sonderregel α₁ = 0,5) und stelle l_bd ein!',
        hint: 'Schlaufe mit c_d > 3 Ø & D ≥ 15 Ø erlaubt α₁ = 0,5! l_b,rqd = 429 mm → 0,5 · 429 = 215 mm (≥ l_b,min = max{0,3·0,5·429; 120} = 120 mm).',
        skriptRef: 'MB II Kap. 6.7.3 (S. 166) & Tab. 6-9 (S. 169)'
      }
    ],
    d3: [
      {
        id: 'c2-d3-1',
        title: 'Binnenalster-Steg Balken (θ = 26,6° / cot θ = 2,0)',
        isSlab: false,
        zMm: 500,
        dMm: 555,
        cotTheta: 2.0,
        cotAlpha: 0,
        vEdKn: 240,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Balken mit vertikalen Bügeln (α = 90°), z = 500 mm, cot θ = 2,0, V_Ed = 240 kN. Verschiebe die Zugkraftlinie um das korrekte Versatzmaß a_l, führe mind. 25 % der 4 Feldstäbe bis zum Auflager und prüfe F_sd!',
        hint: 'a_l = 0,5 · z · cot θ = 0,5 · 500 · 2,0 = 500 mm. F_sd = 240 · (500/500) = 240 kN (≥ 0,5·240 = 120 kN). Mind. 1 von 4 Stäben (= 25 %) bis Auflager!',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164) & S. 169'
      },
      {
        id: 'c2-d3-2',
        title: 'Elbbrücken-Plattenstreifen (a_l bei Platten)',
        isSlab: true,
        zMm: 225,
        dMm: 250,
        cotTheta: 1.0,
        cotAlpha: 0,
        vEdKn: 140,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Plattenstreifen (kein Balken!) mit statischer Nutzhöhe d = 250 mm (z = 225 mm) und V_Ed = 140 kN. Stelle das Versatzmaß a_l für Platten ein, sichere den Auflager-Anteil und lies F_sd ab!',
        hint: 'Bei Platten gilt generell a_l = d = 250 mm! F_sd = max{140 · (250/225); 0,5 · 140} = 155,6 kN.',
        skriptRef: 'MB II Kap. 6.6.1 (S. 164)'
      },
      {
        id: 'c2-d3-3',
        title: 'Köhlbrandbrücken-Träger (steile Druckstrebe cot θ = 1,0)',
        isSlab: false,
        zMm: 600,
        dMm: 667,
        cotTheta: 1.0,
        cotAlpha: 0,
        vEdKn: 300,
        nEdKn: 0,
        totalFieldBars: 4,
        prompt: 'Träger mit steiler Druckstrebe θ = 45° (cot θ = 1,0, z = 600 mm, Bügel α = 90°, V_Ed = 300 kN). Stelle a_l, den Mindest-Stabanteil und die maßgebende Auflagerkraft F_sd ein!',
        hint: 'a_l = 0,5 · 600 · 1,0 = 300 mm. Rechnerisch wäre V_Ed·a_l/z = 150 kN – das entspricht genau der Untergrenze 0,5 · V_Ed = 150 kN!',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)'
      }
    ],
    d4: [
      {
        id: 'c2-d4-1',
        title: 'Michel-Glockenturm Zugstoß (4×Ø 20 mm, C30/37)',
        concrete: 'C30/37',
        fck: 30,
        dia: 20,
        isTension: true,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: false, // enger Abstand a < 8Ø
        prompt: '4 Zugstäbe Ø 20 (C30/37, guter Verbund, enger Abstand a < 8 Ø) müssen gestoßen werden. Optimiere den Stoß auf möglichst kurze Länge (≤ 33 % gestoßen statt 100 %), prüfe α₆, stelle l_0 ein und entscheide über Zusatz-Querbewehrung!',
        hint: '1 von 4 Stäben je Schnitt (= 25 % ≤ 33 %) → α₆ = 1,4 (statt 2,0!). l_0 = 1,4 · 715 = 1001 mm. Da Ø ≥ 20 mm & Stoßanteil = 25 % → ΣA_st ≥ 1,0 A_s aktivieren!',
        skriptRef: 'MB II Kap. 6.8–6.8.1, Tab. 6-10 & Tab. 6-9 (S. 169–171)'
      },
      {
        id: 'c2-d4-2',
        title: 'Telemichel Schlanker Zugstoß (Ø 12, weiter Abstand)',
        concrete: 'C30/37',
        fck: 30,
        dia: 12,
        isTension: true,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: true, // a >= 8Ø && c1 >= 4Ø -> alpha6 = 1.0!
        prompt: 'Zugstoß Ø 12 (C30/37, guter Verbund) mit großem Abstand a ≥ 8 Ø und c₁ ≥ 4 Ø! Wähle die passende Stoßanordnung (≤ 33 %, um α₆ = 1,0 zu erreichen), prüfe l_0 (≥ l_0,min) und die Querbewehrungsregel!',
        hint: 'Bei Ø < 16 mm und a ≥ 8 Ø, c₁ ≥ 4 Ø reduziert Fußnote a) Tab. 6-10 auf α₆ = 1,0 → l_0 = 1,0 · 429 = 429 mm. Bei Ø < 20 & < 25 % (oder <20 mm) reicht vorhandene Querbewehrung!',
        skriptRef: 'MB II Kap. 6.8 Tab. 6-10 Fußnote a) & Kap. 6.8.1 (S. 170–171)'
      },
      {
        id: 'c2-d4-3',
        title: 'Tanzende Türme Stützen-Druckstoß (4×Ø 25, C35/45)',
        concrete: 'C35/45',
        fck: 35,
        dia: 25,
        isTension: false,
        isGoodBond: true,
        barCount: 4,
        largeSpacing: false,
        prompt: 'DRUCKSTOSS einer Hochhausstütze (Ø 25, C35/45, guter Verbund, alle 4 Stäbe am Fuß gestoßen). Bestimme α₆ für Druck, stelle l_0 ein und schalte die nach Abb. 6-22 b) nötige Querbewehrung ein!',
        hint: 'Druckstoß: α₆ = 1,0! l_b,rqd(Ø 25, C35/45, gut) = 806 mm → l_0 = 806 mm. Da Ø ≥ 20 mm & Druckstoß: ΣA_st ≥ 1,0 A_s PLUS je 1 Zusatzstab im Abstand 4 Ø außerhalb des Stoßes!',
        skriptRef: 'MB II Tab. 6-10 (S. 170) & Abb. 6-22 b) (S. 171)'
      }
    ],
    d5: [
      {
        id: 'c2-d5-1',
        title: 'Stabbündel am Elbtower (3×Ø 20 mm)',
        subtype: 'bundle',
        concrete: 'C30/37',
        fck: 30,
        dia: 20,
        nb: 3,
        proposedCoverMm: 28,
        proposedBent: true,
        prompt: 'Inspektion am Elbtower: Ein Stabbündel aus 3×Ø 20 mm wurde mit c_nom = 28 mm und Winkelhaken geplant. Berechne Ø_n = Ø·√n_b, klicke die Bewehrungsfehler auf dem Plan an und wähle die normgerechte Ausführung!',
        hint: 'Ø_n = 20 · √3 = 34,6 mm (≤ 55 mm OK). Fehler 1: c_nom = 28 mm ≤ Ø_n (muss > 35 mm!). Fehler 2: Gebogene Bündelverankerung unzulässig → nur gerade Einzelstab-Verankerung!',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)'
      },
      {
        id: 'c2-d5-2',
        title: 'HafenCity-Dock 2-Ebenen-Mattenstoß',
        subtype: 'mesh',
        concrete: 'C25/30',
        fck: 25,
        dia: 10,
        asVorhCm2m: 6.4, // alpha7 = 0.4 + 6.4/8 = 1.2
        sqMm: 150,
        prompt: 'Zwei-Ebenen-Stoß einer Lagermatte (Ø 10 mm, C25/30, guter Verbund, a_s,vorh = 6,4 cm²/m, s_q = 150 mm). Bestimme α₇, stelle l_0 ein und wähle die Mindestübergreifungslänge der Querstäbe nach Tab. 6-11!',
        hint: 'α₇ = 0,4 + 6,4/8 = 1,2. l_b,rqd = 404 mm → l_0 = 1,2 · 404 = 485 mm. Querstäbe 8,5 < Ø 10 ≤ 12 mm → ≥ 350 mm und mind. 2 Mattenmaschen!',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 & Tab. 6-11 (S. 182–183)'
      },
      {
        id: 'c2-d5-3',
        title: 'Elphi-Kaispeicher Brückenanschluss (Schweißen vs. Muffe)',
        subtype: 'coupler',
        concrete: 'C40/50',
        fck: 40,
        dia: 28,
        prompt: 'Dynamisch beanspruchte Kranausleger-Konsole am Kaispeicher: Auf dem Plan soll Ø 28 im Biege-Bereich geschweißt (a < 4 Ø auf Außenseite) werden. Identifiziere den Normfehler und wähle die sichere Alternative!',
        hint: 'Schweißen auf der Außenseite im Biegebereich (a < 4 Ø) verlangt D ≥ 100 Ø (Innenseite 500 Ø!) und ist bei dynamischen Lasten kritisch → Schraubmuffe / Klemmanschluss mit abZ!',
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
        prompt: 'Berechne f_bd [N/mm²] für einen oberen Stab in einem h = 750 mm hohen Balken aus C30/37 (120 mm unter OK, Ø 20 mm). Gib den Wert auf 2 Nachkommastellen an.',
        expected: 2.13, // 0.315 * 0.7 * 30^(2/3) = 2.1289
        tolPct: 2.5,
        formula: 'f_bd = 0,315 · η₁ · η₂ · f_ck^(2/3) = 0,315 · 0,7 · 1,0 · 30^(2/3) = 2,13 N/mm²',
        skriptRef: 'MB II Kap. 6.7.4–6.7.5, Gl. 6.20 (S. 168) & MB I Tab. 3.5 (S. 45)',
        hint: '120 mm unter OK bei h = 750 mm liegt in den obersten 300 mm → η₁ = 0,7!',
        explanation: 'Weil h > 600 mm und der Stab in den obersten 300 mm liegt, gilt η₁ = 0,7: f_bd = 0,7 · 3,04 = 2,13 N/mm².'
      },
      {
        id: 's3-d1-2',
        type: 'numeric',
        unit: 'N/mm²',
        title: 'Bauabnahme Speicherstadt-Fleet (Ø 40 mm)',
        prompt: 'Großer Stab Ø 40 mm in C25/30 unter GUTEN Verbundbedingungen (η₁ = 1,0): Berechne f_bd [N/mm²] unter Berücksichtigung von η₂!',
        expected: 2.48, // 0.315 * 1.0 * ((132-40)/100 = 0.92) * 25^(2/3) = 2.4777
        tolPct: 2.5,
        formula: 'η₂ = (132 − 40)/100 = 0,92; f_bd = 0,315 · 1,0 · 0,92 · 25^(2/3) = 2,48 N/mm²',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.39 (S. 45)',
        hint: 'Vergiss bei Ø = 40 mm > 32 mm den Faktor η₂ = (132 − Ø)/100 = 0,92 nicht!',
        explanation: 'Aus Tab. 3.5 beträgt f_bd(C25/30, Ø ≤ 32) = 2,69 N/mm². Multipliziert mit η₂ = 0,92 ergibt sich 2,48 N/mm².'
      },
      {
        id: 's3-d1-3',
        type: 'choice',
        title: 'Bauabnahme Landungsbrücken-Kai (Rippeneinfluss)',
        prompt: 'Bei der Abnahme wird ein glatter Rundstahl statt eines gerippten B500-Stabes entdeckt. Warum darf die volle Tab.-3.5-Verbundspannung f_bd NICHT angesetzt werden?',
        options: [
          'Tab. 3.5 & Gl. 6.20 gelten nur für Rippenstahl mit ausreichender bezogener Rippenfläche f_R (Scherverbund fehlt bei Glattstahl)',
          'Glattstahl hat immer η₁ = 0,7 statt 1,0',
          'Glattstahl hat f_yk = 1000 N/mm² und überlastet den Beton',
          'Die Betondeckung verdoppelt sich automatisch bei Glattstahl'
        ],
        answerIdx: 0,
        formula: 'f_bd = 2,25 · η₁ · η₂ · f_ctd gilt nur für Betonrippenstahl (f_R)',
        skriptRef: 'MB I Kap. 3.3.2, Gl. 3.38–3.39 (S. 45–46)',
        hint: 'Adhäsion und Reibung ohne Rippen übertragen nur minimale Kräfte.',
        explanation: 'Der hohe Rechenwert f_bd (2,25·f_ctd) basiert auf der mechanischen Verzahnung der Querrippen (bezogene Rippenfläche f_R) am Beton.'
      }
    ],
    d2: [
      {
        id: 's3-d2-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Alter Elbtunnel',
        prompt: 'Berechne den Grundwert l_b,rqd [mm] für einen Stab Ø 20 mm in C30/37 bei MÄSSIGEN Verbundbedingungen (Tab. 6-9 / Gl. 6.19)!',
        expected: 1021, // Skript Tab 6-9 C30/37 mäßig Ø 20 = 1021 mm!
        tolPct: 2.0,
        formula: 'l_b,rqd = (Ø · f_yd) / (4 · f_bd) = (20 · 434,78) / (4 · 0,7 · 3,041) = 1021 mm',
        skriptRef: 'MB II Tab. 6-9 & Gl. 6.19 (S. 168–169)',
        hint: 'Guter Verbund Ø 20 in C30/37 ist 715 mm; mäßiger Verbund = 715 / 0,7.',
        explanation: 'Exakt nach Skript Tab. 6-9 (S. 169) beträgt l_b,rqd für C30/37, Ø 20 mm und mäßigen Verbund 1021 mm (statt 715 mm bei gutem Verbund).'
      },
      {
        id: 's3-d2-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme St.-Pauli-Bunker (Mindestlänge)',
        prompt: 'Ein gerader Zugstab Ø 16 mm (C40/50, guter Verbund: l_b,rqd = 472 mm) ist stark überdimensioniert (A_s,erf / A_s,vorh = 0,20, α₁ = α₄ = 1,0). Wie groß ist l_bd [mm] unter Beachtung von l_b,min?',
        expected: 160, // max(0.20*472=94.4, 0.3*472=141.6, 10*16=160) = 160 mm!
        tolPct: 2.0,
        formula: '0,20·472 = 94 mm < l_b,min = max{0,3·1,0·472; 10·16} = max{142; 160} = 160 mm',
        skriptRef: 'MB II Kap. 6.7.2, Gl. 6.15–6.16 (S. 165)',
        hint: 'Rechne erst 0,20 · 472 = 94 mm und vergleiche dann mit l_b,min = max{0,3 · l_b,rqd; 10 Ø}!',
        explanation: 'Auch bei sehr kleiner Ausnutzung (20 %) darf l_b,min nicht unterschritten werden: max{0,3·472 = 142 mm; 10·16 = 160 mm} = 160 mm ist maßgebend!'
      },
      {
        id: 's3-d2-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Überseequartier-Keller (Haken + Querdruck)',
        prompt: 'Zugstab Ø 16 mm (C25/30, guter Verbund: l_b,rqd = 646 mm) mit Winkelhaken (c_d = 55 mm ≥ 3 Ø → α₁ = 0,7) am direkten Auflager (α₅ = 2/3), A_s,erf/A_s,vorh = 1,0. Wie groß ist l_bd [mm]?',
        expected: 301, // 0.7 * (2/3) * 646 = 301.47 mm; lb_min = max(0.3*0.7*646=135.7, 160) = 160
        tolPct: 2.5,
        formula: 'l_bd = 0,7 · (2/3) · 646 = 301 mm ≥ l_b,min = 160 mm',
        skriptRef: 'MB II Kap. 6.7.2–6.7.3 & Tab. 6-9 (S. 165–169)',
        hint: 'Multipliziere 646 mm mit α₁ = 0,7 und α₅ = 2/3 (≈ 0,667) und prüfe l_b,min = 160 mm.',
        explanation: 'Winkelhaken (α₁ = 0,7) plus direkte Lagerung (α₅ = 2/3) halbieren die nötige Länge nahezu auf 301 mm (deutlich über l_b,min = 160 mm).'
      }
    ],
    d3: [
      {
        id: 's3-d3-1',
        type: 'numeric',
        unit: 'kN',
        title: 'Bauabnahme Binnenalster-Steg',
        prompt: 'Balken mit vertikalen Bügeln (α = 90°), z = 450 mm, cot θ = 2,5, V_Ed = 180 kN, N_Ed = 0. Berechne die am Endauflager zu verankernde Zugkraft F_sd [kN]!',
        expected: 225, // a_l = 0.5*450*2.5 = 562.5; F_sd = 180*(562.5/450) = 225 kN
        tolPct: 2.0,
        formula: 'a_l = 0,5 · z · cot θ = 562,5 mm; F_sd = 180 · (562,5 / 450) = 180 · 1,25 = 225 kN',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8–6.9 (S. 164)',
        hint: 'Setze a_l = 0,5 · z · cot θ in F_sd = V_Ed · a_l/z ein – das kürzt sich elegant zu 0,5 · V_Ed · cot θ!',
        explanation: 'Für α = 90° und N_Ed = 0 vereinfacht sich F_sd zu 0,5 · V_Ed · cot θ = 0,5 · 180 · 2,5 = 225 kN (≥ 0,5 · 180 = 90 kN).'
      },
      {
        id: 's3-d3-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Elbbrücken-Pfeiler (Versatzmaß)',
        prompt: 'Ein Balken hat z = 540 mm, vertikale Bügel (cot α = 0) und eine Druckstrebenneigung cot θ = 1,8. Berechne das Versatzmaß a_l [mm]!',
        expected: 486, // 0.5 * 540 * 1.8 = 486
        tolPct: 2.0,
        formula: 'a_l = 0,5 · z · (cot θ − cot α) = 0,5 · 540 · 1,8 = 486 mm',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.8 (S. 164)',
        hint: 'Bei Bügeln senkrecht zur Bauteilachse (α = 90°) ist cot α = 0.',
        explanation: 'Mit a_l = 0,5 · 540 · 1,8 = 486 mm verschiebt sich die Zugkraftdeckungslinie um fast einen halben Meter zum Auflager hin.'
      },
      {
        id: 's3-d3-3',
        type: 'choice',
        title: 'Bauabnahme Köhlbrandbrücke (Zugkraft-Falle)',
        prompt: 'An einem Einfeldträger mit V_Ed = 320 kN wird eine sehr steile Druckstrebe cot θ = 0,8 (bzw. 1,0 ohne Schräge) und geneigte Bügel (α = 60°, cot α = 0,577) angesetzt, sodass V_Ed · a_l / z = 68 kN ergibt (N_Ed = 0). Mit welcher Kraft F_sd muss das Endauflager verankert werden?',
        options: [
          '160 kN – die Mindestkraft F_sd ≥ 0,5 · V_Ed aus Gl. (6.9) wird maßgebend!',
          '68 kN – genau der Wert aus dem Fachwerkmodell genügt',
          '320 kN – immer die volle Auflagerkraft V_Ed',
          '0 kN – am Gelenk ist keine Zugkraft vorhanden'
        ],
        answerIdx: 0,
        formula: 'F_sd = max{V_Ed · a_l/z + N_Ed; 0,5 · V_Ed} = max{68; 160} = 160 kN',
        skriptRef: 'MB II Kap. 6.6.1, Gl. 6.9 (S. 164)',
        hint: 'Schau dir die rechte Ungleichung von Gl. (6.9) / EC2 Gl. 9.3DE an!',
        explanation: 'Unabhängig von geneigten Bügeln oder steilen Druckstreben fordert EC2 Gl. 9.3DE am Endauflager stets mindestens F_sd ≥ 0,5 · V_Ed = 160 kN.'
      }
    ],
    d4: [
      {
        id: 's3-d4-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Michel-Glockenturm (100-%-Zugstoß)',
        prompt: 'Zugstoß von 4×Ø 20 mm in C30/37, guter Verbund (l_b,rqd = 715 mm), ALLE 4 Stäbe im selben Schnitt gestoßen, enger Abstand (a = 4 Ø, c₁ = 2 Ø), α₁ = α₅ = 1,0, volle Ausnutzung. Berechne l_0 [mm]!',
        expected: 1430, // alpha6 = 2.0 -> 2.0 * 715 = 1430 mm (143 cm in Skript Tab. S. 173!)
        tolPct: 2.0,
        formula: 'Ø ≥ 16 mm & Stoßanteil 100 % > 33 % & enger Abstand → α₆ = 2,0; l_0 = 2,0 · 715 = 1430 mm',
        skriptRef: 'MB II Tab. 6-10 & Tabelle C30/37 (S. 170, 173)',
        hint: 'Schau in Tab. 6-10 für Ø ≥ 16 mm, Stoßanteil > 33 % (ohne Reduktions-Abstände)!',
        explanation: 'Nach Tab. 6-10 beträgt α₆ = 2,0 → l_0 = 2,0 · 715 = 1430 mm (= 143 cm in der Stoßtabelle auf S. 173).'
      },
      {
        id: 's3-d4-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Telemichel (Abstands-Reduktion α₆)',
        prompt: 'Selber Zugstoß Ø 20 mm, C30/37, guter Verbund (l_b,rqd = 715 mm), > 33 % gestoßen – diesmal jedoch mit großem Abstand a = 9 Ø ≥ 8 Ø UND Randabstand c₁ = 5 Ø ≥ 4 Ø! Berechne das reduzierte l_0 [mm]!',
        expected: 1001, // Fußnote b) in Tab. 6-10: alpha6 = 1.4 -> 1.4 * 715 = 1001 mm (100 cm in Tab. S. 173!)
        tolPct: 2.0,
        formula: 'a ≥ 8 Ø und c₁ ≥ 4 Ø → Fußnote b) Tab. 6-10: α₆ = 1,4 → l_0 = 1,4 · 715 = 1001 mm',
        skriptRef: 'MB II Tab. 6-10 Fußnote b) & Tabelle S. 173',
        hint: 'Prüfe die Fußnote unter Tab. 6-10 auf S. 170: „b) α₆ = 1,4“ statt 2,0!',
        explanation: 'Sind beide Abstandsbedingungen (a ≥ 8 Ø und c₁ ≥ 4 Ø) erfüllt, darf α₆ von 2,0 auf 1,4 reduziert werden → l_0 = 1001 mm (100 cm in Tab. S. 173).'
      },
      {
        id: 's3-d4-3',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Tanzende Türme (l_0,min)',
        prompt: 'Zugstoß Ø 12 mm in C45/55, guter Verbund (l_b,rqd = 327 mm), Stoßanteil ≤ 33 %, enger Abstand (α₆ = 1,2), jedoch A_s,erf / A_s,vorh = 0,40 (α₁ = α₅ = 1,0). Wie groß ist l_0 [mm] unter Beachtung von l_0,min?',
        expected: 200, // raw = 1.2 * 327 * 0.40 = 157 mm; l0_min = max(0.3*1.2*327 = 117.7, 15*12 = 180, 200) = 200 mm!
        tolPct: 2.0,
        formula: 'rechn. 157 mm < l_0,min = max{0,3·1,2·327 = 118; 15·12 = 180; 200} = 200 mm',
        skriptRef: 'MB II Kap. 6.8, Gl. 6.21–6.22 (S. 170)',
        hint: 'Vergleiche den abgeminderten Wert mit allen drei Termen von l_0,min in Gl. (6.22)!',
        explanation: 'Rechnerisch ergäben sich nur 157 mm und 15 Ø = 180 mm – das absolute Mindestmaß von 200 mm nach Gl. (6.22) wird maßgebend!'
      }
    ],
    d5: [
      {
        id: 's3-d5-1',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme HafenCity-Dock (2-Ebenen-Mattenstoß)',
        prompt: 'Zwei-Ebenen-Stoß einer Betonstahlmatte Ø 10 mm in C30/37, guter Verbund (l_b,rqd = 357 mm), mit a_s,vorh = 8,0 cm²/m (s_q = 150 mm). Berechne l_0 [mm] nach Gl. (6.24)!',
        expected: 500, // alpha7 = 0.4 + 8/8 = 1.4; 1.4 * 357 = 499.8 mm
        tolPct: 2.5,
        formula: 'α₇ = 0,4 + 8,0/8 = 1,4; l_0 = 1,4 · 357 = 500 mm (≥ l_0,min)',
        skriptRef: 'MB II Kap. 6.8.6, Gl. 6.24–6.25 (S. 182)',
        hint: 'Berechne zuerst α₇ = 0,4 + a_s,vorh / 8 (mit a_s,vorh in cm²/m) und multipliziere mit 357 mm.',
        explanation: 'Mit α₇ = 0,4 + 1,0 = 1,4 ergibt sich l_0 = 1,4 · 357 = 500 mm (≥ l_0,min = max{0,3·500; 200; 150} = 200 mm).'
      },
      {
        id: 's3-d5-2',
        type: 'numeric',
        unit: 'mm',
        title: 'Bauabnahme Elbphilharmonie-Speicher (Stabbündel)',
        prompt: 'Ein Stabbündel besteht aus n_b = 4 Stäben Ø 25 mm (lotrechte Druckstütze). Berechne den Vergleichsdurchmesser Ø_n [mm] und prüfe die Zulässigkeit (Ø_n ≤ 55 mm)!',
        expected: 50, // 25 * sqrt(4) = 50 mm <= 55 mm -> zulässig!
        tolPct: 2.0,
        formula: 'Ø_n = Ø · √n_b = 25 · √4 = 50,0 mm (≤ 55 mm & n_b ≤ 4 für Druck → zulässig!)',
        skriptRef: 'MB II Kap. 6.9.2, Gl. 6.26 (S. 183)',
        hint: 'Bei lotrechten Stäben unter Druck darf n_b bis zu 4 betragen; Formel: Ø_n = Ø · √n_b.',
        explanation: 'Ø_n = 25 · √4 = 50 mm (≤ 55 mm, Ø ≤ 28 mm, n_b ≤ 4 für lotrechte Druckstäbe). Die Betondeckung muss c_nom > 50 mm sein.'
      },
      {
        id: 's3-d5-3',
        type: 'choice',
        title: 'Bauabnahme Elbtower (Bündel-Falle)',
        prompt: 'Am Elbtower plant ein Kollege ein Zug-Stabbündel aus n_b = 4 × Ø 25 mm im waagerechten Unterzug (Ø_n = 50 mm ≤ 55 mm). Besteht das Detail die Bauabnahme?',
        options: [
          'NEIN – für andere Fälle als lotrechte Druckstäbe bzw. Übergreifungsstöße sind max. n_b ≤ 3 Stäbe je Bündel zulässig!',
          'JA – solange Ø_n ≤ 55 mm und Ø ≤ 28 mm eingehalten sind',
          'JA – falls die vier Stäbe mit einem gemeinsamen Haken gebogen werden',
          'NEIN – in Unterzügen darf n_b = 1 nicht überschritten werden'
        ],
        answerIdx: 0,
        formula: 'n_b ≤ 4 nur für lotrechte Stäbe unter Druck und Stäbe im Übergreifungsstoß; sonst n_b ≤ 3!',
        skriptRef: 'MB II Kap. 6.9.2 (S. 183)',
        hint: 'Lies die Bedingung für n_b direkt unter Gl. (6.26) auf Skript S. 183 genau!',
        explanation: '4 Stäbe im Bündel sind ausschließlich für lotrechte Druckstäbe oder Stäbe in einem Übergreifungsstoß zulässig – im waagerechten Zugunterzug gilt n_b ≤ 3!'
      }
    ]
  };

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
      { kind: 'Zugstoß', dia: 'Ø < 16 mm', le33: '1,2 a)', gt33: '1,4 a)' },
      { kind: 'Zugstoß', dia: 'Ø ≥ 16 mm', le33: '1,4 a)', gt33: '2,0 b)' },
      { kind: 'Druckstoß', dia: 'alle Ø', le33: '1,0', gt33: '1,0' }
    ],
    tab611: [
      { dia: 'Ø ≤ 6 mm', rule: '≥ 150 mm, mind. 1 Mattenmasche' },
      { dia: '6 mm < Ø ≤ 8,5 mm', rule: '≥ 250 mm, mind. 2 Mattenmaschen' },
      { dia: '8,5 mm < Ø ≤ 12 mm', rule: '≥ 350 mm, mind. 2 Mattenmaschen' },
      { dia: 'Ø > 12 mm', rule: '≥ 500 mm, mind. 2 Mattenmaschen' }
    ],
    formulas: [
      { name: 'Stahlfestigkeit (B500)', eq: 'f_yd = f_yk / γ_S = 500 / 1,15 ≈ 435 N/mm²', ref: 'Skript S. 36, 165' },
      { name: 'Verbundfestigkeit f_bd', eq: 'f_bd = 2,25 · η₁ · η₂ · f_ctd = 0,315 · η₁ · η₂ · f_ck^(2/3)', ref: 'Gl. 6.20, S. 168' },
      { name: 'Abminderung Ø > 32 mm', eq: 'η₂ = 1,0 (Ø ≤ 32) bzw. (132 − Ø)/100 (Ø > 32)', ref: 'MB I Gl. 3.39, S. 45' },
      { name: 'Grundwert l_b,rqd', eq: 'l_b,rqd = (Ø · σ_sd) / (4 · f_bd) [in Tab. σ_sd = f_yd]', ref: 'Gl. 6.14/6.19, S. 165' },
      { name: 'Verankerungslänge l_bd', eq: 'l_bd = α₁·α₂·α₃·α₄·α₅·l_b,rqd · (A_s,erf/A_s,vorh) ≥ l_b,min', ref: 'Gl. 6.15, S. 165' },
      { name: 'Mindestlänge l_b,min', eq: 'Zug: max{0,3·α₁·α₄·l_b,rqd; 10 Ø} | Druck: max{0,6·l_b,rqd; 10 Ø}', ref: 'Gl. 6.16–6.17, S. 165' },
      { name: 'Versatzmaß a_l & F_sd', eq: 'a_l = 0,5·z·(cot θ − cot α) [Platte: d]; F_sd = V_Ed·a_l/z + N_Ed ≥ 0,5·V_Ed', ref: 'Gl. 6.8–6.9, S. 164' },
      { name: 'Übergreifung l_0', eq: 'l_0 = α₁·α₅·α₆·l_b,rqd · (A_s,erf/A_s,vorh) ≥ l_0,min = max{0,3·α₁·α₆·l_b,rqd; 15 Ø; 200 mm}', ref: 'Gl. 6.21–6.22, S. 170' },
      { name: '2-Ebenen-Mattenstoß', eq: 'l_0 = α₇·l_b,rqd ≥ l_0,min; 1,0 < α₇ = 0,4 + a_s,vorh/8 < 2,0', ref: 'Gl. 6.23–6.25, S. 172, 182' },
      { name: 'Stabbündel', eq: 'Ø_n = Ø · √n_b ≤ 55 mm (Ø ≤ 28 mm, n_b ≤ 3 bzw. 4 bei Druck/Stoß, nur gerade!)', ref: 'Gl. 6.26, S. 183' }
    ]
  };

  var DEBRIEFING_PROMPTS = [
    'Warum wirkt ein gekrümmter Stab auf Zug entlastend (α₁ = 0,7), ist aber auf Druck nach EC2 strikt unzulässig?',
    'Wo im Betonquerschnitt (z. B. beim dicken Unterzug vs. in der dünnen Deckenplatte) verstecken sich mäßige Verbundbereiche – und welche Konsequenz hat das für die Baukosten?',
    'Wie kann ein Tragwerksplaner allein durch geschickten Stoßversatz und Stababstand (a ≥ 8 Ø, c₁ ≥ 4 Ø) die Übergreifungslänge um bis zu 50 % verkürzen?',
    'Warum reichen bei einem Balken im Auflagerbereich weder M/z = 0 noch bloße Geradstäbe ohne 25-%-Mindestbewehrung und Versatzmaß a_l aus?'
  ];

  var CONTENT_BANK = {
    DISTRICTS: DISTRICTS,
    BOARD_TILES: BOARD_TILES,
    TOOLS: TOOLS,
    TUHH_EVENTS: TUHH_EVENTS,
    EC2_EVENTS: EC2_EVENTS,
    TASKS_STAGE1: TASKS_STAGE1,
    CHALLENGES_STAGE2: CHALLENGES_STAGE2,
    TASKS_STAGE3: TASKS_STAGE3,
    EC2_HANDBOOK_DATA: EC2_HANDBOOK_DATA,
    DEBRIEFING_PROMPTS: DEBRIEFING_PROMPTS
  };

  root.CONTENT_BANK = CONTENT_BANK;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONTENT_BANK;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
