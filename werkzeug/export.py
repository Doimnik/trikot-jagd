#!/usr/bin/env python3
"""Macht aus den gespeicherten Funden die Datei, die die Web-App liest.

Aufruf: python3 -I werkzeug/export.py DEALS_DATEI STAND NEU
  DEALS_DATEI  Ausgabe von db_list (deals, as_file): ein JSON-Objekt pro Zeile
  STAND        Zeitpunkt der letzten Suche, z. B. 2026-12-26T12:05
  NEU          Anzahl neuer Funde dieses Laufs
"""
import json, os, re, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, "..", "docs", "data", "deals.json")
FELDER = ["titel", "verein", "kategorie", "liga", "land", "retro", "preis", "preisAlt", "shop",
          "url", "bild", "zustand", "groessen", "gefunden", "hinweis", "farbe1", "farbe2"]


def main(datei, stand, neu):
    if not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d", stand):
        sys.exit("STAND muss so aussehen: 2026-12-26T12:05")
    bilder = json.load(open(os.path.join(HIER, "bilder.json"), encoding="utf-8"))
    deals, fehler, ohne_bild = [], [], []
    for zeile in open(datei, encoding="utf-8"):
        if not zeile.strip().startswith("{"):
            continue
        doc = json.loads(zeile)
        if "id" not in doc or "data" not in doc:
            continue
        d = dict(doc["data"])
        if d.get("abgelaufen") or d.get("ausgeblendet"):
            continue
        if not d.get("titel") or not isinstance(d.get("preis"), (int, float)) \
                or not str(d.get("url", "")).startswith("https://"):
            fehler.append(doc["id"])
            continue
        if d.get("kategorie") == "union":
            d["kategorie"] = "bundesliga"
        d["bild"] = d.get("bild") or bilder.get(doc["id"])
        if not str(d["bild"] or "").startswith("https://"):
            d["bild"] = None
            ohne_bild.append(doc["id"])
        deals.append({"id": doc["id"], **{f: d.get(f) for f in FELDER}})
    # Schutz: eine leere oder kaputte Abfrage darf die App nicht leeren.
    if len(deals) < 10:
        sys.exit(f"Nur {len(deals)} Deals gelesen, das ist zu wenig. Nichts geändert.")
    deals.sort(key=lambda d: (d["gefunden"] or "", d["id"]), reverse=True)
    with open(ZIEL, "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "neu": int(neu), "deals": deals}, f, ensure_ascii=False, indent=1)
    print(f"{len(deals)} Deals gespeichert, davon {sum(bool(d['retro']) for d in deals)} Retro.")
    print(f"Ohne Bild ({len(ohne_bild)}): {', '.join(ohne_bild) or '-'}")
    print(f"Übersprungen, weil Titel, Preis oder Link fehlt: {', '.join(fehler) or '-'}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
