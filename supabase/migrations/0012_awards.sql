-- Administrator-managed award events shown on the public awards page.
-- Registration and voting workflows are intentionally out of scope; the
-- type/status/voting fields are configuration and display data.

create table if not exists public.awards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('internal', 'open')),
  status text not null default 'unpublished'
    check (status in ('upcoming', 'registration', 'judging', 'announced', 'hidden', 'unpublished')),
  voting_enabled boolean not null default false,
  award_names jsonb not null default '[]'::jsonb,
  description text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint awards_name_length check (char_length(name) between 2 and 80),
  constraint awards_description_length check (description is null or char_length(description) <= 1000),
  constraint awards_names_array check (
    jsonb_typeof(award_names) = 'array'
    and jsonb_array_length(award_names) between 1 and 20
  )
);

create index if not exists awards_status_idx on public.awards (status, created_at desc);

drop trigger if exists awards_set_updated_at on public.awards;
create trigger awards_set_updated_at
  before update on public.awards
  for each row execute function public.set_updated_at();

alter table public.awards enable row level security;

drop policy if exists awards_select on public.awards;
create policy awards_select on public.awards
  for select to anon, authenticated
  using (
    status in ('upcoming', 'registration', 'judging', 'announced')
    or public.is_admin()
  );

drop policy if exists awards_admin_write on public.awards;
create policy awards_admin_write on public.awards
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.awards to anon, authenticated;
grant insert, update, delete on public.awards to authenticated;
