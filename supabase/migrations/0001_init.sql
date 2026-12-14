-- Palveluhaku: tapahtumaloki (audit trail) ja julkinen tilasto.
--
-- Periaatteet
--  * Selain ei pääse tauluihin suoraan: RLS on päällä eikä anon-roolilla ole
--    yhtään policya. Kirjoitus tapahtuu vain log_events()-funktion kautta, ja
--    luku vain public_stats()-funktion kautta, joka palauttaa koosteita.
--  * Tauluun ei tallenneta IP-osoitteita, nimiä eikä tekstiviestien sisältöä.
--    Hakusana siistitään selaimessa ja vielä kerran tässä funktiossa.
--  * Rivit poistetaan 13 kuukauden jälkeen.

create extension if not exists pg_cron;

-- ---------------------------------------------------------------- taulu

create table if not exists public.search_events (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  session_id   uuid not null,                 -- satunnainen, selaimen istuntokohtainen
  search_id    uuid,                          -- yhdistää klikkaukset hakuun
  event        text not null check (event in (
                 'search','answer_click','result_click','call_click','sms_click',
                 'map_click','source_click','save_click','chip_click','more_click','nearby_click')),
  query        text check (char_length(query) <= 100),
  location     text check (char_length(location) <= 60),
  result_count int  check (result_count between 0 and 5000),
  answers      text[] check (cardinality(answers) <= 5),
  unit         text check (char_length(unit) <= 200),
  latency_ms   int  check (latency_ms between 0 and 60000),
  lang         text check (lang in ('fi','sv')),
  device       text check (device in ('mobile','desktop')),
  sms          boolean not null default false  -- haku tehtiin liitetyllä tekstiviestillä
);

create index if not exists search_events_created_idx on public.search_events (created_at);
create index if not exists search_events_session_idx on public.search_events (session_id, created_at);
create index if not exists search_events_search_idx  on public.search_events (search_id);

alter table public.search_events enable row level security;
revoke all on public.search_events from anon, authenticated;

-- ---------------------------------------------------------------- siistiminen

create or replace function public.sanitize_query(q text)
returns text language sql immutable as $$
  select nullif(left(btrim(regexp_replace(
           regexp_replace(
             regexp_replace(
               regexp_replace(coalesce(q,''), '\d{6}[-+A-Ya-y]\d{3}[0-9A-Ya-y]', '[hetu]', 'g'),
             '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[email]', 'g'),
           '\d{6,}', '#', 'g'),                       -- henkilötunnukset, puhelinnumerot
         '\s+', ' ', 'g')), 100), '')
$$;

-- ---------------------------------------------------------------- kirjaus

create or replace function public.log_events(events jsonb)
returns int
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  e jsonb;
  n int := 0;
  sid uuid;
  recent int;
begin
  if jsonb_typeof(events) <> 'array' or jsonb_array_length(events) = 0 then
    return 0;
  end if;
  if jsonb_array_length(events) > 25 then
    raise exception 'too many events';
  end if;

  sid := (events->0->>'session_id')::uuid;

  -- nopeusrajoitus: enintään 120 tapahtumaa minuutissa istuntoa kohden
  select count(*) into recent from search_events
   where session_id = sid and created_at > now() - interval '1 minute';
  if recent > 120 then
    return 0;
  end if;

  for e in select * from jsonb_array_elements(events) loop
    if (e->>'session_id')::uuid is distinct from sid then
      continue;
    end if;
    begin
    insert into search_events(session_id, search_id, event, query, location, result_count,
                              answers, unit, latency_ms, lang, device, sms)
    values (
      sid,
      nullif(e->>'search_id','')::uuid,
      e->>'event',
      sanitize_query(e->>'query'),
      left(nullif(e->>'location',''), 60),
      least(greatest((e->>'result_count')::int, 0), 5000),
      (select array_agg(left(x, 80)) from (select jsonb_array_elements_text(coalesce(e->'answers','[]'::jsonb)) x limit 5) a),
      left(nullif(e->>'unit',''), 200),
      least(greatest((e->>'latency_ms')::int, 0), 60000),
      case when e->>'lang' in ('fi','sv') then e->>'lang' end,
      case when e->>'device' in ('mobile','desktop') then e->>'device' end,
      coalesce((e->>'sms')::boolean, false)
    );
    n := n + 1;
    exception when others then
      null;  -- yksittäinen virheellinen tapahtuma ohitetaan
    end;
  end loop;
  return n;
exception when others then
  -- virheellinen syöte hylätään hiljaa, jotta palvelu ei kaadu lokitukseen
  return 0;
