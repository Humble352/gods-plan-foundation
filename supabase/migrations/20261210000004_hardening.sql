-- Hardening from the Supabase security advisor on the hosted project.

-- Pin search_path on the two helpers that did not set it.
alter function public.set_updated_at() set search_path = public;
alter function public.gen_reference(text) set search_path = public;

-- Trigger functions are never meant to be called over the REST API.
-- (Triggers keep firing: Postgres checks EXECUTE only when a trigger is created.)
revoke execute on function public.set_updated_at(), public.audit_trigger(),
  public.protect_last_super_admin() from public, anon, authenticated;

-- Evaluate auth.uid() once per query instead of once per row.
drop policy "admins read own profile" on public.admin_profiles;
create policy "admins read own profile" on public.admin_profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.has_any_role(array['super_admin']::public.admin_role[]));
