# Pflichtenheft BlockQuest – GPS-Bauspiel

Dec 15, 2026 · @Gerald

## Kurzfassung

BlockQuest ist eine Web-App (PWA) für Android, in der Vater und Sohn (6 Jahre) mit einem Handy durch Wien gehen, an realen Orten Blöcke im Mineclonia-Stil abbauen, daraus Werkzeuge craften und Blöcke auf der Karte verbauen. Die Spielfigur steht immer am echten GPS-Standort, wie bei Pokémon Go. Claude Code im Browser baut das Spiel in 4 Etappen aus einem Repository, das dieses Pflichtenheft enthält; Veröffentlichung kostenlos über GitHub Pages.

| Thema | Entscheidung | Begründung |
| --- | --- | --- |
| Plattform | PWA im Chrome auf Android, zum Homescreen hinzufügbar | Kein iOS gewünscht; PWA braucht keinen App-Store und keinen nativen Build |
| Mitspieler | Ein Handy, ein gemeinsamer Spielstand | Kein Server, kein Login, Daten bleiben am Gerät |
| Umfang Version 1 | Ressourcen sammeln, Crafting, Bauen auf der Karte | Monster erst in Version 2 |
| Monster-Schalter | In V1 schon in den Einstellungen vorhanden (ausgegraut, „kommt bald“), Datenmodell vorbereitet | Pflichtanforderung; später kein Umbau nötig |
| Grafik | Eigene Pixel-Blöcke 16×16 im Mineclonia-Stil, von Claude erzeugt | Keine Lizenzfragen; keine Pokémon- oder Minecraft-Grafiken |
| Zielgruppe | Kind 6 Jahre, liest noch kaum | Bedienung über Symbole, große Knöpfe, Vorlesefunktion |
| Sicherheit | Keine Ressourcen auf Fahrbahnen; Sammeln gesperrt über 10 km/h | Deine Auswahl |
| Kosten | 0 € laufend (Claude Pro vorhanden) | GitHub Pages, OpenStreetMap-Daten |
| Entwicklung | Claude Code im Browser, 4 Etappen statt eines einzigen Laufs | Claude Pro hat ein kleineres Nutzungslimit; Etappen mit Zwischenstand sind robuster |

Der Arbeitstitel „BlockQuest“ ist frei wählbar. Mineclonia dient nur als Stilvorbild; es wird kein Code und keine Grafik daraus übernommen.

## Ziele und Rahmenbedingungen

Das Spiel soll gemeinsame Spaziergänge in Wien zu kleinen Abenteuern machen: Jede Straße und jeder Park liefert andere Rohstoffe, und zu Hause wird gecraftet.

**Ziele**

- Z1: Ein Spaziergang von 30 Minuten bringt genug Rohstoffe für mindestens ein neues Werkzeug oder Bauwerk.
- Z2: Ein 6-Jähriger bedient Sammeln, Inventar und Bauen ohne Lesen.
- Z3: Das Spiel läuft ohne Konto, ohne Werbung, ohne In-App-Käufe und ohne laufende Kosten.
- Z4: Die Entwicklung läuft weitgehend selbstständig; du prüfst nur am Ende jeder Etappe am Handy.

**Rahmenbedingungen**

| Bereich | Vorgabe |
| --- | --- |
| Gerät | Android-Handy mit Chrome, GPS aktiv, Bildschirm bleibt beim Spielen an |
| Gebiet | Wien; funktioniert technisch überall, wo OpenStreetMap-Daten existieren |
| Kartendaten | OpenStreetMap über die Overpass API; Quellenhinweis „© OpenStreetMap-Mitwirkende“ sichtbar |
| Hosting | GitHub Pages (HTTPS ist Pflicht für GPS im Browser) |
| Entwicklung | Claude Code im Browser (claude.ai/code), Claude Pro, dein GitHub-Konto |
| Rechte | Eigene Grafiken und Sounds; keine Namen, Figuren oder Grafiken von Pokémon, Minecraft oder Mineclonia |
| Datenschutz | Standort und Spielstand bleiben nur am Handy; keine Analyse- oder Tracking-Dienste |

