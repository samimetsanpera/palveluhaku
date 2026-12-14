import json
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import crawl

FX = Path(__file__).parent / "fixtures"


def test_parse_unit():
    u = crawl.parse_unit((FX / "varha_unit.html").read_text("utf-8"), "aikuissosiaalityon-toimipiste-salo")
    assert u["n"] == "Aikuissosiaalityön toimipiste, Salo"
    assert u["kw"] == ["sosiaaliohjaus", "toimeentulotuki", "talous"]
    assert u["a"] == "Joensuunkatu 7, 24100 SALO, IoT Campus, Kampa, 2 kerros"
    assert u["ph"] == [{"l": "Asiakas- ja palveluohjaus Soihtu", "n": "02 313 9494"},
                       {"l": "Taloussosiaalityö", "n": "02 313 6677"}]
    assert u["h"].startswith("Sosiaalityön palveluohjaus | maanantai–perjantai 8.30–15.00")
    assert u["x"][0][:2] == ["21.12.2026", "6.1.2027"] and u["x"][0][3] == "8.30–15.00"
    assert u["x"][1] == ["24.12.2026", "", "Jouluaatto", "C"]
    assert u["e"] == "kirjaamo@varha.fi"


def test_sitemap():
    subs, units = crawl.parse_sitemap((FX / "sitemap.xml").read_text("utf-8"))
    assert subs == []
    assert units == {"/fi/asiointikanavat/koivukoto-parainen": "2026-04-28T04:35:01+03:00",
                     "/fi/asiointikanavat/aikuissosiaalityon-toimipiste-salo": "2026-12-11T10:00:00+02:00"}


def test_enrich_geo():
    geo = json.loads((crawl.GEO).read_text("utf-8"))
    r = {"n": "Perheneuvola, Salo ja Somero", "a": "Tehdaskatu 1, 24100 SALO", "x": [["1.1.2020", "", "", "C"]]}
    crawl.enrich(r, geo)
    assert r["m"] == "Salo" and r["ms"] == ["Salo", "Somero"] and len(r["g"]) == 2
    assert r["x"] == []
