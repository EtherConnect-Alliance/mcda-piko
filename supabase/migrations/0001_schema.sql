-- MCDA schema: members, organizations, projects, blog, settings.
-- Run via `pnpm db:migrate` (local DATABASE_URL) or the Supabase SQL editor.
-- Authorization lives in 0002_rls.sql; this file is structure + invariants.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null,
  display_name text not null,
  role text not null default 'user' check (role in ('user', 'developer', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  avatar_url text,
  bio text,
  links jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle ~ '^[a-z0-9][a-z0-9_-]{2,31}$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 40),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 500),
  constraint profiles_links_array check (jsonb_typeof(links) = 'array')
);

create unique index if not exists profiles_handle_lower_key
  on public.profiles (lower(handle));

create or replace trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Only administrators (or trusted server-side SQL) may change role/status.
create or replace function public.guard_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Direct SQL / service contexts have no end-user JWT. PostgREST always
  -- provides one, so this does not open a row path for anonymous clients.
  if auth.uid() is null then
    return new;
  end if;
  if (new.role is distinct from old.role or new.status is distinct from old.status)
     and not public.is_admin() then
    raise exception 'only administrators can change role or status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace trigger profiles_guard_columns
  before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- Create a profile for every new auth user. Handles are derived from the email
-- local part (or supplied metadata) and made unique without failing signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  base text;
  candidate text;
  n int := 0;
  reserved text[] := array[
    'admin','administrator','api','auth','blog','dashboard','docs','help',
    'login','logout','mcda','members','organizations','projects','register',
    'root','settings','standards','support','system'
  ];
begin
  base := lower(coalesce(new.raw_user_meta_data ->> 'handle', split_part(new.email, '@', 1), ''));
  base := regexp_replace(base, '[^a-z0-9]+', '-', 'g');
  base := btrim(base, '-');
  if char_length(base) < 3 then
    base := 'dev-' || substr(new.id::text, 1, 8);
  end if;
  if base ~ '^[0-9]' then
    base := 'u-' || base;
  end if;
  base := left(base, 24);
  if base = any (reserved) then
    base := left(base, 20) || '-dev';
  end if;

  candidate := base;
  while exists (select 1 from public.profiles p where lower(p.handle) = candidate) loop
    n := n + 1;
    candidate := left(base, 24) || '-' || n::text;
  end loop;

  insert into public.profiles (id, handle, display_name, avatar_url)
  values (
    new.id,
    candidate,
    left(
      coalesce(
        nullif(new.raw_user_meta_data ->> 'display_name', ''),
        split_part(new.email, '@', 1),
        'MCDA 成员'
      ),
      40
    ),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Developer verification
-- ---------------------------------------------------------------------------

create table if not exists public.developer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  statement text not null,
  portfolio text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint developer_applications_statement_length check (char_length(statement) between 20 and 2000)
);

create unique index if not exists developer_applications_one_pending
  on public.developer_applications (user_id)
  where status = 'pending';

create index if not exists developer_applications_status_idx
  on public.developer_applications (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  short_name text,
  icon_url text,
  cover_url text,
  description text,
  website_url text,
  contact text,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'suspended')),
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  founder_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organizations_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{2,47}$'),
  constraint organizations_name_length check (char_length(name) between 2 and 60),
  constraint organizations_description_length check (description is null or char_length(description) <= 1000)
);

create unique index if not exists organizations_slug_lower_key
  on public.organizations (lower(slug));

create index if not exists organizations_status_idx
  on public.organizations (status, created_at desc);

create or replace trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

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

create or replace trigger organizations_guard_columns
  before update on public.organizations
  for each row execute function public.guard_organization_columns();

create table if not exists public.organization_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('founder', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create unique index if not exists organization_members_single_founder
  on public.organization_members (org_id)
  where role = 'founder';

create index if not exists organization_members_user_idx
  on public.organization_members (user_id);

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'revoked', 'expired')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint organization_invitations_not_self check (inviter_id <> invitee_id)
);

