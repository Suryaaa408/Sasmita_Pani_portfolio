alter table public.projects
  add column if not exists body jsonb,
  add column if not exists role text,
  add column if not exists duration text,
  add column if not exists skills text[];

alter table public.projects
  add column if not exists crop_position text not null default 'center',
  add column if not exists is_published boolean not null default true;

alter table public.projects
  drop constraint if exists projects_crop_position_check,
  add constraint projects_crop_position_check
    check (crop_position in ('top', 'center', 'bottom'));

alter table public.projects enable row level security;

drop policy if exists "Public projects are readable" on public.projects;
drop policy if exists "Published projects are publicly readable" on public.projects;
create policy "Published projects are publicly readable"
  on public.projects
  for select
  using (is_published = true);
