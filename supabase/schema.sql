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
  body jsonb,
  role text,
  duration text,
  skills text[],
  crop_position text not null default 'center' check (crop_position in ('top', 'center', 'bottom')),
  is_published boolean not null default true,
  tools_used text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists frame text not null default 'portrait';
alter table public.projects add column if not exists detail_frame text not null default 'wide';
alter table public.projects add column if not exists body jsonb;
alter table public.projects add column if not exists role text;
alter table public.projects add column if not exists duration text;
alter table public.projects add column if not exists skills text[];
alter table public.projects add column if not exists crop_position text not null default 'center';
alter table public.projects add column if not exists is_published boolean not null default true;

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

create table if not exists public.tools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon_url text,
  sort_order integer not null default 0
);

create unique index if not exists tools_name_lower_unique on public.tools (lower(name));
alter table public.tools enable row level security;

drop policy if exists "Public tools are readable" on public.tools;
create policy "Public tools are readable"
on public.tools
for select
using (true);

insert into public.tools (name, icon_url, sort_order)
values
  ('Photoshop', '/tools/photoshop.svg', 0),
  ('3ds Max', '/tools/3ds-max.svg', 1),
  ('Maya', '/tools/maya.svg', 2),
  ('Substance', '/tools/substance.svg', 3),
  ('Blender', '/tools/blender.svg', 4),
  ('ZBrush', '/tools/zbrush.svg', 5)
on conflict do nothing;

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0
);

create unique index if not exists skills_name_lower_unique on public.skills (lower(name));
alter table public.skills enable row level security;

drop policy if exists "Public skills are readable" on public.skills;
create policy "Public skills are readable"
on public.skills
for select
using (true);

insert into public.skills (name, sort_order)
values
  ('3D Modeling and Texturing', 0),
  ('Lighting', 1),
  ('Environment Design', 2)
on conflict do nothing;

alter table public.projects enable row level security;

drop policy if exists "Public projects are readable" on public.projects;
drop policy if exists "Published projects are publicly readable" on public.projects;
create policy "Published projects are publicly readable"
on public.projects
for select
using (is_published = true);

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Project media is publicly readable" on storage.objects;
create policy "Project media is publicly readable"
on storage.objects
for select
using (bucket_id = 'project-media');