create unique index if not exists organization_invitations_one_pending
  on public.organization_invitations (org_id, invitee_id)
  where status = 'pending';

create index if not exists organization_invitations_invitee_idx
  on public.organization_invitations (invitee_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- Taxonomies (administrator-editable; new rows work with RLS automatically)
-- ---------------------------------------------------------------------------

create table if not exists public.project_types (
  key text primary key,
  label text not null,
  description text,
  sort integer not null default 50,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint project_types_key_format check (key ~ '^[a-z0-9][a-z0-9-]{1,39}$')
);

create table if not exists public.project_statuses (
  key text primary key,
  label text not null,
  description text,
  sort integer not null default 50,
  tone text not null default 'soft' check (tone in ('orange', 'lime', 'rose', 'yellow', 'cyan', 'blue', 'purple', 'neutral', 'gray', 'soft')),
  list_visible boolean not null default false,
  detail_visibility text not null default 'owner' check (detail_visibility in ('public', 'owner', 'admin')),
  owner_settable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint project_statuses_key_format check (key ~ '^[a-z0-9][a-z0-9-]{1,39}$')
);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  short_id text not null,
  name text not null,
  short_name text not null,
  type_key text not null references public.project_types (key) on update cascade on delete restrict,
  owner_user_id uuid references public.profiles (id) on delete cascade,
  owner_organization_id uuid references public.organizations (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  icon_url text,
  cover_url text,
  readme text not null,
  open_source text not null check (open_source in ('full', 'partial', 'closed')),
  license text not null,
  website_url text not null,
  docs_url text not null,
  copyright_text text not null,
  privacy_url text not null,
  terms_url text not null,
  status_key text not null default 'normal' references public.project_statuses (key) on update cascade on delete restrict,
  status_note text,
  sort_rank integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_owner_exactly_one check (num_nonnulls(owner_user_id, owner_organization_id) = 1),
  constraint projects_short_id_format check (short_id ~ '^[a-z0-9][a-z0-9-]{2,31}$'),
  constraint projects_name_length check (char_length(name) between 2 and 60),
  constraint projects_short_name_length check (char_length(short_name) between 1 and 20),
  constraint projects_readme_length check (char_length(readme) between 20 and 100000),
  constraint projects_license_length check (char_length(license) between 1 and 100),
  constraint projects_copyright_length check (char_length(copyright_text) between 1 and 500),
  constraint projects_website_url_scheme check (website_url ~ '^https?://'),
  constraint projects_docs_url_scheme check (docs_url ~ '^https?://'),
  constraint projects_privacy_url_scheme check (privacy_url ~ '^https?://'),
  constraint projects_terms_url_scheme check (terms_url ~ '^https?://')
);

create unique index if not exists projects_short_id_lower_key
  on public.projects (lower(short_id));
create index if not exists projects_status_idx on public.projects (status_key);
create index if not exists projects_type_idx on public.projects (type_key);
create index if not exists projects_owner_user_idx on public.projects (owner_user_id);
create index if not exists projects_owner_org_idx on public.projects (owner_organization_id);
create index if not exists projects_created_idx on public.projects (created_at desc);
create index if not exists projects_rank_idx on public.projects (sort_rank desc, created_at desc);
create index if not exists projects_published_idx on public.projects (published_at desc);

create or replace trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_status_events (
  id bigint generated by default as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  from_key text,
  to_key text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists project_status_events_project_idx
  on public.project_status_events (project_id, created_at desc);

-- Status invariants, sort rank, publish timestamp and audit trail.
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

  -- Immutable public identifiers and ownership (administrators may correct).
  if not is_admin_viewer then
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

drop trigger if exists projects_sync_status on public.projects;
create trigger projects_sync_status
  before insert or update on public.projects
  for each row execute function public.sync_project_status();

-- Keep projects' cached rank aligned when an administrator edits the taxonomy.
create or replace function public.resync_project_status_rank()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.projects set sort_rank = new.sort where status_key = new.key;
  return new;
end;
$$;

create or replace trigger project_statuses_resync_projects
  after update of sort on public.project_statuses
  for each row execute function public.resync_project_status_rank();

-- ---------------------------------------------------------------------------
-- Blog posts (administrator-only)
-- ---------------------------------------------------------------------------

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  category text not null default 'announcement' check (category in ('announcement', 'standard', 'member', 'event')),
  excerpt text not null default '',
  content text not null,
  cover_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  pinned boolean not null default false,
  author_id uuid not null references public.profiles (id) on delete restrict,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{2,47}$'),
  constraint posts_title_length check (char_length(title) between 2 and 120),
  constraint posts_excerpt_length check (char_length(excerpt) <= 300),
  constraint posts_content_length check (char_length(content) between 20 and 200000)
);

create unique index if not exists posts_slug_lower_key on public.posts (lower(slug));
create index if not exists posts_published_idx on public.posts (status, published_at desc);

create or replace trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

create or replace function public.sync_post_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  if new.status = 'draft' then
    new.published_at := null;
  end if;
  return new;
end;
$$;

create or replace trigger posts_sync_published_at
  before insert or update on public.posts
  for each row execute function public.sync_post_published_at();

-- ---------------------------------------------------------------------------
-- Site settings
-- ---------------------------------------------------------------------------

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Authorization helpers (security definer so RLS cannot recurse)
-- ---------------------------------------------------------------------------

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role from public.profiles p
  where p.id = auth.uid() and p.status = 'active'
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_profile_role() = 'admin', false)
$$;

