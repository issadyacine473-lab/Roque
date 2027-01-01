-- Initial ROQUE schema: profiles, server-authoritative ratings, games, rating history, and blocks.
-- Follows Postgres/Supabase best practices: timestamptz, text + check constraints, indexed foreign keys,
-- RLS enabled on every public table, (select auth.uid()) subselects, explicit TO clauses, no auth.role().

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Profiles (public read, owner write)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null,
  display_name text not null default '',
  avatar text not null default 'n.w.emerald',
  banner text not null default 'cut',
  country text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle ~ '^[A-Za-z0-9_]{3,20}$'),
  constraint profiles_display_name_len check (char_length(display_name) <= 40),
  constraint profiles_country_format check (country is null or country ~ '^[A-Z]{2}$')
);

create unique index if not exists profiles_handle_lower_idx
  on public.profiles (lower(handle));

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;

create policy "profiles are publicly readable"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Ratings (public read, server-authoritative writes only via service/postgres role)
create table if not exists public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null,
  rating double precision not null default 1500,
  deviation double precision not null default 350,
  volatility double precision not null default 0.06,
  games integer not null default 0,
  wins integer not null default 0,
  draws integer not null default 0,
  losses integer not null default 0,
  peak double precision not null default 1500,
  updated_at timestamptz not null default now(),
  primary key (user_id, category),
  constraint ratings_category_valid check (
    category in ('bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'chess960')
  ),
  constraint ratings_counts_non_negative check (
    games >= 0 and wins >= 0 and draws >= 0 and losses >= 0
  ),
  constraint ratings_bounds check (
    rating >= 400 and deviation >= 45 and deviation <= 350 and volatility >= 0.03 and volatility <= 0.1
  )
);

-- Established ratings only (deviation <= 110) qualify for leaderboards.
create index if not exists ratings_leaderboard_idx
  on public.ratings (category, rating desc)
  where deviation <= 110;

alter table public.ratings enable row level security;

create policy "ratings are publicly readable"
  on public.ratings for select
  to anon, authenticated
  using (true);

-- Games (public read, server-authoritative writes only)
create table if not exists public.games (
  id text primary key,
  white_id uuid references public.profiles (id) on delete set null,
  black_id uuid references public.profiles (id) on delete set null,
  white_guest text,
  black_guest text,
  white_name text not null,
  black_name text not null,
  variant text not null,
  category text not null,
  time_control text not null,
  rated boolean not null default false,
  start_fen text not null,
  moves text[] not null default '{}',
  clocks double precision[] not null default '{}',
  clock jsonb not null,
  status text not null default 'playing',
  outcome jsonb,
  rating_change jsonb,
  rematch_id text,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint games_id_format check (id ~ '^[A-Za-z0-9_-]{6,40}$'),
  constraint games_variant_valid check (variant in ('standard', 'chess960')),
  constraint games_category_valid check (
    category in ('bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'chess960')
  ),
  constraint games_status_valid check (status in ('playing', 'ended'))
);

create index if not exists games_white_created_idx
  on public.games (white_id, created_at desc)
  where white_id is not null;

create index if not exists games_black_created_idx
  on public.games (black_id, created_at desc)
  where black_id is not null;

create index if not exists games_playing_created_idx
  on public.games (created_at desc)
  where status = 'playing';

alter table public.games enable row level security;

create policy "games are publicly readable"
  on public.games for select
  to anon, authenticated
  using (true);

-- Rating history (public read, server-authoritative writes only)
create table if not exists public.rating_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id text not null references public.games (id) on delete cascade,
  category text not null,
  rating_before double precision not null,
  rating_after double precision not null,
  created_at timestamptz not null default now(),
  constraint rating_history_category_valid check (
    category in ('bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'chess960')
  )
);

create index if not exists rating_history_user_category_idx
  on public.rating_history (user_id, category, created_at desc);

create index if not exists rating_history_game_idx
  on public.rating_history (game_id);

alter table public.rating_history enable row level security;

create policy "rating history is publicly readable"
  on public.rating_history for select
  to anon, authenticated
  using (true);

-- Blocks (owner read/insert/delete only)
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index if not exists blocks_blocked_id_idx
  on public.blocks (blocked_id);

alter table public.blocks enable row level security;

create policy "users can view their own blocks"
  on public.blocks for select
  to authenticated
  using ((select auth.uid()) = blocker_id);

create policy "users can block others"
  on public.blocks for insert
  to authenticated
  with check ((select auth.uid()) = blocker_id);

create policy "users can unblock others"
  on public.blocks for delete
  to authenticated
  using ((select auth.uid()) = blocker_id);
