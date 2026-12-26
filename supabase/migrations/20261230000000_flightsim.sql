-- Flightsim: een derde onderdeel, net zo openbaar als het portfolio.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261229000000_ruigrok.sql.
-- Je foto's en albums blijven staan; nog een keer uitvoeren kan geen kwaad.

begin;

alter table public.albums drop constraint if exists albums_section_check;
alter table public.albums add constraint albums_section_check
  check (section in ('portfolio', 'flightsim', 'gta'));
alter table public.photos drop constraint if exists photos_section_check;
alter table public.photos add constraint photos_section_check
  check (section in ('portfolio', 'flightsim', 'gta'));

-- Alles behalve GTA 6 staat in de openbare map; GTA 6 kan daar nooit in belanden.
alter table public.photos drop constraint if exists photos_section_files;
alter table public.photos add constraint photos_section_files check (
  (section <> 'gta') = (large_path like 'portfolio/%')
  and (section <> 'gta') = (thumb_path like 'portfolio/%')
  and (original_path is null or (section <> 'gta') = (original_path like 'portfolio/%'))
);

drop policy if exists "portfolio openbaar, gta op de lijst" on public.albums;
drop policy if exists "openbaar, behalve gta" on public.albums;
create policy "openbaar, behalve gta" on public.albums for select
  using (section in ('portfolio', 'flightsim') or (select public.can_see_gta()));
drop policy if exists "portfolio openbaar, gta op de lijst" on public.photos;
drop policy if exists "openbaar, behalve gta" on public.photos;
create policy "openbaar, behalve gta" on public.photos for select
  using (section in ('portfolio', 'flightsim') or (select public.can_see_gta()));

commit;

notify pgrst, 'reload schema';