**Technische Grenze, die du kennen musst:** Eine Web-App bekommt kein GPS, wenn der Bildschirm aus ist oder Chrome im Hintergrund läuft. Das Spiel hält deshalb den Bildschirm während des Spielens wach (Wake Lock). Schrittzählen im Hintergrund wie bei Pokémon Go ist mit einer PWA nicht möglich.

## Funktionale Anforderungen

Version 1 umfasst 31 Anforderungen in 7 Bereichen; jede hat ein prüfbares Akzeptanzkriterium, gegen das Claude Code testet und du abnimmst.

**Karte und Standort**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| K1 | Karte zeigt die Umgebung im Pixel-Stil, Spielfigur in der Mitte am GPS-Standort | Figur folgt dem Standort mit höchstens 2 s Verzögerung; Karte dreht sich nicht |
| K2 | Zoom auf Straßenebene fixiert (ca. 150 m sichtbar), Kind kann nicht wegscrollen | Wischen verschiebt die Karte nicht dauerhaft; nach 3 s springt sie zur Figur zurück |
| K3 | GPS-Ungenauigkeit wird abgefangen | Sprünge über 50 m in unter 3 s werden ignoriert; bei Genauigkeit schlechter als 40 m erscheint „Suche GPS …“ |
| K4 | Bildschirm bleibt während des Spielens an | Wake Lock aktiv, solange die Karte offen ist |
| K5 | Testmodus mit virtuellem Steuerkreuz | In den Elterneinstellungen einschaltbar; Figur läuft ohne GPS durch die Karte (für Tests am Sofa und automatische Tests) |

**Rohstoffe finden und abbauen**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| R1 | Rohstoff-Blöcke erscheinen auf der Karte abhängig vom realen Ort (Zuordnung siehe nächster Abschnitt) | Im Park erscheinen überwiegend Erde, Holz, Blätter; an Gebäuden überwiegend Stein |
| R2 | Rohstoffe liegen auf einem festen Raster von ca. 30 m; Lage ergibt sich aus Rasterzelle und Datum | Gleicher Ort am selben Tag zeigt dieselben Rohstoffe; am nächsten Tag neu verteilt |
| R3 | Keine Rohstoffe auf Fahrbahnen | Kein Rohstoff liegt näher als 8 m an einer Straße für Autos; Gehwege, Fußgängerzonen, Parks und Plätze sind erlaubt |
| R4 | Abbauen nur in Reichweite | Antippen wirkt nur bis 35 m Abstand; weiter entfernt wackelt der Block und ein Fußspuren-Symbol erscheint |
| R5 | Abbau als kurzes Minispiel | Mehrmals tippen, Risse wie in Mineclonia; Anzahl Tipps je nach Härte und Werkzeug (Erde 3, Stein 8 mit Hand, 3 mit Spitzhacke) |
| R6 | Abgebaute Stelle ist erschöpft | Erscheint erst nach 30 Minuten wieder |
| R7 | Seltene Funde | Ca. 3 % Chance auf Eisen, Kohle oder Diamant; eigener Jubel-Effekt |
| R8 | Tempo-Sperre | Über 10 km/h (gemittelt über 10 s) ist Abbauen gesperrt; Hinweis mit Auto-Symbol und Vorlesetext „Im Auto wird nicht gesammelt“ |

**Inventar**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| I1 | Rucksack mit 27 Feldern, Stapel bis 64 | Ansicht als Raster mit Blockbild und Zahl |
| I2 | Schnellleiste mit 9 Feldern unten am Bildschirm | Gewählter Block oder Werkzeug ist hervorgehoben |
| I3 | Voller Rucksack | Neue Funde werden nicht verloren, sondern „Rucksack voll“ wird gezeigt und vorgelesen |

**Crafting**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| C1 | Rezeptbuch mit Bildern statt freiem 3×3-Raster | Kind tippt auf ein Rezept; was fehlt, ist rot markiert |
| C2 | Herstellen mit einem Tipp | Zutaten werden abgezogen, Ergebnis landet im Rucksack, kurze Animation |
| C3 | Werkzeuge wirken sich aus | Spitzhacke, Axt und Schaufel senken die Tipps beim Abbau; Haltbarkeit 60 Abbauten |
| C4 | Rezepte werden freigeschaltet | Ein Rezept erscheint, sobald eine Zutat zum ersten Mal gefunden wurde |

