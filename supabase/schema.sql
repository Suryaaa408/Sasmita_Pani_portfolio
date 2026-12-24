create table if not exists public.projects (
  id text primary key,
  title text not null,
  category text not null,
  image text not null,
  alt text not null,
  frame text not null default 'portrait',
  detail_images text[] not null default '{}',
  detail_frame text not null default 'wide',
  writeup text not null,
  tools_used text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists frame text not null default 'portrait';
alter table public.projects add column if not exists detail_frame text not null default 'wide';

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create unique index if not exists categories_name_lower_unique on public.categories (lower(name));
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

alter table public.projects enable row level security;

drop policy if exists "Public projects are readable" on public.projects;
create policy "Public projects are readable"
on public.projects
for select
using (true);

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Project media is publicly readable" on storage.objects;
create policy "Project media is publicly readable"
on storage.objects
for select
using (bucket_id = 'project-media');
