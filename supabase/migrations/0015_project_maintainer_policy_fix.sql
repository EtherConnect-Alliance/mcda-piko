-- Owners and organization administrators must be able to read the full
-- maintainer list even when a project is hidden or blocked.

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
        p.status_key, p.owner_user_id, p.owner_organization_id, p.primary_owner_user_id
      )
  )
$$;

revoke all on function public.can_manage_project_by_id(uuid) from public, anon;
grant execute on function public.can_manage_project_by_id(uuid) to anon, authenticated;

drop policy if exists project_maintainers_select on public.project_maintainers;
create policy project_maintainers_select on public.project_maintainers
  for select to anon, authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.can_manage_project_by_id(project_id)
    or public.can_view_project_by_id(project_id)
  );
