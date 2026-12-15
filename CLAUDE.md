# BlockQuest – Arbeitsregeln für Claude Code

## Quelle der Wahrheit
- docs/PFLICHTENHEFT.md ist verbindlich. Anforderungs-IDs (K1, R3 …) dort.
- Bei Unklarheit NICHT nachfragen. Triff die einfachste Entscheidung, die das
  Pflichtenheft erfüllt, und trage sie in docs/ENTSCHEIDUNGEN.md ein.

## Fortschritt
- Führe docs/FORTSCHRITT.md: Etappenplan als Checkliste mit allen IDs.
- Nach jeder erledigten ID: Checkliste aktualisieren, committen, pushen.
- Beginnt eine Sitzung mit "Mach weiter": FORTSCHRITT.md lesen und
  beim ersten offenen Punkt fortsetzen.

## Etappen
1 Fundament: Projekt (Vite, TypeScript), deploy.yml für GitHub Pages,
  K1–K5, E1, E2, N5, N7, Figur-Grafik
2 Rohstoffe: R1–R8, I1–I3, N6, Block-Grafiken
3 Crafting und Bauen: C1–C4, B1–B4
4 Feinschliff: U1–U3, E3, E4, N1–N4, Klänge, Vorlesen, README
Arbeite nur an der Etappe, die der Prompt nennt.

## Technik (nicht abweichen)
- TypeScript, Vite, Leaflet, vite-plugin-pwa, IndexedDB, Vitest, Playwright.
- Spiellogik in src/game/ als reine Funktionen, vollständig getestet.
- Rohstoff-Tabellen und Rezepte als JSON in src/config/.
- Vite base-Pfad: /blockquest/
- Tests rufen KEINE Netzdienste auf: Overpass-Antworten liegen als
  Beispieldateien in tests/fixtures/ (Gebiet Augarten Wien, selbst erstellt).
- Playwright im Geräteprofil Pixel 7 mit simuliertem GPS.

## Fertig heißt
- npm run build, npm test und npm run e2e sind grün.
- Du hast Screenshots im Handy-Format erzeugt, selbst angesehen und
  Darstellungsfehler behoben.
- FORTSCHRITT.md ist aktuell, alles ist committet und gepusht.
- Am Ende: kurze Zusammenfassung mit Abnahme-Checkliste für den Vater.

## Inhalt und Stil
- Oberfläche Deutsch (Österreich), Code und Kommentare Englisch.
- Zielgruppe 6 Jahre: Symbole statt Text, Knöpfe mindestens 56 px,
  keine Strafen, nichts geht verloren.
- Keine Namen, Figuren oder Grafiken von Pokémon, Minecraft oder
  Mineclonia. Alle Grafiken selbst als 16x16-Pixel-Farbtabellen.
- Keine Tracking-, Werbe- oder Analysedienste.
