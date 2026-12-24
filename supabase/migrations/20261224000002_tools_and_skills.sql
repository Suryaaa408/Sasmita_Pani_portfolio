create table if not exists public.tools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon_url text,
  sort_order integer not null default 0
);

create unique index if not exists tools_name_lower_unique
  on public.tools (lower(name));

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

create unique index if not exists skills_name_lower_unique
  on public.skills (lower(name));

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
