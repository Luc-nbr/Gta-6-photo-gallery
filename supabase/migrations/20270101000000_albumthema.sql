-- Een thema per album: steden, vliegtuigspotten en meer dan honderd andere sferen.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261231000000_beheer.sql.
-- Bestaande albums veranderen niet; nog een keer uitvoeren kan geen kwaad.

begin;

-- Leeg is geen thema. Welke thema's er zijn staat in lib/looks.
alter table public.albums add column if not exists look text;
alter table public.albums drop constraint if exists albums_look_check;
alter table public.albums add constraint albums_look_check check (look ~ '^[a-z0-9-]{1,40}$');

-- De view moet opnieuw worden gemaakt om de nieuwe kolom mee te geven.
drop view if exists public.album_overview;
create view public.album_overview
with (security_invoker = true)
as
select
  a.*,
  (select count(*)::int from public.photos p where p.album_id = a.id) as photo_count,
  c.thumb_path as cover_thumb_path,
  c.large_path as cover_large_path,
  c.color as cover_color
from public.albums a
left join lateral (
  select p.thumb_path, p.large_path, p.color
  from public.photos p
  where p.album_id = a.id
  order by (p.id = a.cover_photo_id) desc nulls last, p.created_at desc, p.id
  limit 1
) c on true;
revoke all on public.album_overview from anon, authenticated;
grant select on public.album_overview to anon, authenticated;

commit;

notify pgrst, 'reload schema';
