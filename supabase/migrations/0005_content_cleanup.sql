-- Remove the retired "standard" blog category.
-- Existing rows are folded into "announcement" before the constraint is
-- tightened, so no post loses its published state.

update public.posts
set category = 'announcement'
where category = 'standard';

alter table public.posts drop constraint if exists posts_category_check;
alter table public.posts
  add constraint posts_category_check
  check (category in ('announcement', 'member', 'event'));
