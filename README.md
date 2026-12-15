# BETONOPOLY – Verankerung & Bewehrungsstöße (Hamburg & TUHH Edition)

32-Bit-Pixel-Art-Brettspiel (*Dead-Cells*-Nachtschicht-Optik) für die Lehrveranstaltung **Stahlbetonbau II** am Institut für Massivbau der TUHH (Skript Prof. Dr.-Ing. L. Henze, **DIN EN 1992-1-1:2011 + NA(D)**, Kap. 6.6–6.9 & Massivbau I Kap. 3.3.2).

## Schnellstart
- **Direkt spielen:** [Betonopoly.html](Betonopoly.html) (oder [index.html](index.html)) per Doppelklick in jedem modernen Browser öffnen – **100 % offline lauffähig** ohne externe Skripte, Fonts oder Server.
- **Entwickler-Build & Tests:**
  ```bash
  node build.mjs                # erzeugt index.html und Betonopoly.html
  node tests/verify_ec2.mjs     # verifiziert Tab. 3.5, Tab. 6-9, Tab. 6-10 & alle Aufgaben
  python3 tests/verify_browser.py
  ```

## Enthaltene Abgabedokumente
- `Betonopoly.html` / `index.html` – Eigenständige Single-File-HTML-Spieldatei
- `Spielbeschreibung_und_Anleitung.md` – Spielbeschreibung, Didaktik (*Katsarov et al.*) & Kurzanleitung
- `Inhaltliche_Pruefnotiz_Vorlage.md` – Geprüfte EC2-Formel- & Aufgaben-Checkliste
- `Lerntagebuch_Vorlage.md` – Vorlage für das Entwicklungs-Lerntagebuch
