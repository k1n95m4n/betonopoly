# BETONOPOLY – Verankerung & Bewehrungsstöße (Hamburg & TUHH Edition)

64-Bit-HD-Pixel-Art-Brettspiel (*Dead-Cells*-Nachtschicht-Optik mit 2.5D-Tiefe) für die Lehrveranstaltung **Stahlbetonbau II** am Institut für Massivbau der TUHH (Skript Prof. Dr.-Ing. L. Henze, **DIN EN 1992-1-1:2011 + NA(D)**, Kap. 6.6–6.9 & Massivbau I Kap. 3.3.2).

## Live spielen & Schnellstart
- **Online (GitHub Pages):** https://k1n95m4n.github.io/betonopoly/
- **Offline spielen:** [Betonopoly.html](Betonopoly.html) (oder [index.html](index.html)) per Doppelklick in jedem modernen Browser öffnen – **100 % offline & CSP-sicher** (0 externe URLs/Fonts/Skripte, kein `eval`/`Function`).
- **4 Spielmodi & 64-Bit-Charakterauswahl:** Hot-Seat (inkl. Peer-Audit), **Koop-Konsortium** (gemeinsam 4 Großbaustellen ★ mit ≥ 65 % EC2-Quote), Solo gegen KI (*Ersti* / *Bauleiter* / *Prüfstatiker*) und Solo-Bauleiter. Vor jeder Partie wählen alle Spieler:innen eine einzigartige aus **8 handgefertigten 64-Bit-Spielfiguren** (*Beton-Fiete*, *Campus-Klara*, *Stahl-Svenja*, *Kran-Hinnerk*, *Elphi-Elena*, *Möwe Mörtel*, *B500B-Bot* und *Professor-Lukas* mit Beton-Spannungs-Dehnungs-Diagramm – 100 % Chancengleichheit, authentische Farben + Teamfarben-Sockel & `#1–#4`-Badge).
- **2 Schwierigkeitsstufen (110 Aufgaben):** Bei Spielstart wählbar zwischen **Basis (Einstieg)** (55 bewährte Grundlagenaufgaben; Wettkampf-Timer 45 s / 75 s) und **Vertiefung (Klausur & Lernkarte)** (55 neue Mehrstufen-, Rückwärts-, Kraftfluss- & *Versuchsbalken*-Aufgaben nach Massivbau-II-Lernkarte; reduzierte Canvas-Hilfslinien, Zusatzparameter $\eta_2$/$c_d$/$e$/$N_{Ed}$/$\cot\alpha$ & Wettkampf-Timer 60 s / 120 s) – inklusive Umschalter in *Training* und *Prüfmodus* sowie HUD-Badge & Autosave-Sicherung.
- **Didaktik & Technik (64-Bit & P0–P2):** 1× freier Baustellen-Ausbau vor jedem Wurf, gemischte Multiple-Choice-Optionen, neutrale Startwerte & Material-Effizienz-Bonus (+20.000 €) in den 5 interaktiven 64-Bit-Challenges, Offline-KaTeX, 2×-HD-Spielbrett mit plastischem 64-Bit-Würfel & 2,4×-Zoom-Folgekamera, 32×44-64-Bit-Spielfiguren & 32×28-Wahrzeichen, animierte Siegerehrung in der Brettmitte (Feuerwerk, 3-Stufen-Siegertreppchen & persönliche Übergabe von Bauhelm und Warnweste durch den 64-Bit-TUHH-Prüfstatiker), 64-Bit-TUHH-Ereignisvignetten, 6-Perspektiven-Debriefing-Cube (Start bei Emotionen) inkl. Markdown-Lernbericht, Autosave (`localStorage`) sowie Tablet-/Smartphone-Support.

## Entwickler-Build & Tests
```bash
node build.mjs                  # bündelt 18 Module in index.html und Betonopoly.html
node tests/verify_ec2.mjs       # verifiziert Tab. 3.5, 144 Tab.-6-9-Werte, NA(D), 110 Aufgaben, Parser, Sprites & Psychometrie
python3 tests/verify_browser.py # Playwright Desktop (1280x720) & Mobile (390x844) End-to-End-Tests
```

## Enthaltene Abgabedokumente
- `Betonopoly.html` / `index.html` – Eigenständige Single-File-HTML-Spieldatei
- `Spielbeschreibung_und_Anleitung.md` – Spielbeschreibung, Didaktik (*Katsarov et al.*) & Kurzanleitung
- `Inhaltliche_Pruefnotiz_Vorlage.md` – Geprüfte EC2-Formel- & Aufgaben-Checkliste
- `Lerntagebuch_Vorlage.md` – Vorlage für das Entwicklungs-Lerntagebuch
