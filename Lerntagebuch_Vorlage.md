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
* Automatisierte Überprüfung aller Normtabellen und Basis-Aufgaben via `node tests/verify_ec2.mjs` (144/144 Tab.-6-9-Werte und 55 Basis-Aufgaben verifiziert).
* Automatisierter Browser-Test mit Playwright/Chromium bei 1280×720 (Beamer) und 390×844 (Mobil) über alle Modi, alle 5 Challenges, Ereigniskarten-Rettung, Taschenbuch, Rechner, Prüfmodus und Siegerehrung ohne Konsolenfehler.
* Visuelle Nachbesserungen anhand der Screenshots (Positionierung der Zonentexte in der Verbund-Werkstatt, Figurenabstand auf Sonderfeldern, kompakte Tab.-6-9-Spaltenbreite, Podiums-Zentrierung).

## Phase 5 & 6: 64-Bit-Upgrade, Siegerehrung & Charakterauswahl
* Ausbau der Pixel-Engine auf 64-Bit-HD-Pixel-Art (`2×`-Brettbuffer, `32×44`-Spielfiguren, `32×28`-Hamburger Wahrzeichen, 2.5D-Augenwürfel, CAD-Texturen) sowie animierte Siegerehrung in der Brettmitte inkl. persönlicher Übergabe von *Goldenem Bauhelm* und *Goldener Warnweste*.
* Erweiterung auf acht einzigartige, rein kosmetische Spielfiguren inkl. *Professor-Lukas* ($\sigma$-$\varepsilon$-Betondiagramm), HUD-Portraits und Rückwärts-kompatiblem Autosave (`localStorage`).

## Phase 7: Schwierigkeitsstufen & Vertiefung (Klausur & Lernkarte MB II)
* Einführung einer zweiten, bei Spielstart wählbaren Schwierigkeitsstufe (**📘 Basis (Einstieg)** als Vorauswahl vs. **🔥 Vertiefung (Klausur & Lernkarte)**) mit **55 komplett neuen Aufgaben** (gesamt **110 Aufgaben**) über alle vier Bereiche (*EC2-Checks*, *Stufe 1*, *Stufe 2*, *Stufe 3*).
* Integration der *Massivbau-II*-Lernkarte (*Versuchsbalken* $b/h=200/300\text{ mm}$, $1\,\varnothing 16$, $l_0=800\text{ mm}$ mit $\alpha_6=1{,}4$, 4-Punkt-Biegung $M_{Rd}\to V_{Ed}\to F_{Ed}\to l_{bd,\mathrm{dir}}$), Basis-EC2-Vergleich ($\alpha_2$, $\alpha_3$), Versuchsprognose ($f_{bm} = 2{,}25\,\eta_1\eta_2\,f_{ctm}$) und Rückwärtsrechnung ($\sigma_{sd}$) über vier neue Helfer in `src/ec2_engine.js`.
* Vertiefung der 5 Canvas-Challenges (ausblendbare 300-mm-Verbundgrenze bis Abgabe/Spickzettel, $\eta_2$ bei $\varnothing>32$, $c_d < 3\varnothing$-Falle, geneigte Bügel $\cot\alpha$ & $N_{Ed}$, $e > 4\varnothing$, $4\times\varnothing 25$-Zugbündel, 3-Ebenen-Mattenstoß), längere Wettkampf-Timer (**60 s** MC / **120 s** Stufe 2 & 3), HUD-Badge sowie Schwierigkeits-Umschalter in *Training*, *Prüfmodus* und Markdown-Export.
* Volle Verifikation über `node tests/verify_ec2.mjs` (inkl. Psychometrie für *Basis*, *Vertiefung* & *Gesamt*) und `python3 tests/verify_browser.py` (Desktop 1280×720 & Mobil 390×844).
