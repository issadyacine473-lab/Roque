-- ROQUE. Everything lives in a schema the API cannot see; clients only reach the functions at the end of this file.
-- Functions named srv_* belong to the game function, which holds the service key. Nobody else may call them.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create extension if not exists pg_trgm with schema extensions;

create table private.config (key text primary key, value text not null);
insert into private.config values ('guest_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')), ('sweep_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

create table private.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (name ~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$'),
  avatar text not null default '' check (length(avatar) <= 40),
  bio text not null default '' check (length(bio) <= 160),
  recovery text not null,
  created_at timestamptz not null default now()
);
create unique index profiles_name on private.profiles (lower(name));
create index profiles_search on private.profiles using gin (lower(name) extensions.gin_trgm_ops);

-- Anyone who plays online, with or without an account. The inbox is the secret name of their own channel.
create table private.members (
  id text primary key,
  user_id uuid unique references auth.users on delete cascade,
  inbox text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  seen timestamptz not null default now(),
  whites int not null default 0,
  recent text[] not null default '{}'
);

create table private.ratings (
  user_id uuid not null references private.profiles on delete cascade,
  category text not null check (category in ('bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'chess960')),
  rating real not null, deviation real not null, volatility real not null,
  best real not null, games int not null default 0, wins int not null default 0, draws int not null default 0, losses int not null default 0,
  played_at timestamptz not null default now(),
  primary key (user_id, category)
);
create index ratings_top on private.ratings (category, rating desc);

create table private.games (
  id text primary key,
  version int not null default 1,
  white text not null, black text not null,
  state jsonb not null,
  category text not null, rated boolean not null, live boolean not null,
  over boolean not null default false,
  due timestamptz,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index games_white on private.games (white, ended_at desc nulls first);
create index games_black on private.games (black, ended_at desc nulls first);
create index games_due on private.games (due) where not over;
create index games_recent on private.games (ended_at desc) where over;

create table private.seeks (
  member text primary key references private.members on delete cascade,
  pool text not null, setup jsonb not null, rating real not null, deviation real not null,
  since timestamptz not null default now(), seen timestamptz not null default now()
);
create index seeks_pool on private.seeks (pool);

create table private.challenges (
  id text primary key,
  host text not null references private.members on delete cascade,
  target text references private.members on delete cascade,
  view jsonb not null,
  created_at timestamptz not null default now(), expires timestamptz not null
);
create index challenges_host on private.challenges (host);
create index challenges_target on private.challenges (target);

create table private.follows (
  follower uuid not null references private.profiles on delete cascade,
  followed uuid not null references private.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followed), check (follower <> followed)
);
create index follows_followed on private.follows (followed);
create table private.blocks (
  blocker uuid not null references private.profiles on delete cascade,
  blocked uuid not null references private.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked), check (blocker <> blocked)
);
create index blocks_blocked on private.blocks (blocked);
create table private.kudos (
  game text not null references private.games on delete cascade,
  user_id uuid not null references private.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (game, user_id)
);
create index kudos_user on private.kudos (user_id);
create table private.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references private.profiles on delete cascade,
  kind text not null check (kind in ('follow', 'kudos', 'challenge', 'game')),
  actor uuid references private.profiles on delete cascade,
  ref text, created_at timestamptz not null default now(), read boolean not null default false
);
create index notifications_user on private.notifications (user_id, created_at desc);
create index notifications_actor on private.notifications (actor);
create table private.reports (
  id bigint generated always as identity primary key,
  reporter uuid references private.profiles on delete set null,
  target uuid references private.profiles on delete set null, target_name text not null,
  game text, reason text not null check (reason in ('cheating', 'name', 'behaviour', 'other')), details text not null default '' check (length(details) <= 1000),
  created_at timestamptz not null default now(), handled boolean not null default false
);
create index reports_reporter on private.reports (reporter);
create index reports_target on private.reports (target);
-- Accounts are only created by the game function, which announces them here first: the public sign-up form of the auth service stays shut.
create table private.expected (email text primary key, at timestamptz not null default now());
create function private.only_expected() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from private.expected where email = new.email and at > now() - interval '1 minute';
  if not found then raise exception 'sign-up is closed'; end if;
  return new;
end $$;
create trigger only_expected before insert on auth.users for each row execute function private.only_expected();
create table private.hits (key text not null, slot bigint not null, n int not null default 1, at timestamptz not null default now(), primary key (key, slot));

-- What a person keeps from one device to the next: games, exercises, review cards.
create table private.vault (
  user_id uuid not null references private.profiles on delete cascade,
  kind text not null check (kind in ('game', 'attempt', 'card', 'kv')),
  id text not null check (length(id) <= 120),
  data jsonb not null check (pg_column_size(data) < 60000),
  at timestamptz not null default clock_timestamp(),
  primary key (user_id, kind, id)
);
create index vault_since on private.vault (user_id, at);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'private' loop execute format('alter table private.%I enable row level security', t); end loop;
end $$;

-- Helpers ---------------------------------------------------------------------------------------------------------

create function private.ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$ select (extract(epoch from t) * 1000)::bigint $$;
create function private.at(ms bigint) returns timestamptz language sql immutable set search_path = '' as $$ select to_timestamp(ms / 1000.0) $$;

create function private.rating_of(u uuid) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(category, jsonb_build_object('rating', rating, 'deviation', deviation, 'volatility', volatility, 'games', games, 'wins', wins, 'draws', draws, 'losses', losses, 'best', best, 'at', private.ms(played_at))), '{}'::jsonb)
  from private.ratings where user_id = u
