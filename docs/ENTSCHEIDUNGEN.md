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
| 19 | Fahrbahn (R3) | Gemessen wird ab dem Fahrbahnrand: Abstand zur Mittellinie ≥ 8 m + halbe Breite (aus `width`/`lanes`, sonst je Straßenklasse 2–7,5 m). Pro Zelle werden 3 Lagen probiert, sonst bleibt sie leer. Straßen im Tunnel zählen nicht. Zusätzlich werden Bahn- und Straßenbahngleise wie Straßen behandelt. Solange Kartendaten laden, erscheinen keine Rohstoffe; schlägt das Laden fehl, gilt Entscheidung 50. | Sicherheit geht vor; das Pflichtenheft verlangt „kein Rohstoff näher als 8 m an einer Straße“. |
| 20 | Reichweite (R4) | 35 m Luftlinie zur Figur; zu weit → Block wackelt, Hinweis mit Fußspuren, wird vorgelesen. | Pflichtenheft. |
| 21 | Abbau (R5, C3) | Tipps je Block in `items.json` (Erde 3, Stein 8 …). Werkzeug wird automatisch gewählt (bestes passendes im Rucksack); Faktor je Stufe Holz 0,375 / Stein 0,3 / Eisen 0,2 / Diamant 0,12, aufgerundet → Stein mit Holzspitzhacke 3. Schließen des Minispiels behält den Fortschritt. | Ein 6-Jähriger muss kein Werkzeug auswählen; kein Zeitdruck (U3). |
| 22 | Seltene Funde (R7) | Eigener Wurf pro Zelle: Diamant 0,5 %, Eisen 1,25 %, Kohle 1,25 % (gesamt 3 %). Goldener Rahmen + Stern auf der Karte, Strahlen-Jubel, Fanfare. | Pflichtenheft. |
| 23 | Tempo (R8) | Luftlinie zwischen ältester und neuester Position der letzten 10 s ÷ 10 s. Gilt auch im Testmodus (Steuerkreuz gedrückt halten = zu schnell). | Robust gegen GPS-Zittern im Stehen; im Testmodus ausprobierbar. |
| 24 | Inventar (I1, I2) | 36 Felder: 0–8 Schnellleiste, 9–35 Rucksack (27). Neue Funde landen zuerst in der Schnellleiste. Werkzeuge stapeln nicht. Verschieben: Gegenstand antippen, dann Zielfeld antippen. | Wie in Bauspielen üblich; ohne Ziehen bedienbar. |
| 25 | Schnellleiste (I2, U2) | Zwei Reihen (5 + 4 Felder + Rucksack-Knopf), Felder 60 px. | 9 × 56 px + Abstände passen nicht in 412 px Bildschirmbreite. |
| 26 | Voller Rucksack (I3) | Abbauen startet gar nicht erst; der Block bleibt liegen, „Rucksack voll“ wird gezeigt und vorgelesen. | „Neue Funde werden nicht verloren“. |
| 27 | Overpass (N6) | Server overpass-api.de, Ersatz overpass.private.coffee. Höchstens 1 Abfrage je 30 s (auch über Neustarts, gespeichert in localStorage); bei 429 60 s Pause und Serverwechsel, bei anderen Fehlern 30 s und Serverwechsel. Benötigte Nachbargebiete (max. 2 × 2) werden in einer Abfrage geholt. Ergebnis wird je Gebiet kompakt in IndexedDB gespeichert, 7 Tage frisch; ältere Daten werden weiter benutzt, bis neue da sind (N4). | Pflichtenheft; beim Start sonst 30 s halbleere Karte. |
| 28 | Große Flächen | Ways und Relationen werden mit voller Geometrie geladen. Sehr große Relationen (z. B. Wienerwald) können eine Abfrage größer machen. | Nur so ist „liegt im Park“ zuverlässig prüfbar. |

