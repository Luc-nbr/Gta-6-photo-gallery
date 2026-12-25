-- Eigen lettertype per album, en elke dag andere foto's op de fototafel.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261225000000_gallery.sql.
-- Je foto's en albums blijven staan; nog een keer uitvoeren kan geen kwaad.

begin;

alter table public.albums
  add column if not exists font text not null default 'shrikhand'
  check (font ~ '^[a-z0-9-]{1,40}$');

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

-- ---------------------------------------- losse foto's op de fototafel, per dag

create table if not exists public.daily_table (
  day date not null,
  photo_id uuid not null references public.photos (id) on delete cascade,
  position smallint not null default 0,
  primary key (day, photo_id)
);
create index if not exists daily_table_photo_idx on public.daily_table (photo_id);

alter table public.daily_table enable row level security;
revoke all on public.daily_table from anon, authenticated;
grant select on public.daily_table to anon, authenticated;
grant insert, update, delete on public.daily_table to authenticated;

drop policy if exists "iedereen leest" on public.daily_table;
create policy "iedereen leest" on public.daily_table for select using (true);
drop policy if exists "beheerder voegt toe" on public.daily_table;
create policy "beheerder voegt toe" on public.daily_table for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "beheerder wijzigt" on public.daily_table;
create policy "beheerder wijzigt" on public.daily_table for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.daily_table;
create policy "beheerder verwijdert" on public.daily_table for delete to authenticated
  using ((select public.is_admin()));

-- Eerst wat de beheerder voor die dag koos; de overige plekken vult de site met
-- elke dag het volgende groepje uit een vaste, geschudde volgorde. De foto van de
-- dag zelf doet niet mee: die ligt al groot op tafel.
create or replace function public.table_photos(for_day date, amount integer default 7)
returns setof public.photos
language sql
stable
set search_path = ''
as $$
  with pool as (
    select
      p.id,
      p.created_at < for_day::timestamptz as was_there,
      row_number() over w - 1 as place,
      count(*) over (partition by p.created_at < for_day::timestamptz) as total
    from public.photos p
    window w as (
      partition by p.created_at < for_day::timestamptz
      order by md5(p.id::text || 'tafel')
    )
  )
  select p.*
  from pool
  join public.photos p on p.id = pool.id
  left join public.daily_table t on t.photo_id = p.id and t.day = for_day
  where p.id not in (select d.id from public.photo_of_the_day(for_day) d)
  order by
    (t.day is not null) desc,
    t.position,
    pool.was_there desc,
    mod(
      mod(pool.place - (for_day - date '2026-01-01')::bigint * amount, pool.total) + pool.total,
      pool.total
    ),
    p.id
  limit least(greatest(amount, 0), 20);
$$;
revoke execute on function public.table_photos(date, integer) from public;
grant execute on function public.table_photos(date, integer) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
