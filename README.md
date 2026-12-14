# Palveluhaku

Riippumaton hakupalvelu Varsinais-Suomen hyvinvointialueen (Varha) ja Tyksin
julkisille yhteystiedoille. Käyttäjä kirjoittaa arkikielellä mitä hakee (tai
liittää saamansa tekstiviestin) ja saa heti oikean numeron, aukiolon ja lähimmän
toimipisteen.

> Tämä ei ole Varsinais-Suomen hyvinvointialueen virallinen palvelu.
> Tiedot kerätään automaattisesti varha.fi:n ja tyks.fi:n julkisilta sivuilta.

## Mitä palvelu tekee

- Haku ymmärtää taivutusmuodot, synonyymit (röntgen = rtg = kuvantaminen),
  yleiset kirjoitusvirheet ja ruotsinkieliset hakusanat.
- Valmiit vastaukset yleisimpiin asiointeihin: ajan peruminen, päivystys,
  röntgen, laboratorio, hammashoito, terveysasema, neuvola, reseptin uusiminen,
  sosiaali- ja kriisipäivystys.
- Sijainti postinumerolla tai paikkakunnalla: oman kunnan toimipisteet ensin,
  etäisyys ja karttalinkki.
- Auki nyt / suljettu nyt, joulun ja muut poikkeusaukioloajat.
- Soita-, tekstiviesti- ja tallenna yhteystiedot -napit.
- Nimetön käyttötilasto ja julkinen tilastosivu (`tilasto.html`).

## Rakenne

| Kansio | Sisältö |
|---|---|
| `site/` | Staattinen sivusto (GitHub Pages). Haku tehdään kokonaan selaimessa. |
| `site/data/` | Kerätty data: `units.json`, `geo.json` (GeoNames, CC BY 4.0), `meta.json`, `state.json`. |
| `scraper/` | Kerääjä (Python) ja sen testit. |
| `supabase/` | Tietokanta: tapahtumaloki, julkinen tilasto, ylläpitäjän näkymät. |
| `.github/workflows/` | Tunnin välein ajettava keruu, julkaisu ja testit. |

## Tietojen keruu

`crawl.yml` ajetaan GitHub Actionsissa:

- **joka tunti**: luetaan varha.fi:n sivukartta (3 pyyntöä) ja haetaan vain ne
  asiointikanavat, joiden `lastmod` on muuttunut tai jotka ovat uusia. Poistuneet
  poistetaan.
- **joka yö**: Tyksin laboratoriot ja röntgenpisteet (noin 50 sivua).
- **sunnuntaisin**: kaikki Varhan asiointikanavat tarkistuksena.

Kerääjä tekee yhden pyynnön kerrallaan sekunnin välein, tunnistautuu
User-Agentilla ja kunnioittaa `Retry-After`-otsaketta. Jos sivukartasta löytyy
alle 80 % aiemmista toimipisteistä (esim. sivusto on muuttunut), mitään ei
kirjoiteta ja ajo epäonnistuu, jolloin GitHub lähettää ilmoituksen.

varha.fi:n `robots.txt` sallii keräämisen hakupalvelua varten
(`Content-Signal: search=yes`).

## Käyttöönotto

### 1. GitHub Pages

Repon asetuksista: **Settings → Pages → Build and deployment → Source: GitHub
Actions**. Sen jälkeen `Julkaise sivusto` -työnkulku julkaisee `site/`-kansion.

### 2. Supabase

1. Luo projekti osoitteessa supabase.com (ilmainen taso riittää alkuun).
2. Avaa **SQL Editor** ja aja `supabase/migrations/0001_init.sql`.
3. Kopioi **Project Settings → API**: Project URL ja `anon` / publishable -avain
   tiedostoon `site/config.js`.

Anon-avain on julkinen avain. Sillä ei pääse tauluihin, vain kahteen funktioon:
`log_events` (kirjaus) ja `public_stats` (koosteet). **Service role -avainta ei
tarvita eikä sitä saa laittaa repoon.**

### 3. Ensimmäinen täysi keruu

**Actions → Kerää tiedot ja julkaise → Run workflow**, tila `full`.

## Tietoturva ja tietosuoja

- Ei evästeitä, ei ulkoisia fontteja tai skriptejä. Tiukka Content Security Policy.
- Kaikki sivulle tulostettava data escapataan.
- Tietokannassa Row Level Security; selaimella ei ole oikeutta lukea eikä kirjoittaa
  tauluja suoraan. Kirjausfunktio validoi syötteen, rajoittaa nopeutta
  (120 tapahtumaa / min / istunto) ja siistii hakusanan (henkilötunnukset,
  sähköpostit ja pitkät numerosarjat poistetaan).
- IP-osoitteita, nimiä tai tekstiviestien sisältöä ei tallenneta. Liitetystä
  tekstiviestistä tallennetaan vain toimipisteen nimi.
- Julkisessa tilastossa näytetään vain hakusanat, joita on käyttänyt vähintään
  viisi eri istuntoa.
- Tapahtumat poistetaan automaattisesti 13 kuukauden jälkeen.

Katso myös [TIETOSUOJA.md](TIETOSUOJA.md).

## Audit trail

Supabasen SQL Editorissa (ylläpitäjä):

```sql
select * from audit_recent;            -- viimeiset 1000 tapahtumaa
select * from audit_failed_searches;   -- haut ilman tulosta
select * from audit_funnel;            -- päivittäin: haut, soitot, kartat, tallennukset
```

Tapahtumat: `search`, `call_click`, `sms_click`, `map_click`, `source_click`,
`save_click`, `chip_click`, `answer_click`, `more_click`, `nearby_click`.
Klikkaukset liittyvät hakuun `search_id`:llä, joten jokaisesta hausta näkee,
johtiko se soittoon tai muuhun toimintaan.

## Skaalautuvuus

Sivusto on staattinen ja tarjoillaan CDN:stä; haku ajetaan käyttäjän selaimessa,
joten palvelin ei kuormitu hakujen määrästä. Lokitapahtumat lähetetään
erissä (enintään 25 kerrallaan). Tilastot lasketaan materialisoituihin näkymiin
10 minuutin välein, joten tilastosivu ei kuormita tietokantaa.

## Kehitys

```bash
pip install -r scraper/requirements.txt pytest
python -m pytest scraper/tests
python scraper/crawl.py incremental
python -m http.server -d site 8000
```

## Lisenssi

Koodi: MIT. Paikkatiedot: GeoNames, CC BY 4.0. Toimipistetiedot ovat Varsinais-Suomen
hyvinvointialueen julkisia tietoja.
