const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const farbe = (v, ersatz) => /^#[0-9a-f]{3,8}$/i.test(v || "") ? v : ersatz;
const euro = n => n.toLocaleString("de-DE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€";
const rabatt = d => d.preisAlt > d.preis ? Math.round((1 - d.preis / d.preisAlt) * 100) : 0;
const datum = s => { const m = String(s || "").match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? `${+m[3]}.${+m[2]}.${m[1]}` : ""; };
const heute = () => new Date().toLocaleDateString("sv-SE");

// Abgelaufenes verschwindet von selbst: Enddatum vorbei oder 7 Tage lang nicht im Shop bestätigt.
// Das filtert auch werkzeug/export.py. Hier greift es, falls die tägliche Suche einmal ausfällt.
export const TAGE = 7;
export function gueltig(d, tag = heute()) {
  if (d.bis && d.bis < tag) return false;
  return !d.geprueft || (Date.parse(tag) - Date.parse(d.geprueft)) / 864e5 <= TAGE;
}

// Eigene Merkliste und Filter bleiben nur auf diesem Handy.
const lesen = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) ?? sonst; } catch { return sonst; } };
const merken = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus: gilt dann nur bis zum Schließen */ } };

// Gleiches Trikot in mehreren Shops hat dieselbe gruppe.
function schluessel(d) { return d.gruppe || d.id; }
const LEER = { liga: "", groesse: "", zustand: "", max: 100, sort: "neu" };
const Z = {
  deals: [], tag: "", tab: "deals", gruppe: "", q: "",
  f: { ...LEER, ...lesen("filter", {}) },
  herz: new Map(lesen("merkliste", []).map(d => [schluessel(d), d])),
  weg: new Set(lesen("ausgeblendet", [])),
  offen: new Set(),
};

const GRUPPEN = [["", "Alle"], ["bundesliga", "Deutschland"], ["international", "International"], ["national", "Nationalteams"]];
const TITEL = { deals: "Trikot-Jagd", retro: "Retro", merkliste: "Merkliste", wissen: "Gut zu wissen" };
const TABS = [
  ["deals", "Deals", '<path d="M9 4c1.5 1.6 4.5 1.6 6 0l5 2.5 1.5 4.5-3.5 1V20H6v-8l-3.5-1L4 6.5z"/>'],
  ["retro", "Retro", '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/><path d="M12 8v4.5l3 1.8"/>'],
  ["merkliste", "Merkliste", '<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/>'],
  ["wissen", "Echt?", '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.8 12l2.3 2.3 4.3-4.5"/>'],
];
const HERZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/></svg>';

const ORDNUNG = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
// „S–XL“, „M, L, 2XL“ usw. in einzelne Größen auflösen. Unklare Angaben gelten als passend.
export function groessenVon(text) {
  const t = String(text || "").toUpperCase().replace(/\b2XL\b/g, "XXL").replace(/\bXXXL\b/g, "3XL");
  const g = "(XS|S|M|L|XL|XXL|3XL|4XL)", da = new Set();
  for (const m of t.matchAll(new RegExp(`\\b${g}\\s*(?:–|-|BIS)\\s*${g}\\b`, "g")))
    ORDNUNG.slice(ORDNUNG.indexOf(m[1]), ORDNUNG.indexOf(m[2]) + 1).forEach(x => da.add(x));
  for (const m of t.matchAll(new RegExp(`\\b${g}\\b`, "g"))) da.add(m[1]);
  return da;
}
const passt = d => { const g = groessenVon(d.groessen); return !Z.f.groesse || !g.size || g.has(Z.f.groesse); };

const trikot = d => `<svg class="trikot" viewBox="-22 -6 144 144" aria-hidden="true"><path d="M30 0Q50 14 70 0L98 12l20 30-22 12-6-8v82q-40 6-80 0V46l-6 8-22-12L2 12z" fill="${farbe(d.farbe1, "#c5cddb")}" stroke="rgba(18,33,63,.25)" stroke-width="2"/><path d="M30 0Q50 14 70 0l-6-2q-14 10-28 0zM-18 42L2 12l5 5-19 29zM118 42L98 12l-5 5 19 29z" fill="${farbe(d.farbe2, "#12213f")}"/></svg>`;
const foto = d => `<span class="bild">${trikot(d)}${/^https:\/\//.test(d.bild || "") ? `<img src="${esc(d.bild)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}<span class="schild">${euro(d.preis)}</span></span>`;
const herzKnopf = d => `<button class="herz" type="button" data-herz="${esc(d.id)}" aria-pressed="${Z.herz.has(schluessel(d))}" aria-label="${esc(d.titel)} merken">${HERZ}</button>`;