## Etappe 3

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 29 | Rezeptbuch (C1, C2) | Jedes freigeschaltete Rezept ist eine Zeile: Ergebnis = Zutaten (+ Werkbank/Ofen). Fehlendes ist rot. Der grüne Hammer rechts stellt mit einem Tipp her; Antippen der Zeile liest vor, was fehlt. | Alles auf einen Blick, kein Zwischenschritt. |
| 30 | Ergebnis-Mengen | Wie im Pflichtenheft: z. B. Steinziegel 4 Stein → 1, Glas 1 → 1. | Pflichtenheft nennt keine anderen Mengen. |
| 31 | Werkzeuge (C3) | Werkzeuge wirken automatisch, sobald sie im Rucksack oder in der Schnellleiste sind. Haltbarkeit 60 Abbauten, Balken im Feld; bei 0 ist das Werkzeug verbraucht (Hinweis). | Pflichtenheft; Kind muss nichts auswählen. |
| 32 | Freischalten (C4) | Ein Rezept erscheint, sobald eine Zutat erstmals im Rucksack war (gefunden, hergestellt, aus Kiste oder zurückgenommen). Neues Rezept → gelbes Zeichen am Buch-Knopf. | Pflichtenheft. |
| 33 | Bau-Modus (B1) | Hammer-Knopf schaltet den Bau-Modus: Karte zoomt auf Stufe 21 (3-m-Zelle ≈ 60 px), Raster wird eingeblendet, Karte lässt sich nur im 35-m-Umkreis verschieben und springt nicht zurück. Tippen baut den gewählten Block der Schnellleiste; gleiche Zelle = stapeln (max. 64). Nicht auf Fahrbahnen (wie R3). | Auf Straßenebene ist eine 3-m-Zelle nur 7 px groß – zu klein für Kinderfinger (U2). Kacheln werden nur vergrößert, keine Zusatzdaten. |
| 34 | Darstellung (B2) | Von oben in echter Größe auf der Karte, gestapelte Blöcke etwas angehoben mit Schatten, Höhenzahl ab 20 px Blockgröße (im Bau-Modus). | Pflichtenheft; auf Straßenebene wäre die Zahl unlesbar. |
| 35 | Zurücknehmen (B3) | Langes Drücken (0,6 s) nimmt den obersten Block zurück, nur in 35 m Reichweite und nur wenn er in den Rucksack passt. Auf Straßenebene wird der nächste eigene Stapel im Umkreis von 20 px gewählt. | Nichts geht verloren (U3). |
| 36 | Bauwerke (B4) | Ein Bauwerk = zusammenhängende Stapel (auch diagonal). Ort = Name des Parks oder der nächsten Straße aus den OSM-Daten beim Bauen, sonst Koordinaten; Datum = erster Block. Antippen zeigt es mit gelbem Ring auf der Karte; Zielscheiben-Knopf führt zurück zur Figur. | Kein Netzdienst für Adressen nötig. |
| 37 | Kiste | Kiste wird wie ein Block gebaut, muss oben auf dem Stapel bleiben. Antippen öffnet sie (27 Felder); Antippen eines Stapels verschiebt ihn zwischen Kiste und Rucksack. Abbauen einer vollen Kiste legt den Inhalt zuerst in den Rucksack; passt er nicht, bleibt die Kiste stehen. Werkbank/Ofen auf der Karte antippen öffnet das Rezeptbuch. | Nichts geht verloren. |
| 38 | Spielstand (N5) | Format-Version 2: Inventar, ausgewählte Feldnummer, Funde, erschöpfte Zellen, gebaute Stapel, Kisten. Version-1-Spielstände werden ergänzt, nichts geht verloren. | Pflichtenheft N5. |

