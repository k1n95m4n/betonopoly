# BETONOPOLY – Verankerung & Bewehrungsstöße (Hamburg & TUHH Edition)

32-Bit-Pixel-Art-Brettspiel (*Dead-Cells*-Nachtschicht-Optik) für die Lehrveranstaltung **Stahlbetonbau II** am Institut für Massivbau der TUHH (Skript Prof. Dr.-Ing. L. Henze, **DIN EN 1992-1-1:2011 + NA(D)**, Kap. 6.6–6.9 & Massivbau I Kap. 3.3.2).

## Live spielen & Schnellstart
- **Online (GitHub Pages):** https://k1n95m4n.github.io/betonopoly/
- **Offline spielen:** [Betonopoly.html](Betonopoly.html) (oder [index.html](index.html)) per Doppelklick in jedem modernen Browser öffnen – **100 % offline & CSP-sicher** (0 externe URLs/Fonts/Skripte, kein `eval`/`Function`).
- **4 Spielmodi:** Hot-Seat (inkl. Peer-Audit), **Koop-Konsortium** (gemeinsam 4 Großbaustellen ★ mit ≥ 65 % EC2-Quote), Solo gegen KI (*Ersti* / *Bauleiter* / *Prüfstatiker*) und Solo-Bauleiter.
- **Didaktik & Technik (P0–P2):** 1× freier Baustellen-Ausbau vor jedem Wurf, gemischte Multiple-Choice-Optionen, neutrale Startwerte & Material-Effizienz-Bonus (+20.000 €) in den 5 interaktiven 32-Bit-Challenges, Offline-KaTeX, 32-Bit-Würfel & 2,4×-Zoom-Folgekamera, vergrößerte 16×22-Pixel-Art-Spielfiguren, animierte Siegerehrung in der Brettmitte (Feuerwerk, 3-Stufen-Siegertreppchen & persönliche Übergabe von Bauhelm und Warnweste durch den TUHH-Prüfstatiker), TUHH-Ereignisvignetten, 6-Perspektiven-Debriefing-Cube (Start bei Emotionen) inkl. Markdown-Lernbericht, Autosave (`localStorage`) sowie Tablet-/Smartphone-Support.

## Entwickler-Build & Tests
```bash
node build.mjs                # bündelt 18 Module in index.html und Betonopoly.html
node tests/verify_ec2.mjs     # verifiziert Tab. 3.5, Tab. 6-9, NA(D), Parser, Sprites & Psychometrie
python3 tests/verify_browser.py # Playwright Desktop (1280x720) & Mobile (390x844) End-to-End-Tests
```

## Enthaltene Abgabedokumente
- `Betonopoly.html` / `index.html` – Eigenständige Single-File-HTML-Spieldatei
- `Spielbeschreibung_und_Anleitung.md` – Spielbeschreibung, Didaktik (*Katsarov et al.*) & Kurzanleitung
- `Inhaltliche_Pruefnotiz_Vorlage.md` – Geprüfte EC2-Formel- & Aufgaben-Checkliste
- `Lerntagebuch_Vorlage.md` – Vorlage für das Entwicklungs-Lerntagebuch
