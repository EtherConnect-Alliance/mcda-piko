-- Row Level Security. Deny by default; every policy is explicit about the
-- authenticated role it serves. Structure invariants live in 0001.

alter table public.profiles enable row level security;
alter table public.developer_applications enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.project_types enable row level security;
alter table public.project_statuses enable row level security;
alter table public.projects enable row level security;
alter table public.project_status_events enable row level security;
alter table public.posts enable row level security;
alter table public.site_settings enable row level security;

-- ---------------------------------------------------------------------------
-- Extra structure guard: organization member roles
-- ---------------------------------------------------------------------------

create or replace function public.guard_organization_member_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.org_id is distinct from old.org_id or new.user_id is distinct from old.user_id then
    raise exception 'membership identity is immutable' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    if old.role = 'founder' or new.role = 'founder' then
      raise exception 'the founder role cannot be changed' using errcode = '42501';
    end if;
    if auth.uid() is not null and not (public.is_org_admin(old.org_id) or public.is_admin()) then
      raise exception 'organization administrator required' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists organization_members_guard_role on public.organization_members;
create trigger organization_members_guard_role
  before update on public.organization_members
  for each row execute function public.guard_organization_member_role();

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to anon, authenticated
  using (status = 'active' or id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() and status = 'active')
  with check (id = auth.uid() and status = 'active');

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Developer applications
-- ---------------------------------------------------------------------------

drop policy if exists developer_applications_select on public.developer_applications;
create policy developer_applications_select on public.developer_applications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists developer_applications_insert on public.developer_applications;
create policy developer_applications_insert on public.developer_applications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.current_profile_role() = 'user'
    and status = 'pending'
  );

drop policy if exists developer_applications_admin_update on public.developer_applications;
create policy developer_applications_admin_update on public.developer_applications
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------

drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations
  for select to anon, authenticated
  using (status = 'active' or public.is_org_member(id) or public.is_admin());

drop policy if exists organizations_update on public.organizations;
create policy organizations_update on public.organizations
  for update to authenticated
  using (public.is_org_admin(id) or public.is_admin())
  with check (public.is_org_admin(id) or public.is_admin());

drop policy if exists organizations_delete on public.organizations;
create policy organizations_delete on public.organizations
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Organization members
-- ---------------------------------------------------------------------------

drop policy if exists organization_members_select on public.organization_members;
create policy organization_members_select on public.organization_members
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.organizations o
      where o.id = org_id and o.status = 'active'
    )
    or public.is_org_member(org_id)
    or public.is_admin()
  );

drop policy if exists organization_members_update on public.organization_members;
create policy organization_members_update on public.organization_members
  for update to authenticated
  using (public.is_org_admin(org_id) or public.is_admin())
  with check (public.is_org_admin(org_id) or public.is_admin());

