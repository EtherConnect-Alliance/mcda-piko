-- The project owner is the single personal-or-organization owner: either a
-- user or an organization. Collaborators are always individual users. Remove
-- the separate "primary owner user" concept introduced earlier.

drop policy if exists projects_select on public.projects;
drop policy if exists projects_insert on public.projects;
drop policy if exists projects_update on public.projects;
drop policy if exists projects_delete on public.projects;
drop policy if exists project_status_events_select on public.project_status_events;

drop trigger if exists projects_validate_primary_owner on public.projects;
drop function if exists public.validate_project_primary_owner();
drop function if exists public.can_manage_project(text, uuid, uuid, uuid);

alter table public.projects
  drop column if exists primary_owner_user_id;

create or replace function public.can_manage_project(
  p_status_key text,
  p_owner_user uuid,
  p_owner_org uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    public.is_admin()
    or (
      auth.uid() is not null
      and (
        p_owner_user = auth.uid()
        or (p_owner_org is not null and public.is_org_admin(p_owner_org))
      )
    )
$$;

create policy projects_select on public.projects
  for select to anon, authenticated
  using (
    public.is_project_maintainer(id)
    or public.can_view_project(status_key, owner_user_id, owner_organization_id)
  );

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
          where o.id = owner_organization_id
            and o.status = 'active'
            and not o.claimable
        )
      )
    )
    and exists (
      select 1 from public.project_statuses s
      where s.key = status_key and s.owner_settable and s.is_active
    )
  );

create policy projects_update on public.projects
  for update to authenticated
  using (
    public.can_manage_project(status_key, owner_user_id, owner_organization_id)
    or public.is_project_maintainer(id)
  )
  with check (
    public.can_manage_project(status_key, owner_user_id, owner_organization_id)
    or public.is_project_maintainer(id)
  );

create policy projects_delete on public.projects
  for delete to authenticated
  using (
    public.is_admin()
    or owner_user_id = auth.uid()
    or (owner_organization_id is not null and public.is_org_admin(owner_organization_id))
  );

create policy project_status_events_select on public.project_status_events
  for select to authenticated
  using (
    public.is_admin()
    or public.is_project_maintainer(project_id)
    or exists (
      select 1 from public.projects p
      where p.id = project_id
        and public.can_manage_project(p.status_key, p.owner_user_id, p.owner_organization_id)
    )
  );

revoke all on function public.can_manage_project(text, uuid, uuid) from public, anon;
grant execute on function public.can_manage_project(text, uuid, uuid) to anon, authenticated;

create or replace function public.sync_project_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  viewer uuid := auth.uid();
  s public.project_statuses%rowtype;
  is_admin_viewer boolean := public.is_admin();
begin
  select * into s from public.project_statuses where key = new.status_key;
  if s.key is null then
    raise exception 'unknown project status %', new.status_key using errcode = '22023';
  end if;

  new.sort_rank := coalesce(s.sort, 0);

  if tg_op = 'INSERT' then
    if s.list_visible and s.detail_visibility = 'public' then
      new.published_at := coalesce(new.published_at, now());
    end if;
    return new;
  end if;

  if not is_admin_viewer
     and current_setting('mcda.project_transfer', true) is distinct from 'on' then
    if new.short_id is distinct from old.short_id then
      raise exception 'short_id is immutable' using errcode = '42501';
    end if;
    if new.owner_user_id is distinct from old.owner_user_id
       or new.owner_organization_id is distinct from old.owner_organization_id then
      raise exception 'project ownership is immutable' using errcode = '42501';
    end if;
  end if;

  if new.status_key is distinct from old.status_key then
    if not is_admin_viewer then
      if not (s.owner_settable and s.is_active) then
        raise exception 'this status can only be set by an administrator' using errcode = '42501';
      end if;
      if not (
        old.owner_user_id = viewer
        or public.is_project_maintainer(old.id)
        or (old.owner_organization_id is not null and public.is_org_admin(old.owner_organization_id))
      ) then
        raise exception 'you cannot moderate this project' using errcode = '42501';
      end if;
    end if;

    insert into public.project_status_events (project_id, from_key, to_key, actor_id, note)
    values (new.id, old.status_key, new.status_key, viewer, nullif(new.status_note, ''));

    if s.list_visible and s.detail_visibility = 'public' then
      new.published_at := coalesce(new.published_at, now());
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.review_claim_application(
  p_application uuid,
  p_approve boolean,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  app public.claim_applications%rowtype;
  target_project public.projects%rowtype;
  target_organization public.organizations%rowtype;
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if not p_approve and coalesce(char_length(btrim(p_note)), 0) < 2 then
    raise exception 'review note is required when rejecting' using errcode = '22023';
  end if;

  select * into app from public.claim_applications where id = p_application;
  if app.id is null then
    raise exception 'claim application not found' using errcode = 'P0002';
  end if;

  if app.target_type = 'project' then
    select * into target_project from public.projects where id = app.project_id for update;
  else
    select * into target_organization from public.organizations where id = app.organization_id for update;
  end if;

  select * into app from public.claim_applications where id = p_application for update;
  if app.status <> 'pending' then
    raise exception 'claim application is no longer pending' using errcode = '22023';
  end if;

  if not p_approve then
    update public.claim_applications
    set status = 'rejected', review_note = btrim(p_note),
        reviewed_by = auth.uid(), reviewed_at = now()
    where id = app.id;
    return;
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = app.applicant_id and p.status = 'active'
  ) then
    raise exception 'applicant account is not active' using errcode = '22023';
  end if;

  if app.target_type = 'project' then
    if target_project.id is null or not target_project.claimable then
      raise exception 'project is no longer claimable' using errcode = '22023';
    end if;
    update public.projects
    set owner_user_id = app.applicant_id,
        claimable = false
    where id = target_project.id;
  else
    if target_organization.id is null or not target_organization.claimable
       or target_organization.status <> 'active' then
      raise exception 'organization is no longer claimable' using errcode = '22023';
    end if;
    update public.organizations
    set founder_id = app.applicant_id, claimable = false,
        review_note = nullif(btrim(p_note), ''), reviewed_by = auth.uid(), reviewed_at = now()
    where id = target_organization.id;
    insert into public.organization_members (org_id, user_id, role)
    values (target_organization.id, app.applicant_id, 'founder');
  end if;

  update public.claim_applications
  set status = 'approved', review_note = nullif(btrim(p_note), ''),
      reviewed_by = auth.uid(), reviewed_at = now()
  where id = app.id;

  update public.claim_applications
  set status = 'rejected',
      review_note = '另一份认领申请已通过。',
      reviewed_by = auth.uid(), reviewed_at = now()
  where status = 'pending' and id <> app.id
    and (
      (app.target_type = 'project' and project_id = app.project_id)
      or (app.target_type = 'organization' and organization_id = app.organization_id)
    );
