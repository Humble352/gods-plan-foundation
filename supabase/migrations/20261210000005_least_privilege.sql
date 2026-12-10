-- Least privilege for the API roles.
--
-- Hosted Supabase grants ALL privileges on new public tables to anon and
-- authenticated by default. RLS already hides every private row from them, but
-- privileges are the second line of defence, so strip them back to what the
-- site actually needs (found by `npm run test:db:remote`).

-- Anonymous visitors: read-only, and only the public content tables.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select on public.site_settings, public.team_members, public.projects, public.news_posts,
  public.gallery_items, public.impact_reports, public.financial_reports to anon;

-- Signed-in users: no TRUNCATE (it bypasses RLS), REFERENCES or TRIGGER.
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- Future objects created by migrations (run as postgres) start with no API access;
-- each migration must grant what it needs explicitly.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