create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_profile_role() in ('developer', 'admin'), false)
$$;

create or replace function public.is_org_admin(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.profiles p on p.id = m.user_id
    where m.org_id = p_org
      and m.user_id = auth.uid()
      and m.role in ('founder', 'admin')
      and p.status = 'active'
  )
$$;

create or replace function public.is_org_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.profiles p on p.id = m.user_id
    where m.org_id = p_org
      and m.user_id = auth.uid()
      and p.status = 'active'
  )
$$;

create or replace function public.can_view_project(
  p_status_key text,
  p_owner_user uuid,
  p_owner_org uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  s public.project_statuses%rowtype;
  viewer uuid := auth.uid();
  admin_viewer boolean := public.is_admin();
  owner_active boolean;
  org_active boolean;
  org_member boolean;
begin
  select * into s from public.project_statuses where key = p_status_key;
  if s.key is null then
    return false;
  end if;
  if not s.is_active and not admin_viewer then
    return false;
  end if;

  if p_owner_user is not null then
    select (p.status = 'active') into owner_active from public.profiles p where p.id = p_owner_user;
    if not coalesce(owner_active, false) and not admin_viewer and viewer is distinct from p_owner_user then
      return false;
    end if;
  end if;

  if p_owner_org is not null then
    select (o.status = 'active') into org_active from public.organizations o where o.id = p_owner_org;
    org_member := public.is_org_member(p_owner_org) or public.is_org_admin(p_owner_org);
    if not coalesce(org_active, false) and not admin_viewer and not org_member then
      return false;
    end if;
  end if;

  if s.detail_visibility = 'public' then
    return true;
  end if;
  if admin_viewer then
    return true;
  end if;
  if viewer is null then
    return false;
  end if;
  if p_owner_user = viewer then
    return true;
  end if;
  if p_owner_org is not null and org_member then
    return true;
  end if;

  return false;
end;
$$;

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

-- ---------------------------------------------------------------------------
-- RPCs: atomic privileged flows
-- ---------------------------------------------------------------------------

create or replace function public.create_organization(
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
  v_uid uuid := auth.uid();
  v_slug text := lower(btrim(p_slug));
  v_org uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not public.is_developer() then
    raise exception 'developer verification required' using errcode = '42501';
  end if;
  if v_slug !~ '^[a-z0-9][a-z0-9-]{2,47}$' then
    raise exception 'invalid organization slug' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) < 2 then
    raise exception 'organization name is too short' using errcode = '22023';
  end if;
  if exists (select 1 from public.organizations o where lower(o.slug) = v_slug) then
    raise exception 'organization slug is taken' using errcode = '23505';
  end if;

  insert into public.organizations (
    slug, name, short_name, description, website_url, contact, icon_url, cover_url, founder_id
  ) values (
    v_slug,
    btrim(p_name),
    nullif(btrim(p_short_name), ''),
    nullif(btrim(p_description), ''),
    nullif(btrim(p_website_url), ''),
    nullif(btrim(p_contact), ''),
    nullif(btrim(p_icon_url), ''),
    nullif(btrim(p_cover_url), ''),
    v_uid
  )
  returning id into v_org;

  insert into public.organization_members (org_id, user_id, role)
  values (v_org, v_uid, 'founder');

  return v_org;
end;
$$;

create or replace function public.review_organization(
  p_org uuid,
  p_approve boolean,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  update public.organizations
  set status = case when p_approve then 'active' else 'rejected' end,
      review_note = nullif(btrim(p_note), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_org;
  if not found then
    raise exception 'organization not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.resubmit_organization(p_org uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.organizations
  set status = 'pending',
      review_note = null,
      reviewed_by = null,
      reviewed_at = null
  where id = p_org
    and founder_id = auth.uid()
    and status in ('rejected', 'pending');
  if not found then
    raise exception 'organization cannot be resubmitted' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.accept_organization_invitation(p_invitation uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inv public.organization_invitations%rowtype;
  org_status text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not public.is_developer() then
    raise exception 'developer verification required' using errcode = '42501';
  end if;

  select * into inv from public.organization_invitations
  where id = p_invitation and invitee_id = auth.uid()
  for update;

  if inv.id is null then
    raise exception 'invitation not found' using errcode = 'P0002';
  end if;
  if inv.status <> 'pending' then
    raise exception 'invitation is no longer pending' using errcode = '22023';
  end if;
  if inv.expires_at < now() then
    update public.organization_invitations
      set status = 'expired', responded_at = now()
      where id = inv.id;
    raise exception 'invitation expired' using errcode = '22023';
  end if;

  select status into org_status from public.organizations where id = inv.org_id;
  if org_status <> 'active' then
    raise exception 'organization is not active yet' using errcode = '22023';
  end if;

  insert into public.organization_members (org_id, user_id, role)
  values (inv.org_id, inv.invitee_id, inv.role)
  on conflict (org_id, user_id) do nothing;

  update public.organization_invitations
    set status = 'accepted', responded_at = now()
    where id = inv.id;

  return inv.org_id;
end;
$$;

create or replace function public.decline_organization_invitation(p_invitation uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  update public.organization_invitations
  set status = 'declined', responded_at = now()
  where id = p_invitation
    and invitee_id = auth.uid()
    and status = 'pending';
  if not found then
    raise exception 'invitation not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.review_developer_application(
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
  app public.developer_applications%rowtype;
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;

  select * into app from public.developer_applications where id = p_application for update;
  if app.id is null then
    raise exception 'application not found' using errcode = 'P0002';
  end if;

  update public.developer_applications
  set status = case when p_approve then 'approved' else 'rejected' end,
      review_note = nullif(btrim(p_note), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = app.id;

  if p_approve then
    update public.profiles
    set role = 'developer'
    where id = app.user_id and role = 'user';
  end if;
end;
$$;

create or replace function public.admin_set_user_role(
  p_user uuid,
  p_role text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if p_role not in ('user', 'developer', 'admin') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if p_role <> 'admin'
     and exists (select 1 from public.profiles where id = p_user and role = 'admin')
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'cannot remove the last administrator' using errcode = '22023';
  end if;

  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_search_users(p_query text)
returns table (
  id uuid,
  email text,
  handle text,
  display_name text,
  role text,
  status text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, u.email::text, p.handle, p.display_name, p.role, p.status, p.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where public.is_admin()
    and (
      coalesce(btrim(p_query), '') = ''
      or p.handle ilike '%' || btrim(p_query) || '%'
      or p.display_name ilike '%' || btrim(p_query) || '%'
      or u.email ilike '%' || btrim(p_query) || '%'
    )
  order by p.created_at desc
  limit 50
$$;