**Bauen auf der Karte**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| B1 | Blöcke aus der Schnellleiste auf der Karte platzieren | Nur in einem Radius von 35 m um die Figur; Raster ca. 3 m |
| B2 | Bauwerke bleiben am realen Ort | Beim nächsten Besuch sind sie wieder da; Darstellung von oben, gestapelte Blöcke mit Höhenzahl |
| B3 | Abbauen eigener Blöcke | Lange drücken nimmt den Block zurück in den Rucksack |
| B4 | Bauwerke-Liste | Liste „Meine Bauwerke“ mit Ort und Datum; Antippen zeigt sie auf der Karte |

**Einstellungen und Elternbereich**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| E1 | Elternbereich mit Kindersperre | Zugang nur nach Lösen einer Rechenaufgabe (z. B. 7 × 8) |
| E2 | Schalter „Monster“ | In V1 sichtbar, standardmäßig AUS und gesperrt mit Hinweis „kommt in Version 2“; Einstellung wird gespeichert |
| E3 | Ton und Vorlesen | Je ein Schalter; Vorlesen nutzt die deutsche Sprachausgabe des Handys |
| E4 | Spielstand sichern | Export als Datei und Import; Zurücksetzen nur nach Bestätigung |

**Bedienung für ein Kind mit 6 Jahren**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| U1 | Symbole statt Text | Jede Hauptfunktion ist ohne Lesen erkennbar; Texte sind zusätzlich vorlesbar |
| U2 | Große Bedienflächen | Knöpfe mindestens 56 × 56 Pixel, Abstände mindestens 8 Pixel |
| U3 | Kein Scheitern | Nichts geht verloren, es gibt keinen Zeitdruck und keine Strafen |

## Rohstoffe und Rezepte

Der reale Ort bestimmt den Rohstoff: Das Spiel liest die Art des Geländes aus OpenStreetMap und würfelt daraus pro Rasterzelle einen Block. Die Prozente sind Startwerte, die Claude Code als Konfigurationsdatei anlegt, damit du sie später selbst ändern kannst.

| Gelände (OpenStreetMap) | Beispiel in Wien | Rohstoffe (Wahrscheinlichkeit) |
| --- | --- | --- |
| Park, Wiese, Garten (`leisure=park`, `landuse=grass`, `leisure=garden`) | Augarten, Stadtpark | Erde 45 %, Grasblock 25 %, Blätter 15 %, Holzstamm 15 % |
| Wald, Baumgruppe, Einzelbaum (`natural=wood`, `landuse=forest`, `natural=tree`) | Wienerwald, Prater-Auen | Holzstamm 55 %, Blätter 25 %, Setzling 10 %, Apfel 10 % |
| Gebäudekante bis 15 m (`building=*`) | jede Wohnstraße | Stein 50 %, Bruchstein 35 %, Kohle 10 %, Eisen 5 % |
| Gehweg, Fußgängerzone, Platz (`highway=footway`, `highway=pedestrian`, `place=square`) | Mariahilfer Straße | Kies 40 %, Bruchstein 40 %, Stein 20 % |
| Ufer bis 20 m (`natural=water`, `waterway=river`, `waterway=canal`) | Donaukanal, Alte Donau | Sand 50 %, Ton 30 %, Kies 20 % |
| Spielplatz (`leisure=playground`) | jeder Spielplatz | Sand 70 %, Holzstamm 30 % |
| Weingarten, Acker (`landuse=vineyard`, `landuse=farmland`) | Nussberg, Kahlenberg | Weizen 50 %, Erde 30 %, Kürbis 20 % |
| Baustelle (`landuse=construction`) | Neubaugebiete | Kies 50 %, Eisen 30 %, Stein 20 % |
| Alles andere | – | Erde 50 %, Stein 50 % |

Zusätzlich gilt überall die Chance für seltene Funde aus R7 (Diamant nur 0,5 %).

**Rezepte Version 1**

