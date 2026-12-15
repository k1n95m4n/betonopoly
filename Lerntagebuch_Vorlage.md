# Lerntagebuch: Entwicklungsüberblick (*BETONOPOLY – Verankerung & Bewehrungsstöße*)

**Lehrveranstaltung:** Stahlbetonbau II (TUHH – Institut für Massivbau)  
**Gruppe:** `[Gruppenname eintragen]`  
**Abgabe:** bis 18.12.2026 · Gemeinsames Spielen am 19.12.2026

---

## Phase 1: Ordneranalyse, Didaktik & Themenfestlegung
* Sichtung der Aufgabenstellung, der beiden Vorlesungsskripte (*Massivbau I* & *Massivbau II*, Kap. 6.6–6.9) sowie der Literatur-Sammlung *Games for Higher Education* (*Katsarov et al.*).
* Ableitung zentraler Lernspiel-Kriterien: aktives Entscheiden statt bloßes Quizzen (*Vogel et al.*), sofortiges mechanisches Feedback mit Skript-Seite (*Clark et al.*), Vermeidung von Frust durch umschaltbaren Lern-/Wettkampf-Modus und zinsfreien Baukredit, sowie strukturiertes Abschluss-Debriefing (*Crookall / The Debriefing Cube*).
* Konzeption eines kompakten 24-Felder-Baustellen-Monopolys mit 5 EC2-Bezirken (*Verbund-Kai*, *Verankerungs-Gießerei*, *Zugkraft-Kranbrücke*, *Stoß-Hochhaus*, *Sonderstoß-Werft*) als Hamburger Bauwerke und 18 TUHH-Campus- & Hamburg-Ereigniskarten (inkl. optionaler EC2-Rettungsfragen).

## Phase 2: Fachliche Modellierung & EC2-Engine (`src/ec2_engine.js`)
* Exakte Abbildung aller Berechnungsregeln nach DIN EN 1992-1-1 + NA(D) (S. 162–183): Verbundfestigkeit $f_{bd}$, Verbundbereiche nach Betonierrichtung & Höhe (Abb. 6-16), Grund- und Bemessungswerte $l_{b,rqd} / l_{bd}$ mit $l_{b,\min}$ und Verbot gebogener Druckstäbe, Versatzmaß $a_l$ & $F_{sd} \ge 0{,}5\,V_{Ed}$, Übergreifungslängen $l_0$ mit $\alpha_6$ (Tab. 6-10) & Querbewehrung sowie Mattenstöße ($\alpha_7$, Tab. 6-11) und Stabbündel ($\varnothing_n \le 55\text{ mm}$).
* Bei der Prüfung gegen Skript Tab. 6-9 zeigte sich, dass das Skript intern mit $f_{yd} = 500/1{,}15 \approx 434{,}78\text{ N/mm}^2$ rechnet; die Übernahme dieses exakten Quotienten in `EC2_ENGINE` sorgt für $\le 1\text{ mm}$ Übereinstimmung über alle 144 Tabellenwerte.

## Phase 3: 32-Bit-Pixel-Art & interaktive Bau-Challenges
* Gestaltung eines kontraststarken *Dead-Cells*-Nachtschicht-Looks mit prozeduralen 32-Bit-Pixel-Art-Sprites (Hamburger Hafen-Skyline mit Elbphilharmonie, Michel, Köhlbrandbrücke, Turmkran & Schweißfunken; 3 Ausbaustufen je Baustelle; 4 Bauarbeiter-Figuren; **Goldener Bauhelm** & **Goldene Warnweste** auf dem Siegertreppchen).
* Entwicklung von 5 eigenständigen Canvas-Challenges für Stufe 2 sowie Unterstützung für Hot-Seat (2–4), Solo vs. KI und reines Solo-Spiel.
* Integration von EC2-Taschenbuch (`T`), Mini-Rechner (`C`), Direkt-Übungsmodus und eingebautem Prüfmodus in einer komplett offline lauffähigen Einzel-HTML-Datei (`Betonopoly.html` / `index.html`).

## Phase 4: Automatisierte Prüfung & Visuelle Verifikation
* Automatisierte Überprüfung aller Normtabellen und Aufgaben via `node tests/verify_ec2.mjs` (144/144 Tab.-6-9-Werte und 45 Aufgaben verifiziert).
* Automatisierter Browser-Test mit Playwright/Chromium bei 1280×720 (Beamer) und 1440×900 über alle 3 Modi, alle 5 Challenges, Ereigniskarten-Rettung, Taschenbuch, Rechner, Prüfmodus und Siegerehrung ohne Konsolenfehler.
* Visuelle Nachbesserungen anhand der Screenshots (Positionierung der Zonentexte in der Verbund-Werkstatt, Figurenabstand auf Sonderfeldern, kompakte Tab.-6-9-Spaltenbreite, Podiums-Zentrierung).
