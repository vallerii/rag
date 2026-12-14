-- ─────────────────────────────────────────────────────────────────────────────
-- Bericht v2 (14.12.2026): bereits veröffentlichte System-Berichte aus einer Analyse
-- auf das neue Format (report.v2) heben. Idempotent, beliebig oft ausführbar.
--   republish_system_report — ersetzt einen fertigen Bericht nur, wenn ihn das System
--   aus einer Analyse veröffentlicht hat (report.source = 'analysis') und er noch kein v2 hat.
--   Berichte, die das Team selbst veröffentlicht hat, bleiben unberührt. Neue Version in
--   check_reports, ohne E-Mail (rag.silent).
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.republish_system_report(p_check uuid, p_report jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean; c checks;
begin
  if p_report is null or jsonb_typeof(p_report -> 'channels') is distinct from 'object' or p_report -> 'v2' is null then raise exception 'bad_report'; end if;
  perform set_config('rag.silent', 'on', true);
  update checks set report = p_report
   where id = p_check and status = 'ready' and analysis_status = 'done'
     and report ->> 'source' = 'analysis' and report -> 'v2' is null
  returning * into c;
  ok := found;
  if ok then
    insert into check_reports (check_id, user_id, report, created_by) values (c.id, c.user_id, p_report, null);
  end if;
  perform set_config('rag.silent', 'off', true);
  return ok;
end $$;
revoke all on function public.republish_system_report(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.republish_system_report(uuid, jsonb) to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Neue Analyse und Neu veröffentlichen (Admin → Analysen), 15.12.2026
--   request_reanalysis       — Team stellt eine fertige Firma erneut in die Warteschlange (Grok / manuell).
--                              Der Kunde sieht bis dahin den bisherigen Bericht (Markierung report.reanalysis).
--   publish_system_report    — wie in analysis.sql, ersetzt zusätzlich einen Bericht mit report.reanalysis
--                              (neue Version, E-Mail «Analyse fertig»).
--   staff_republish_report   — Bericht aus den (bearbeiteten) Analyse-Spalten neu aufbauen, ohne E-Mail.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.request_reanalysis(p_check uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update checks set analysis_status = 'pending', analysis_taken_at = null, analysis_error = null,
         report = coalesce(report, '{}'::jsonb) || '{"reanalysis": true}'::jsonb
   where id = p_check and analysis_status = 'done' and status = 'ready';
  ok := found;
  return ok;
end $$;
revoke all on function public.request_reanalysis(uuid) from public, anon;
grant execute on function public.request_reanalysis(uuid) to authenticated;

create or replace function public.publish_system_report(p_check uuid, p_report jsonb, p_notify boolean default false) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean; was_partial boolean; was_re boolean; c checks;
begin
  if p_report is null or jsonb_typeof(p_report -> 'channels') is distinct from 'object' then raise exception 'bad_report'; end if;
  select coalesce((report ->> 'partial')::boolean, false), coalesce((report ->> 'reanalysis')::boolean, false) into was_partial, was_re from checks where id = p_check;
  perform set_config('rag.silent', 'on', true);
  -- Ersetzt den Teilbericht (partial) und einen Bericht, für den das Team eine neue Analyse angefordert hat (reanalysis),
  -- aber keinen vom Team veröffentlichten Bericht.
  update checks set report = p_report, status = 'ready'
   where id = p_check and analysis_status = 'done'
     and (status <> 'ready' or coalesce((report ->> 'partial')::boolean, false) or coalesce((report ->> 'reanalysis')::boolean, false))
  returning * into c;
  ok := found;
  if ok then
    insert into check_reports (check_id, user_id, report, created_by) values (c.id, c.user_id, p_report, null);
  end if;
  perform set_config('rag.silent', 'off', true);
  if ok and (p_notify or coalesce(was_partial, false) or coalesce(was_re, false)) then
    insert into activity (client_key, kind, detail)
    values ('user:' || c.user_id, 'analysis_ready', jsonb_build_object('req', 'check:' || c.id, 'name', c.place ->> 'name', 'source', c.analysis_source));
  end if;
  return ok;
end $$;
revoke all on function public.publish_system_report(uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.publish_system_report(uuid, jsonb, boolean) to service_role;

create or replace function public.staff_republish_report(p_check uuid, p_report jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean; c checks;
begin
  if p_report is null or jsonb_typeof(p_report -> 'channels') is distinct from 'object' then raise exception 'bad_report'; end if;
  perform set_config('rag.silent', 'on', true);
  update checks set report = p_report, status = 'ready'
   where id = p_check and analysis_status = 'done' and (status <> 'ready' or coalesce(report ->> 'source', '') = 'analysis' or coalesce((report ->> 'partial')::boolean, false))
  returning * into c;
  ok := found;
  if ok then insert into check_reports (check_id, user_id, report, created_by) values (c.id, c.user_id, p_report, null); end if;
  perform set_config('rag.silent', 'off', true);
  return ok;
end $$;
revoke all on function public.staff_republish_report(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.staff_republish_report(uuid, jsonb) to service_role;
