-- Administrator-created unclaimed projects/organizations and audited claims.

alter table public.organizations
  add column if not exists claimable boolean not null default false;

alter table public.organizations
  alter column founder_id drop not null;

alter table public.organizations
  drop constraint if exists organizations_claimable_founder;
alter table public.organizations
  add constraint organizations_claimable_founder
  check (
    (claimable and founder_id is null and status = 'active')
    or (not claimable and founder_id is not null)
  );

alter table public.projects
  add column if not exists claimable boolean not null default false;

alter table public.projects drop constraint projects_owner_exactly_one;
alter table public.projects
  add constraint projects_owner_exactly_one
  check (
    (claimable and owner_user_id is null and owner_organization_id is null)
    or (not claimable and num_nonnulls(owner_user_id, owner_organization_id) = 1)
  );

create table if not exists public.claim_applications (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('project', 'organization')),
  project_id uuid references public.projects (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  applicant_id uuid not null references public.profiles (id) on delete cascade,
  proof text not null,
  github_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint claim_applications_target_match check (
    (target_type = 'project' and project_id is not null and organization_id is null)
    or (target_type = 'organization' and organization_id is not null and project_id is null)
  ),
  constraint claim_applications_proof_length check (char_length(proof) between 20 and 2000),
  constraint claim_applications_github_profile check (
    github_url ~* '^https://github\.com/[a-z0-9][a-z0-9-]{0,38}/?$'
  )
);

create unique index if not exists claim_applications_one_pending_project
  on public.claim_applications (project_id, applicant_id)
  where status = 'pending' and project_id is not null;
create unique index if not exists claim_applications_one_pending_organization
  on public.claim_applications (organization_id, applicant_id)
  where status = 'pending' and organization_id is not null;
create index if not exists claim_applications_status_created_idx
  on public.claim_applications (status, created_at desc);
create index if not exists claim_applications_applicant_idx
  on public.claim_applications (applicant_id, status, created_at desc);

-- Ownership and claimability remain privileged even if a form is tampered with.
create or replace function public.guard_organization_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if not public.is_admin()
     and (new.claimable is distinct from old.claimable
          or new.founder_id is distinct from old.founder_id) then
    raise exception 'only administrators can change organization ownership'
      using errcode = '42501';
  end if;
  if new.status is distinct from old.status and not public.is_admin() then
    -- The founder may re-submit a rejected organization for review; every
    -- other transition is an administrator decision.
    if not (old.status = 'rejected' and new.status = 'pending' and old.founder_id = auth.uid()) then
      raise exception 'only administrators can change organization status'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.guard_project_claimable()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and new.claimable is distinct from old.claimable then
    raise exception 'only administrators can change project claimability'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists projects_guard_claimable on public.projects;
create trigger projects_guard_claimable
  before update on public.projects
  for each row execute function public.guard_project_claimable();

-- Administrator creation is separate from the developer application flow.
create or replace function public.admin_create_unclaimed_organization(
  p_name text,
  p_slug text,
  p_short_name text,
  p_description text,
  p_website_url text,
  p_contact text,
  p_icon_url text,
  p_cover_url text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_slug text := lower(btrim(p_slug));
  v_org uuid;
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if v_slug !~ '^[a-z0-9][a-z0-9-]{2,47}$' then
    raise exception 'invalid organization slug' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) not between 2 and 60 then
    raise exception 'invalid organization name' using errcode = '22023';
  end if;
  if char_length(btrim(p_description)) not between 20 and 1000 then
    raise exception 'invalid organization description' using errcode = '22023';
  end if;
  if exists (select 1 from public.organizations o where lower(o.slug) = v_slug) then
    raise exception 'organization slug is taken' using errcode = '23505';
  end if;

  insert into public.organizations (
    slug, name, short_name, description, website_url, contact,
    icon_url, cover_url, founder_id, status, claimable
  ) values (
    v_slug,
    btrim(p_name),
    nullif(btrim(p_short_name), ''),
    btrim(p_description),
    nullif(btrim(p_website_url), ''),
    nullif(btrim(p_contact), ''),
    nullif(btrim(p_icon_url), ''),
    nullif(btrim(p_cover_url), ''),
    null,
    'active',
    true
  )
  returning id into v_org;

  return v_org;
end;
$$;