end;
$$;

revoke all on function public.log_events(jsonb) from public;
grant execute on function public.log_events(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------- julkinen tilasto

-- Onnistunut haku = haku, josta tuli tuloksia tai vastauskortti.
-- Vahvistettu onnistuminen = haun jälkeen käyttäjä soitti, avasi kartan tai lähdesivun.
create materialized view if not exists public.stats_daily as
with s as (
  select date_trunc('day', created_at at time zone 'Europe/Helsinki')::date as day,
         search_id, session_id,
         (coalesce(result_count,0) > 0 or coalesce(cardinality(answers),0) > 0) as ok
    from search_events where event = 'search'
), c as (
  select distinct search_id from search_events
   where event in ('call_click','sms_click','map_click','source_click','save_click') and search_id is not null
)
select day,
       count(*)                                         as searches,
       count(*) filter (where ok)                       as successful,
       count(*) filter (where s.search_id in (select search_id from c)) as confirmed,
       count(distinct session_id)                       as sessions
  from s group by day;

create unique index if not exists stats_daily_day on public.stats_daily(day);

create materialized view if not exists public.stats_queries as
select lower(query) as query,
       count(*) as n,
       count(distinct session_id) as sessions,
       avg((coalesce(result_count,0) > 0 or coalesce(cardinality(answers),0) > 0)::int)::numeric(4,3) as success_rate
  from search_events
 where event = 'search' and query is not null and not sms
   and created_at > now() - interval '90 days'
 group by lower(query);

create unique index if not exists stats_queries_q on public.stats_queries(query);

revoke all on public.stats_daily, public.stats_queries from anon, authenticated;

create or replace function public.public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'updated',    now(),
    'totals',     (select jsonb_build_object(
                     'searches',   coalesce(sum(searches),0),
                     'successful', coalesce(sum(successful),0),
                     'confirmed',  coalesce(sum(confirmed),0),
                     'sessions',   coalesce(sum(sessions),0)) from stats_daily),
    'daily',      (select coalesce(jsonb_agg(jsonb_build_object('day',day,'searches',searches,'successful',successful,'confirmed',confirmed) order by day),'[]')
                     from stats_daily where day > current_date - 30),
    -- julkisesti näytetään vain hakusanat, joita on käyttänyt vähintään 5 eri istuntoa
    'top',        (select coalesce(jsonb_agg(jsonb_build_object('q',query,'n',n,'ok',success_rate) order by n desc),'[]')
                     from (select * from stats_queries where sessions >= 5 order by n desc limit 20) t),
    'unanswered', (select coalesce(jsonb_agg(jsonb_build_object('q',query,'n',n) order by n desc),'[]')
                     from (select * from stats_queries where sessions >= 5 and success_rate = 0 order by n desc limit 10) t)
  )
$$;

revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;

-- ---------------------------------------------------------------- ylläpitäjän näkymät (vain service role / dashboard)

create or replace view public.audit_recent with (security_invoker = true) as
  select created_at, session_id, search_id, event, query, location, result_count, answers, unit, latency_ms, lang, device, sms
    from search_events order by created_at desc limit 1000;

create or replace view public.audit_failed_searches with (security_invoker = true) as
  select lower(query) as query, count(*) as n, max(created_at) as last_seen
    from search_events
   where event = 'search' and coalesce(result_count,0) = 0 and coalesce(cardinality(answers),0) = 0
   group by lower(query) order by n desc;

create or replace view public.audit_funnel with (security_invoker = true) as
  select date_trunc('day', created_at)::date as day,
         count(*) filter (where event = 'search')       as searches,
         count(*) filter (where event = 'call_click')   as calls,
         count(*) filter (where event = 'sms_click')    as sms,
         count(*) filter (where event = 'map_click')    as maps,
         count(*) filter (where event = 'source_click') as sources,
         count(*) filter (where event = 'save_click')   as saves,
         count(*) filter (where event = 'answer_click') as answer_buttons,
         count(distinct session_id)                     as sessions
    from search_events group by 1 order by 1 desc;

revoke all on public.audit_recent, public.audit_failed_searches, public.audit_funnel from anon, authenticated;

-- ---------------------------------------------------------------- ajastukset

select cron.schedule('palveluhaku-refresh-stats', '*/10 * * * *', $$
  refresh materialized view concurrently public.stats_daily;
  refresh materialized view concurrently public.stats_queries;
$$);

select cron.schedule('palveluhaku-retention', '17 3 * * *', $$
  delete from public.search_events where created_at < now() - interval '13 months';
$$);