drop policy if exists organization_members_delete on public.organization_members;
create policy organization_members_delete on public.organization_members
  for delete to authenticated
  using (
    public.is_admin()
    or (
      role <> 'founder'
      and (public.is_org_admin(org_id) or user_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Organization invitations
-- ---------------------------------------------------------------------------

drop policy if exists organization_invitations_select on public.organization_invitations;
create policy organization_invitations_select on public.organization_invitations
  for select to authenticated
  using (invitee_id = auth.uid() or public.is_org_admin(org_id) or public.is_admin());

drop policy if exists organization_invitations_insert on public.organization_invitations;
create policy organization_invitations_insert on public.organization_invitations
  for insert to authenticated
  with check (
    public.is_org_admin(org_id)
    and inviter_id = auth.uid()
    and invitee_id <> auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.organizations o
      where o.id = org_id and o.status = 'active'
    )
    and exists (
      select 1 from public.profiles p
      where p.id = invitee_id
        and p.status = 'active'
        and p.role in ('developer', 'admin')
    )
    and not exists (
      select 1 from public.organization_members m
      where m.org_id = org_id and m.user_id = invitee_id
    )
  );

-- Only organization administrators manage invitations after creation; the
-- invitee accepts or declines through the RPCs (atomic membership writes).
drop policy if exists organization_invitations_update on public.organization_invitations;
create policy organization_invitations_update on public.organization_invitations
  for update to authenticated
  using (public.is_org_admin(org_id) or public.is_admin())
  with check (public.is_org_admin(org_id) or public.is_admin());

drop policy if exists organization_invitations_delete on public.organization_invitations;
create policy organization_invitations_delete on public.organization_invitations
  for delete to authenticated
  using (public.is_org_admin(org_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- Taxonomies
-- ---------------------------------------------------------------------------

drop policy if exists project_types_select on public.project_types;
create policy project_types_select on public.project_types
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists project_types_admin_write on public.project_types;
create policy project_types_admin_write on public.project_types
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists project_statuses_select on public.project_statuses;
create policy project_statuses_select on public.project_statuses
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists project_statuses_admin_write on public.project_statuses;
create policy project_statuses_admin_write on public.project_statuses
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects
  for select to anon, authenticated
  using (
    public.can_view_project(status_key, owner_user_id, owner_organization_id)
  );

drop policy if exists projects_insert on public.projects;
create policy projects_insert on public.projects
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.is_developer()
    and (
      (owner_user_id = auth.uid() and owner_organization_id is null)
      or (
        owner_organization_id is not null
        and owner_user_id is null
        and public.is_org_admin(owner_organization_id)
        and exists (
          select 1 from public.organizations o
          where o.id = owner_organization_id and o.status = 'active'
        )
      )
    )
    and exists (
      select 1 from public.project_statuses s
      where s.key = status_key and s.owner_settable and s.is_active
    )
  );

drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects
  for update to authenticated
  using (public.can_manage_project(status_key, owner_user_id, owner_organization_id))
  with check (public.can_manage_project(status_key, owner_user_id, owner_organization_id));

drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Project status audit
-- ---------------------------------------------------------------------------

drop policy if exists project_status_events_select on public.project_status_events;
create policy project_status_events_select on public.project_status_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id
        and public.can_manage_project(p.status_key, p.owner_user_id, p.owner_organization_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Blog
-- ---------------------------------------------------------------------------

drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists posts_admin_insert on public.posts;
create policy posts_admin_insert on public.posts
  for insert to authenticated
  with check (public.is_admin() and author_id = auth.uid());

drop policy if exists posts_admin_update on public.posts;
create policy posts_admin_update on public.posts
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists posts_admin_delete on public.posts;
create policy posts_admin_delete on public.posts
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Site settings
-- ---------------------------------------------------------------------------

drop policy if exists site_settings_select on public.site_settings;
create policy site_settings_select on public.site_settings
  for select to anon, authenticated
  using (true);

drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write on public.site_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants (RLS is the gate; these make the API reachable at all)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.current_profile_role() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_developer() to anon, authenticated;
grant execute on function public.is_org_admin(uuid) to anon, authenticated;
grant execute on function public.is_org_member(uuid) to anon, authenticated;
grant execute on function public.can_view_project(text, uuid, uuid) to anon, authenticated;
grant execute on function public.can_manage_project(text, uuid, uuid) to anon, authenticated;

revoke all on function public.create_organization(text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.review_organization(uuid, boolean, text) from public, anon;
revoke all on function public.resubmit_organization(uuid) from public, anon;
revoke all on function public.accept_organization_invitation(uuid) from public, anon;
revoke all on function public.decline_organization_invitation(uuid) from public, anon;
revoke all on function public.review_developer_application(uuid, boolean, text) from public, anon;
revoke all on function public.admin_set_user_role(uuid, text, text) from public, anon;
revoke all on function public.admin_search_users(text) from public, anon;

grant execute on function public.create_organization(text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.review_organization(uuid, boolean, text) to authenticated;
grant execute on function public.resubmit_organization(uuid) to authenticated;
grant execute on function public.accept_organization_invitation(uuid) to authenticated;
grant execute on function public.decline_organization_invitation(uuid) to authenticated;
grant execute on function public.review_developer_application(uuid, boolean, text) to authenticated;
grant execute on function public.admin_set_user_role(uuid, text, text) to authenticated;
grant execute on function public.admin_search_users(text) to authenticated;
