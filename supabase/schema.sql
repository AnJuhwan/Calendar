create extension if not exists "pgcrypto";

create table if not exists public.calendar_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  position integer default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.calendar_categories(id) on delete restrict,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'Asia/Seoul',
  location text,
  link_url text,
  youtube_url text,
  visibility text not null default 'partial'
    check (visibility in ('private', 'partial', 'public')),
  google_event_id text,
  is_google_synced boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.calendar_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  title text not null default '공유 캘린더',
  mode text not null check (mode in ('full', 'partial')),
  category_ids uuid[] not null default array[]::uuid[],
  event_ids uuid[] not null default array[]::uuid[],
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.google_calendar_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider_account_email text,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz not null,
  calendar_id text not null default 'primary',
  scope text,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists calendar_events_user_starts_idx
  on public.calendar_events(user_id, starts_at);

create index if not exists calendar_events_category_idx
  on public.calendar_events(category_id);

create index if not exists calendar_shares_token_idx
  on public.calendar_shares(token);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_calendar_events_updated_at on public.calendar_events;
create trigger set_calendar_events_updated_at
before update on public.calendar_events
for each row execute function public.set_updated_at();

drop trigger if exists set_google_connections_updated_at on public.google_calendar_connections;
create trigger set_google_connections_updated_at
before update on public.google_calendar_connections
for each row execute function public.set_updated_at();

alter table public.calendar_categories enable row level security;
alter table public.calendar_events enable row level security;
alter table public.calendar_shares enable row level security;
alter table public.google_calendar_connections enable row level security;

drop policy if exists "Users manage their categories" on public.calendar_categories;
create policy "Users manage their categories"
on public.calendar_categories
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their events" on public.calendar_events;
create policy "Users manage their events"
on public.calendar_events
for all
to authenticated
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.calendar_categories c
    where c.id = category_id
      and c.user_id = auth.uid()
  )
);

drop policy if exists "Users manage their shares" on public.calendar_shares;
create policy "Users manage their shares"
on public.calendar_shares
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their Google connection" on public.google_calendar_connections;
create policy "Users manage their Google connection"
on public.google_calendar_connections
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.get_shared_calendar(share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  share_row public.calendar_shares%rowtype;
begin
  select *
  into share_row
  from public.calendar_shares
  where token = share_token
    and (expires_at is null or expires_at > now())
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'title', share_row.title,
    'mode', share_row.mode,
    'categories', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'name', c.name,
          'color', c.color,
          'position', c.position
        )
        order by c.position asc, c.name asc
      )
      from public.calendar_categories c
      where c.user_id = share_row.user_id
        and (
          share_row.mode = 'full'
          or c.id = any(coalesce(share_row.category_ids, array[]::uuid[]))
          or exists (
            select 1
            from public.calendar_events e
            where e.category_id = c.id
              and e.id = any(coalesce(share_row.event_ids, array[]::uuid[]))
          )
        )
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'title', e.title,
          'description', e.description,
          'startsAt', e.starts_at,
          'endsAt', e.ends_at,
          'categoryId', e.category_id,
          'categoryName', c.name,
          'categoryColor', c.color,
          'location', e.location,
          'linkUrl', e.link_url,
          'youtubeUrl', e.youtube_url,
          'visibility', e.visibility,
          'googleEventId', e.google_event_id,
          'isGoogleSynced', e.is_google_synced,
          'createdAt', e.created_at
        )
        order by e.starts_at asc
      )
      from public.calendar_events e
      join public.calendar_categories c on c.id = e.category_id
      where e.user_id = share_row.user_id
        and e.visibility <> 'private'
        and (
          share_row.mode = 'full'
          or e.category_id = any(coalesce(share_row.category_ids, array[]::uuid[]))
          or e.id = any(coalesce(share_row.event_ids, array[]::uuid[]))
        )
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.get_shared_calendar(text) to anon, authenticated;
