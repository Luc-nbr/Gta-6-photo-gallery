-- Ruigrok Fotografie: een openbaar portfolio, en GTA 6 op slot voor wie niet op de gastenlijst staat.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261228000000_claude.sql.
-- Alles wat je al had hoort bij GTA 6 en is hierna meteen afgeschermd, ook de fotobestanden.
-- Nog een keer uitvoeren kan geen kwaad.

begin;

-- --------------------------------------------------------------- twee onderdelen

-- Zonder keuze is iets "gta": liever te veel op slot dan te weinig.
alter table public.albums add column if not exists section text not null default 'gta'
  check (section in ('portfolio', 'gta'));
alter table public.photos add column if not exists section text not null default 'gta'
  check (section in ('portfolio', 'gta'));

-- Portfoliobestanden staan in een eigen, openbare map. Zo kan een GTA-foto nooit per
-- ongeluk openbaar worden, en een portfoliofoto nooit in de afgesloten map belanden.
alter table public.photos drop constraint if exists photos_section_files;
alter table public.photos add constraint photos_section_files check (
  (section = 'portfolio') = (large_path like 'portfolio/%')
  and (section = 'portfolio') = (thumb_path like 'portfolio/%')
  and (original_path is null or (section = 'portfolio') = (original_path like 'portfolio/%'))
);

-- Een foto past alleen in een album van hetzelfde onderdeel.
alter table public.photos drop constraint if exists photos_album_id_fkey;
alter table public.albums drop constraint if exists albums_id_section_key;
alter table public.albums add constraint albums_id_section_key unique (id, section);
alter table public.photos add constraint photos_album_id_fkey
  foreign key (album_id, section) references public.albums (id, section)
  on delete set null (album_id);
create index if not exists photos_section_idx on public.photos (section, created_at desc);

-- ------------------------------------------------------------------ gastenlijst

-- Alleen de vingerafdruk van een code staat hier, nooit de code zelf.
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  code_hash text not null unique,
  created_at timestamptz not null default now(),
  adult_since timestamptz,
  last_seen_at timestamptz
);
alter table public.guests enable row level security;
revoke all on public.guests from anon, authenticated;
grant select (id, name, created_at, adult_since, last_seen_at), delete
  on public.guests to authenticated;

