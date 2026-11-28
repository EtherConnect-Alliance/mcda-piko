create or replace function public.admin_search_users_page(
  p_query text,
  p_limit integer,
  p_offset integer
)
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
  order by p.created_at desc, p.id desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

create or replace function public.admin_count_users(p_query text)
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::bigint
  from public.profiles p
  join auth.users u on u.id = p.id
  where public.is_admin()
    and (
      coalesce(btrim(p_query), '') = ''
      or p.handle ilike '%' || btrim(p_query) || '%'
      or p.display_name ilike '%' || btrim(p_query) || '%'
      or u.email ilike '%' || btrim(p_query) || '%'
    )
$$;

revoke all on function public.admin_search_users_page(text, integer, integer) from public, anon;
revoke all on function public.admin_count_users(text) from public, anon;
grant execute on function public.admin_search_users_page(text, integer, integer) to authenticated;
grant execute on function public.admin_count_users(text) to authenticated;
