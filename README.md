# Trikot-Jagd

Web-App für günstige originale Fußballtrikots, neu, gebraucht und retro. Läuft auf dem iPhone wie eine App (Safari, Teilen, „Zum Home-Bildschirm“).

## Starten

Adresse, sobald GitHub Pages eingeschaltet ist: https://doimnik.github.io/trikot-jagd/

Die App liegt fertig im Ordner `docs`. Zum Ausprobieren am Computer: `python3 -m http.server -d docs` und dann `http://localhost:8000` öffnen.

## So kommen die Deals hinein

1. Die geplante Aufgabe „Trikot-Deal-Suche“ sucht jeden Tag ab 11:44 Uhr und speichert Funde in der Datenbank der Claude-Seite „Trikot-Jagd“.
2. `werkzeug/export.py` macht daraus `docs/data/deals.json`. Diese Datei liest die App.
3. `werkzeug/bilder.json` enthält Fotos für ältere Funde. Neue Funde bringen ihr Foto selbst mit (Feld `bild`).

Die Fotos kommen direkt von den Shops und liegen nicht in diesem Projekt.

## Fertig

- Deals, Retro, Merkliste, Echtheits-Check
- Suche, Filter (Liga, Größe, Zustand, Preis), Sortierung, Teilen, Ausblenden
- Heller und dunkler Modus, letzter Stand auch ohne Internet

## Als Nächstes

- App online stellen, damit Freunde sie öffnen können
- Fotos für die restlichen älteren Funde (macht die tägliche Suche nach und nach)
