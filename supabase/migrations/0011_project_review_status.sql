-- Projects carry a separate review state: pending / verified / certified.
-- Moderation states (hidden, delisted, blocked, ...) remain in status_key.

alter table public.projects
  add column if not exists review_status text not null default 'pending'
    check (review_status in ('pending', 'verified', 'certified')),
  add column if not exists review_note text,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz;

-- Projects that existed before the review state was introduced are treated as
-- already verified; only newly created projects start as pending.
update public.projects
set review_status = 'verified',
    reviewed_at = coalesce(reviewed_at, now())
where review_status = 'pending';

create index if not exists projects_review_status_idx
  on public.projects (review_status, updated_at desc);

create or replace function public.guard_project_review()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_admin() then
      new.review_status := 'pending';
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
    return new;
  end if;

  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.review_status is distinct from old.review_status
     or new.review_note is distinct from old.review_note
     or new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at then
    raise exception 'only administrators can change project review state'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists projects_guard_review on public.projects;
create trigger projects_guard_review
  before insert or update on public.projects
  for each row execute function public.guard_project_review();
