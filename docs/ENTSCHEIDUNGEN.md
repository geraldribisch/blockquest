# Entscheidungen

Entscheidungen bei Unklarheiten im Pflichtenheft (laut CLAUDE.md: einfachste Lösung, die das Pflichtenheft erfüllt).

## Etappe 1

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 1 | Zoom (K2) | Fester Zoom 18. Auf einem Pixel 7 (412 px breit) sind in Wien ca. 165 m sichtbar. | Ganzzahliger Zoom = scharfe Kacheln; „ca. 150 m“ ist erfüllt. |
| 2 | Pixel-Look (K1) | Kacheln der Zoomstufe 17 werden doppelt groß mit `image-rendering: pixelated` gezeigt, dazu ein SVG-Farbstufenfilter. | Grobe Pixel ohne eigene Kacheln; spart zusätzlich die Hälfte der Kachel-Daten (N3). |
| 3 | Startbildschirm | Vor der Karte erscheint ein Startbild mit großem ▶-Knopf. | Liefert die Nutzer-Geste, die Chrome später für Ton und Vorlesen (E3) braucht; GPS-Abfrage kommt erst beim Spielen. |
| 4 | Rücksprung (K2) | 3 s nach dem letzten Wischen springt die Karte zur Figur. Während dieser 3 s verschiebt auch eine neue GPS-Position die Karte nicht. | Sonst „reißt“ die Karte dem Kind unter dem Finger weg. |
| 5 | GPS-Takt (N2) | `watchPosition` mit `maximumAge` 1 s; Positionen werden höchstens 1× pro Sekunde verarbeitet. | Pflichtenheft N2. |
| 6 | Sprungfilter (K3) | Verglichen wird mit der letzten *akzeptierten* Position. Nach 3 s wird auch ein großer Sprung übernommen. | Sonst bliebe die Figur nach einem Tunnel oder GPS-Ausfall für immer hängen. |
| 7 | Testmodus (K5) | Steuerkreuz bewegt die Figur 4 m pro Tipp, gedrückt halten läuft weiter (alle 0,2 s). Startpunkt ist die letzte bekannte Position, sonst der Augarten. | Schnell genug zum Ausprobieren am Sofa. In Etappe 2 wird festgelegt, wie die Tempo-Sperre (R8) im Testmodus wirkt. |
| 8 | Elternbereich (E1) | Malrechnung mit Faktoren 3 bis 9, Eingabe über Ziffernblock. Falsche Antwort: Panel wackelt, neue Aufgabe, keine Sperre. | „Kein Scheitern“ (U3), trotzdem für ein 6-jähriges Kind kaum lösbar. |
| 9 | Monster (E2) | Konstante `MONSTERS_AVAILABLE = false`. Der Schalter ist sichtbar, AUS, gesperrt. `monstersEnabled` wird im Spielstand gespeichert. `createMonsterSpawner` liefert bei AUS (und in V1 immer) einen Spawner, der nichts erzeugt. | Version 2 muss nur die Konstante umstellen und einen Spawner einsetzen. |
| 10 | Spielstand (N5) | IndexedDB, ein Datensatz `main` mit `version: 1`. `migrate()` ergänzt fehlende Felder mit Standardwerten. Ein Spielstand einer *neueren* App-Version wird nie überschrieben. | Übersteht Neustart und Update; kein Datenverlust (U3). |
| 11 | Ordner | Speicher-Code liegt in `src/storage/`, UI-Symbole in `src/assets/icons.ts`, die Figur in `src/assets/figure.ts`. | Ordnerstruktur im Pflichtenheft nennt keinen Platz dafür; `blocks.ts` folgt in Etappe 2. |
| 12 | Tests ohne Netz | E2E-Tests blockieren alle externen Anfragen; Kartenkacheln werden durch eine selbst erzeugte Ersatz-Kachel ersetzt. | CLAUDE.md: Tests rufen keine Netzdienste auf. |
| 13 | Wake Lock im Test (K4) | Der E2E-Test ersetzt `navigator.wakeLock` durch eine Attrappe und prüft, dass die App sie anfordert. | Headless-Chrome gewährt keinen echten Wake Lock. |
| 14 | App-Icons | Werden mit `npm run icons` aus der Pixel-Figur erzeugt und liegen in `public/icons/`. | Keine fremden Grafiken. |
| 15 | Veröffentlichung | Workflow `deploy.yml` testet bei jedem Push und Pull Request; veröffentlicht wird nur von `main`. | Fehler fallen schon im Pull Request auf (N7). |