| Ergebnis | Zutaten | Braucht |
| --- | --- | --- |
| 4 Holzbretter | 1 Holzstamm | – |
| 4 Stöcke | 2 Holzbretter | – |
| Werkbank | 4 Holzbretter | – |
| Holzspitzhacke, Holzaxt, Holzschaufel | 3 / 3 / 1 Holzbretter + 2 Stöcke | Werkbank |
| Steinspitzhacke, Steinaxt, Steinschaufel | 3 / 3 / 1 Bruchstein + 2 Stöcke | Werkbank |
| Ofen | 8 Bruchstein | Werkbank |
| 4 Fackeln | 1 Kohle + 1 Stock | – |
| Glas | 1 Sand + 1 Kohle | Ofen |
| Ziegel | 1 Ton + 1 Kohle | Ofen |
| Steinziegel | 4 Stein | Werkbank |
| Eisenbarren | 1 Eisen + 1 Kohle | Ofen |
| Eisenspitzhacke | 3 Eisenbarren + 2 Stöcke | Werkbank |
| Diamantspitzhacke | 3 Diamant + 2 Stöcke | Werkbank |
| Tür | 6 Holzbretter | Werkbank |
| Kiste (Lager mit 27 Feldern, auf der Karte platzierbar) | 8 Holzbretter | Werkbank |
| Brot | 3 Weizen | – |

„Braucht“ heißt: Werkbank oder Ofen muss im Rucksack sein oder in höchstens 35 m Entfernung auf der Karte stehen. Brot und Apfel haben in V1 keine Wirkung und werden in V2 zum Heilen gegen Monster genutzt.

## Nicht-funktionale Anforderungen und Technik

Die Technik ist auf einen Bau ohne Server und ohne laufende Kosten ausgelegt; jede Wahl unten ist für Claude Code vorgegeben, damit es nichts selbst entscheiden muss.

**Qualität**

| ID | Anforderung | Messgröße |
| --- | --- | --- |
| N1 | Startzeit | Spielbereit in unter 3 s über 4G nach dem ersten Besuch |
| N2 | Akku | GPS-Abfrage höchstens 1 × pro Sekunde; 30 Minuten Spiel kosten unter 15 % Akku |
| N3 | Datenverbrauch | Unter 5 MB pro 30 Minuten Spiel |
| N4 | Offline | App startet ohne Netz; schon geladene Gebiete bleiben spielbar |
| N5 | Spielstand | Wird nach jeder Änderung gespeichert; übersteht Neustart und App-Update; Datenformat hat eine Versionsnummer |
| N6 | Fairer Umgang mit OpenStreetMap | Höchstens 1 Overpass-Abfrage pro 30 s; Ergebnisse 7 Tage zwischengespeichert; bei Fehler 429 mindestens 60 s Pause, dann Ersatz-Server |
| N7 | Qualitätssicherung | Automatische Tests für Spiellogik und einen Durchlauf im Handy-Format; alle Tests grün vor jeder Veröffentlichung |

**Technischer Aufbau**

| Baustein | Vorgabe |
| --- | --- |
| Sprache und Build | TypeScript, Vite |
| Karte | Leaflet mit OpenStreetMap-Kacheln, Pixel-Look per CSS-Filter; kein Vorab-Download von Kacheln |
| Geodaten | Overpass API, Abfrage je Gebiet von ca. 500 × 500 m, Speicherung in IndexedDB |
| Spiellogik | Reine Funktionen ohne Browser-Abhängigkeit (Rasterzellen, Würfeln mit festem Startwert aus Zelle und Datum, Crafting, Inventar) |
| Grafik | Eigene 16×16-Pixel-Blöcke, im Code als Farbtabellen definiert und auf Canvas gezeichnet; Darstellung `image-rendering: pixelated` |
| Ton | Kurze Klänge mit der Web Audio API erzeugt, keine Tondateien |
| Vorlesen | Web Speech API, Sprache de-AT, Ersatz de-DE |
| App-Hülle | PWA mit Manifest und Service Worker (vite-plugin-pwa), Hochformat |
| Speicher | IndexedDB, Export als JSON-Datei |
| Tests | Vitest für Logik; Playwright im Pixel-7-Format mit simuliertem GPS und gespeicherten Beispieldaten aus dem Augarten statt Live-Abfragen |
| Veröffentlichung | GitHub Actions baut bei jedem Merge in `main` und veröffentlicht auf GitHub Pages |

**Ordnerstruktur**

