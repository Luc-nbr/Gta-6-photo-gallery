-- Beheer: concepten en inplannen, een prullenbak, en teksten van de site aanpassen.
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261230000000_flightsim.sql.
-- Alles wat online staat blijft online; nog een keer uitvoeren kan geen kwaad.

begin;

-- ---------------------------------------------------------- concept of online

-- Leeg is een concept, een datum in de toekomst is ingepland. Wat er al stond telt als
-- online vanaf de dag dat het erop kwam.
do $$
declare
  wanted text;
begin
  foreach wanted in array array['albums', 'photos'] loop
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = wanted and column_name = 'published_at'
    ) then
      execute format('alter table public.%I add column published_at timestamptz', wanted);
      execute format('update public.%I set published_at = created_at', wanted);
      execute format('alter table public.%I alter column published_at set default now()', wanted);
    end if;
  end loop;
end;
$$;

-- Wie ziet concepten: de beheerder, en Claude met de sleutel.
create or replace function public.sees_drafts()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  heads jsonb := nullif(current_setting('request.headers', true), '')::jsonb;
begin
  return public.is_admin() or exists (
    select 1 from public.claude_keys
    where key_hash = encode(sha256(convert_to(heads ->> 'x-claude-key', 'UTF8')), 'hex')
  );
end;
$$;
revoke execute on function public.sees_drafts() from public;
grant execute on function public.sees_drafts() to anon, authenticated;

drop policy if exists "openbaar, behalve gta" on public.albums;
create policy "openbaar, behalve gta" on public.albums for select
  using (
    (section in ('portfolio', 'flightsim') or (select public.can_see_gta()))
    and (published_at <= now() or (select public.sees_drafts()))
  );
-- Een foto uit een album dat nog concept is, blijft ook zelf uit beeld.
drop policy if exists "openbaar, behalve gta" on public.photos;
create policy "openbaar, behalve gta" on public.photos for select
  using (
    (section in ('portfolio', 'flightsim') or (select public.can_see_gta()))
    and (published_at <= now() or (select public.sees_drafts()))
    and (album_id is null or album_id in (select a.id from public.albums a))
  );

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

-- De fototafel kiest alleen uit wat online staat, ook als de beheerder zelf kijkt.
create or replace function public.table_pool()
returns table (id uuid, since timestamptz)
language sql
stable
set search_path = ''
as $$
  select p.id, greatest(p.created_at, p.published_at)
  from public.photos p
  left join public.albums a on a.id = p.album_id
  where p.section = 'gta'
    and p.published_at <= now()
    and (p.album_id is null or a.published_at <= now());
$$;
revoke execute on function public.table_pool() from public;
grant execute on function public.table_pool() to anon, authenticated;

create or replace function public.photo_of_the_day(for_day date)
returns setof public.photos
language sql
stable
set search_path = ''
as $$
  with ranked as (
    select
      p.id,
      p.since < for_day::timestamptz as was_there,
      row_number() over w - 1 as position,
      count(*) over (partition by p.since < for_day::timestamptz) as total
    from public.table_pool() p
    window w as (
      partition by p.since < for_day::timestamptz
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
      p.since < for_day::timestamptz as was_there,
      row_number() over w - 1 as place,
      count(*) over (partition by p.since < for_day::timestamptz) as total
    from public.table_pool() p
    window w as (
      partition by p.since < for_day::timestamptz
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

-- ---------------------------------------------------------------- prullenbak

-- Wat je weggooit verdwijnt echt uit de site, en staat hier met alles wat eraan vastzat.
-- De fotobestanden blijven bewaard tot de prullenbak wordt geleegd.
create table if not exists public.trash (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo', 'album')),
  title text not null default '',
  section text not null,
  thumb_path text,
  files text[] not null default '{}',
  data jsonb not null,
  deleted_at timestamptz not null default now()
);
create index if not exists trash_newest_idx on public.trash (deleted_at desc, id);
alter table public.trash enable row level security;
revoke all on public.trash from anon, authenticated;
grant select, delete on public.trash to authenticated;
drop policy if exists "beheerder leest" on public.trash;
create policy "beheerder leest" on public.trash for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.trash;
create policy "beheerder verwijdert" on public.trash for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.trash_photos(photo_ids uuid[])
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  kept uuid[];
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  with gone as (
    insert into public.trash (kind, title, section, thumb_path, files, data)
    select
      'photo', p.title, p.section, p.thumb_path,
      array_remove(array[p.thumb_path, p.large_path, p.original_path], null),
      jsonb_build_object(
        'photo', to_jsonb(p),
        'cover_of', (select coalesce(jsonb_agg(a.id), '[]') from public.albums a where a.cover_photo_id = p.id),
        'scenes', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.story_scenes s where s.photo_id = p.id),
        'days', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from public.daily_photos d where d.photo_id = p.id),
        'table', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.daily_table t where t.photo_id = p.id)
      )
    from public.photos p
    where p.id = any (photo_ids)
    returning id
  )
  select coalesce(array_agg(id), '{}') into kept from gone;
  delete from public.photos where id = any (photo_ids);
  return kept;
end;
$$;