// Fasst Angebote zu Trikots zusammen: das günstigste vorne, alle Shops in „angebote“.
function gruppieren(deals) {
  const g = new Map();
  for (const d of deals) { const k = schluessel(d); g.has(k) ? g.get(k).push(d) : g.set(k, [d]); }
  return [...g.values()].map(a => {
    const angebote = [...a].sort((x, y) => x.preis - y.preis);
    return { ...angebote[0], angebote };
  });
}
const angeboteVon = d => gruppieren(Z.deals.filter(x => schluessel(x) === schluessel(d)))[0]?.angebote || [];

const shopListe = angebote => `<ul class="shops">${angebote.map(d => `<li><a href="${/^https:\/\//.test(d.url) ? esc(d.url) : "#"}" target="_blank" rel="noopener noreferrer"><span>${esc(d.shop)}${d.versand ? `<small>${esc(d.versand)}</small>` : ""}</span><b>${euro(d.preis)}</b></a></li>`).join("")}</ul>`;

const zustand = d => (d.zustand === "gebraucht" ? "Gebraucht" : "Neuware") + (d.vergleich > d.preis ? `, sonst ca. ${euro(d.vergleich)}` : "");

function karte(d) {
  const p = rabatt(d), fort = !d.angebote, n = d.angebote?.length || 1;
  return `<article class="karte"><button class="auf" type="button" data-auf="${esc(d.id)}">${foto(d)}<h3>${esc(d.titel)}</h3>
    <p>${p ? `<s>${euro(d.preisAlt)}</s> −${p} %` : zustand(d)}</p>
    <p>${fort ? "Nicht mehr im Angebot" : `${d.gefunden === Z.tag ? '<span class="neu">Neu</span> bei ' : ""}${esc(d.shop)}`}</p></button>${herzKnopf(d)}
    ${n > 1 ? `<details class="mehr" data-gruppe-offen="${esc(schluessel(d))}"${Z.offen.has(schluessel(d)) ? " open" : ""}><summary>In ${n} Shops</summary>${shopListe(d.angebote)}</details>` : ""}</article>`;
}

// ohneFilter: nur Reiter, Bereich und Suche. Daraus entsteht auch die Liga-Liste.
function auswahl(ohneFilter) {
  if (Z.tab === "merkliste") return [...Z.herz.values()].map(d => gruppieren(angeboteVon(d))[0] || d);
  const worte = Z.q.toLowerCase().split(/\s+/).filter(Boolean), f = Z.f;
  const r = gruppieren(Z.deals.filter(d => {
    if (Z.weg.has(d.id) || Z.weg.has(schluessel(d)) || (Z.tab === "retro" && !d.retro) || (Z.gruppe && d.kategorie !== Z.gruppe)) return false;
    const text = [d.titel, d.verein, d.liga, d.land, d.shop].join(" ").toLowerCase();
    if (!worte.every(w => text.includes(w))) return false;
    return ohneFilter || ((!f.liga || d.liga === f.liga) && (!f.zustand || d.zustand === f.zustand) && (f.max >= 100 || d.preis <= f.max) && passt(d));
  }));
  if (f.sort === "neu") r.sort((a, b) => String(b.gefunden).localeCompare(String(a.gefunden)));
  if (f.sort === "preis") r.sort((a, b) => a.preis - b.preis);
  if (f.sort === "rabatt") r.sort((a, b) => rabatt(b) - rabatt(a));
  return r;
}

function leer() {
  if (Z.tab === "merkliste") return ["Noch nichts gemerkt", "Tippe bei einem Trikot auf das Herz, dann findest du es hier wieder.", ""];
  if (!Z.deals.length && Z.alles) return ["Gerade keine geprüften Angebote", "Die letzte Prüfung in den Shops ist über eine Woche her. Neue Angebote kommen mit der nächsten Suche.", ""];
  if (!Z.deals.length) return ["Keine Deals geladen", "Prüfe deine Internetverbindung und lade die App neu.", '<button class="knopf" type="button" data-tat="neuladen">Neu laden</button>'];
  return ["Kein Trikot passt dazu", "Mit weniger Filtern oder einem kürzeren Suchwort findest du mehr.", '<button class="knopf" type="button" data-tat="leeren">Suche und Filter zurücksetzen</button>'];
}

