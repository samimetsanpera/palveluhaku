"""Palveluhaku – kerääjä.

Hakee Varsinais-Suomen hyvinvointialueen (varha.fi) asiointikanavien julkiset
yhteystiedot sekä Tyksin laboratoriot ja röntgenpisteet ja kirjoittaa ne
tiedostoon site/data/units.json.

Tilat:
  incremental  Lukee varha.fi:n sivukartan ja hakee vain uudet tai muuttuneet
               sivut (sivukartan lastmod). Tavallisesti muutama pyyntö.
  full         Hakee kaikki asiointikanavat.
  tyks         Hakee Tyksin laboratoriot ja röntgenpisteet.

Kerääjä on kohtelias: yksi pyyntö kerrallaan, tauko pyyntöjen välissä,
tunnistettava User-Agent ja Retry-After-otsakkeen kunnioitus.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
UNITS = DATA / "units.json"
STATE = DATA / "state.json"
META = DATA / "meta.json"
GEO = DATA / "geo.json"

VARHA = "https://www.varha.fi"
TYKS = "https://www.tyks.fi"
UNIT_PREFIX = "/fi/asiointikanavat/"
TYKS_LISTS = {
    "lab": "/hoidot-ja-tutkimukset/laboratorion-naytteenotto",
    "rtg": "/hoidot-ja-tutkimukset/rontgenin-ajanvaraus",
}
UA = "Palveluhaku-demo/1.0 (+https://github.com/samimetsanpera/palveluhaku)"
DELAY = 1.0            # sekuntia pyyntöjen välissä
MAX_PER_RUN = 400      # incremental-ajon yläraja; loput seuraavalla tunnilla
MIN_KEEP_RATIO = 0.8   # jos sivukartasta löytyy alle 80 % aiemmista, ei kirjoiteta

MUNI = ["Aura", "Kaarina", "Kemiönsaari", "Koski Tl", "Kustavi", "Laitila", "Lieto", "Loimaa",
        "Marttila", "Masku", "Mynämäki", "Naantali", "Nousiainen", "Oripää", "Paimio", "Parainen",
        "Pyhäranta", "Pöytyä", "Raisio", "Rusko", "Salo", "Sauvo", "Somero", "Taivassalo", "Turku",
        "Uusikaupunki", "Vehmaa"]

ZW = re.compile("[​­]")
DATE = r"\d{1,2}\.\d{1,2}\.\d{4}"
TIME = r"\d{1,2}[.:]\d{2}\s*[–-]\s*\d{1,2}[.:]\d{2}"


def clean(s: str | None) -> str:
    return re.sub(r"\s+", " ", ZW.sub("", s or "")).strip()


def fold(s: str) -> str:
    s = s.lower().replace("å", "a").replace("ä", "a").replace("ö", "o")
    return re.sub(r"[^a-z0-9 ]", " ", s).strip()


# ---------------------------------------------------------------- HTTP

class Fetcher:
    def __init__(self, delay: float = DELAY):
        self.s = requests.Session()
        self.s.headers.update({"User-Agent": UA, "Accept-Language": "fi"})
        self.delay = delay
        self.last = 0.0
        self.count = 0

    def get(self, url: str) -> requests.Response | None:
        for attempt in range(4):
            wait = self.delay - (time.monotonic() - self.last)
            if wait > 0:
                time.sleep(wait)
            self.last = time.monotonic()
            self.count += 1
            try:
                r = self.s.get(url, timeout=25)
            except requests.RequestException as e:
                print(f"  virhe {url}: {e}", file=sys.stderr)
                time.sleep(5 * (attempt + 1))
                continue
            if r.status_code == 404:
                return None
            if r.status_code in (429, 503):
                ra = r.headers.get("Retry-After", "")
                time.sleep(int(ra) if ra.isdigit() else 30 * (attempt + 1))
                continue
            if r.ok:
                r.encoding = r.encoding or "utf-8"
                return r
            time.sleep(5 * (attempt + 1))
        raise RuntimeError(f"Haku epäonnistui toistuvasti: {url}")


# ---------------------------------------------------------------- sivukartta

def parse_sitemap(xml: str) -> tuple[list[str], dict[str, str]]:
    """Palauttaa (alisivukartat, {asiointikanava-polku: lastmod})."""
    root = ET.fromstring(xml.encode("utf-8"))
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    subs = [e.text.strip() for e in root.findall("s:sitemap/s:loc", ns) if e.text]
    units = {}
    for u in root.findall("s:url", ns):
        loc = (u.findtext("s:loc", default="", namespaces=ns) or "").strip()
        path = re.sub(r"^https?://[^/]+", "", loc)
        if path.startswith(UNIT_PREFIX) and path.count("/") == 3:
            units[path] = (u.findtext("s:lastmod", default="", namespaces=ns) or "").strip()
    return subs, units


def read_sitemap(f: Fetcher) -> dict[str, str]:
    r = f.get(VARHA + "/sitemap.xml")
    subs, units = parse_sitemap(r.text)
    for sub in subs:
        rr = f.get(sub)
        if rr is not None:
            units.update(parse_sitemap(rr.text)[1])
    return units


# ---------------------------------------------------------------- jäsennys

def _pairs(block) -> list[tuple[str, list[str]]]:
    """double-field-first / -second -parit: [(otsikko, [arvot])]."""
    out: list[tuple[str, list[str]]] = []
    for el in block.select(".double-field-first, .double-field-second"):
        t = clean(el.get_text(" "))
        if "double-field-first" in el.get("class", []):
            out.append((t, []))
        else:
            if not out:
                out.append(("", []))
            out[-1][1].append(t)
    return out


def parse_exceptions(pairs: list[tuple[str, list[str]]]) -> list[list[str]]:
    res = []
    for head, vals in pairs:
        m = re.match(rf"^({DATE})(?:\s*[–-]\s*({DATE}))?\s*(.*)$", head)
        if not m:
            continue
        v = " ".join(vals)
        if re.search(r"suljettu|kiinni", v, re.I) or (not v and re.search(r"suljettu|kiinni", m.group(3), re.I)):
            val = "C"
        else:
            times = re.findall(TIME, v)
            val = ", ".join(times) if times else (v[:40] or "?")
        label = clean(m.group(3))
        if len(label) > 90:
            label = label[:90].rsplit(" ", 1)[0] + "…"
        res.append([m.group(1), m.group(2) or "", label, val])
    return res


def parse_unit(html: str, path: str, source: str = "v") -> dict | None:
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup
    h1 = main.find("h1")
    name = clean(h1.get_text(" ")) if h1 else ""
    if not name:
        return None
    kw = [clean(a.get_text(" ")) for a in main.select(".list-tags__tag a")]

    # käyntiosoite = ensimmäinen osoite "Käyntiosoite"-otsikon jälkeen
    addr = ""
    for h in main.find_all(["h3", "h2"]):
        if clean(h.get_text(" ")).startswith("Käyntiosoite"):
            box = h.find_next(class_="address__address")
            if box:
                parts = [clean(x.get_text(" ")) for x in box.select(".address__line--one, .address__line--two")]
                pc = box.select_one(".address__postal_code")
                loc = box.select_one(".address__locality .address__locality") or box.select_one("span.address__locality")
                city = " ".join(x for x in [clean(pc.get_text()) if pc else "", clean(loc.get_text()) if loc else ""] if x)
                extra = [clean(x.get_text(" ")) for x in box.select(".address__line--three")]
                addr = ", ".join(x for x in parts + [city] + extra if x)
            break

    phones = []
    for meth in main.select(".contact-group__phone .contact-information-method, .contact-information-method"):
        a = meth.find("a", href=re.compile(r"^tel:"))
        h = meth.find(["h3", "h2"])
        if not a or not h:
            continue
        head = h.find(string=True, recursive=False) or ""
        kind = clean(head)
        if kind.lower().startswith("faksi"):
            continue
        sub = h.select_one(".subheading")
        label = clean(sub.get_text(" ")) if sub else ""
        num = clean(a["href"][4:])
        if not any(p["n"] == num for p in phones):
            phones.append({"l": label, "n": num})

    hours = []
    hb = main.select_one(".contact-group__hours")
    if hb:
        for head, vals in _pairs(hb):
            if head:
                hours.append(head)
            hours.extend(vals)
    exc = []
    eb = main.select_one(".contact-group__hours-exceptions")
    if eb:
        exc = parse_exceptions(_pairs(eb))

    desc_el = main.select_one(".text-long")
    desc = clean(desc_el.get_text(" ")) if desc_el else ""
    mail = main.find("a", href=re.compile(r"^mailto:"))

    # Tyks-sivuilla rakenne voi poiketa: varatekstihaku
    if not phones or not hours:
        txt = ZW.sub("", main.get_text("\n"))
        if not phones:
            for m in re.finditer(r"(Puhelin|Matkapuhelin)([^\n]*)\n\s*(?:Puhelin|Matkapuhelin), [^\n]*:\s*([+\d][\d \-]{5,}\d)", txt):
                phones.append({"l": clean(m.group(2)), "n": clean(m.group(3))})
        if not hours:
            m = re.search(r"\n\s*Aukioloajat\s*\n([\s\S]*?)(?:Poikkeusaukioloajat|Käyntiosoite|$)", txt)
            if m:
                hours = [clean(x) for x in m.group(1).split("\n") if clean(x) and len(clean(x)) < 90][:8]

    return {
        "n": name, "u": path, "s": source, "a": addr, "h": " | ".join(hours)[:400],
        "ph": phones[:6], "d": desc[:220], "e": mail["href"][7:] if mail else "",
        "kw": kw[:40], "x": exc,
    }


def tyks_unit_paths(html: str, kind: str) -> list[str]:
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup
    out = []
    for a in main.find_all("a", href=True):
        h, t = a["href"], clean(a.get_text(" "))
        if "/sairaalat-ja-toimipisteet/" not in h:
            continue
        if kind == "lab" and not t.startswith("Laboratorio,"):
            continue
        if kind == "rtg" and "röntgen" not in t.lower():
            continue
        p = re.sub(r"^https?://[^/]+", "", h)
        if p not in out:
            out.append(p)
    return out


# ---------------------------------------------------------------- jälkikäsittely

def load_geo() -> dict:
    return json.loads(GEO.read_text("utf-8"))


def enrich(r: dict, geo: dict) -> dict:
    pc, pl = geo["pc"], geo["pl"]
    m = re.search(r"\b(\d{5})\b", r.get("a", ""))
    g = None
    muni = ""
    if m and m.group(1) in pc:
        g, muni = pc[m.group(1)][:2], pc[m.group(1)][3]
    if not g:
        toks = [fold(t) for t in r.get("a", "").split(",")][::-1] + [fold(t) for t in r["n"].split(",")][::-1]
        for t in toks:
            for w in [t] + t.split():
                if w in pl:
                    g, muni = pl[w][:2], pl[w][3]
                    break
            if g:
                break
    ms = set()
    if "," in r["n"]:
        for t in re.split(r",| ja ", r["n"].split(",", 1)[1]):
            t = t.strip()
            if t in MUNI:
                ms.add(t)
            elif fold(t) in pl and pl[fold(t)][3]:
                ms.add(pl[fold(t)][3])
    if muni:
        ms.add(muni)
    if g:
        r["g"] = g
    if muni:
        r["m"] = muni
    r["ms"] = sorted(ms)
    if r.get("c") == "lab":
        r["kw"] = sorted(set(r.get("kw", []) + ["laboratorio", "näytteenotto", "verikoe", "labra"]))
    if r.get("c") == "rtg":
        r["kw"] = sorted(set(r.get("kw", []) + ["röntgen", "kuvantaminen", "radiologia"]))
    today = dt.date.today()

    def end(x):
        try:
            d, mth, y = (int(v) for v in (x[1] or x[0]).split("."))
            return dt.date(y, mth, d)
        except ValueError:
            return today
    r["x"] = [x for x in r.get("x", []) if end(x) >= today]
    return r


# ---------------------------------------------------------------- ajot

def load_units() -> list[dict]:
    return json.loads(UNITS.read_text("utf-8")) if UNITS.exists() else []


def save(units: list[dict], state: dict, note: str, requests_made: int) -> None:
    units.sort(key=lambda r: (r["s"], r["n"]))
    UNITS.write_text(json.dumps(units, ensure_ascii=False, separators=(",", ":")), "utf-8")
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=0, sort_keys=True), "utf-8")
    META.write_text(json.dumps({
        "updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "count": len(units), "note": note, "requests": requests_made,
    }, ensure_ascii=False), "utf-8")


def run_varha(full: bool) -> None:
    f = Fetcher()
    geo = load_geo()
    units = load_units()
    state = json.loads(STATE.read_text("utf-8")) if STATE.exists() else {}
    by_path = {UNIT_PREFIX + r["u"]: r for r in units if r["s"] == "v"}
    sm = read_sitemap(f)
    if by_path and len(sm) < MIN_KEEP_RATIO * len(by_path):
        raise SystemExit(f"Sivukartassa vain {len(sm)} asiointikanavaa (aiemmin {len(by_path)}). Ei päivitetä.")
    todo = [p for p, lm in sm.items() if full or p not in by_path or state.get(p) != lm]
    todo = todo[: (10_000 if full else MAX_PER_RUN)]
    print(f"Sivukartassa {len(sm)}, haetaan {len(todo)}")
    changed = 0
    for p in todo:
        r = f.get(VARHA + p)
        if r is None:
            by_path.pop(p, None)
            continue
        u = parse_unit(r.text, p.replace(UNIT_PREFIX, ""), "v")
        if u:
            by_path[p] = enrich(u, geo)
            state[p] = sm[p]
            changed += 1
    removed = [p for p in by_path if p not in sm]
    for p in removed:
        by_path.pop(p)
        state.pop(p, None)
    # uudista menneet poikkeusajat myös muuttumattomista
    for u in by_path.values():
        enrich(u, geo)
    others = [r for r in units if r["s"] != "v"]
    save(others + list(by_path.values()), state, f"varha {'full' if full else 'incremental'}: {changed} päivitetty, {len(removed)} poistettu", f.count)
    print(f"Valmis: {changed} päivitetty, {len(removed)} poistettu, {f.count} pyyntöä")


def run_tyks() -> None:
    f = Fetcher()
    geo = load_geo()
    units = load_units()
    state = json.loads(STATE.read_text("utf-8")) if STATE.exists() else {}
    found = []
    for kind, path in TYKS_LISTS.items():
        r = f.get(TYKS + path)
        if r is None:
            continue
        for p in tyks_unit_paths(r.text, kind):
            rr = f.get(urljoin(TYKS, p))
            if rr is None:
                continue
            u = parse_unit(rr.text, p, "t")
            if u:
                u["c"] = kind
                found.append(enrich(u, geo))
    old = [r for r in units if r["s"] == "t"]
    if old and len(found) < MIN_KEEP_RATIO * len(old):
        raise SystemExit(f"Tyksistä löytyi vain {len(found)} toimipistettä (aiemmin {len(old)}). Ei päivitetä.")
    save([r for r in units if r["s"] != "t"] + found, state, f"tyks: {len(found)} toimipistettä", f.count)
    print(f"Tyks valmis: {len(found)} toimipistettä, {f.count} pyyntöä")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["incremental", "full", "tyks"])
    a = ap.parse_args()
    if a.mode == "tyks":
        run_tyks()
    else:
        run_varha(a.mode == "full")


if __name__ == "__main__":
    main()
