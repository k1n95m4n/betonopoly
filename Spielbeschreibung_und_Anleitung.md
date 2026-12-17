# Spielbeschreibung & Kurzanleitung: *BETONOPOLY – Verankerung & Bewehrungsstöße*

**Lehrveranstaltung:** Stahlbetonbau II (TUHH – Institut für Massivbau, Skript Prof. Dr.-Ing. L. Henze)  
**Gruppe:** `[Euren Gruppennamen eintragen]`  
**Teammitglieder:** `[Namen der Gruppenmitglieder eintragen]`  
**Abgabeformat:** Einzelne, komplett offline & CSP-sicher lauffähige HTML-Datei (`Betonopoly.html` / `index.html`)  
**Online-Link:** https://k1n95m4n.github.io/betonopoly/  
**Termin:** Abgabe bis 18.12.2026 über StudIP · Gemeinsames Spielen am 19.12.2026

---

## 1. Spielidee & Hamburg/TUHH-Welt

**BETONOPOLY** kombiniert klassische **Baustellen-Monopoly-Dynamik** auf einem kompakten 24-Felder-Rundkurs mit **5 interaktiven 64-Bit-HD-Pixel-Art-Bau-Challenges** (*Dead-Cells*-Nachtschicht-Optik mit 2.5D-Tiefe, Hamburger Nacht-Skyline samt Hafenbarkasse, plastischem 64-Bit-Augenwürfel, 2,4×-Zoom-Folgekamera und bezirksspezifischen Hamburger Wahrzeichen-Sprites) rund um die Themen **Verbund, Verankerungslängen, Zugkraftdeckung und Bewehrungsstöße** (DIN EN 1992-1-1:2011 + NA(D), Kap. 6.6–6.9 sowie Massivbau I Kap. 3.3.2).

Die **15 Hamburger Baustellen** verteilen sich auf **5 thematische EC2-Bezirke** (zusätzlich farbenblind-sicher mit `B1`–`B5` gekennzeichnet):
1. **B1 · Verbund-Kai** *(Fischmarkt-Kaimauer · Speicherstadt-Fleet · Landungsbrücken-Kai)* → Haft-/Scherverbund, $f_{bd}$, gute vs. mäßige Verbundbereiche (Abb. 6-16)
2. **B2 · Verankerungs-Gießerei** *(Alter Elbtunnel · St.-Pauli-Bunker · Überseequartier-Keller)* → $l_{b,\mathrm{rqd}}$, $l_{bd}$, $\alpha_1$–$\alpha_5$, Verbot gebogener Druckstäbe
3. **B3 · Zugkraft-Kranbrücke** *(Binnenalster-Steg · Elbbrücken-Pfeiler · Köhlbrandbrücke)* → Zugkraftdeckungslinie, Versatzmaß $a_l$, $F_{sd} \ge 0{,}5\,V_{Ed}$, $25\,\%$-Auflagerregel
4. **B4 · Stoß-Hochhaus** *(Michel-Glockenturm · Telemichel · Tanzende Türme)* → Übergreifungslängen $l_0$, Tab. 6-10 ($\alpha_6$), Längsversatz, Querbewehrung $\Sigma A_{st}$
5. **B5 · Sonderstoß-Werft** *(HafenCity-Dock · Elbphilharmonie-Speicher · Elbtower)* → direkte/indirekte Stöße, 2-Ebenen-Mattenstöße ($\alpha_7$), Schweißen/Muffen, Stabbündel ($\varnothing_n$)

Auf den **Ereignis- & Eckfeldern** (alle mit eigenen 64-Bit-Feld-Icons und 64-Bit-TUHH-Karten-Vignetten) trifft echtes Baustellen-Wissen auf den **TUHH-Campus-Humor** (*Zweitversuch*, *Moodle ist down*, *Der Bandwurm*, *Audimax*, *Mensa-Experiment*, *Baustatik-Vorzeichenfehler*, *Prüfungsamt / TUHH-Bibliothek*, *AStA-Rettung* sowie *Harburg-S-Bahn-Störung* und *Sturmflut am Fischmarkt*). Bei harten Strafen lassen sich Nachteile stets über eine **EC2-Rettungsfrage** abwenden!

---

## 2. Spielmodi, 64-Bit-Spielfiguren, Ausbaustufen & Goldene Auszeichnungen

* **Vier Spielmodi:**
  * **Hot-Seat (2–4 Spieler:innen / Teams)** am Beamer oder Laptop – mit **Anti-Spoiler-Pool**, laufzeitgemischten Antwortoptionen und **Peer-Audit (Prüfstatiker-Gegenprüfung)**, bei dem Mitspielende bei einem Fehler eine frische EC2-Prüffrage für +30.000 € lösen dürfen.
  * **Koop-Konsortium (2–4 Teams gemeinsam):** Alle Teams teilen die Baustellen ohne Miete und bauen gemeinsam **4 Großbaustellen ★** (14 Runden: 6 ★) bei ≥ 65 % Team-EC2-Quote fertig.
  * **Solo gegen 1–3 KI-Bauunternehmen** (*Ersti*, *Bauleiter*, *Prüfstatiker*).
  * **Solo-Bauleiter** (ohne KI-Wartezeit gegen das Rundenlimit).
