# BlockQuest

GPS-Bauspiel für Spaziergänge in Wien: Blöcke an echten Orten abbauen, Werkzeuge craften, auf der Karte bauen.
Web-App (PWA) für Android/Chrome, ohne Konto, ohne Werbung, ohne Server.

- Pflichtenheft: [docs/PFLICHTENHEFT.md](docs/PFLICHTENHEFT.md)
- Fortschritt: [docs/FORTSCHRITT.md](docs/FORTSCHRITT.md)
- Entscheidungen: [docs/ENTSCHEIDUNGEN.md](docs/ENTSCHEIDUNGEN.md)

## Anleitung für Eltern

### Installieren (Android, Chrome)
1. In Chrome öffnen: <https://geraldribisch.github.io/blockquest/>
2. Menü ⋮ → **„Zum Startbildschirm hinzufügen“** bzw. **„App installieren“**.
3. Beim ersten Spielen den **Standort erlauben** („Bei Nutzung der App“).
4. Einmal mit Netz starten: Danach startet die App auch ohne Netz (N4).
   Gebiete, in denen ihr schon wart, bleiben 7 Tage gespeichert und auch danach spielbar.

### So wird gespielt
| Symbol | Bedeutung |
| --- | --- |
| ▶ Grüner Knopf | Spielen |
| Blöcke auf der Karte | Hingehen (höchstens 35 m), antippen, so oft tippen bis er bricht |
| Goldener Rahmen mit Stern | Seltener Fund (Diamant, Eisen, Kohle) |
| Fußspuren | Zu weit weg – näher hingehen |
| Auto | Zu schnell (über 10 km/h) – im Auto/Bus wird nicht gesammelt |
| Rucksack (unten rechts) | Alle 36 Felder; antippen, dann Zielfeld antippen = verschieben |
| Buch | Rezepte; grüner Hammer = herstellen, rot = fehlt noch |
| Spitzhacke | Bau-Modus ein/aus: Block in der Leiste wählen, auf die Karte tippen. Lange drücken = Block zurücknehmen |
| Haus | Meine Bauwerke; antippen zeigt sie auf der Karte |
| Zielscheibe | Zurück zur Figur |
| Zahnrad | Elternbereich (Rechenaufgabe) |

Jeder Knopf wird beim Antippen vorgelesen. Nichts geht verloren: Abbrechen behält den Fortschritt,
ein voller Rucksack lässt den Block einfach liegen, zurückgenommene Blöcke kommen in den Rucksack.
Rohstoffe erscheinen neu: jeden Tag an anderen Stellen, abgebaute Blöcke nach 30 Minuten.

### Elternbereich (Zahnrad → Rechenaufgabe lösen)
- **Ton** und **Vorlesen** ein/aus. Vorlesen nutzt die deutsche Stimme des Handys
  (Österreich, sonst Deutschland). Fehlt sie: Android-Einstellungen → System → Sprache → Sprachausgabe.
- **Testmodus**: Steuerkreuz statt GPS – zum Ausprobieren am Sofa. Einmal tippen = 4 m gehen.
  Gedrückt halten ist schneller als 10 km/h: Dann ist Abbauen kurz gesperrt (wie im Auto) –
  ein paar Sekunden stehen bleiben, dann geht es wieder.
- **Sichern**: lädt eine Datei `blockquest-spielstand-JJJJ-MM-TT.json` herunter (Ordner „Downloads“).
  Gut vor einem Handywechsel oder dem Löschen der Browserdaten.
- **Laden**: so eine Datei wieder einlesen (ersetzt den aktuellen Spielstand).
- **Neu beginnen**: löscht alles, erst nach einer zweiten Bestätigung.

### Wenn oben „Ohne Kartendaten“ steht
Der Kartendienst (Overpass) hat nicht geantwortet. Gespielt wird trotzdem – mit Ersatz-Rohstoffen
(Erde, Stein, Holz …), bis die echten Daten da sind (neuer Versuch alle 30–60 s).
**Achtung:** Ohne Kartendaten kennt die App die Straßen nicht – Ersatz-Blöcke können auch auf der
Fahrbahn liegen. Im Elternbereich steht unten, wann die Daten zuletzt geladen wurden oder was schiefging.

**Kartendienst testen** (Elternbereich, unten): fragt jeden Kartenserver einmal klein und – wenn das klappt –
mit der echten Gebietsabfrage an. „OK“ = funktioniert; „Antwort nicht lesbar“ = Server lehnt dieses Handy/diese
App ab oder keine Verbindung; „HTTP 406“ = abgelehnt (Regeln/Sperre). Mit „Ergebnis kopieren“ lässt sich der
Bericht z. B. in eine Nachricht einfügen.

### Akku und Daten
- GPS wird höchstens einmal pro Sekunde abgefragt und abgeschaltet, sobald die App im Hintergrund ist
  oder der Bildschirm aus ist. Unter 20 % Akku erscheint ein Batterie-Symbol.
- Datenverbrauch: Kartenkacheln werden sparsam geladen (eine Zoomstufe gröber, doppelt groß)
  und 7 Tage zwischengespeichert, Kartendaten pro Gebiet (~500 m) einmal.
  Geschätzt 1–3 MB pro 30 Minuten Spaziergang in neuer Gegend, fast nichts in bekannter Gegend.
- **Akku selbst messen** (Abnahme N2): Handy auf 100 % laden, Akku-Stand notieren, 30 Minuten spielen
  (Bildschirm an), Akku-Stand ablesen. Ziel: unter 15 % Verbrauch.

### Datenschutz
Kein Konto, keine Werbung, kein Tracking. Der Spielstand bleibt nur auf diesem Handy.
Die App fragt nur OpenStreetMap-Kacheln und die Overpass-Kartendaten (Parks, Straßen, Gebäude)
für die Umgebung ab – ohne Namen oder Kennung.

## Entwicklung

```bash
npm install
npm run dev      # lokaler Server
npm test         # Unit-Tests (Vitest)
npm run e2e      # Browser-Tests im Pixel-7-Format (Playwright)
npm run build    # Produktions-Build nach dist/
npx playwright test tests/e2e/screenshots.spec.ts   # Handy-Screenshots nach screenshots/
```

Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright).