```
/docs/PFLICHTENHEFT.md     dieses Dokument
/CLAUDE.md                 Arbeitsregeln für Claude Code
/src/game/                 Spiellogik (ohne Browser)
/src/map/                  Karte, GPS, Overpass
/src/ui/                   Bildschirme, Knöpfe, Vorlesen
/src/assets/blocks.ts      Pixel-Blöcke als Farbtabellen
/src/config/               Rohstoff-Tabellen, Rezepte (JSON)
/tests/unit/  /tests/e2e/  /tests/fixtures/
/.github/workflows/deploy.yml
```

## Abgrenzung und Version 2

Version 1 enthält keine Monster, keine Kämpfe und keine Online-Funktionen; der Monster-Schalter ist aber schon da, damit Version 2 nur Inhalte ergänzt.

**Nicht in Version 1**

- Monster, Lebensenergie, Kämpfe
- Mehrere Spielstände oder mehrere Handys, Online-Abgleich
- Seitenansicht oder 3D-Bauen
- iOS, App-Store-Veröffentlichung
- Spielen bei ausgeschaltetem Bildschirm

**Vorschlag Version 2 (eigenes Mini-Pflichtenheft später)**

| ID | Anforderung | Akzeptanzkriterium |
| --- | --- | --- |
| M1 | Monster-Schalter im Elternbereich wird aktiv | Bei AUS erscheint kein einziges Monster, auch keine Geräusche oder Hinweise darauf |
| M2 | Freundlich-gruselige Pixel-Monster (eigene Figuren, z. B. Schleim, Schattenkugel) | Erscheinen nur ab Dämmerung oder in „dunklen“ Rasterzellen |
| M3 | Besiegen durch Antippen, Stärke je nach Werkzeug | Kein Verlust von Items bei einer Niederlage; nur kurze Pause von 10 s |
| M4 | Fackeln halten Monster fern | Im Umkreis von 20 m um eine platzierte Fackel keine Monster |
| M5 | Schreckfaktor einstellbar | Stufen „niedlich“ und „abenteuerlich“; Standard „niedlich“ |

In V1 legt Claude Code dazu bereits an: die Einstellung `monstersEnabled` (Standard `false`) im Spielstand, eine leere Schnittstelle `MonsterSpawner` und einen Test, der bestätigt, dass bei `false` nichts erzeugt wird.

## Anleitung: Entwicklung mit Claude Code im Browser

Du brauchst einmalig ca. 10 Minuten Vorbereitung, danach pro Etappe ca. 5 Minuten zum Starten und 15 Minuten zum Testen am Handy. Claude Code arbeitet in einer Cloud-Maschine von Anthropic; dein Laptop kann währenddessen zu sein.

**Vorbereitung (einmalig)**

1. **Repository anlegen:** Auf github.com „New repository“ wählen, Name `blockquest`, Sichtbarkeit **Public**, Häkchen bei „Add a README file“ setzen. Die README ist wichtig: Claude Code braucht ein Repository mit mindestens einem Commit zum Klonen. Public ist nötig, weil GitHub Pages im kostenlosen Plan nur öffentliche Repositories veröffentlicht.
2. **GitHub Pages einschalten:** Im Repository Settings → Pages → Source: **GitHub Actions**. Diese Einstellung kann Claude über Git nicht ändern; sie muss vor dem ersten Merge gesetzt sein.
3. **Pflichtenheft als Text bereitlegen:** Dieses Dokument als Markdown exportieren, die Datei öffnen und den ganzen Text kopieren. Nicht als Anhang hochladen: Claude Code im Browser nimmt verlässlich nur Bilder als Anhang an, eingefügter Text funktioniert immer.
4. **Claude Code verbinden:** claude.ai/code öffnen, GitHub verbinden und dem Zugriff auf `blockquest` zustimmen. Mit Claude Pro entsteht dabei automatisch die Cloud-Umgebung „Default“ mit Netzwerkstufe „Trusted“. Lass sie so: Sie erlaubt Paket-Downloads (npm), mehr braucht der Bau nicht.

`CLAUDE.md`, `docs/PFLICHTENHEFT.md` und `docs/FORTSCHRITT.md` legst du nicht selbst an: Das erledigt Claude Code im ersten Prompt („Schritt 0“, siehe nächster Abschnitt).

**Ablauf pro Etappe**

