# BlockQuest

GPS-Bauspiel für Spaziergänge in Wien: Blöcke an echten Orten abbauen, Werkzeuge craften, auf der Karte bauen.
Web-App (PWA) für Android/Chrome, ohne Konto, ohne Werbung, ohne Server.

- Pflichtenheft: [docs/PFLICHTENHEFT.md](docs/PFLICHTENHEFT.md)
- Fortschritt: [docs/FORTSCHRITT.md](docs/FORTSCHRITT.md)
- Entscheidungen: [docs/ENTSCHEIDUNGEN.md](docs/ENTSCHEIDUNGEN.md)

## Entwicklung

```bash
npm install
npm run dev      # lokaler Server
npm test         # Unit-Tests (Vitest)
npm run e2e      # Browser-Tests im Pixel-7-Format (Playwright)
npm run build    # Produktions-Build nach dist/
```

Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright).
