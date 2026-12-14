-- Ajetaan anon-roolina: lokitus toimii, suora luku ja kirjoitus eivät.
set role anon;
do $$
declare n int;
begin
  n := public.log_events('[{"session_id":"11111111-1111-1111-1111-111111111111","event":"search","query":"hammaslääkäri 010170-123A","result_count":3}]'::jsonb);
  if n <> 1 then raise exception 'log_events ei kirjannut'; end if;
  begin
    perform 1 from public.search_events limit 1;
    raise exception 'anon pystyi lukemaan taulua';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.search_events(session_id,event) values (gen_random_uuid(),'search');
    raise exception 'anon pystyi kirjoittamaan tauluun';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.audit_recent limit 1;
    raise exception 'anon pystyi lukemaan audit-näkymää';
  exception when insufficient_privilege then null;
  end;
  if (public.public_stats()->'totals') is null then raise exception 'public_stats ei toimi'; end if;
end $$;
reset role;
select query from public.search_events where query like '%hetu%';
