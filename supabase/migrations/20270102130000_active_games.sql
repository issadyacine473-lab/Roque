-- The moves of slow games go with the list, so that the engine can stay off their current position.
create or replace function public.srv_member(m text, u uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p private.profiles; box text;
begin
  if u is not null then
    select * into p from private.profiles where id = u;
    if p.id is null then return null; end if;
  end if;
  insert into private.members (id, user_id) values (m, u) on conflict (id) do update set seen = now() returning inbox into box;
  return jsonb_build_object('inbox', box, 'name', p.name, 'avatar', p.avatar, 'ratings', case when u is null then '{}'::jsonb else private.rating_of(u) end,
    'unread', (select count(*) from private.notifications where user_id = u and not read),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'live', live, 'due', private.ms(due), 'foe', case when white = m then state->'black' else state->'white' end, 'timeControl', state->'timeControl',
      'yours', coalesce(state#>>'{clock,running}', case when (jsonb_array_length(state->'moves') % 2 = 0) = (split_part(state->>'startFen', ' ', 2) = 'w') then 'w' else 'b' end) = case when white = m then 'w' else 'b' end,
      'line', case when live then null else jsonb_build_object('fen', state->'startFen', 'chess960', state->>'variant' = 'chess960', 'moves', state->'moves') end) order by due), '[]'::jsonb) from private.games where not over and (white = m or black = m)),
    'challenges', (select coalesce(jsonb_agg(view), '[]'::jsonb) from private.challenges where (host = m or target = m) and expires > now()));
end $$;
revoke all on function public.srv_member(text, uuid) from public, anon, authenticated;
grant execute on function public.srv_member(text, uuid) to service_role;

-- The face shown beside the board is the one its owner chose.
create or replace function public.srv_profile(u text) returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('name', p.name, 'avatar', p.avatar, 'ratings', private.rating_of(p.id)) from private.members m join private.profiles p on p.id = m.user_id where m.id = u $$;