## Etappe 2

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 16 | Raster (R2) | Feste Gradraster mit Bezugsbreite 48,2° (Wien): Rohstoffzellen 30 m, Bauzellen 3 m (10 × 10 pro Rohstoffzelle), Gebiete 16 × 16 Zellen ≈ 480 m. Außerhalb Wiens sind Zellen leicht rechteckig. | Gleiche Stelle → immer gleiche Zelle; einfach und überall lauffähig. |
| 17 | Belegung (R2) | Ca. 60 % der 30-m-Zellen tragen einen Block (`cellChance` in `src/config/terrain.json`). Lage in der Zelle und Block werden aus Zelle + Kalendertag (Gerätezeit) gewürfelt. | Bei 100 % war die Karte überladen; Z1 bleibt locker erfüllt. |
| 18 | Gelände (R1) | Reihenfolge: in Gebäude → Spielplatz → Wald/Einzelbaum (8 m) → Park/Wiese/Garten → Weingarten/Acker → Baustelle → Ufer (20 m) → Gebäudekante (15 m) → Gehweg (4 m)/Platz → Rest. Multipolygone werden mit der Gerade-Ungerade-Regel geprüft (Löcher funktionieren). | Im Park Park-Rohstoffe, an Häuserzeilen Stein (Abnahme-Checkliste). |
| 19 | Fahrbahn (R3) | Gemessen wird ab dem Fahrbahnrand: Abstand zur Mittellinie ≥ 8 m + halbe Breite (aus `width`/`lanes`, sonst je Straßenklasse 2–7,5 m). Pro Zelle werden 3 Lagen probiert, sonst bleibt sie leer. Straßen im Tunnel zählen nicht. Zusätzlich werden Bahn- und Straßenbahngleise wie Straßen behandelt. Ohne geladene Kartendaten erscheinen keine Rohstoffe (Ausnahme: Testmodus ohne Netz → Tabelle „Alles andere“). | Sicherheit geht vor; das Pflichtenheft verlangt „kein Rohstoff näher als 8 m an einer Straße“. |
| 20 | Reichweite (R4) | 35 m Luftlinie zur Figur; zu weit → Block wackelt, Hinweis mit Fußspuren, wird vorgelesen. | Pflichtenheft. |
| 21 | Abbau (R5, C3) | Tipps je Block in `items.json` (Erde 3, Stein 8 …). Werkzeug wird automatisch gewählt (bestes passendes im Rucksack); Faktor je Stufe Holz 0,375 / Stein 0,3 / Eisen 0,2 / Diamant 0,12, aufgerundet → Stein mit Holzspitzhacke 3. Schließen des Minispiels behält den Fortschritt. | Ein 6-Jähriger muss kein Werkzeug auswählen; kein Zeitdruck (U3). |
| 22 | Seltene Funde (R7) | Eigener Wurf pro Zelle: Diamant 0,5 %, Eisen 1,25 %, Kohle 1,25 % (gesamt 3 %). Goldener Rahmen + Stern auf der Karte, Strahlen-Jubel, Fanfare. | Pflichtenheft. |
| 23 | Tempo (R8) | Luftlinie zwischen ältester und neuester Position der letzten 10 s ÷ 10 s. Gilt auch im Testmodus (Steuerkreuz gedrückt halten = zu schnell). | Robust gegen GPS-Zittern im Stehen; im Testmodus ausprobierbar. |
| 24 | Inventar (I1, I2) | 36 Felder: 0–8 Schnellleiste, 9–35 Rucksack (27). Neue Funde landen zuerst in der Schnellleiste. Werkzeuge stapeln nicht. Verschieben: Gegenstand antippen, dann Zielfeld antippen. | Wie in Bauspielen üblich; ohne Ziehen bedienbar. |
| 25 | Schnellleiste (I2, U2) | Zwei Reihen (5 + 4 Felder + Rucksack-Knopf), Felder 60 px. | 9 × 56 px + Abstände passen nicht in 412 px Bildschirmbreite. |
| 26 | Voller Rucksack (I3) | Abbauen startet gar nicht erst; der Block bleibt liegen, „Rucksack voll“ wird gezeigt und vorgelesen. | „Neue Funde werden nicht verloren“. |
| 27 | Overpass (N6) | Server overpass-api.de, Ersatz overpass.private.coffee. Höchstens 1 Abfrage je 30 s (auch über Neustarts, gespeichert in localStorage); bei 429 60 s Pause und Serverwechsel, bei anderen Fehlern 30 s und Serverwechsel. Benötigte Nachbargebiete (max. 2 × 2) werden in einer Abfrage geholt. Ergebnis wird je Gebiet kompakt in IndexedDB gespeichert, 7 Tage frisch; ältere Daten werden weiter benutzt, bis neue da sind (N4). | Pflichtenheft; beim Start sonst 30 s halbleere Karte. |
| 28 | Große Flächen | Ways und Relationen werden mit voller Geometrie geladen. Sehr große Relationen (z. B. Wienerwald) können eine Abfrage größer machen. | Nur so ist „liegt im Park“ zuverlässig prüfbar. |