create or replace function public.admin_create_unclaimed_project(
  p_name text,
  p_short_name text,
  p_short_id text,
  p_type_key text,
  p_open_source text,
  p_license text,
  p_website_url text,
  p_docs_url text,
  p_copyright_text text,
  p_privacy_url text,
  p_terms_url text,
  p_readme text,
  p_icon_url text,
  p_cover_url text,
  p_promo_images jsonb,
  p_organization_id uuid,
  p_status_key text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_short_id text := lower(btrim(p_short_id));
  v_project uuid;
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if v_short_id !~ '^[a-z0-9][a-z0-9-]{2,31}$' then
    raise exception 'invalid project short id' using errcode = '22023';
  end if;
  if exists (select 1 from public.projects p where lower(p.short_id) = v_short_id) then
    raise exception 'project short id is taken' using errcode = '23505';
  end if;
  if p_organization_id is not null and not exists (
    select 1 from public.organizations o
    where o.id = p_organization_id and o.status = 'active' and o.claimable
  ) then
    raise exception 'organization is not claimable' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.project_statuses s
    where s.key = p_status_key and s.owner_settable and s.is_active
  ) then
    raise exception 'invalid project status' using errcode = '22023';
  end if;

  insert into public.projects (
    name, short_name, short_id, type_key, owner_user_id, owner_organization_id,
    created_by, icon_url, cover_url, promo_images, readme, open_source, license,
    website_url, docs_url, copyright_text, privacy_url, terms_url, status_key,
    claimable
  ) values (
    btrim(p_name), btrim(p_short_name), v_short_id, p_type_key, null,
    p_organization_id, v_uid, nullif(btrim(p_icon_url), ''),
    nullif(btrim(p_cover_url), ''), coalesce(p_promo_images, '[]'::jsonb),
    btrim(p_readme), p_open_source, btrim(p_license), btrim(p_website_url),
    btrim(p_docs_url), btrim(p_copyright_text), btrim(p_privacy_url),
    btrim(p_terms_url), p_status_key, p_organization_id is null
  )
  returning id into v_project;

  return v_project;
end;
$$;

create or replace function public.submit_claim_application(
  p_target_type text,
  p_target uuid,
  p_proof text,
  p_github_url text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_application uuid;
begin
  if v_uid is null or public.current_profile_role() is null then
    raise exception 'active account required' using errcode = '42501';
  end if;
  if char_length(btrim(p_proof)) not between 20 and 2000 then
    raise exception 'invalid proof length' using errcode = '22023';
  end if;
  if btrim(p_github_url) !~* '^https://github\.com/[a-z0-9][a-z0-9-]{0,38}/?$' then
    raise exception 'invalid GitHub profile URL' using errcode = '22023';
  end if;

  if p_target_type = 'project' then
    if not exists (
      select 1 from public.projects p where p.id = p_target and p.claimable
      for update
    ) then
      raise exception 'project is not claimable' using errcode = '22023';
    end if;
  elsif p_target_type = 'organization' then
    if not exists (
      select 1 from public.organizations o
      where o.id = p_target and o.status = 'active' and o.claimable
      for update
    ) then
      raise exception 'organization is not claimable' using errcode = '22023';
    end if;
  else
    raise exception 'invalid claim target' using errcode = '22023';
  end if;

  insert into public.claim_applications (
    target_type, project_id, organization_id, applicant_id, proof, github_url
  ) values (
    p_target_type,
    case when p_target_type = 'project' then p_target end,
    case when p_target_type = 'organization' then p_target end,
    v_uid,
    btrim(p_proof),
    btrim(p_github_url)
  )
  returning id into v_application;

  return v_application;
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

  -- Read the immutable target first, then serialize competing reviews on it.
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
    set owner_user_id = app.applicant_id, claimable = false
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

alter table public.claim_applications enable row level security;
drop policy if exists claim_applications_select on public.claim_applications;
create policy claim_applications_select on public.claim_applications
  for select to authenticated
  using (applicant_id = auth.uid() or public.is_admin());

revoke all on public.claim_applications from anon;
revoke insert, update, delete on public.claim_applications from authenticated;
grant select on public.claim_applications to authenticated;

revoke all on function public.admin_create_unclaimed_organization(text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.admin_create_unclaimed_project(text, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb, uuid, text) from public, anon;
revoke all on function public.submit_claim_application(text, uuid, text, text) from public, anon;
revoke all on function public.review_claim_application(uuid, boolean, text) from public, anon;

grant execute on function public.admin_create_unclaimed_organization(text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.admin_create_unclaimed_project(text, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb, uuid, text) to authenticated;
grant execute on function public.submit_claim_application(text, uuid, text, text) to authenticated;
grant execute on function public.review_claim_application(uuid, boolean, text) to authenticated;