function zeichnen() {
  const wissen = Z.tab === "wissen", liste = Z.tab === "deals" || Z.tab === "retro";
  $("titel").textContent = TITEL[Z.tab];
  stoff(Z.tab);
  $("suchleiste").hidden = $("gruppen").hidden = !liste;
  $("liste").hidden = wissen; $("wissen").hidden = !wissen;
  $("leiste").innerHTML = TABS.map(([k, n, s]) => `<button type="button" data-tab="${k}"${k === Z.tab ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>${n}</button>`).join("");
  $("gruppen").innerHTML = GRUPPEN.map(([k, n]) => `<button type="button" data-gruppe="${k}" aria-pressed="${k === Z.gruppe}">${n}</button>`).join("");
  const aktiv = ["liga", "groesse", "zustand", "max", "sort"].filter(k => Z.f[k] !== LEER[k]).length;
  $("filterZahl").hidden = !aktiv; $("filterZahl").textContent = aktiv;
  if (wissen) return;
  const r = auswahl();
  if (r.length) $("liste").innerHTML = r.map(karte).join("");
  else { const [t, p, k] = leer(); $("liste").innerHTML = `<div class="leer"><h2>${t}</h2><p>${p}</p>${k}</div>`; }
}

function filterZeichnen() {
  const ligen = new Map();
  for (const d of auswahl(true)) if (d.liga) ligen.set(d.liga, (ligen.get(d.liga) || 0) + 1);
  if (Z.f.liga && !ligen.has(Z.f.liga)) ligen.set(Z.f.liga, 0);
  $("liga").innerHTML = '<option value="">Alle Ligen</option>' + [...ligen].sort((a, b) => a[0].localeCompare(b[0], "de")).map(([l, n]) => `<option value="${esc(l)}">${esc(l)} (${n})</option>`).join("");
  $("liga").value = Z.f.liga;
  const wahl = (id, feld, werte) => $(id).innerHTML = werte.map(([w, n]) => `<button type="button" data-feld="${feld}" data-wert="${w}" aria-pressed="${Z.f[feld] === w}">${n}</button>`).join("");
  wahl("groessen", "groesse", [["", "Alle"], ...["S", "M", "L", "XL", "XXL"].map(g => [g, g])]);
  wahl("zustand", "zustand", [["", "Alle"], ["neu", "Neu"], ["gebraucht", "Gebraucht"]]);
  $("max").value = Z.f.max; $("maxText").textContent = Z.f.max >= 100 ? "egal" : euro(Z.f.max);
  $("sortierung").value = Z.f.sort;
  const n = auswahl().length;
  $("zeigen").textContent = n === 1 ? "1 Trikot anzeigen" : `${n} Trikots anzeigen`;
}
function filterSetzen(feld, wert) { Z.f[feld] = wert; merken("filter", Z.f); filterZeichnen(); zeichnen(); }
function allesLeeren() { Z.f = { ...LEER }; Z.q = $("q").value = ""; Z.gruppe = ""; merken("filter", Z.f); filterZeichnen(); zeichnen(); }

const finde = id => Z.deals.find(d => d.id === id) || [...Z.herz.values()].find(d => d.id === id);
function detail(id) {
  const d = finde(id); if (!d) return;
  const p = rabatt(d), url = /^https:\/\//.test(d.url) ? d.url : "", angebote = angeboteVon(d), an = Z.herz.has(schluessel(d));
  const zeilen = [["Größen", d.groessen], ["Zustand", d.zustand === "gebraucht" ? "Gebraucht" : "Neu"], ["Sonst ca.", d.vergleich > d.preis ? euro(d.vergleich) : ""], ["Fotos", d.fotos], ["Liga", d.liga], ["Gefunden", datum(d.gefunden)], ["Zuletzt geprüft", datum(d.geprueft)], ["Gültig bis", datum(d.bis)]].filter(z => z[1]);
  $("detail").innerHTML = `<div class="detail"><button class="zu" type="button" data-tat="zu" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>${foto(d)}<div class="text">
    <h2>${esc(d.titel)}</h2>${p ? `<p><s>${euro(d.preisAlt)}</s> −${p} %</p>` : ""}${d.hinweis ? `<p>${esc(d.hinweis)}</p>` : ""}
    <dl class="daten">${zeilen.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
    <div class="taten">${url ? `<a class="knopf haupt" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Bei ${esc(d.shop)} ansehen</a>` : ""}
    <button class="knopf" type="button" data-herz="${esc(id)}" data-text aria-pressed="${an}">${an ? "Gemerkt" : "Merken"}</button>
    <button class="knopf" type="button" data-teilen="${esc(id)}">Teilen</button></div>
    ${angebote.length > 1 ? `<details class="mehr" open><summary>Alle ${angebote.length} Shops mit diesem Trikot</summary>${shopListe(angebote)}</details>` : ""}
    <button class="textknopf" type="button" data-weg="${esc(id)}">Dieses Trikot ausblenden</button>
    <p class="warnung">Preis und Größe können sich ändern. Prüfe beides im Shop.</p></div></div>`;
  if (!$("detail").open) $("detail").showModal();
  $("detail").scrollTop = 0;
}

