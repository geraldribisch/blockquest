# BlockQuest – Fortschritt

Checkliste aller Anforderungs-IDs laut docs/PFLICHTENHEFT.md, nach Etappen.
`[x]` = erledigt und getestet, `[ ]` = offen.

## Etappe 1 – Fundament
- [ ] Projekt (Vite, TypeScript, Leaflet, vite-plugin-pwa, Vitest, Playwright)
- [ ] Deploy (.github/workflows/deploy.yml für GitHub Pages)
- [ ] K1 Karte im Pixel-Stil, Figur am GPS-Standort
- [ ] K2 Zoom fixiert, Rücksprung zur Figur nach 3 s
- [ ] K3 GPS-Sprungfilter und „Suche GPS …“
- [ ] K4 Wake Lock
- [ ] K5 Testmodus mit Steuerkreuz
- [ ] E1 Elternbereich mit Rechenaufgabe
- [ ] E2 Schalter „Monster“ (gesperrt, AUS, gespeichert) + MonsterSpawner-Schnittstelle + Test
- [ ] N5 Spielstand in IndexedDB mit Versionsnummer
- [ ] N7 Unit-Tests + E2E im Pixel-7-Format
- [ ] Figur-Grafik (16×16)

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
