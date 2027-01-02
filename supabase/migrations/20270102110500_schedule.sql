-- Games whose clock ran out with nobody left to say so, and old rows. Skipped by the local stand-in, which has its own timer.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create function private.sweep() returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.games where not over and due < now() - interval '2 seconds') then
    perform net.http_post(url := (select value from private.config where key = 'function_url'), body := jsonb_build_object('t', 'sweep', 'secret', (select value from private.config where key = 'sweep_secret')), timeout_milliseconds := 20000);
  end if;
end $$;
create function private.tidy() returns void language sql security definer set search_path = '' as $$
  delete from private.hits where at < now() - interval '2 days';
  delete from private.expected where at < now() - interval '1 hour';
  delete from private.challenges where expires < now();
  delete from private.notifications where created_at < now() - interval '90 days';
  -- Guests leave no trace: an address nobody used for a month is forgotten, and so are games between guests.
  delete from private.members m where m.user_id is null and m.seen < now() - interval '30 days' and not exists (select 1 from private.games g where not g.over and m.id in (g.white, g.black));
  delete from private.games where over and ended_at < now() - interval '30 days' and (state#>>'{white,guest}')::boolean and (state#>>'{black,guest}')::boolean;
$$;
select cron.schedule('sweep', '* * * * *', 'select private.sweep()');
select cron.schedule('tidy', '17 3 * * *', 'select private.tidy()');