* **8 einzigartige 64-Bit-Spielfiguren (Charakterauswahl vor dem Spielstart):**
  * Direkt nach „Baustelle eröffnen“ wählen alle menschlichen Spieler:innen nacheinander (in allen Modi; KI-Gegner erhalten automatisch freie Figuren) eine einzigartige 32×44-64-Bit-Spielfigur mit animierter Vorschau, Kurzprofil und Motto (rein kosmetisch für **100 % Chancengleichheit**, authentische Farben kombiniert mit deutlichem Teamfarben-Sockel, Leuchtring & `#1–#4`-Badge):
  * **Beton-Fiete** *(Hamburger Polier)* · **Campus-Klara** *(TUHH-Studierende)* · **Stahl-Svenja** *(Eisenflechterin)* · **Kran-Hinnerk** *(Hafen-Kranführer)* · **Elphi-Elena** *(HafenCity-Architektin)* · **Möwe Mörtel** *(Hamburger Baustellen-Möwe)* · **B500B-Bot** *(Vermessungs-Roboter)* · **Professor-Lukas** *(Massivbau-Professor mit Beton-Spannungs-Dehnungs-Diagramm)*.
* **Zwei wählbare Aufgaben-Schwierigkeiten (110 Aufgaben insgesamt):**
  * **📘 Basis (Einstieg – vorausgewählt):** 55 bewährte Grundlagenaufgaben über alle 4 Aufgabenbereiche (10 EC2-Checks, 15× Stufe 1, 15× Stufe 2, 15× Stufe 3); im Wettkampf **45 s** (Multiple Choice) bzw. **75 s** (Stufe 2 & 3).
  * **🔥 Vertiefung (Klausur & Lernkarte):** 55 komplett neue, anspruchsvolle Aufgaben auf Basis der *Massivbau-II*-Lernkarte *Verankerung & Übergreifung* (Versuchsbalken $b/h = 200/300\text{ mm}$, $1\,\varnothing\,16$, $l_0 = 800\text{ mm}$, 4-Punkt-Biegung $M_{Rd} \to V_{Ed} \to F_{Ed} \to l_{bd,\mathrm{dir}}$), inkl. Kraftfluss-/Spaltrisslogik, Basis-EC2-Vergleich ($\alpha_2$, $\alpha_3$), Versuchsprognose ($f_{bm} = 2{,}25\,\eta_1\eta_2\,f_{ctm}$) und Rückwärtsrechnungen ($\sigma_{sd}$). In Stufe 2 greifen reduzierte Canvas-Hilfslinien (z. B. verdeckte 300-mm-Verbundgrenze bis zur Abgabe/Spickzettel, ungespoilerte Mattenlänge) sowie Zusatzparameter ($\eta_2$ bei $\varnothing > 32$, $c_d < 3\varnothing$-Falle, geneigte Bügel $\cot\alpha$, $N_{Ed}$, $e > 4\varnothing$, $4\times\varnothing 25$-Zugbündel, 3-Ebenen-Mattenstoß); im Wettkampf **60 s** (MC) bzw. **120 s** (Stufe 2 & 3).
  * Ein HUD-Badge in der Topbar zeigt das aktive Niveau (`Basis` / `Vertiefung`), welches in Autosave (`localStorage`) sowie im Abschlussbericht/Markdown-Export festgehalten wird.
* **3 Ausbaustufen & 1× freier Ausbau vor jedem Wurf:**
  * **Stufe 1 (Fundament)** – Sichtprüfung → **Stufe 2 (Bewehrung)** – interaktive 64-Bit-Canvas-Challenge (inkl. **+20.000 € Material-Effizienz-Bonus** bei optimaler Länge $\le 108\,\%$ Soll) → **Stufe 3 (Bauabnahme ★)** – EC2-Rechnung oder Prüfungsfalle.
  * Vor jedem Würfelwurf darf jedes Team **1× eine eigene Baustelle** (im Koop jede Team-Baustelle) direkt ausbauen – so werden auch in einer 8-Runden-Seminarpartie zuverlässig Stufe-2-Challenges und Stufe-3-Großbaustellen ★ erreicht!