1. Auf claude.ai/code eine neue Sitzung starten, Repository `blockquest` und Umgebung „Default“ wählen.
2. Den Prompt aus dem nächsten Abschnitt einfügen und absenden: bei Etappe 1 den Start-Prompt mit dem eingefügten Pflichtenheft, ab Etappe 2 den kurzen Etappen-Prompt. Danach nichts mehr tun.
3. Bricht die Sitzung wegen des Nutzungslimits ab, später in **derselben** Sitzung schreiben: „Mach weiter mit der Etappe laut docs/FORTSCHRITT.md.“
4. Wenn Claude fertig meldet: in der Sitzung auf „Create PR“ (oder auf GitHub den angebotenen Pull Request öffnen) und „Merge pull request“ drücken.
5. Unter „Actions“ warten, bis der Bau grün ist (ca. 2 Minuten).
6. Am Handy in Chrome `https://<dein-github-name>.github.io/blockquest/` öffnen, Standort erlauben, Menü → „Zum Startbildschirm hinzufügen“.
7. Die Abnahme-Checkliste der Etappe abhaken. Fehler in Stichworten notieren und am Anfang der nächsten Etappe mitgeben.

**Warum Etappen statt eines einzigen Laufs:** Ein einziger riesiger Auftrag scheitert mit Claude Pro meist am Nutzungslimit oder am Kontextumfang, und Fehler fallen erst ganz am Ende auf. Vier Etappen mit je einem lauffähigen Zwischenstand kosten dich nur viermal 5 Minuten und liefern schon nach Etappe 1 etwas Spielbares.

## Prompts, CLAUDE.md und Etappenplan

Die Steuerung liegt in der Datei `CLAUDE.md`, die Claude Code bei jeder Sitzung automatisch liest; die Prompts selbst sind deshalb kurz. Claude führt eine Fortschrittsdatei, damit eine abgebrochene Sitzung genau dort weitermacht, wo sie aufgehört hat.

**Etappenplan**

| Etappe | Inhalt (Anforderungs-IDs) | Danach kannst du am Handy |
| --- | --- | --- |
| 1 Fundament | Projekt, Deploy, K1–K5, E1, E2, N5, N7, Figur-Grafik | App installieren, Figur läuft beim Gehen mit, Testmodus, Elternbereich mit Monster-Schalter |
| 2 Rohstoffe | R1–R8, I1–I3, N6, Block-Grafiken | Im Park Erde und Holz abbauen, an Häusern Stein, Rucksack füllen |
| 3 Crafting und Bauen | C1–C4, B1–B4, Kiste | Werkzeuge herstellen, Blöcke auf der Karte bauen |
| 4 Feinschliff | U1–U3, E3, E4, N1–N4, Klänge, Vorlesen, Eltern-Anleitung im README, Fehler aus deinen Notizen | Fertige Version 1 mit Sohn spielen |

**Inhalt für CLAUDE.md** (legt Claude Code in Schritt 0 selbst an, du kopierst nichts)

```markdown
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
```

**Start-Prompt für Etappe 1** (mit Schritt 0, das Pflichtenheft unten einfügen)

```
Schritt 0: Lege docs/PFLICHTENHEFT.md mit dem Text unten an (unverändert).
Erstelle CLAUDE.md exakt aus dem Abschnitt "Inhalt für CLAUDE.md" darin.
Lege docs/FORTSCHRITT.md mit dem Etappenplan als Checkliste an.
Commit und push.
Danach setze Etappe 1 laut CLAUDE.md um, ohne Rückfragen, bis
"Fertig heißt" erfüllt ist.

--- PFLICHTENHEFT ---
[hier den kompletten Markdown-Text einfügen]
```

Prüfe nach Schritt 0 kurz auf GitHub, ob die drei Dateien im Repository liegen. Fehlen sie, schreib in der Sitzung: „Schritt 0 nachholen und pushen.“

**Prompt für Etappe 2 bis 4** (Zahl anpassen)

```
Setze Etappe 1 laut CLAUDE.md und docs/PFLICHTENHEFT.md vollständig um.
Arbeite selbstständig ohne Rückfragen bis "Fertig heißt" erfüllt ist.
Plane zuerst kurz in docs/FORTSCHRITT.md, dann umsetzen, testen, pushen.
```

Ab Etappe 2 hängst du deine Fehlernotizen an, zum Beispiel: „Behebe zuerst: Figur springt im Augarten hin und her; Knopf Rucksack zu klein.“

