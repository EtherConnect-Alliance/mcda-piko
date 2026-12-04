-- Follow-up to 0016: the maintainer visibility helper must use the current
-- three-argument can_manage_project signature.

create or replace function public.can_manage_project_by_id(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project
      and public.can_manage_project(
        p.status_key, p.owner_user_id, p.owner_organization_id
      )
  )
$$;

revoke all on function public.can_manage_project_by_id(uuid) from public, anon;
grant execute on function public.can_manage_project_by_id(uuid) to anon, authenticated;
