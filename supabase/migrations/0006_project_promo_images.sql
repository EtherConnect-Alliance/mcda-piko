alter table public.projects
  add column if not exists promo_images jsonb not null default '[]'::jsonb;

alter table public.projects
  add constraint projects_promo_images_array
  check (
    jsonb_typeof(promo_images) = 'array'
    and jsonb_array_length(promo_images) <= 10
  );