create or replace function public.trash_album(album uuid)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  kept uuid[];
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  with gone as (
    insert into public.trash (kind, title, section, thumb_path, data)
    select
      'album', a.title, a.section,
      (select p.thumb_path from public.photos p where p.album_id = a.id
       order by (p.id = a.cover_photo_id) desc nulls last, p.created_at desc, p.id limit 1),
      jsonb_build_object(
        'album', to_jsonb(a),
        'photos', (select coalesce(jsonb_agg(p.id), '[]') from public.photos p where p.album_id = a.id),
        'story', (select to_jsonb(s) from public.stories s where s.album_id = a.id),
        'scenes', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.story_scenes s where s.album_id = a.id)
      )
    from public.albums a
    where a.id = album
    returning id
  )
  select coalesce(array_agg(id), '{}') into kept from gone;
  delete from public.albums where id = album;
  return kept;
end;
$$;

-- Zet terug wat er was: ook de plek in het album, het verhaal en de planning, voor zover
-- die plek nog vrij is.
create or replace function public.restore_trash(trash_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.trash;
  old_album public.albums;
  old_photo public.photos;
  done integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  -- Eerst de albums, zodat foto's er weer in passen.
  for item in
    select * from public.trash where id = any (trash_ids) order by (kind = 'album') desc for update
  loop
    if item.kind = 'album' then
      old_album := jsonb_populate_record(null::public.albums, item.data -> 'album');
      if exists (select 1 from public.albums where slug = old_album.slug) then
        old_album.slug := old_album.slug || '-' || substr(gen_random_uuid()::text, 1, 4);
      end if;
      if not exists (select 1 from public.photos where id = old_album.cover_photo_id) then
        old_album.cover_photo_id := null;
      end if;
      insert into public.albums select old_album.*;
      update public.photos set album_id = old_album.id
      where album_id is null and section = old_album.section
        and id in (select value::uuid from jsonb_array_elements_text(item.data -> 'photos'));
      if jsonb_typeof(item.data -> 'story') = 'object' then
        insert into public.stories
        select * from jsonb_populate_record(null::public.stories, item.data -> 'story');
      end if;
    else
      old_photo := jsonb_populate_record(null::public.photos, item.data -> 'photo');
      if not exists (
        select 1 from public.albums where id = old_photo.album_id and section = old_photo.section
      ) then
        old_photo.album_id := null;
      end if;
      insert into public.photos select old_photo.*;
      update public.albums set cover_photo_id = old_photo.id
      where cover_photo_id is null and id = old_photo.album_id
        and id in (select value::uuid from jsonb_array_elements_text(item.data -> 'cover_of'));
      insert into public.daily_photos
      select * from jsonb_populate_recordset(null::public.daily_photos, item.data -> 'days')
      on conflict do nothing;
      insert into public.daily_table
      select * from jsonb_populate_recordset(null::public.daily_table, item.data -> 'table')
      on conflict do nothing;
    end if;
    insert into public.story_scenes
    select s.* from jsonb_populate_recordset(null::public.story_scenes, item.data -> 'scenes') s
    where exists (select 1 from public.stories t where t.album_id = s.album_id)
      and exists (select 1 from public.photos p where p.id = s.photo_id)
    on conflict do nothing;
    delete from public.trash where id = item.id;
    done := done + 1;
  end loop;
  return done;
end;
$$;

revoke execute on function
  public.trash_photos(uuid[]), public.trash_album(uuid), public.restore_trash(uuid[])
from public, anon;
grant execute on function
  public.trash_photos(uuid[]), public.trash_album(uuid), public.restore_trash(uuid[])
to authenticated;

-- ------------------------------------------------------------ teksten van de site

-- Alleen wat afwijkt van de standaardtekst staat hier; zie lib/texts.ts.
create table if not exists public.site_texts (
  key text primary key check (key ~ '^[a-z0-9_.-]{1,60}$'),
  value text not null check (length(trim(value)) between 1 and 1000)
);
alter table public.site_texts enable row level security;
revoke all on public.site_texts from anon, authenticated;
grant select on public.site_texts to anon, authenticated;
grant insert, update, delete on public.site_texts to authenticated;
drop policy if exists "iedereen leest" on public.site_texts;
create policy "iedereen leest" on public.site_texts for select using (true);
drop policy if exists "beheerder voegt toe" on public.site_texts;
create policy "beheerder voegt toe" on public.site_texts for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "beheerder wijzigt" on public.site_texts;
create policy "beheerder wijzigt" on public.site_texts for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.site_texts;
create policy "beheerder verwijdert" on public.site_texts for delete to authenticated
  using ((select public.is_admin()));

-- ------------------------------------------------------- cijfers voor het overzicht

create or replace function public.cms_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'sections', (
      select jsonb_object_agg(s.name, jsonb_build_object(
        'photos', (select count(*) from public.photos p where p.section = s.name),
        'drafts', (select count(*) from public.photos p where p.section = s.name and p.published_at is null),
        'planned', (select count(*) from public.photos p where p.section = s.name and p.published_at > now()),
        'untitled', (select count(*) from public.photos p where p.section = s.name and p.title = ''),
        'loose', (select count(*) from public.photos p where p.section = s.name and p.album_id is null),
        'albums', (select count(*) from public.albums a where a.section = s.name),
        'draft_albums', (select count(*) from public.albums a where a.section = s.name
          and (a.published_at is null or a.published_at > now()))
      ))
      from unnest(array['portfolio', 'flightsim', 'gta']) as s (name)
    ),
    'hidden_stories', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title) order by a.title), '[]')
      from public.stories s join public.albums a on a.id = s.album_id
      where not s.is_live
    ),
    'trash', (select count(*) from public.trash),
    'bytes', (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o
      where o.bucket_id in ('photos', 'portfolio'))
  );
end;
$$;
revoke execute on function public.cms_stats() from public, anon;
grant execute on function public.cms_stats() to authenticated;

commit;

notify pgrst, 'reload schema';
