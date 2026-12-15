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

## Etappe 2 – Rohstoffe
- [ ] R1 Rohstoffe abhängig vom Gelände
- [ ] R2 Raster ca. 30 m, Würfeln aus Zelle und Datum
- [ ] R3 Keine Rohstoffe auf Fahrbahnen
- [ ] R4 Abbauen nur bis 35 m
- [ ] R5 Abbau-Minispiel mit Rissen
- [ ] R6 Erschöpfung 30 Minuten
- [ ] R7 Seltene Funde
- [ ] R8 Tempo-Sperre 10 km/h
- [ ] I1 Rucksack 27 Felder, Stapel 64
- [ ] I2 Schnellleiste 9 Felder
- [ ] I3 Voller Rucksack
- [ ] N6 Fairer Umgang mit Overpass
- [ ] Block-Grafiken

## Etappe 3 – Crafting und Bauen
- [ ] C1 Rezeptbuch mit Bildern
- [ ] C2 Herstellen mit einem Tipp
- [ ] C3 Werkzeuge wirken sich aus
- [ ] C4 Rezepte werden freigeschaltet
- [ ] B1 Blöcke platzieren (35 m, Raster 3 m)
- [ ] B2 Bauwerke bleiben am realen Ort
- [ ] B3 Eigene Blöcke abbauen (lange drücken)
- [ ] B4 Liste „Meine Bauwerke“
- [ ] Kiste

## Etappe 4 – Feinschliff
- [ ] U1 Symbole statt Text
- [ ] U2 Große Bedienflächen
- [ ] U3 Kein Scheitern
- [ ] E3 Ton und Vorlesen
- [ ] E4 Spielstand sichern (Export/Import/Zurücksetzen)
- [ ] N1 Startzeit
- [ ] N2 Akku
- [ ] N3 Datenverbrauch
- [ ] N4 Offline
- [ ] Klänge
- [ ] Vorlesen
- [ ] Eltern-Anleitung im README
- [ ] Fehler aus den Notizen des Vaters

## Notizen

- Etappe 1: 44 Unit-Tests (Vitest) und 15 E2E-Tests (Playwright, Pixel 7) grün.
  Entscheidungen siehe docs/ENTSCHEIDUNGEN.md.
- Offen für Etappe 2: Wie wirkt die Tempo-Sperre (R8) im Testmodus? (Steuerkreuz ist schneller als 10 km/h.)