end;
$$;

revoke all on function public.review_claim_application(uuid, boolean, text) from public, anon;
grant execute on function public.review_claim_application(uuid, boolean, text) to authenticated;

create or replace function public.add_project_maintainer(
  p_project uuid,
  p_handle text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_owner_user uuid;
  v_owner_org uuid;
  v_target uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select owner_user_id, owner_organization_id
  into v_owner_user, v_owner_org
  from public.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if not (
    public.is_admin()
    or v_owner_user = v_actor
    or (v_owner_org is not null and public.is_org_admin(v_owner_org))
  ) then
    raise exception 'only the project owner can manage maintainers' using errcode = '42501';
  end if;

  select id into v_target
  from public.profiles
  where lower(handle) = lower(btrim(coalesce(p_handle, '')))
    and status = 'active'
    and role in ('developer', 'admin');

  if v_target is null then
    raise exception 'maintainer account not found' using errcode = 'P0002';
  end if;
  if v_target = v_owner_user then
    raise exception 'the project owner cannot be added as a maintainer' using errcode = '22023';
  end if;

  insert into public.project_maintainers (project_id, user_id, added_by)
  values (p_project, v_target, v_actor)
  on conflict (project_id, user_id) do nothing;

  return v_target;
end;
$$;

create or replace function public.remove_project_maintainer(
  p_project uuid,
  p_user uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_owner_user uuid;
  v_owner_org uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select owner_user_id, owner_organization_id
  into v_owner_user, v_owner_org
  from public.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if not (
    public.is_admin()
    or v_owner_user = v_actor
    or (v_owner_org is not null and public.is_org_admin(v_owner_org))
  ) then
    raise exception 'only the project owner can manage maintainers' using errcode = '42501';
  end if;

  delete from public.project_maintainers
  where project_id = p_project and user_id = p_user;
end;
$$;

revoke all on function public.add_project_maintainer(uuid, text) from public, anon;
revoke all on function public.remove_project_maintainer(uuid, uuid) from public, anon;
grant execute on function public.add_project_maintainer(uuid, text) to authenticated;
grant execute on function public.remove_project_maintainer(uuid, uuid) to authenticated;

-- Transfer ownership between a user and an organization. The trigger guard
-- above permits the ownership change only through this RPC.
create or replace function public.transfer_project_ownership(
  p_project uuid,
  p_target_type text,
  p_organization uuid,
  p_handle text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_owner_user uuid;
  v_owner_org uuid;
  v_target uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select owner_user_id, owner_organization_id
  into v_owner_user, v_owner_org
  from public.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if not (
    public.is_admin()
    or v_owner_user = v_actor
    or (v_owner_org is not null and public.is_org_admin(v_owner_org))
  ) then
    raise exception 'only the project owner can transfer the project' using errcode = '42501';
  end if;

  if p_target_type = 'organization' then
    if p_organization is null then
      raise exception 'organization is required' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.organizations o
      where o.id = p_organization
        and o.status = 'active'
        and not o.claimable
    ) then
      raise exception 'target organization is not available' using errcode = '22023';
    end if;
    if not (public.is_admin() or public.is_org_admin(p_organization)) then
      raise exception 'you must administer the target organization' using errcode = '42501';
    end if;

    perform set_config('mcda.project_transfer', 'on', true);
    update public.projects
    set owner_user_id = null,
        owner_organization_id = p_organization
    where id = p_project;
  elsif p_target_type = 'user' then
    if coalesce(btrim(p_handle), '') = '' then
      v_target := v_actor;
    else
      select id into v_target
      from public.profiles
      where lower(handle) = lower(btrim(p_handle))
        and status = 'active'
        and role in ('developer', 'admin');
    end if;

    if v_target is null then
      raise exception 'target account not found' using errcode = 'P0002';
    end if;

    perform set_config('mcda.project_transfer', 'on', true);
    update public.projects
    set owner_user_id = v_target,
        owner_organization_id = null
    where id = p_project;

    delete from public.project_maintainers
    where project_id = p_project and user_id = v_target;
  else
    raise exception 'invalid target type' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.transfer_project_ownership(uuid, text, uuid, text) from public, anon;
grant execute on function public.transfer_project_ownership(uuid, text, uuid, text) to authenticated;

