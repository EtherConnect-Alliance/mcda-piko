-- Opt-in flag for showing a published post in the dashboard announcement area.

alter table public.posts
  add column if not exists show_on_dashboard boolean not null default false;

-- The admin form still offers the "change" category, but 0005 removed it from
-- the constraint. Restore it so existing UI choices stay valid.
alter table public.posts drop constraint if exists posts_category_check;
alter table public.posts
  add constraint posts_category_check
  check (category in ('announcement', 'change', 'member', 'event'));

-- Keep one current announcement visible after the upgrade; administrators can
-- toggle the flag for any other post.
update public.posts
set show_on_dashboard = true
where id = (
  select id
  from public.posts
  where status = 'published'
    and category in ('announcement', 'change')
  order by pinned desc, published_at desc nulls last
  limit 1
);
