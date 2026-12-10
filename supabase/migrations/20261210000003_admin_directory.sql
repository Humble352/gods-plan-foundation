-- Lets any active admin see colleagues' names (for "recorded by / approved by"
-- columns) without exposing emails or the ability to edit profiles.
create or replace function public.admin_directory()
returns table (user_id uuid, full_name text, role public.admin_role)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.full_name, p.role from public.admin_profiles p where public.is_admin()
$$;
revoke execute on function public.admin_directory() from public, anon;
grant execute on function public.admin_directory() to authenticated, service_role;