let uhr;
function melden(t) { $("meldung").textContent = t; $("meldung").hidden = false; clearTimeout(uhr); uhr = setTimeout(() => $("meldung").hidden = true, 2600); }

async function teilen(id) {
  const d = finde(id), url = `${location.origin}${location.pathname}#deal=${encodeURIComponent(id)}`;
  const text = `${d.titel} für ${euro(d.preis)} bei ${d.shop}`;
  try {
    if (navigator.share) return await navigator.share({ title: d.titel, text, url });
    await navigator.clipboard.writeText(`${text}\n${url}`); melden("Link kopiert");
  } catch (e) { if (e.name !== "AbortError") melden("Teilen ging nicht. Versuch es noch einmal."); }
}

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (e.target.matches("dialog")) return e.target.close(); if (!b) return;
  const s = b.dataset;
  if (s.herz) {
    const d = finde(s.herz); if (!d) return;
    const k = schluessel(d);
    Z.herz.has(k) ? Z.herz.delete(k) : Z.herz.set(k, d);
    merken("merkliste", [...Z.herz.values()]);
    const an = Z.herz.has(k);
    if (Z.tab === "merkliste") zeichnen();
    document.querySelectorAll("[data-herz]").forEach(x => { if (x.dataset.herz === s.herz) { x.setAttribute("aria-pressed", an); if ("text" in x.dataset) x.textContent = an ? "Gemerkt" : "Merken"; } });
  } else if (s.auf) detail(s.auf);
  else if (s.tab) { Z.tab = s.tab; zeichnen(); scrollTo(0, 0); }
  else if ("gruppe" in s) { Z.gruppe = s.gruppe; zeichnen(); }
  else if (s.feld) filterSetzen(s.feld, s.wert);
  else if (s.teilen) teilen(s.teilen);
  else if (s.weg) { Z.weg.add(schluessel(finde(s.weg))); merken("ausgeblendet", [...Z.weg]); $("detail").close(); zeichnen(); melden("Ausgeblendet"); }
  else if (s.tat === "zu") $("detail").close();
  else if (s.tat === "leeren") allesLeeren();
  else if (s.tat === "neuladen") location.reload();
});
// Aufgeklappte Shop-Listen bleiben offen, auch wenn die Seite neu gezeichnet wird.
document.addEventListener("toggle", e => { const k = e.target.dataset?.gruppeOffen; if (k) e.target.open ? Z.offen.add(k) : Z.offen.delete(k); }, true);
$("q").addEventListener("input", e => { Z.q = e.target.value; zeichnen(); });
$("filterAuf").addEventListener("click", () => { filterZeichnen(); $("filter").showModal(); });
$("liga").addEventListener("change", e => filterSetzen("liga", e.target.value));
$("max").addEventListener("input", e => filterSetzen("max", +e.target.value));
$("sortierung").addEventListener("change", e => filterSetzen("sort", e.target.value));
$("leeren").addEventListener("click", allesLeeren);
// Kaputtes Shop-Foto: das gezeichnete Trikot darunter bleibt sichtbar.
document.addEventListener("error", e => { if (e.target.matches?.(".bild img")) e.target.remove(); }, true);

// Kopfbild: Zackenmuster wie auf Trikotstoff der 90er, jeder Reiter mit eigenen Farben.
const STOFF = { deals: ["#2447e0", "#ffd21f"], retro: ["#c2187a", "#17b8a6"], merkliste: ["#0e8a4f", "#ffd21f"], wissen: ["#2447e0", "#17b8a6"] };
let gemalt;
function stoff(tab) {
  if (gemalt === tab) return; gemalt = tab;
  const [a, b] = STOFF[tab]; let s = "";
  for (let i = -1; i < 17; i++) {
    const x = i * 26, h = [22, 38, 28, 46, 25, 41][(i + 6) % 6];
    s += `<path d="M${x} 120l13-${h} 13 ${h}z" fill="${a}"/><path d="M${x + 13} 120l13-${h * .55} 13 ${h * .55}z" fill="${b}"/>`;
    s += `<path d="M${x + 9.5} ${114 - h}l3.5-6 3.5 6-3.5 6z" fill="${a}" opacity=".7"/>`;
  }
  $("stoff").innerHTML = s;
}