* **Spieldauer:** **Schnellpartie (8 Runden, ca. 10–15 Min.)** für die Lehrveranstaltung am 19.12. oder **Standardpartie (14 Runden, ca. 20–30 Min.)**. Sofortsieg bei **3 fertigen Großbaustellen ★** (Koop: 4 ★).
* **Trophäen auf dem 64-Bit-Siegertreppchen:**
  * **🏆 Goldener Bauhelm:** Gesamtsieg nach Bauwert (Baukasse + Grundstücke + Ausbaustufen + Großbaustellen-Boni − Baukredite; Solo ab Gold-Rang; Koop bei gemeinsamem Ziel).
  * **🦺 Goldene Warnweste:** Sonderpreis *„EC2-Sicherheits-Champion“* für die höchste fachliche Trefferquote (mind. 3 beantwortete Aufgaben; Solo ab ≥ 55 %; Koop ab ≥ 65 % Team-Quote).

---

## 3. Didaktische Begründung (*Katsarov et al.*)

* **Aktives Handeln & neutrale Problemstellung** *(Vogel et al., 2006; Sitzmann, 2011)*: Alle 5 interaktiven Bau-Challenges starten mit neutralen Standardwerten. Lernende tippen Verbundzonen direkt im Querschnitt an, wählen Verankerungsformen, verschieben die Zugkraftlinie um $a_l$ und balancieren Sicherheit gegen Wirtschaftlichkeit (+20.000 € Spar-Bonus).
* **Bedeutungsvolles, unmittelbares Feedback** *(Clark et al., 2016)*: Bei jedem Fehler erscheint ein animiertes **Schadensbild** inkl. Rissverlauf & 250-ms-Erschütterung (Setzungslunker, Absprengen der Betondeckung bei gebogenem Druckstab, Biege-Schubriss, Längs-Spaltriss) plus exakt gesetzter KaTeX-Formel und Skript-Seitenzahl; Tipps im Modus *Vertiefung* nennen gezielt das Berechnungsprinzip ohne Endergebnis-Spoiler.
* **Soziale Interaktion & Flow ohne Frust** *(Wouters et al., 2013)*: Wahl zwischen Wettkampf-Hot-Seat mit **Peer-Audit** und **Koop-Konsortium**, umschaltbar zwischen **Lern-Modus** (ohne Timer + Tipps) und **Wettkampf-Modus** (Timer je Schwierigkeitsgrad); zinsfreier Baukredit und Autosave (`localStorage`) verhindern Frust oder Datenverlust.
* **Strukturiertes 6-Perspektiven-Debriefing** *(Crookall, 2010; Sterzl, S. 22; The Debriefing Cube, S. 365–368)*: Nach der animierten 64-Bit-Siegerehrung in der Brettmitte folgt der **Bauabnahme-Bericht** (inkl. Schwierigkeits-Badge) mit 5-Themen-Ampel, persönlichen Fehler-Merksätzen, einem interaktiven **6-Perspektiven-Debriefing-Cube** (startet bewusst bei *1. Emotionen* → *2. Ablauf* → *3. Ziel* → *4. Teamdynamik* → *5. Fachsprache* → *6. Klausur-Transfer*) und direktem **Markdown-Lernbericht-Export** (`Betonopoly_Lernbericht.md`).

---

## 4. Kurzanleitung für den 19.12.2026

1. Datei `Betonopoly.html` (bzw. `index.html`) per Doppelklick im Browser öffnen – oder mobil/am Laptop direkt über GitHub Pages spielen (komplett offline- & Touch-fähig).
2. Modus (*Hot-Seat*, *Koop-Konsortium*, *Solo vs. KI* oder *Solo-Bauleiter*), *Schnellpartie (8 Runden)*, **Aufgaben-Schwierigkeit** (*Basis (Einstieg)* oder *Vertiefung (Klausur & Lernkarte)*) sowie *Lern-/Wettkampf-Modus* wählen und **„🚀 Figuren wählen & Starten!“** klicken. Anschließend wählt jede:r eine der **8 64-Bit-Spielfiguren** (oder startet mit „⚡ Alle zufällig & direkt starten“). Beim ersten Start erscheint eine kompakte 1-Seiten-Kurzanleitung.
3. Vor dem Wurf optional 1× eine eigene Baustelle auf Stufe 2 oder 3 ★ ausbauen, dann mit **Klick** oder **`Leertaste`** würfeln (die 64-Bit-Würfel-Arena & 2,4×-Zoom-Folgekamera begleiten jeden Zug!).
4. Jederzeit per Taste **`T`** das **EC2-Taschenbuch** (inkl. vollständiger Tab. 3.5, 6-8, 6-9, 6-10, 6-11), per Taste **`C`** den CSP-sicheren **EC2-Rechner** und per **`Esc`** offene Fenster schließen – über **„🎯 Training“** bzw. **„🔍 Prüfmodus“** lassen sich alle *Basis*- und *Vertiefung*-Challenges gezielt filtern und im Seminar vorführen.
