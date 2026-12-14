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