$("wissen").innerHTML = `<h2>Ist das Trikot echt?</h2><p>Wichtig vor allem bei Vinted und Kleinanzeigen.</p><ul>
<li><b>Artikelnummer:</b> Such den Code vom Innenetikett (z. B. IX8095) im Netz. Er muss zu Verein, Saison und Trikot passen.</li>
<li><b>Etiketten:</b> Lass dir scharfe Fotos vom Innenetikett und Waschzettel schicken. Ohne Fotos nicht kaufen.</li>
<li><b>Wappen und Logos:</b> Sie sind sauber gestickt oder gepresst, ohne lose Fäden.</li>
<li><b>Sponsor und Schrift:</b> Vergleiche Größe, Position und Farbe mit Spielfotos der Saison.</li>
<li><b>Verkäufer:</b> Viele gleiche Trikots in allen Größen sind ein Warnzeichen.</li>
<li><b>Foto-Check:</b> Steht bei einem Angebot „Fotos geprüft“, passt das Trikot auf den Fotos zur Beschreibung. Eine Garantie für Echtheit ist das nicht.</li>
<li><b>Bezahlen:</b> Nur mit Käuferschutz, nie per Überweisung an Fremde.</li></ul>
<h2>Shops für Retro-Trikots</h2><p>Diese Shops geben an, Originale von damals zu verkaufen.</p><ul>
${[["Trikotparadies", "https://trikotparadies.shop/de-de"], ["Kickitvintage", "https://kickitvintage.de/"], ["Trikotstoff", "https://trikotstoff.de/collections/retrotrikots"], ["Vintagescore", "https://vintagescore.de/"], ["The Hoff Classics", "https://www.thehoffclassics.com/"], ["Retro-Star", "https://www.retro-star.de/"], ["Classic-Shirts (Polen)", "https://classic-shirts.com/"], ["First11 (Niederlande)", "https://first11shirts.com/"], ["Classic Football Shirts", "https://www.classicfootballshirts.co.uk/"]].map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a></li>`).join("")}</ul>
<h2>So funktioniert die App</h2><p>Einmal am Tag gegen Mittag werden Shops und Deal-Seiten durchsucht. Was ausverkauft oder nicht mehr günstig ist, verschwindet dabei. Angebote, die 7 Tage lang nicht bestätigt wurden, fallen auch heraus. Merkliste und Filter bleiben nur auf deinem Handy.</p>`;

const iphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
$("installieren").hidden = !iphone || lesen("installWeg", false);
$("installWeg").addEventListener("click", () => { merken("installWeg", true); $("installieren").hidden = true; });

let geladen = 0;
async function laden() {
  geladen = Date.now();
  try {
    const a = await fetch("data/deals.json", { cache: "no-cache" }); if (!a.ok) throw new Error(a.status);
    const j = await a.json();
    Z.alles = j.deals.length; Z.deals = j.deals.filter(d => gueltig(d)); Z.tag = j.stand.slice(0, 10);
    // Früher Gemerktes war je Shop gespeichert, jetzt zählt das Trikot.
    Z.herz = new Map([...Z.herz.values()].map(d => { const x = Z.deals.find(y => y.id === d.id) || d; return [schluessel(x), x]; }));
    const tag = Z.tag === heute() ? "heute" : datum(Z.tag).slice(0, -4);
    $("stand").textContent = `${gruppieren(Z.deals).length} Trikots, Stand ${tag} ${j.stand.slice(11, 16)} Uhr`;
  } catch { if (!Z.deals.length) $("stand").textContent = "Die Deals konnten nicht geladen werden"; }
  zeichnen();
}
zeichnen();
await laden();
const vomLink = () => { const m = location.hash.match(/^#deal=(.+)/); if (!m) return; const id = decodeURIComponent(m[1]); history.replaceState(null, "", location.pathname); finde(id) ? detail(id) : melden("Dieses Angebot gibt es nicht mehr"); };
vomLink(); addEventListener("hashchange", vomLink);
// Wer die App nach Stunden wieder öffnet, bekommt den neuen Stand ohne Neuladen.
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - geladen > 6e5) laden(); });
navigator.serviceWorker?.register("sw.js").catch(() => {});
