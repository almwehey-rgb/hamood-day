-- Only an empty refresh hint per linked device. All actual reads still need the session cookie.
create or replace function hamood_day.notify_child_revision() returns trigger
language plpgsql security definer set search_path='' as $$
declare channel text;
begin
 for channel in
  select 'hd-'||encode(sha256(convert_to('hamood-live-v1:'||s.digest||':'||s.id::text,'UTF8')),'hex')
  from hamood_day.sessions s
  where s.child_family=new.id and s.uid is null and s.expires>now()
 loop
  perform realtime.send('{}'::jsonb,'sync',channel,false);
 end loop;
 return new;
exception when others then
 -- Realtime is optional. A transient outage must not block saving changes.
 raise warning 'Hamood realtime signal unavailable (%)',SQLSTATE;
 return new;
end $$;
revoke all on function hamood_day.notify_child_revision() from public,anon,authenticated;
create trigger hamood_child_signal after update of rev on hamood_day.families
for each row when (new.rev is distinct from old.rev)
execute function hamood_day.notify_child_revision();