## Etappe 4

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 39 | Symbole (U1) | Alle Hauptknöpfe zeigen nur ein Pixel-Symbol; der Name steht als `aria-label` und wird beim Antippen vorgelesen. Hinweise haben immer ein Symbol und kurzen Text. Text gibt es nur im Elternbereich. | Kind kann nicht lesen; Eltern schon. |
| 40 | Bedienflächen (U2) | Ein E2E-Test misst auf jedem Bildschirm alle sichtbaren Knöpfe (≥ 56 × 56 px, ≥ 8 px Abstand). Rohstoff-Blöcke auf der Karte: Bild 44 px, Tippfläche 56 px. Kacheln in Rucksack/Kiste sind Felder (keine Knöpfe) mit 56–60 px. | Messbar statt geschätzt. |
| 41 | Kein Scheitern (U3) | Kein Timer, keine Strafen; abgebrochenes Abbauen merkt sich die Tipps; Werkzeug verbraucht wird nur, wenn ein Block wirklich bricht. | Pflichtenheft. |
| 42 | Vorlesen (E3) | Web Speech API, Stimme de-AT, sonst de-DE, sonst irgendein Deutsch; ohne passende Stimme wird `lang = de-AT` gesetzt und das Handy entscheidet. Schalter Ton und Vorlesen getrennt, gespeichert im Spielstand. | Pflichtenheft. |
| 43 | Klänge | 10 kurze Klänge per Web Audio (Tippen, Klick, Öffnen, Block bricht, Aufheben, Fanfare für seltene Funde, Herstellen, Bauen, Zurücknehmen, sanftes „geht nicht“), keine Tondateien. Lautstärke niedrig, „geht nicht“ ist kein Strafton. | Pflichtenheft; kein Download. |
| 44 | Sichern (E4) | Export als JSON-Datei `blockquest-spielstand-JJJJ-MM-TT.json` (`kind: blockquest-save`). Import prüft Art und Version; fremde oder neuere Dateien werden abgelehnt und nichts überschrieben. Neu beginnen nur nach zweitem Knopf „Ja, alles löschen“. Alles im Elternbereich. | Nichts geht aus Versehen verloren. |
| 45 | Startzeit (N1) | Gemessen im E2E-Test (Pixel 7, lokaler Server): Tippen auf „Spielen“ bis Karte spielbereit < 3 s. Code ist ein Bündel (~75 KB gzip), Service Worker cached alles. | 4G-Messung ist im Test nicht möglich; Precache macht den 2. Start netzunabhängig. |
| 46 | Akku (N2) | GPS `maximumAge` 1000 ms (höchstens 1 ×/s); bei verstecktem Tab wird GPS gestoppt und später neu gestartet; Bildschirm-Wachhalten nur im Vordergrund. Unter 20 % Akku Batterie-Symbol und Vorlesen. Die 15-%-Messung macht der Vater (README). | Echter Akku ist im Test nicht messbar. |
| 47 | Datenverbrauch (N3) | Kacheln eine Zoomstufe gröber laden und doppelt groß zeigen (z17 statt z18: ¼ der Kacheln), 7 Tage im Service-Worker-Cache (max. 800). Overpass je Gebiet einmal in 7 Tagen. Schätzung 1–3 MB je 30 min in neuer Gegend. E2E-Test zählt die geladenen Kacheln beim Gehen. | Pflichtenheft < 5 MB. |
| 48 | Offline (N4) | Service Worker (vite-plugin-pwa) speichert App und Kacheln; Gebietsdaten liegen in IndexedDB. Ohne Netz: Start, gespeicherte Gebiete und Spielstand funktionieren; neue Gebiete zeigen das Wolken-Symbol. E2E-Test mit echtem Service Worker und `offline`. | Pflichtenheft. |
| 49 | Fehler aus den Notizen | Es wurden keine Fehlernotizen mitgegeben. Eigene Funde aus den Screenshots behoben (Fund-Anzeige verdeckte die Figur, Risse auf Kohle unsichtbar, Hinweis unter dem Jubel). | Nichts vorhanden. |

## Nach dem ersten Feldtest

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 50 | Unterwegs keine Blöcke („Kein Netz“ mit 4G) | Ursache: Kartendaten von Overpass kamen nicht an. Geprüft am 15.12.2026: Ersatz-Server overpass.private.coffee (= kumi.systems) antwortet mit HTTP 200 und einer Fehlerseite, der Hauptserver overpass-api.de ist am Handy über 4G (geteilte Mobilfunk-IP, Überlast) unzuverlässig. Im Testmodus fiel das nicht auf, weil dort bisher Ersatz-Rohstoffe erschienen. Änderungen: (1) Schlägt das Laden fehl, erscheinen auch mit GPS Standard-Rohstoffe (Tabelle „Alles andere“), wie in der Risiko-Tabelle des Pflichtenhefts vorgesehen; sobald echte Daten da sind, gelten diese. (2) Fehlerseiten mit HTTP 200 und Antworten mit „runtime error“ gelten als Fehler und werden nicht 7 Tage gespeichert. (3) Wartezeit 60 s statt 30 s; nach einem Fehler wird nur das eigene Gebiet abgefragt (kleinere Antwort). (4) Hinweis „Ohne Kartendaten“, „Kein Netz“ nur bei wirklich fehlendem Netz. (5) Elternbereich zeigt letzten Erfolg bzw. letzten Fehler mit Uhrzeit, Grund und Server. | Pflichtenheft (Risiken: „Ersatz-Server, Standard-Rohstoffe als Rückfall“). Einschränkung: Ohne Kartendaten kann der Straßenabstand (R3) nicht geprüft werden – Ersatz-Rohstoffe können auch auf Fahrbahnen liegen. Steht im README. |
| 51 | Kartendienst testen (Elternbereich) | Feldtest 2: Fehler bleibt, Test-Links im Browser geben 406. Grund: overpass-api.de verlangt seit April 2026 bei Browser-Anfragen einen Referer (fehlt bei eingetippten Links) und sperrt Vielnutzer mit 406. Neuer Knopf „Kartendienst testen“: je Server nacheinander eine Mini-Anfrage (Straßen in 100 m), nur bei Erfolg die echte Gebietsabfrage – genau wie die App (POST, Seite als Referer). Ergebnis mit Status, Dauer, Größe, Fehlertext; „Antwort nicht lesbar“ = Ablehnung ohne CORS-Freigabe (typisch für Sperre) oder keine Verbindung. Kopier-Knopf für die Rückmeldung. Danach 60 s gesperrt, die App-eigenen Abfragen warten während des Tests. | Ursache unterwegs eindeutig klären, ohne die Server zu belasten (eine Anfrage nach der anderen). |
