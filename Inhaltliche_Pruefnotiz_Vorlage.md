# Vorlage: Notiz zur inhaltlichen Prüfung (*BETONOPOLY*)

**Bezugsgrundlage:** Skript *Stahlbetonbau II* (Prof. Dr.-Ing. L. Henze, Stand Okt. 2026, Kap. 6.6–6.9, S. 162–183) und *Stahlbetonbau I* (Kap. 3.3.2, S. 45–46), **DIN EN 1992-1-1:2011 + NA(D)**.  
**Hinweis:** Sämtliche Gleichungen, Tabellenwerte und alle Aufgaben sind zusätzlich direkt im Spiel über **„🔍 Prüfmodus“** aufrufbar, abhakbar und als Markdown kopierbar.

---

## 1. Geprüfte EC2-Formeln & Kernregeln in `src/ec2_engine.js`

| Status | Formel / Regel / Grenzwert | Einsatz im Spiel | Skript-Quelle | Vermerk / Kontrolle |
| :---: | :--- | :--- | :--- | :--- |
| `[x]` | $f_{yd} = f_{yk}/\gamma_S = 500/1{,}15 \approx 434{,}78\text{ N/mm}^2$ | `EC2_ENGINE.FYD` & Rechner | S. 36, 165 | Exakte Rechnung reproduziert alle 144 Werte von Tab. 6-9 auf $\pm 1\text{ mm}$ |
| `[x]` | $f_{bd} = 2{,}25\cdot\eta_1\cdot\eta_2\cdot f_{ctd} = 0{,}315\cdot\eta_1\cdot\eta_2\cdot f_{ck}^{2/3}$ ($\eta_2 = (132-\varnothing)/100$ für $\varnothing > 32$) | Bezirk 1 (`Verbund-Werkstatt`) & Bauabnahme | MB II Gl. 6.20 (S. 168); MB I Tab. 3.5 (S. 45) | Gegen alle 8 Klassen C16/20–C50/60 geprüft ($\Delta \le 0{,}01\text{ N/mm}^2$) |
| `[x]` | Verbundbedingungen: $45^\circ\le\alpha\le 90^\circ$ gut; $h\le 300\text{ mm}$ gut; $300<h\le 600\text{ mm}$ untere $300\text{ mm}$ gut; $h>600\text{ mm}$ obere $300\text{ mm}$ mäßig ($\eta_1=0{,}7$); Gleitbau mäßig | Bezirk 1 (`Verbund-Werkstatt`) & EC2-Events | Abb. 6-16, S. 168 | Interaktive Querschnittsklicks direkt gegen Abb. 6-16 a)–d) geprüft |
| `[x]` | $l_{b,rqd} = \frac{\varnothing\cdot \sigma_{sd}}{4\cdot f_{bd}}$ (Tab. mit $\sigma_{sd}=f_{yd}$), $l_{bd}=\alpha_1\alpha_2\alpha_3\alpha_4\alpha_5\,l_{b,rqd}\cdot(A_{s,erf}/A_{s,vorh})\ge l_{b,min}$ | Bezirk 2 (`Verankerungs-Schmiede`), Taschenbuch | Gl. 6.14–6.19, Tab. 6-8/6-9, S. 165–169 | Alle 144 Werte in Tab. 6-9 ($\varnothing 6\text{–}28$, gut/mäßig) automatisiert geprüft |
| `[x]` | $l_{b,min}$: Zug $\max\{0{,}3\alpha_1\alpha_4 l_{b,rqd}; 10\varnothing\}$, Druck $\max\{0{,}6 l_{b,rqd}; 10\varnothing\}$; **gebogene Druckstäbe unzulässig!** | Bezirk 2 & Bauabnahme | Gl. 6.16–6.17 & Kap. 6.7.3, S. 165–167 | Berechnung von $l_{b,min}$ zwingend mit unreduziertem $l_{b,rqd}$ ($\sigma_{sd}=f_{yd}$) |
| `[x]` | $\alpha_1$: gerade $=1{,}0$; Winkelhaken/Haken/Schlaufe ($c_d\ge 3\varnothing$) $=0{,}7$; Schlaufe ($c_d>3\varnothing, D\ge 15\varnothing$) $=0{,}5$; $\alpha_5=2/3$ bei dir. Lagerung | Bezirk 2 (`Verankerungs-Schmiede`) | Tab. S. 166 | $c_d$-Definition nach Abb. 6-20 (S. 170) berücksichtigt |
| `[x]` | Versatzmaß $a_l = 0{,}5\cdot z\cdot(\cot\theta - \cot\alpha)\ge 0$ (Platten $a_l=d$); Endauflager $F_{sd}=V_{Ed}\cdot a_l/z + N_{Ed}\ge 0{,}5\,V_{Ed}$; mind. $25\%$ Feldbewehrung zum Auflager ($10\varnothing$ / $6\varnothing$ i. D.) | Bezirk 3 (`Zugkraftdeckungs-Kran`) | Gl. 6.8–6.9, S. 164, 169 | Balken & Plattenfall im Canvas-Labor verifiziert |
| `[x]` | $l_0 = \alpha_1\alpha_5\alpha_6 l_{b,rqd}\cdot(A_{s,erf}/A_{s,vorh})\ge l_{0,min}=\max\{0{,}3\alpha_1\alpha_6 l_{b,rqd}; 15\varnothing; 200\text{ mm}\}$; $\alpha_6$ nach Tab. 6-10 inkl. Reduktion ($a\ge 8\varnothing \land c_1\ge 4\varnothing$) | Bezirk 4 (`Stoß-Baustelle`) & Bauabnahme | Gl. 6.21–6.22, Tab. 6-10, S. 170–174 | Stoßanteil $\le 33\%$ vs. $>33\%$, Längsversatz $\ge 0{,}3\,l_0$, Abstandszuschlag $>4\varnothing$ geprüft |
| `[x]` | Stoß-Querbewehrung: $\Sigma A_{st}\ge 1{,}0\,A_s$ falls $\varnothing\ge 20\text{ mm}$ oder Stoßanteil $\ge 25\%$; Druckstoß + je 1 Stab außerhalb ($4\varnothing$) | Bezirk 4 (`Stoß-Baustelle`) | Kap. 6.8.1 & Abb. 6-22, S. 171 | Unterschied Zugstoß vs. Druckstoß im Canvas abgebildet |
| `[x]` | 2-Ebenen-Mattenstoß: $\alpha_7 = 0{,}4 + a_{s,vorh}/8 \in (1{,}0; 2{,}0)$, Querstoß Tab. 6-11; Stabbündel: $\varnothing_n=\varnothing\sqrt{n_b}\le 55\text{ mm}$ ($\varnothing\le 28, n_b\le 3$ bzw. $4$ Druck/Stoß, nur gerade, $c_{nom}>\varnothing_n$) | Bezirk 5 (`Sonderstoß-Prüfstand`) | Kap. 6.8.4–6.9.2, Gl. 6.23–6.26, Tab. 6-11, S. 172–183 | Schweiß-Einschränkung (DIN EN ISO 17660) vs. abZ-Kupplungen eingearbeitet |

---

## 2. Automatisierte & eigene Kontrolle

* **Automatisierter Normtest (`node tests/verify_ec2.mjs`):** Alle 8 Klassen in Tab. 3.5, alle 144 Tabellenwerte in Tab. 6-9, alle Sonderregeln ($\alpha_1\text{–}\alpha_7, a_l, F_{sd}, l_{b,\min}, l_{0,\min}, \varnothing_n$) sowie sämtliche 45 Bezirksaufgaben + 10 EC2-Checks automatisiert geprüft (**PASS**).
* **Geprüft durch die Gruppe am:** `[Datum]` durch `[Namen eintragen]`
* **Eigene Anmerkungen / Korrekturen:** `[Hier eigene Kontrollnotizen ergänzen – z. B. Abgleich von f_yd = 500/1,15 vs. gerundeten 435 N/mm² gegen Skript Tab. 6-9 und Kontrolle des Bündel-Grenzwerts n_b ≤ 3 bei Zugstäben.]`