$$;
create function private.blocked(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a))
$$;
-- Topics written "member:x" become that member's own channel.
create function private.send(events jsonb) returns void language plpgsql set search_path = '' as $$
declare e jsonb; topic text;
begin
  for e in select * from jsonb_array_elements(coalesce(events, '[]'::jsonb)) loop
    topic := e->>'topic';
    if topic like 'member:%' then select 'inbox:' || inbox into topic from private.members where id = substr(e->>'topic', 8); end if;
    if topic is not null then perform realtime.send(e->'payload', 'm', topic, true); end if;
  end loop;
end $$;
create function private.notify(u uuid, k text, a uuid, r text) returns void language plpgsql set search_path = '' as $$
begin
  if u is null or u = a or (a is not null and private.blocked(u, a)) then return; end if;
  -- The same gesture twice is told once.
  if exists (select 1 from private.notifications where user_id = u and kind = k and actor is not distinct from a and ref is not distinct from r and created_at > now() - interval '7 days') then return; end if;
  insert into private.notifications (user_id, kind, actor, ref) values (u, k, a, r);
  perform private.send(jsonb_build_array(jsonb_build_object('topic', 'member:' || u, 'payload', jsonb_build_object('id', 'n' || gen_random_uuid(), 'm', jsonb_build_object('t', 'notify', 'kind', k)))));
end $$;
create function private.hit(k text, most int, seconds int) returns boolean language sql set search_path = '' as $$
  insert into private.hits as h (key, slot) values (k, (extract(epoch from now()) / seconds)::bigint)
  on conflict (key, slot) do update set n = h.n + 1 returning n <= most
$$;

-- For the game function -------------------------------------------------------------------------------------------

create function public.srv_config() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_object_agg(key, value) from private.config $$;
create function public.srv_hit(k text, most int, seconds int) returns boolean language sql security definer set search_path = '' as $$ select private.hit(k, most, seconds) $$;

create function public.srv_expect(e text) returns void language sql security definer set search_path = '' as $$ insert into private.expected (email) values (e) on conflict (email) do update set at = now() $$;
create function public.srv_signup(u uuid, n text, a text, r text) returns void language sql security definer set search_path = '' as $$
  with p as (insert into private.profiles (id, name, avatar, recovery) values (u, n, coalesce(a, ''), r) returning id)
  insert into private.members (id, user_id) select id::text, id from p