**Alternative: Schritt 0 und alle Etappen in einer Sitzung** – wenn du wirklich nur einmal starten willst:

```
Schritt 0: Lege docs/PFLICHTENHEFT.md mit dem Text unten an (unverändert).
Erstelle CLAUDE.md exakt aus dem Abschnitt "Inhalt für CLAUDE.md" darin.
Lege docs/FORTSCHRITT.md mit dem Etappenplan als Checkliste an.
Commit und push.
Danach setze alle 4 Etappen laut CLAUDE.md nacheinander um. Behandle jede
Etappe wie einen eigenen Auftrag: erst wenn "Fertig heißt" für sie erfüllt
ist, beginnt die nächste. Keine Rückfragen.

--- PFLICHTENHEFT ---
[hier den kompletten Markdown-Text einfügen]
```

Mit Claude Pro wird diese Sitzung voraussichtlich mehrmals am Nutzungslimit anhalten; du schreibst dann jeweils „Mach weiter“. Der Nachteil: Du testest erst ganz am Ende am Handy, und Fehler aus Etappe 1 ziehen sich durch alles. Ich empfehle deshalb die 4 getrennten Etappen.

## Abnahme, Risiken und Annahmen

Version 1 gilt als abgenommen, wenn ihr eine Testrunde von 30 Minuten ohne Absturz schafft und dein Sohn dabei selbstständig abbaut, craftet und baut.

**Abnahme-Runde mit deinem Sohn** (z. B. Augarten oder Park in eurer Nähe)

- [ ] Zu Hause: App vom Homescreen starten, Figur steht am richtigen Ort
- [ ] Elternbereich nur mit Rechenaufgabe erreichbar, Monster-Schalter steht auf AUS
- [ ] Auf dem Weg: an Häuserzeilen erscheint Stein, auf der Fahrbahn nichts
- [ ] Im Park: Erde und Holz abbauen, Sohn schafft das ohne Hilfe
- [ ] Zu weit entfernter Block lässt sich nicht abbauen (Fußspuren-Hinweis)
- [ ] Werkbank und Holzspitzhacke craften; Stein danach schneller abbauen
- [ ] Einen Block auf der Karte bauen, App schließen, wieder öffnen: Block ist noch da
- [ ] Kurz mit der Straßenbahn fahren: Abbauen gesperrt, Hinweis wird vorgelesen
- [ ] Akku nach 30 Minuten notieren (Ziel: unter 15 % Verbrauch)

**Risiken**

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| GPS ungenau zwischen hohen Häusern | Figur springt, Blöcke außer Reichweite | Sprungfilter K3, großzügige Reichweite 35 m |
| Overpass-Server überlastet oder sperrt | Keine neuen Rohstoffe | Zwischenspeicher 7 Tage, Ersatz-Server, Standard-Rohstoffe als Rückfall |
| Kind schaut aufs Handy statt auf den Weg | Unfallgefahr | Keine Rohstoffe auf Fahrbahnen, Tempo-Sperre; Regel: Handy hält der Erwachsene beim Gehen |
| Nutzungslimit Claude Pro | Etappe dauert länger | Fortschrittsdatei, „Mach weiter“ in derselben Sitzung |
| Claude interpretiert eine Anforderung anders | Funktion anders als erwartet | Entscheidungen in ENTSCHEIDUNGEN.md, Korrektur in der nächsten Etappe |
| Bildschirm geht aus | GPS stoppt | Wake Lock K4; Hinweis bei Akku unter 20 % |

**Annahmen**

- Euer Handy ist ein Android-Gerät mit aktuellem Chrome.
- Das Handy hat während des Spazierens mobile Daten; offline geht nur schon Geladenes.
- Der Spielstand muss nicht auf ein zweites Gerät übertragen werden; Sicherung per Export reicht.
- Pixel-Grafiken, die Claude selbst erzeugt, sind für euch optisch ausreichend; schönere Grafiken wären ein eigener Auftrag.

**Quellen**

- [Claude Code im Browser – Kurzstart](https://code.claude.com/docs/en/web-quickstart)
- [Cloud-Umgebungen und Netzwerkstufen](https://code.claude.com/docs/en/cloud-environments.md)
- [Overpass API – öffentliche Server und Nutzungsregeln](https://wiki.openstreetmap.org/wiki/Overpass_API)
