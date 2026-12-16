# BlockQuest – Fortschritt

Checkliste aller Anforderungs-IDs laut docs/PFLICHTENHEFT.md, nach Etappen.
`[x]` = erledigt und getestet, `[ ]` = offen.

## Etappe 1 – Fundament (abgeschlossen)
- [x] Projekt (Vite, TypeScript, Leaflet, vite-plugin-pwa, Vitest, Playwright)
- [x] Deploy (.github/workflows/deploy.yml für GitHub Pages)
- [x] K1 Karte im Pixel-Stil, Figur am GPS-Standort
- [x] K2 Zoom fixiert, Rücksprung zur Figur nach 3 s
- [x] K3 GPS-Sprungfilter und „Suche GPS …“
- [x] K4 Wake Lock
- [x] K5 Testmodus mit Steuerkreuz
- [x] E1 Elternbereich mit Rechenaufgabe
- [x] E2 Schalter „Monster“ (gesperrt, AUS, gespeichert) + MonsterSpawner-Schnittstelle + Test
- [x] N5 Spielstand in IndexedDB mit Versionsnummer
- [x] N7 Unit-Tests + E2E im Pixel-7-Format
- [x] Figur-Grafik (16×16)

## Plan Etappe 2–4 (Sitzung 2)

Architektur (Details in docs/ENTSCHEIDUNGEN.md, ab Nr. 16):
- `src/config/` JSON: `items.json` (Blöcke, Härte, Werkzeugart), `terrain.json` (Gelände → Wahrscheinlichkeiten, seltene Funde), `recipes.json`.
- `src/game/` reine Funktionen: `grid.ts` (30-m-Zellen, 3-m-Bauraster, 480-m-Gebiete), `terrain.ts` (Overpass-JSON → kompakte Geodaten, Gelände bestimmen, Straßenabstand), `spawn.ts` (Würfeln aus Zelle + Datum, R3, R6, R7), `mining.ts` (Tipps je Härte/Werkzeug), `speed.ts` (R8), `inventory.ts` (I1–I3), `crafting.ts` (C1–C4), `building.ts` (B1–B4), `overpassPolicy.ts` (N6).
- `src/map/overpass.ts` + `src/storage/areaStore.ts`: Abfrage je Gebiet, 7 Tage Zwischenspeicher in IndexedDB, 30-s-Takt, 429-Pause, Ersatz-Server.
- `src/assets/blocks.ts`: alle Block-, Item- und Werkzeug-Grafiken als 16×16-Farbtabellen, Risse für das Minispiel.
- UI: Schnellleiste (2 Reihen, weil 9 × 56 px nicht in 412 px passen), Rucksack, Abbau-Minispiel, Rezeptbuch, Bau-Modus (Karte zoomt auf 3-m-Raster), Kiste, „Meine Bauwerke“, Klänge (Web Audio), Vorlesen (Web Speech).
- Tests: Overpass-Beispieldatei `tests/fixtures/augarten.json` (selbst erstellt), Unit-Tests je Logikmodul, E2E je Anforderung, Screenshots aller Bildschirme.

Reihenfolge: Etappe 2 → 3 → 4, nach jeder Gruppe build/test/e2e, commit, push.

## Etappe 2 – Rohstoffe (abgeschlossen)
- [x] R1 Rohstoffe abhängig vom Gelände
- [x] R2 Raster ca. 30 m, Würfeln aus Zelle und Datum
- [x] R3 Keine Rohstoffe auf Fahrbahnen
- [x] R4 Abbauen nur bis 35 m
- [x] R5 Abbau-Minispiel mit Rissen
- [x] R6 Erschöpfung 30 Minuten
- [x] R7 Seltene Funde
- [x] R8 Tempo-Sperre 10 km/h
- [x] I1 Rucksack 27 Felder, Stapel 64
- [x] I2 Schnellleiste 9 Felder
- [x] I3 Voller Rucksack
- [x] N6 Fairer Umgang mit Overpass
- [x] Block-Grafiken

## Etappe 3 – Crafting und Bauen (abgeschlossen)
- [x] C1 Rezeptbuch mit Bildern
- [x] C2 Herstellen mit einem Tipp
- [x] C3 Werkzeuge wirken sich aus
- [x] C4 Rezepte werden freigeschaltet
- [x] B1 Blöcke platzieren (35 m, Raster 3 m)
- [x] B2 Bauwerke bleiben am realen Ort
- [x] B3 Eigene Blöcke abbauen (lange drücken)
- [x] B4 Liste „Meine Bauwerke“
- [x] Kiste

## Etappe 4 – Feinschliff (abgeschlossen)
- [x] U1 Symbole statt Text
- [x] U2 Große Bedienflächen
- [x] U3 Kein Scheitern
- [x] E3 Ton und Vorlesen
- [x] E4 Spielstand sichern (Export/Import/Zurücksetzen)
- [x] N1 Startzeit
- [x] N2 Akku
- [x] N3 Datenverbrauch
- [x] N4 Offline
- [x] Klänge
- [x] Vorlesen
- [x] Eltern-Anleitung im README
- [x] Fehler aus den Notizen des Vaters (keine Notizen erhalten; eigene Screenshot-Funde behoben, Entscheidung 49)

## Fehler aus dem Feldtest des Vaters
- [x] Unterwegs mit 4G keine Blöcke, „Kein Netz“ (Figur und GPS ok) → Entscheidung 50: Ersatz-Rohstoffe, Fehlerseiten erkannt, 60 s Wartezeit, Fehleranzeige im Elternbereich
- [x] Feldtest 2: weiter keine Kartendaten; Test-Links im Browser → 406 (Referer fehlt bei eingetippten Links)
- [x] Knopf „Kartendienst testen“ im Elternbereich (Entscheidung 51)
- [ ] Feldtest 3: unterwegs „Kartendienst testen“ und „Ergebnis kopieren“, Bericht melden

## Notizen

- Etappe 1: 44 Unit-Tests (Vitest) und 15 E2E-Tests (Playwright, Pixel 7) grün.
  Entscheidungen siehe docs/ENTSCHEIDUNGEN.md.
- R8 im Testmodus: entschieden (Entscheidung 23).
- N2 (15 % Akku in 30 min) ist nur am echten Handy messbar: Anleitung im README.
- Etappe 2–4 + Feldtest-Fixes: 170 Unit-Tests und 57 E2E-Tests (Pixel 7) grün, Build ok (JS ~75 KB gzip, Precache 283 KiB). 18 Handy-Screenshots aller Bildschirme geprüft (`tests/e2e/screenshots.spec.ts`).
