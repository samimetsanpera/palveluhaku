# Tietosuoja

Parha on riippumaton demo, ei Varsinais-Suomen hyvinvointialueen palvelu.

**Mitä tallennetaan.** Palvelun kehittämiseksi tallennetaan nimettömiä
käyttötapahtumia: hakusana (siistittynä), annettu sijainti (postinumero tai
paikkakunta), tulosten määrä, näytetyt vastaukset sekä klikkaukset
(soitto, kartta, lähdesivu, yhteystietojen tallennus) sekä sivulle saapuminen.
Jos sivulle tullaan jaetulla linkillä, jossa on tunniste (esim. `?l=esittely`),
tallennetaan tunniste, ja viittaavasta sivustosta vain verkkotunnus
(esim. teams.microsoft.com). Tunniste kertoo, minkä jaetun linkin kautta
sivulle tultiin, ei sitä, kuka käyttäjä on. Jokaiselle
selainistunnolle luodaan satunnainen tunniste, joka katoaa, kun välilehti
suljetaan.

**Kirjoitettu mutta hakematta jäänyt teksti.** Jos hakukenttään kirjoitetaan
jotain, mutta hakua ei käynnistetä (ei Enteriä, aihevalintaa, klikkausta eikä
tulosten lukemista), tallennetaan kirjoituksen pisin muoto samalla tavalla
siistittynä kuin haut. Näitä näkee vain ylläpitäjä, ei julkinen tilasto.

**Palaute.** Jos annat palautetta, tallennetaan vastaus kysymykseen "Löysitkö etsimäsi?", tähtiarvio, kommentti, hakusana ja kieli. Kommentista poistetaan henkilötunnukset, sähköpostiosoitteet ja puhelinnumerot. Älä kirjoita palautteeseen henkilö- tai terveystietoja. Julkisessa tilastossa näytetään vain arvioiden keskiarvo ja jakauma, ei kommentteja.

**Mitä ei tallenneta.** IP-osoitteita, nimiä, evästeitä eikä tekstiviestien
sisältöä. Jos käyttäjä liittää tekstiviestin, tallennetaan vain viestissä
mainittu toimipiste. Henkilötunnukset, sähköpostiosoitteet ja pitkät
numerosarjat poistetaan hakusanasta ennen tallennusta.

**Säilytys.** Tapahtumat poistetaan 13 kuukauden kuluttua. Tiedot säilytetään
Supabase-palvelussa EU-alueella.

**Julkinen tilasto.** Tilastosivulla näytetään vain koostetietoja. Hakusana
näytetään vain, jos sitä on käyttänyt vähintään viisi eri istuntoa.
