// Supabase-asetukset. Anon-avain on julkinen (publishable) avain: se on tarkoitettu
// selaimeen, eikä sillä pääse tietokannan tauluihin, vain log_events- ja
// public_stats-funktioihin. ÄLÄ koskaan laita tähän service_role-avainta.
// Jos arvot ovat tyhjiä, haku toimii normaalisti mutta mitään ei tilastoida.
window.PH_CONFIG = {
  supabaseUrl: "https://gtigksfnbkosejunektq.supabase.co",
  supabaseAnonKey: "sb_publishable_-MT6xXbv23j1TnBiwML-Mg_UdRlEmKC"
};
