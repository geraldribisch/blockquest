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
