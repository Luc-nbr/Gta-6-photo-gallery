-- GTA 6 fotogalerij: tabellen, rechten en opslag.
-- Plak dit bestand in de Supabase SQL Editor en klik op Run (eenmalig).

-- ---------------------------------------------------------------- beheerders

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
-- Bewust geen policies: beheerders voeg je alleen toe via de SQL Editor.
revoke all on public.admins from anon, authenticated;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ------------------------------------------------------------------- tabellen

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '',
  cover_photo_id uuid,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.albums (id) on delete set null,
  title text not null default '',
  caption text not null default '',
  location text not null default '',
  thumb_path text not null,
  large_path text not null,
  original_path text,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  color text not null default '#c9b3ad' check (color ~ '^#[0-9a-f]{6}$'),
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.albums
  add constraint albums_cover_photo_id_fkey
  foreign key (cover_photo_id) references public.photos (id) on delete set null;

create index photos_newest_idx on public.photos (created_at desc, id);
create index photos_album_idx on public.photos (album_id, created_at desc);
create index photos_featured_idx on public.photos (created_at desc) where is_featured;
create index albums_cover_idx on public.albums (cover_photo_id);

create table public.daily_photos (
  day date primary key,
  photo_id uuid not null references public.photos (id) on delete cascade
);
create index daily_photos_photo_idx on public.daily_photos (photo_id);

-- ------------------------------------------------------- albums met hun omslag

-- Zonder gekozen omslag (of als die foto verhuisd is) telt de nieuwste foto.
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

-- ---------------------------------------------------------------- foto v/d dag

-- Is er voor die dag een foto ingepland, dan wint die. Anders loopt de site in
-- een vaste, geschudde volgorde alle foto's langs, elke dag de volgende. Foto's
-- van vandaag doen pas morgen mee, zodat een upload de dagfoto niet verandert.
create function public.photo_of_the_day(for_day date)
returns setof public.photos
language sql
stable
set search_path = ''
as $$
  with ranked as (
    select
      p.id,
      p.created_at < for_day::timestamptz as was_there,
      row_number() over w - 1 as position,
      count(*) over (partition by p.created_at < for_day::timestamptz) as total
    from public.photos p
    window w as (
      partition by p.created_at < for_day::timestamptz
      order by md5(p.id::text)
    )
  )
  select p.*
  from ranked r
  join public.photos p on p.id = r.id
  left join public.daily_photos d on d.photo_id = p.id and d.day = for_day
  where d.day is not null
     or r.position = (for_day - date '2026-01-01' + 1000000) % r.total
  order by (d.day is not null) desc, r.was_there desc
  limit 1;
$$;
revoke execute on function public.photo_of_the_day(date) from public;
grant execute on function public.photo_of_the_day(date) to anon, authenticated;

-- --------------------------------------------- iedereen leest, beheerder schrijft

alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.daily_photos enable row level security;

revoke all on public.albums, public.photos, public.daily_photos, public.album_overview
  from anon, authenticated;
grant select on public.albums, public.photos, public.daily_photos, public.album_overview
  to anon, authenticated;
grant insert, update, delete on public.albums, public.photos, public.daily_photos
  to authenticated;

create policy "iedereen leest" on public.albums for select using (true);
create policy "iedereen leest" on public.photos for select using (true);
create policy "iedereen leest" on public.daily_photos for select using (true);

create policy "beheerder voegt toe" on public.albums for insert to authenticated
  with check ((select public.is_admin()));
create policy "beheerder wijzigt" on public.albums for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "beheerder verwijdert" on public.albums for delete to authenticated
  using ((select public.is_admin()));

create policy "beheerder voegt toe" on public.photos for insert to authenticated
  with check ((select public.is_admin()));
create policy "beheerder wijzigt" on public.photos for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "beheerder verwijdert" on public.photos for delete to authenticated
  using ((select public.is_admin()));

create policy "beheerder voegt toe" on public.daily_photos for insert to authenticated
  with check ((select public.is_admin()));
create policy "beheerder wijzigt" on public.daily_photos for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "beheerder verwijdert" on public.daily_photos for delete to authenticated
  using ((select public.is_admin()));

-- -------------------------------------------------------------------- opslag

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "beheerder leest foto's" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (select public.is_admin()));
create policy "beheerder uploadt foto's" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (select public.is_admin()));
create policy "beheerder verwijdert foto's" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (select public.is_admin()));