drop policy if exists "beheerder leest" on public.guests;
create policy "beheerder leest" on public.guests for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.guests;
create policy "beheerder verwijdert" on public.guests for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.code_print(code text)
returns text
language sql
immutable
set search_path = ''
as $$
  -- Streepjes, spaties en hoofdletters maken niet uit bij het overtypen.
  select encode(sha256(convert_to(
    regexp_replace(upper(code), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex');
$$;

-- Een nieuwe gast, of een verse code voor een bestaande; de oude werkt dan niet meer.
create or replace function public.new_guest_code(guest_name text, guest uuid default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Zonder letters en cijfers die op elkaar lijken.
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  noise bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
  fresh text := '';
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  -- Byte 6 en 8 van een uuid liggen deels vast; die slaan we over.
  for place in 0..11 loop
    if place in (4, 8) then fresh := fresh || '-'; end if;
    fresh := fresh || substr(letters, 1 +
      (get_byte(noise, (array[0,1,2,3,4,5,16,17,18,19,20,21])[place + 1]) * 256
       + get_byte(noise, (array[9,10,11,12,13,14,25,26,27,28,29,30])[place + 1])) % 31, 1);
  end loop;
  if guest is null then
    insert into public.guests (name, code_hash) values (trim(guest_name), public.code_print(fresh));
  else
    update public.guests
    set code_hash = public.code_print(fresh), adult_since = null, last_seen_at = null
    where id = guest;
    if not found then
      raise exception 'Deze gast staat niet meer op de lijst' using errcode = 'P0002';
    end if;
  end if;
  return fresh;
end;
$$;

-- De gast meldt zich met de code en verklaart 18 jaar of ouder te zijn.
create or replace function public.enter_gta(code text, is_adult boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text;
begin
  if is_adult is not true then return null; end if;
  update public.guests
  set adult_since = coalesce(adult_since, now()), last_seen_at = now()
  where code_hash = public.code_print(code)
  returning name into who;
  return who;
end;
$$;

-- Wie mag de GTA-foto's zien: de beheerder, een gast die binnen is, of Claude met de sleutel.
create or replace function public.can_see_gta()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  heads jsonb := nullif(current_setting('request.headers', true), '')::jsonb;
begin
  return public.is_admin()
    or exists (
      select 1 from public.guests
      where code_hash = public.code_print(heads ->> 'x-guest-code') and adult_since is not null
    )
    or exists (
      select 1 from public.claude_keys
      where key_hash = encode(sha256(convert_to(heads ->> 'x-claude-key', 'UTF8')), 'hex')
    );
end;
$$;

revoke execute on function
  public.code_print(text), public.new_guest_code(text, uuid),
  public.enter_gta(text, boolean), public.can_see_gta()
from public, anon, authenticated;
grant execute on function public.new_guest_code(text, uuid) to authenticated;
grant execute on function public.enter_gta(text, boolean), public.can_see_gta()
  to anon, authenticated;

-- ------------------------------------------------------------- wie mag wat lezen

drop policy if exists "iedereen leest" on public.albums;
drop policy if exists "portfolio openbaar, gta op de lijst" on public.albums;
create policy "portfolio openbaar, gta op de lijst" on public.albums for select
  using (section = 'portfolio' or (select public.can_see_gta()));
drop policy if exists "iedereen leest" on public.photos;
drop policy if exists "portfolio openbaar, gta op de lijst" on public.photos;
create policy "portfolio openbaar, gta op de lijst" on public.photos for select
  using (section = 'portfolio' or (select public.can_see_gta()));

drop policy if exists "iedereen leest" on public.daily_photos;
drop policy if exists "gta op de lijst" on public.daily_photos;
create policy "gta op de lijst" on public.daily_photos for select
  using ((select public.can_see_gta()));
drop policy if exists "iedereen leest" on public.daily_table;
drop policy if exists "gta op de lijst" on public.daily_table;
create policy "gta op de lijst" on public.daily_table for select
  using ((select public.can_see_gta()));

-- Een zichtbaar verhaal volgt de regels van het album waar het bij hoort.
drop policy if exists "live verhalen leest iedereen" on public.stories;
create policy "live verhalen leest iedereen" on public.stories for select
  using (
    (is_live or (select public.is_admin()))
    and exists (select 1 from public.albums a where a.id = stories.album_id)
  );

-- ----------------------------------------------------------------------- opslag

-- De bestaande map gaat op slot; het portfolio krijgt een eigen openbare map.
update storage.buckets set public = false where id = 'photos';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "beheerder leest foto's" on storage.objects;
drop policy if exists "gta op de lijst" on storage.objects;
create policy "gta op de lijst" on storage.objects for select to anon, authenticated
  using (bucket_id = 'photos' and (select public.can_see_gta()));
drop policy if exists "beheerder leest portfolio" on storage.objects;
create policy "beheerder leest portfolio" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio' and (select public.is_admin()));
drop policy if exists "beheerder uploadt portfolio" on storage.objects;
create policy "beheerder uploadt portfolio" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and (select public.is_admin()));
drop policy if exists "beheerder verwijdert portfolio" on storage.objects;
create policy "beheerder verwijdert portfolio" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and (select public.is_admin()));

-- -------------------------------------------------------------- albumoverzicht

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

-- ---------------------------------- foto van de dag en fototafel: alleen GTA 6

create or replace function public.photo_of_the_day(for_day date)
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
    where p.section = 'gta'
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
    where p.section = 'gta'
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

-- ------------------------------------------------------------ over de fotograaf

create table if not exists public.profile (
  is_only boolean primary key default true check (is_only),
  intro text not null default '' check (length(intro) <= 200),
  about text not null default '' check (length(about) <= 4000),
  email text not null default '' check (length(email) <= 200),
  phone text not null default '' check (length(phone) <= 40),
  instagram text not null default '' check (instagram ~ '^[A-Za-z0-9._]{0,30}$')
);
alter table public.profile enable row level security;
revoke all on public.profile from anon, authenticated;
grant select on public.profile to anon, authenticated;
grant insert, update on public.profile to authenticated;
drop policy if exists "iedereen leest" on public.profile;
create policy "iedereen leest" on public.profile for select using (true);
drop policy if exists "beheerder voegt toe" on public.profile;
create policy "beheerder voegt toe" on public.profile for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "beheerder wijzigt" on public.profile;
create policy "beheerder wijzigt" on public.profile for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

commit;

notify pgrst, 'reload schema';
