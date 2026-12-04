-- Multi-maintainer projects: the designated primary owner can invite other
-- active developers to help manage a project. Maintainers can edit the project
-- and see hidden/unlisted states, but only the owner (or an administrator) may
-- delete it or change the maintainer list.

create table if not exists public.project_maintainers (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index if not exists project_maintainers_user_idx
  on public.project_maintainers (user_id);

alter table public.project_maintainers enable row level security;

-- Security-definer helpers keep the projects/maintainers policies from
-- recursing through each other.
create or replace function public.is_project_maintainer(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.project_maintainers pm
    join public.profiles p on p.id = pm.user_id
    where pm.project_id = p_project
      and pm.user_id = auth.uid()
      and p.status = 'active'
  )
$$;

create or replace function public.can_view_project_by_id(p_project uuid)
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
      and public.can_view_project(p.status_key, p.owner_user_id, p.owner_organization_id)
  )
$$;

drop policy if exists project_maintainers_select on public.project_maintainers;
create policy project_maintainers_select on public.project_maintainers
  for select to anon, authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.can_view_project_by_id(project_id)
  );

revoke insert, update, delete on public.project_maintainers from anon, authenticated;
grant select on public.project_maintainers to anon, authenticated;

revoke all on function public.is_project_maintainer(uuid) from public, anon;
revoke all on function public.can_view_project_by_id(uuid) from public, anon;
grant execute on function public.is_project_maintainer(uuid) to anon, authenticated;
grant execute on function public.can_view_project_by_id(uuid) to anon, authenticated;

-- Let maintainers see and update their projects.
drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects
  for select to anon, authenticated
  using (
    primary_owner_user_id = auth.uid()
    or public.is_project_maintainer(id)
    or public.can_view_project(status_key, owner_user_id, owner_organization_id)
  );

drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects
  for update to authenticated
  using (
    public.can_manage_project(
      status_key, owner_user_id, owner_organization_id, primary_owner_user_id
    )
    or public.is_project_maintainer(id)
  )
  with check (
    public.can_manage_project(
      status_key, owner_user_id, owner_organization_id, primary_owner_user_id
    )
    or public.is_project_maintainer(id)
  );

drop policy if exists project_status_events_select on public.project_status_events;
create policy project_status_events_select on public.project_status_events
  for select to authenticated
  using (
    public.is_admin()
    or public.is_project_maintainer(project_id)
    or exists (
      select 1 from public.projects p
      where p.id = project_id
        and public.can_manage_project(
          p.status_key, p.owner_user_id, p.owner_organization_id, p.primary_owner_user_id
        )
    )
  );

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
  v_owner uuid;
  v_target uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select primary_owner_user_id into v_owner
  from public.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if v_owner is null then
    raise exception 'project has no primary owner' using errcode = '22023';
  end if;
  if not (public.is_admin() or v_owner = v_actor) then
    raise exception 'only the primary owner can manage maintainers' using errcode = '42501';
  end if;

  select id into v_target
  from public.profiles
  where lower(handle) = lower(btrim(coalesce(p_handle, '')))
    and status = 'active'
    and role in ('developer', 'admin');

  if v_target is null then
    raise exception 'maintainer account not found' using errcode = 'P0002';
  end if;
  if v_target = v_owner then
    raise exception 'the primary owner cannot be added as a maintainer' using errcode = '22023';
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
  v_owner uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select primary_owner_user_id into v_owner
  from public.projects
  where id = p_project
  for update;

  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if not (public.is_admin() or v_owner = v_actor) then
    raise exception 'only the primary owner can manage maintainers' using errcode = '42501';
  end if;

  delete from public.project_maintainers
  where project_id = p_project and user_id = p_user;
end;
$$;

revoke all on function public.add_project_maintainer(uuid, text) from public, anon;
revoke all on function public.remove_project_maintainer(uuid, uuid) from public, anon;
grant execute on function public.add_project_maintainer(uuid, text) to authenticated;
grant execute on function public.remove_project_maintainer(uuid, uuid) to authenticated;

-- Maintainers may set owner-settable statuses, like the owner.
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

