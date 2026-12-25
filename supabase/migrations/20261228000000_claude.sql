-- Claude mag met jouw sleutel de verhalen lezen en bewerken (en verder niets).
-- Plak dit in de Supabase SQL Editor en klik op Run, na 20261227000000_verhalen.sql.
-- Je foto's en verhalen blijven staan; nog een keer uitvoeren kan geen kwaad.

begin;

-- Hoogstens één sleutel. Alleen de vingerafdruk staat hier, nooit de sleutel zelf.
create table if not exists public.claude_keys (
  is_only boolean primary key default true check (is_only),
  key_hash text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.claude_keys enable row level security;
revoke all on public.claude_keys from anon, authenticated;
grant select (is_only, created_at, last_used_at), delete on public.claude_keys to authenticated;

drop policy if exists "beheerder leest" on public.claude_keys;
create policy "beheerder leest" on public.claude_keys for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "beheerder verwijdert" on public.claude_keys;
create policy "beheerder verwijdert" on public.claude_keys for delete to authenticated
  using ((select public.is_admin()));

-- Maakt een nieuwe sleutel; een vorige werkt daarna niet meer.
create or replace function public.new_claude_key()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  fresh text := 'leonida_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then
    raise exception 'Alleen voor beheerders' using errcode = '42501';
  end if;
  insert into public.claude_keys (key_hash)
  values (encode(sha256(convert_to(fresh, 'UTF8')), 'hex'))
  on conflict (is_only) do update
    set key_hash = excluded.key_hash, created_at = now(), last_used_at = null;
  return fresh;
end;
$$;
revoke execute on function public.new_claude_key() from public, anon;
grant execute on function public.new_claude_key() to authenticated;

create or replace function public.claude_check(claude_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  used timestamptz;
begin
  select coalesce(last_used_at, '-infinity') into used
  from public.claude_keys
  where key_hash = encode(sha256(convert_to(claude_key, 'UTF8')), 'hex');
  if not found then
    raise exception 'Onbekende sleutel' using errcode = '28000';
  end if;
  if used < now() - interval '1 minute' then
    update public.claude_keys set last_used_at = now() where is_only;
  end if;
end;
$$;

-- Alle verhalen (of dat van één album), ook als ze nog niet zichtbaar zijn.
create or replace function public.claude_stories(claude_key text, for_album uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.claude_check(claude_key);
  return (
    select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('scenes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'photo_id', c.photo_id, 'heading', c.heading, 'body', c.body
      ) order by c.position), '[]'::jsonb)
      from public.story_scenes c
      where c.album_id = s.album_id
    ))), '[]'::jsonb)
    from public.stories s
    where for_album is null or s.album_id = for_album
  );
end;
$$;

-- Wat niet in "patch" staat, blijft zoals het was. Alles lukt, of er verandert niets.
create or replace function public.claude_save_story(claude_key text, for_album uuid, patch jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.claude_check(claude_key);

  if patch ? 'scenes' and exists (
    select 1
    from jsonb_array_elements(patch -> 'scenes') scene
    where not exists (
      select 1 from public.photos p
      where p.id = (scene ->> 'photo_id')::uuid and p.album_id = for_album
    ) and not exists (
      select 1 from public.story_scenes c
      where c.photo_id = (scene ->> 'photo_id')::uuid and c.album_id = for_album
    )
  ) then
    raise exception 'Niet elke foto hoort bij dit album' using errcode = '22023';
  end if;

  insert into public.stories (album_id) values (for_album) on conflict do nothing;
  update public.stories
  set title = coalesce(patch ->> 'title', title),
      intro = coalesce(patch ->> 'intro', intro),
      theme = coalesce(patch ->> 'theme', theme),
      is_live = coalesce((patch ->> 'is_live')::boolean, is_live)
  where album_id = for_album;

  if patch ? 'scenes' then
    delete from public.story_scenes where album_id = for_album;
    insert into public.story_scenes (album_id, photo_id, position, heading, body)
    select for_album, (scene ->> 'photo_id')::uuid, place - 1,
           coalesce(scene ->> 'heading', ''), coalesce(scene ->> 'body', '')
    from jsonb_array_elements(patch -> 'scenes') with ordinality as list (scene, place);
  end if;
end;
$$;

create or replace function public.claude_delete_story(claude_key text, for_album uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.claude_check(claude_key);
  delete from public.stories where album_id = for_album;
  return found;
end;
$$;

revoke execute on function
  public.claude_check(text),
  public.claude_stories(text, uuid),
  public.claude_save_story(text, uuid, jsonb),
  public.claude_delete_story(text, uuid)
from public;
grant execute on function
  public.claude_check(text),
  public.claude_stories(text, uuid),
  public.claude_save_story(text, uuid, jsonb),
  public.claude_delete_story(text, uuid)
to anon, authenticated;

commit;

notify pgrst, 'reload schema';
