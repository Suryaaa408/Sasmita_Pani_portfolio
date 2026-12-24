create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create unique index if not exists categories_name_lower_unique
  on public.categories (lower(name));

alter table public.categories enable row level security;

drop policy if exists "Public categories are readable" on public.categories;
create policy "Public categories are readable"
  on public.categories
  for select
  using (true);

insert into public.categories (name)
values
  ('Character Modeling'),
  ('Environment & Scenes'),
  ('Product Visualization'),
  ('Sculpting')
on conflict do nothing;

insert into public.categories (name)
select distinct trim(category)
from public.projects
where nullif(trim(category), '') is not null
on conflict do nothing;
