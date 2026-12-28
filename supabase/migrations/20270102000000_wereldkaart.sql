-- De wereldkaart: waar een album is gemaakt en wanneer.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20270101000000_albumthema.sql.
-- Bestaande albums veranderen niet; nog een keer uitvoeren kan geen kwaad.

begin;

-- Zonder eigen plek hangt een album bij de stad van zijn thema; zie lib/atlas.
alter table public.albums
  add column if not exists place text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists visited_on date,
  -- Alleen false haalt een album van de kaart.
  add column if not exists on_map boolean default true;
alter table public.albums drop constraint if exists albums_place_check;
alter table public.albums add constraint albums_place_check check (
  char_length(place) <= 80
  and (lat is null) = (lng is null)
  and lat between -85 and 85
  and lng between -180 and 180
);

-- De view moet opnieuw worden gemaakt om de nieuwe kolommen mee te geven.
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
