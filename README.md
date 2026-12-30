# Trikot-Jagd

Web-App für günstige originale Fußballtrikots, neu, gebraucht und retro. Läuft auf dem iPhone wie eine App (Safari, Teilen, „Zum Home-Bildschirm“).

## Starten

Online: https://doimnik.github.io/trikot-jagd/

Die App liegt fertig im Ordner `docs`. Zum Ausprobieren am Computer: `python3 -m http.server -d docs` und dann `http://localhost:8000` öffnen.

## So kommen die Deals hinein

1. Die geplante Aufgabe „Trikot-Deal-Suche“ sucht jeden Tag ab 11:44 Uhr und speichert Funde in der Datenbank der Claude-Seite „Trikot-Jagd“.
2. `werkzeug/export.py` macht daraus `docs/data/deals.json`. Diese Datei liest die App.
3. `werkzeug/bilder.json` enthält Fotos für ältere Funde. Neue Funde bringen ihr Foto selbst mit (Feld `bild`).

## Abgelaufene Angebote verschwinden von selbst

- Jeden Tag schaut die Suche in den Shops nach, was es noch gibt. Ausverkauft, weg oder nicht mehr günstig: wird gelöscht.
- `werkzeug/geprueft.json` merkt sich, wann jedes Angebot zuletzt im Shop gesehen wurde. Nach 7 Tagen ohne Bestätigung fällt es heraus.
- Endet ein Angebot an einem festen Tag, steht der Tag in der Datenbank im Feld `bis`. Danach ist es weg.
- Die App prüft die 7 Tage und das Enddatum auch selbst, falls die Suche einmal ausfällt.

Die Fotos kommen direkt von den Shops und liegen nicht in diesem Projekt.

## Privatanzeigen (Vinted, Kleinanzeigen) prüfen

Die tägliche Suche kann keine Fotos ansehen. Sie legt Privatanzeigen deshalb in der Datenbank unter `kandidaten` ab. Auf „Prüf die Trikot-Kandidaten“ im Chat (mit Browser):

1. Anzeige öffnen: noch da? Preis mit Käuferschutz und Versand?
2. Alle Fotos ansehen: Verein, Saison, Hersteller, Sponsor, Wappen, Etikett, Schäden. Passt etwas nicht zur Beschreibung oder ist es ein Amateur-, Fan- oder Trainingsshirt: nicht übernehmen.
3. Preis mit mindestens zwei anderen Angeboten des gleichen Trikots vergleichen (Fachshops, andere Anzeigen).
4. Gute Funde nach `deals` übernehmen, mit `vergleich` (üblicher Preis in Euro) und `fotos` (was geprüft wurde). Keine Namen oder Orte von Verkäufern speichern, kein Foto übernehmen, auf dem Personen zu sehen sind.
5. Geprüfte Kandidaten löschen, dann `werkzeug/export.py` ausführen und hochladen.

## Fertig

- Deals, Retro, Merkliste, Echtheits-Check
- Gleiches Trikot in mehreren Shops steht nur einmal da, mit ausklappbarer Shop- und Preisliste (gleiche Artikelnummer)
- Suche, Filter (Liga, Größe, Zustand, Preis), Sortierung, Teilen, Ausblenden
- Abgelaufene Angebote werden automatisch entfernt, „Zuletzt geprüft“ steht bei jedem Trikot
- App ist online, Freunde brauchen nur den Link
- Heller und dunkler Modus, letzter Stand auch ohne Internet

## Als Nächstes

- Fotos für die restlichen älteren Funde (macht die tägliche Suche nach und nach)
