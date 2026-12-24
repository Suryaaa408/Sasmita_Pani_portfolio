alter table public.projects
  add column if not exists frame text not null default 'portrait';

alter table public.projects
  add column if not exists detail_frame text not null default 'wide';
