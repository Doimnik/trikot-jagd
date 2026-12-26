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
          "url", "bild", "zustand", "groessen", "gefunden", "hinweis", "farbe1", "farbe2", "vergleich", "fotos", "versand", "gruppe"]

# adidas JN2074, Nike IO8621-100, PUMA 779757_01
NUMMER = r"[A-Z]{2}\d{4}(?:-\d{3})?|\d{6}(?:[-_]\d\d)?"


def artikelnummer(d):
    """Eigenes Feld artnr, sonst die erste Nummer nach „Art.-Nr.“ im Hinweis."""
    text = str(d.get("artnr") or "").upper().strip()
    m = re.fullmatch(NUMMER, text) or re.search(rf"Art\.-Nr\.:?\s*({NUMMER})\b", d.get("hinweis") or "") \
        or re.search(r"\b([A-Z]{2}\d{4})\b", d.get("hinweis") or "")
    if not m:
        return text or None
    nr = m.group(m.lastindex or 0)
    # Bei PUMA steht hinten nur die Farbvariante, und die fehlt oft.
    return nr[:6] if nr[0].isdigit() else nr


def versand(d):
    """Damit die Preise in der Shop-Liste vergleichbar sind."""
    t = (d.get("hinweis") or "").lower()
    if re.search(r"€ versand|inkl\. versand|versandkostenfrei\b(?! (ab|erst))|versand laut seite kostenfrei", t) and "zzgl. versand" not in t:
        return "inkl. Versand"
    return "zzgl. Versand" if "zzgl. versand" in t else None


def gruppieren(deals):
    """Gleiches Trikot in mehreren Shops bekommt dieselbe gruppe: gleiche Artikelnummer, sonst gleicher Titel."""
    titel = {}
    for d in deals:
        if d["_nr"]:
            titel.setdefault((d["titel"].lower(), d["zustand"]), set()).add(d["_nr"])
    for d in deals:
        nr = d.pop("_nr")
        if not nr:
            gleiche = titel.get((d["titel"].lower(), d["zustand"]), set())
            nr = next(iter(gleiche)) if len(gleiche) == 1 else d["titel"].lower()
        # Gebrauchte Trikots sind Einzelstücke und werden nicht mit Neuware vermischt.
        d["gruppe"] = f"{d['id']}" if d["zustand"] == "gebraucht" else nr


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
        deals.append({"id": doc["id"], **{f: d.get(f) for f in FELDER}, "versand": versand(d), "_nr": artikelnummer(d)})
    # Schutz: eine leere oder kaputte Abfrage darf die App nicht leeren.
    if len(deals) < 10:
        sys.exit(f"Nur {len(deals)} Deals gelesen, das ist zu wenig. Nichts geändert.")
    gruppieren(deals)
    fotos = {d["gruppe"]: d["bild"] for d in deals if d["bild"]}
    for d in deals:
        d["bild"] = d["bild"] or fotos.get(d["gruppe"])
        if not d["bild"]:
            ohne_bild.append(d["id"])
    deals.sort(key=lambda d: (d["gefunden"] or "", d["id"]), reverse=True)
    with open(ZIEL, "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "neu": int(neu), "deals": deals}, f, ensure_ascii=False, indent=1)
    print(f"{len(deals)} Deals gespeichert, davon {sum(bool(d['retro']) for d in deals)} Retro.")
    mehrfach = {}
    for d in deals:
        mehrfach.setdefault(d["gruppe"], []).append(f"{d['shop']} {d['preis']}")
    for g, angebote in mehrfach.items():
        if len(angebote) > 1:
            print(f"Zusammengefasst {g}: {', '.join(angebote)}")
    print(f"Ohne Bild ({len(ohne_bild)}): {', '.join(ohne_bild) or '-'}")
    print(f"Übersprungen, weil Titel, Preis oder Link fehlt: {', '.join(fehler) or '-'}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