$$;
create function public.srv_name_taken(n text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from private.profiles where lower(name) = lower(n)) $$;
create function public.srv_recovery(n text) returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('id', id, 'hash', recovery) from private.profiles where lower(name) = lower(n) $$;
create function public.srv_recovery_set(u uuid, r text) returns void language sql security definer set search_path = '' as $$ update private.profiles set recovery = r where id = u $$;
-- Games stay, for the opponent's sake, without the name.
create function public.srv_forget(u uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.games set white = 'gone', state = jsonb_set(state, '{white}', '{"id":"gone","name":"","guest":false}') where white = u::text;
  update private.games set black = 'gone', state = jsonb_set(state, '{black}', '{"id":"gone","name":"","guest":false}') where black = u::text;
end $$;

-- Who is calling, and what is waiting for them.
create function public.srv_member(m text, u uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p private.profiles; box text;
begin
  if u is not null then
    select * into p from private.profiles where id = u;
    if p.id is null then return null; end if;
  end if;
  insert into private.members (id, user_id) values (m, u) on conflict (id) do update set seen = now() returning inbox into box;
  return jsonb_build_object('inbox', box, 'name', p.name, 'avatar', p.avatar, 'ratings', case when u is null then '{}'::jsonb else private.rating_of(u) end,
    'unread', (select count(*) from private.notifications where user_id = u and not read),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'live', live, 'due', private.ms(due), 'foe', case when white = m then state->'black' else state->'white' end, 'timeControl', state->'timeControl', 'yours', coalesce(state#>>'{clock,running}', case when (jsonb_array_length(state->'moves') % 2 = 0) = (split_part(state->>'startFen', ' ', 2) = 'w') then 'w' else 'b' end) = case when white = m then 'w' else 'b' end) order by created_at desc), '[]'::jsonb) from private.games where not over and (white = m or black = m)),
    'challenges', (select coalesce(jsonb_agg(view), '[]'::jsonb) from private.challenges where (host = m or target = m) and expires > now()));
end $$;

create function public.srv_game(g text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('state', state, 'version', version, 'due', private.ms(due),
    'seen', jsonb_build_object('w', coalesce((select private.ms(seen) from private.members where id = white), 0), 'b', coalesce((select private.ms(seen) from private.members where id = black), 0)),
    'ratings', case when rated and not over then jsonb_build_object('w', private.rating_of(white::uuid), 'b', private.rating_of(black::uuid)) end)
  from private.games where id = g
$$;

-- Writes a game only if nobody did since it was read; the players hear of it in the same transaction.
create function public.srv_commit(g text, v int, s jsonb, o boolean, d bigint, events jsonb, settled jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare r jsonb; cat text;
begin
  update private.games set state = s, version = version + 1, over = o, due = private.at(d), ended_at = case when o then coalesce(ended_at, now()) end where id = g and version = v returning category into cat;
  if not found then return false; end if;
  for r in select * from jsonb_array_elements(coalesce(settled, '[]'::jsonb)) loop
    -- Another game settled meanwhile: these numbers are stale, and everything is read again.
    perform 1 from private.ratings where user_id = (r->>'user')::uuid and category = cat for update;
    if coalesce((select games from private.ratings where user_id = (r->>'user')::uuid and category = cat), 0) <> (r->>'played')::int then raise exception 'stale' using errcode = 'P0001'; end if;
    insert into private.ratings as x (user_id, category, rating, deviation, volatility, best, games, wins, draws, losses, played_at)
    select (r->>'user')::uuid, cat, (r->>'rating')::real, (r->>'deviation')::real, (r->>'volatility')::real, (r->>'rating')::real, 1, ((r->>'score')::real = 1)::int, ((r->>'score')::real = 0.5)::int, ((r->>'score')::real = 0)::int, now()
    where exists (select 1 from private.profiles where id = (r->>'user')::uuid)
    on conflict (user_id, category) do update set rating = excluded.rating, deviation = excluded.deviation, volatility = excluded.volatility, best = greatest(x.best, excluded.rating),
      games = x.games + 1, wins = x.wins + excluded.wins, draws = x.draws + excluded.draws, losses = x.losses + excluded.losses, played_at = now();
  end loop;
  perform private.send(events);
  return true;
exception when sqlstate 'P0001' then return false;
end $$;

-- A game begins: the searches, the invitation or the finished game it comes from are consumed with it, or nothing happens.
create function public.srv_start(s jsonb, cat text, is_live boolean, d bigint, take text[], challenge text, parent jsonb, events jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare w text := s#>>'{white,id}'; b text := s#>>'{black,id}'; n int;
begin
  if take is not null then
    perform 1 from private.seeks where member = any (take) order by member for update;
    delete from private.seeks where member = any (take);
    get diagnostics n = row_count;
    if n <> cardinality(take) then raise exception 'taken' using errcode = 'P0001'; end if;
  end if;
  if challenge is not null then
    delete from private.challenges where id = challenge and expires > now();
    if not found then raise exception 'taken' using errcode = 'P0001'; end if;
  end if;
  if parent is not null then
    update private.games set state = parent->'state', version = version + 1 where id = parent->>'id' and version = (parent->>'version')::int;
    if not found then raise exception 'taken' using errcode = 'P0001'; end if;
  end if;
  insert into private.games (id, white, black, state, category, rated, live, due) values (s->>'id', w, b, s, cat, (s->>'rated')::boolean, is_live, private.at(d));
  delete from private.seeks where member in (w, b) and is_live;
  update private.members set whites = whites + case when id = w then 1 else -1 end, recent = (array[case when id = w then b else w end] || recent)[1:5] where id in (w, b);
  if not is_live then
    perform private.notify(user_id, 'game', case when id = w then (select user_id from private.members where id = b) else (select user_id from private.members where id = w) end, s->>'id') from private.members where id in (w, b) and user_id is not null;
  end if;
  perform private.send(events);
  return true;
exception when sqlstate 'P0001' then return false;
end $$;

-- Live searches are forgotten after fifteen silent seconds, slow ones after three days.
create function public.srv_seek(m text, p text, s jsonb, r real, dev real) returns jsonb language plpgsql security definer set search_path = '' as $$
declare slow boolean := s->>'timeControl' like '%d'; u uuid;
begin
  insert into private.seeks as k (member, pool, setup, rating, deviation) values (m, p, s, r, dev)
  on conflict (member) do update set pool = p, setup = s, rating = r, deviation = dev, seen = now(), since = case when k.pool = p then k.since else now() end;
  delete from private.seeks where seen < now() - case when setup->>'timeControl' like '%d' then interval '3 days' else interval '15 seconds' end;
  select user_id into u from private.members where id = m;
  return (select coalesce(jsonb_agg(jsonb_build_object('member', k.member, 'setup', k.setup, 'rating', k.rating, 'deviation', k.deviation, 'since', private.ms(k.since), 'whites', x.whites, 'recent', x.recent, 'name', f.name, 'ratings', case when f.id is null then '{}'::jsonb else private.rating_of(f.id) end) order by k.since), '[]'::jsonb)
    from private.seeks k join private.members x on x.id = k.member left join private.profiles f on f.id = x.user_id
    where k.pool = p and (k.member = m or u is null or x.user_id is null or not private.blocked(u, x.user_id)));
end $$;
create function public.srv_unseek(m text) returns void language sql security definer set search_path = '' as $$ delete from private.seeks where member = m $$;

create function public.srv_challenge_put(c jsonb, until bigint, events jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare h text := c#>>'{from,id}'; t text := c#>>'{to,id}'; hu uuid; tu uuid;
begin
  select user_id into hu from private.members where id = h;
  if t is not null then
    select user_id into tu from private.members where id = t;
    if tu is null or (hu is not null and private.blocked(hu, tu)) then return false; end if;
  end if;
  -- One open link at a time, and one invitation per person.
  delete from private.challenges where host = h and target is not distinct from t;
  insert into private.challenges (id, host, target, view, expires) values (c->>'id', h, t, c, private.at(until));
  if tu is not null then perform private.notify(tu, 'challenge', hu, c->>'id'); end if;
  perform private.send(events);
  return true;
end $$;
create function public.srv_challenge(c text) returns jsonb language sql stable security definer set search_path = '' as $$ select view from private.challenges where id = c and expires > now() $$;
create function public.srv_challenge_end(c text, events jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin delete from private.challenges where id = c; if found then perform private.send(events); end if; end $$;
create function public.srv_profile(u text) returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('name', p.name, 'ratings', private.rating_of(p.id)) from private.members m join private.profiles p on p.id = m.user_id where m.id = u $$;
create function public.srv_due() returns jsonb language sql stable security definer set search_path = '' as $$ select coalesce(jsonb_agg(id), '[]'::jsonb) from (select id from private.games where not over and due < now() - interval '2 seconds' order by due limit 40) x $$;

-- For everyone ----------------------------------------------------------------------------------------------------

-- "I am still here", the server's time, and where a game stands: a lost message is noticed within seconds.
create function public.touch(box text, game text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m text;
begin
  update private.members set seen = now() where inbox = box returning id into m;
  return jsonb_build_object('now', private.ms(clock_timestamp()), 'known', m is not null, 'game', (select jsonb_build_object('version', g.version, 'over', g.over,
    'w', coalesce((select private.ms(seen) from private.members where id = g.white), 0), 'b', coalesce((select private.ms(seen) from private.members where id = g.black), 0)) from private.games g where g.id = touch.game));
end $$;

create function private.card(g private.games, viewer uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'white', g.state->'white', 'black', g.state->'black',
    'avatars', jsonb_build_object('w', (select avatar from private.profiles where id::text = g.white), 'b', (select avatar from private.profiles where id::text = g.black)),
    'timeControl', g.state->'timeControl', 'category', g.category, 'rated', g.rated, 'outcome', g.state->'outcome', 'change', g.state->'ratingChange', 'plies', jsonb_array_length(g.state->'moves'), 'at', private.ms(coalesce(g.ended_at, g.created_at)),
    'kudos', (select count(*) from private.kudos where game = g.id), 'liked', exists (select 1 from private.kudos where game = g.id and user_id = viewer))
$$;

create function public.player(n text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'bio', p.bio, 'since', private.ms(p.created_at),
    'online', exists (select 1 from private.members where user_id = p.id and seen > now() - interval '40 seconds'),
    'playing', (select g.id from private.games g where not g.over and g.live and (g.white = p.id::text or g.black = p.id::text) order by g.created_at desc limit 1),
    'ratings', private.rating_of(p.id),
    'followers', (select count(*) from private.follows where followed = p.id), 'following', (select count(*) from private.follows where follower = p.id),
    'you', jsonb_build_object('follows', exists (select 1 from private.follows where follower = (select auth.uid()) and followed = p.id), 'followed', exists (select 1 from private.follows where follower = p.id and followed = (select auth.uid())), 'blocks', exists (select 1 from private.blocks where blocker = (select auth.uid()) and blocked = p.id)))
  from private.profiles p where lower(p.name) = lower(n)
$$;
create function public.player_games(n text, before bigint default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x::private.games, (select auth.uid())) order by x.ended_at desc), '[]'::jsonb) from (
    select g.* from private.games g join private.profiles p on lower(p.name) = lower(n) where g.over and (g.white = p.id::text or g.black = p.id::text) and g.state#>>'{outcome,result}' <> '*'
      and g.ended_at < coalesce(private.at(before), 'infinity') order by g.ended_at desc limit 20) x
$$;
create function public.find_players(q text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'avatar', avatar)), '[]'::jsonb) from (
    select name, avatar from private.profiles where length(q) >= 2 and lower(name) like '%' || replace(replace(replace(lower(left(q, 20)), '\', '\\'), '%', '\%'), '_', '\_') || '%' order by position(lower(q) in lower(name)), length(name), name limit 12) x
$$;
-- Settled ratings only, played within three months.
create function public.ranking(cat text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'avatar', avatar, 'rating', round(rating), 'games', games) order by rating desc), '[]'::jsonb) from (
    select p.name, p.avatar, r.rating, r.games from private.ratings r join private.profiles p on p.id = r.user_id where r.category = cat and r.deviation <= 110 and r.played_at > now() - interval '90 days' order by r.rating desc limit 100) x
$$;
-- Games being played by people with an account.
create function public.live_games() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x::private.games, null)), '[]'::jsonb) from (
    select g.* from private.games g where not g.over and g.live and g.due > now() and jsonb_array_length(g.state->'moves') >= 2 and (g.state#>>'{white,guest}')::boolean is false and (g.state#>>'{black,guest}')::boolean is false
    order by coalesce((g.state#>>'{white,rating}')::real, 0) + coalesce((g.state#>>'{black,rating}')::real, 0) desc limit 12) x
$$;

-- For people with an account --------------------------------------------------------------------------------------

create function private.me() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := (select auth.uid());
begin if u is null or not exists (select 1 from private.profiles where id = u) then raise exception 'account needed' using errcode = '42501'; end if; return u; end $$;

create function public.my_profile() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'bio', p.bio, 'since', private.ms(p.created_at), 'ratings', private.rating_of(p.id), 'unread', (select count(*) from private.notifications where user_id = p.id and not read))
  from private.profiles p where p.id = (select auth.uid())
$$;
create function public.save_profile(a text, b text) returns void language sql security definer set search_path = '' as $$ update private.profiles set avatar = left(a, 40), bio = left(regexp_replace(trim(b), '\s+', ' ', 'g'), 160) where id = private.me() $$;
create function public.follow(n text, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me(); o uuid;
begin
  select id into o from private.profiles where lower(name) = lower(n);
  if o is null or o = u then return; end if;
  if not yes then delete from private.follows where follower = u and followed = o; return; end if;
  if private.blocked(u, o) or not private.hit('follow:' || u, 60, 3600) then raise exception 'refused' using errcode = '42501'; end if;
  insert into private.follows (follower, followed) values (u, o) on conflict do nothing;
  if found then perform private.notify(o, 'follow', u, null); end if;
end $$;
create function public.block(n text, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me(); o uuid;
begin
  select id into o from private.profiles where lower(name) = lower(n);
  if o is null or o = u then return; end if;
  if not yes then delete from private.blocks where blocker = u and blocked = o; return; end if;
  insert into private.blocks values (u, o) on conflict do nothing;
  delete from private.follows where (follower = u and followed = o) or (follower = o and followed = u);
  delete from private.challenges where (host = u::text and target = o::text) or (host = o::text and target = u::text);
end $$;
create function public.report(n text, why text, game text default null, more text default '') returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me(); o uuid;
begin
  if not private.hit('report:' || u, 10, 86400) then raise exception 'refused' using errcode = '42501'; end if;
  select id into o from private.profiles where lower(name) = lower(n);
  insert into private.reports (reporter, target, target_name, game, reason, details) values (u, o, left(n, 40), left(game, 40), why, left(coalesce(more, ''), 1000));
end $$;
create function public.applaud(g text, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me();
begin
  if not yes then delete from private.kudos where game = g and user_id = u; return; end if;
  if not exists (select 1 from private.games where id = g and over) or not private.hit('kudos:' || u, 200, 3600) then return; end if;
  insert into private.kudos (game, user_id) values (g, u) on conflict do nothing;
  if found then perform private.notify(x.id, 'kudos', u, g) from private.profiles x join private.games y on y.id = g and x.id::text in (y.white, y.black); end if;
end $$;
create function public.friends() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'online', m.seen > now() - interval '40 seconds', 'seen', private.ms(m.seen),
    'playing', (select g.id from private.games g where not g.over and g.live and g.due > now() and (g.white = p.id::text or g.black = p.id::text) limit 1)) order by m.seen desc), '[]'::jsonb)
  from private.follows f join private.profiles p on p.id = f.followed join private.members m on m.user_id = p.id where f.follower = (select auth.uid())
$$;
create function public.feed(before bigint default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x::private.games, (select auth.uid())) order by x.ended_at desc), '[]'::jsonb) from (
    select g.* from private.games g where g.over and g.state#>>'{outcome,result}' <> '*' and g.ended_at < coalesce(private.at(before), 'infinity')
      and (g.white in (select followed::text from private.follows where follower = (select auth.uid())) or g.black in (select followed::text from private.follows where follower = (select auth.uid())))
    order by g.ended_at desc limit 20) x
$$;
create function public.notices() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me(); out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'name', p.name, 'avatar', p.avatar, 'ref', x.ref, 'at', private.ms(x.created_at), 'read', x.read, 'open', x.kind <> 'challenge' or exists (select 1 from private.challenges c where c.id = x.ref and c.expires > now())) order by x.id desc), '[]'::jsonb)
    into out from (select * from private.notifications where user_id = u order by id desc limit 50) x left join private.profiles p on p.id = x.actor;
  update private.notifications set read = true where user_id = u and not read;
  return out;
end $$;
create function public.vault_push(items jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := private.me();
begin
  if jsonb_array_length(items) > 200 or not private.hit('vault:' || u, 120, 3600) then raise exception 'refused' using errcode = '42501'; end if;
  if (select count(*) from private.vault where user_id = u) > 20000 then raise exception 'full' using errcode = '53400'; end if;
  insert into private.vault (user_id, kind, id, data) select distinct on (i->>'kind', i->>'id') u, i->>'kind', i->>'id', i->'data' from jsonb_array_elements(items) i
  on conflict (user_id, kind, id) do update set data = excluded.data, at = clock_timestamp();
end $$;
create function public.vault_drop(k text, i text) returns void language sql security definer set search_path = '' as $$ delete from private.vault where user_id = private.me() and kind = k and id = i $$;
create function public.vault_pull(since bigint default 0) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'id', id, 'data', data, 'at', private.ms(at)) order by at), '[]'::jsonb) from (
    select * from private.vault where user_id = (select auth.uid()) and at > private.at(since) order by at limit 500) x
$$;

-- Who may call what -----------------------------------------------------------------------------------------------

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as name from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.name like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig);
    elsif f.name in ('touch', 'player', 'player_games', 'find_players', 'ranking', 'live_games') then execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.name in ('my_profile', 'save_profile', 'follow', 'block', 'report', 'applaud', 'friends', 'feed', 'notices', 'vault_push', 'vault_drop', 'vault_pull') then execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- People may listen to channels whose name they know. Without an insert policy, only the server speaks.
create policy "listen" on realtime.messages for select to anon, authenticated using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) ~ '^(inbox|game|challenge):[A-Za-z0-9_-]+$');
