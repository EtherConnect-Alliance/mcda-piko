-- Every managed project gets a primary owner (a person). Only the primary
-- owner (or an administrator) may delete it. Ownership itself stays a single
-- personal-or-organization relation, as before.

alter table public.projects
  add column if not exists primary_owner_user_id uuid
    references public.profiles (id) on delete set null;

-- Personal projects: the owner is the primary owner.
update public.projects
set primary_owner_user_id = owner_user_id
where owner_user_id is not null
  and primary_owner_user_id is null;

-- Organization projects: prefer the recorded founder, then founder members,
-- then administrators. Unclaimed organizations have no primary owner yet.
update public.projects p
set primary_owner_user_id = o.founder_id
from public.organizations o
where p.owner_organization_id = o.id
  and o.founder_id is not null
  and p.primary_owner_user_id is null;

update public.projects p
set primary_owner_user_id = m.user_id
from public.organization_members m
where p.owner_organization_id = m.org_id
  and m.role = 'founder'
  and p.primary_owner_user_id is null;

update public.projects p
set primary_owner_user_id = m.user_id
from public.organization_members m
where p.owner_organization_id = m.org_id
  and m.role = 'admin'
  and p.primary_owner_user_id is null;

create or replace function public.validate_project_primary_owner()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  org_claimable boolean;
  primary_is_org_admin boolean;
begin
  if new.owner_user_id is null
     and new.owner_organization_id is null
     and new.primary_owner_user_id is not null then
    raise exception 'a primary owner requires a project owner' using errcode = '22023';
  end if;

  if new.owner_user_id is not null
     and new.primary_owner_user_id is not null
     and new.primary_owner_user_id <> new.owner_user_id then
    raise exception 'primary owner must match the personal owner' using errcode = '22023';
  end if;

  if new.primary_owner_user_id is not null then
    if not exists (
      select 1 from public.profiles p
      where p.id = new.primary_owner_user_id and p.status = 'active'
    ) then
      raise exception 'primary owner account is not active' using errcode = '22023';
    end if;

    if new.owner_organization_id is not null then
      select exists (
        select 1
        from public.organization_members m
        join public.profiles p on p.id = m.user_id
        where m.org_id = new.owner_organization_id
          and m.user_id = new.primary_owner_user_id
          and m.role in ('founder', 'admin')
          and p.status = 'active'
      ) into primary_is_org_admin;

      if not primary_is_org_admin then
        raise exception 'primary owner must be an organization administrator'
          using errcode = '22023';
      end if;
    end if;
  end if;

  -- New managed projects must carry a primary owner, except claimable items
  -- and projects attached to an organization that is still unclaimed. On
  -- update only an explicit attempt to clear it is rejected, so ordinary
  -- edits remain possible after a primary owner account is deleted.
  if tg_op = 'INSERT' then
    if not new.claimable and new.primary_owner_user_id is null then
      select coalesce(o.claimable, false) into org_claimable
      from public.organizations o
      where o.id = new.owner_organization_id;

      if not coalesce(org_claimable, false) then
        raise exception 'primary owner is required' using errcode = '22023';
      end if;
    end if;
  elsif new.primary_owner_user_id is distinct from old.primary_owner_user_id
        and new.primary_owner_user_id is null
        and not new.claimable then
    select coalesce(o.claimable, false) into org_claimable
    from public.organizations o
    where o.id = new.owner_organization_id;

    if not coalesce(org_claimable, false) then
      raise exception 'primary owner is required' using errcode = '22023';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists projects_validate_primary_owner on public.projects;
create trigger projects_validate_primary_owner
  before insert or update on public.projects
  for each row execute function public.validate_project_primary_owner();

-- Ownership changes stay privileged; administrators may correct a primary
-- owner after an account is removed. Claim RPCs run as administrators.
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

  if not is_admin_viewer then
    if new.short_id is distinct from old.short_id then
      raise exception 'short_id is immutable' using errcode = '42501';
    end if;
    if new.owner_user_id is distinct from old.owner_user_id
       or new.owner_organization_id is distinct from old.owner_organization_id
       or new.primary_owner_user_id is distinct from old.primary_owner_user_id then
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
        or old.primary_owner_user_id = viewer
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

-- Replace the management helper with a primary-owner-aware version.
drop policy if exists projects_select on public.projects;
drop policy if exists projects_insert on public.projects;
drop policy if exists projects_update on public.projects;
drop policy if exists projects_delete on public.projects;
drop policy if exists project_status_events_select on public.project_status_events;
drop function if exists public.can_manage_project(text, uuid, uuid);

create or replace function public.can_manage_project(
  p_status_key text,
  p_owner_user uuid,
  p_owner_org uuid,
  p_primary_owner uuid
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
        or p_primary_owner = auth.uid()
        or (p_owner_org is not null and public.is_org_admin(p_owner_org))
      )
    )
$$;

create policy projects_select on public.projects
  for select to anon, authenticated
  using (
    primary_owner_user_id = auth.uid()
    or public.can_view_project(status_key, owner_user_id, owner_organization_id)
  );

create policy projects_insert on public.projects
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.is_developer()
    and (
      (
        owner_user_id = auth.uid()
        and owner_organization_id is null
        and primary_owner_user_id = auth.uid()
      )
      or (
        owner_organization_id is not null
        and owner_user_id is null
        and primary_owner_user_id is not null
        and public.is_org_admin(owner_organization_id)
        and exists (
          select 1 from public.organizations o
          where o.id = owner_organization_id
            and o.status = 'active'
            and not o.claimable
        )
        and exists (
          select 1 from public.organization_members m
          where m.org_id = owner_organization_id
            and m.user_id = primary_owner_user_id
            and m.role in ('founder', 'admin')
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
    public.can_manage_project(
      status_key, owner_user_id, owner_organization_id, primary_owner_user_id
    )
  )
  with check (
    public.can_manage_project(
      status_key, owner_user_id, owner_organization_id, primary_owner_user_id
    )
  );

create policy projects_delete on public.projects
  for delete to authenticated
  using (public.is_admin() or primary_owner_user_id = auth.uid());

create policy project_status_events_select on public.project_status_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id
        and public.can_manage_project(
          p.status_key, p.owner_user_id, p.owner_organization_id, p.primary_owner_user_id
        )
    )
  );

revoke all on function public.can_manage_project(text, uuid, uuid, uuid) from public, anon;
grant execute on function public.can_manage_project(text, uuid, uuid, uuid) to anon, authenticated;

-- Claims bind both the owner and the primary owner. Organization claims also
-- adopt organization projects that had no primary owner yet.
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
        primary_owner_user_id = app.applicant_id,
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

    update public.projects
    set primary_owner_user_id = app.applicant_id
    where owner_organization_id = target_organization.id
      and primary_owner_user_id is null;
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
