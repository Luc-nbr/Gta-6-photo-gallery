-- Verhalen: per album een verhaallijn langs de foto's, in een gekozen thema.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261225000000_gallery.sql.
-- Je foto's en albums blijven staan; nog een keer uitvoeren kan geen kwaad.

begin;

create table if not exists public.stories (
  album_id uuid primary key references public.albums (id) on delete cascade,
  title text not null default '' check (length(title) <= 120),
  intro text not null default '' check (length(intro) <= 400),
  theme text not null default 'theater' check (theme ~ '^[a-z0-9-]{1,40}$'),
  is_live boolean not null default false
);

create table if not exists public.story_scenes (
  album_id uuid not null references public.stories (album_id) on delete cascade,
  photo_id uuid not null references public.photos (id) on delete cascade,
  position smallint not null default 0,
  heading text not null default '' check (length(heading) <= 80),
  body text not null default '' check (length(body) <= 500),
  primary key (album_id, photo_id)
);
create index if not exists story_scenes_photo_idx on public.story_scenes (photo_id);

alter table public.stories enable row level security;
alter table public.story_scenes enable row level security;
revoke all on public.stories, public.story_scenes from anon, authenticated;
grant select on public.stories, public.story_scenes to anon, authenticated;
grant insert, update, delete on public.stories, public.story_scenes to authenticated;

-- Een verhaal in de maak ziet alleen de beheerder.
drop policy if exists "live verhalen leest iedereen" on public.stories;
create policy "live verhalen leest iedereen" on public.stories for select
  using (is_live or (select public.is_admin()));
drop policy if exists "live verhalen leest iedereen" on public.story_scenes;
create policy "live verhalen leest iedereen" on public.story_scenes for select
  using (exists (select 1 from public.stories s where s.album_id = story_scenes.album_id));

drop policy if exists "beheerder voegt toe" on public.stories;
create policy "beheerder voegt toe" on public.stories for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "beheerder wijzigt" on public.stories;
create policy "beheerder wijzigt" on public.stories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.stories;
create policy "beheerder verwijdert" on public.stories for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "beheerder voegt toe" on public.story_scenes;
create policy "beheerder voegt toe" on public.story_scenes for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "beheerder wijzigt" on public.story_scenes;
create policy "beheerder wijzigt" on public.story_scenes for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.story_scenes;
create policy "beheerder verwijdert" on public.story_scenes for delete to authenticated
  using ((select public.is_admin()));

commit;

notify pgrst, 'reload schema';
