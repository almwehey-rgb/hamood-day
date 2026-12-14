-- No reusable credentials in cron or in the HTTP body. A ticket can be used
-- once and only for the same local bedtime and still-linked child devices.
create table hamood_day.bedtime_jobs (
 fid uuid references hamood_day.families on delete cascade,
 day date not null, bed integer not null check (bed between 0 and 1439),
 digest text unique, created timestamptz not null default now(),
 primary key (fid,day,bed)
);
alter table hamood_day.bedtime_jobs enable row level security;
revoke all on hamood_day.bedtime_jobs from public,anon,authenticated;
create policy deny_clients on hamood_day.bedtime_jobs as restrictive for all to anon,authenticated using(false) with check(false);

create function hamood_day.bedtime_due(d jsonb,ts timestamptz)
returns table(day date,bed integer) language plpgsql stable security invoker set search_path='' as $$
declare t timestamp; mins integer;
begin
 if d->>'published' is distinct from 'true' or d->>'bedAlarm'='false' then return; end if;
 t:=ts at time zone (d#>>'{config,zone}');
 day:=t::date;
 bed:=case when d#>>'{flex,date}'=to_char(day,'YYYY-MM-DD')
  then (d#>>'{flex,bed}')::integer else (d#>>'{config,bed}')::integer end;
 mins:=extract(hour from t)::int*60+extract(minute from t)::int;
 if mins>=bed and mins<bed+2 then return next; end if;
exception when invalid_parameter_value or invalid_text_representation then return;
end $$;
revoke all on function hamood_day.bedtime_due(jsonb,timestamptz) from public,anon,authenticated;

create function hamood_day.schedule_bedtime() returns void
language plpgsql security invoker set search_path='' as $$
declare r record; ticket text;
begin
 delete from hamood_day.bedtime_jobs where created<now()-interval '2 days';
 for r in
  select f.id,b.day,b.bed from hamood_day.families f
  cross join lateral hamood_day.bedtime_due(f.data,now()) b
  where exists(select 1 from hamood_day.alert_devices a join hamood_day.sessions s on s.id=a.sid
   where a.fid=f.id and s.child_family=f.id and s.expires>now())
 loop
  ticket:=encode(extensions.gen_random_bytes(32),'hex');
  insert into hamood_day.bedtime_jobs(fid,day,bed,digest)
   values(r.id,r.day,r.bed,encode(sha256(convert_to(ticket,'UTF8')),'hex'))
   on conflict do nothing;
  if found then
   perform net.http_post(url:='https://hamood-day.vercel.app/api/day',
    body:=jsonb_build_object('op','bedtimeTick','ticket',ticket),timeout_milliseconds:=15000);
  end if;
 end loop;
end $$;
revoke all on function hamood_day.schedule_bedtime() from public,anon,authenticated;

create function hamood_day.claim_bedtime(ticket_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare job hamood_day.bedtime_jobs; targets jsonb;
begin
 if not exists(select 1 from hamood_day.gateway where digest=encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-hamood-key','UTF8')),'hex')) then
  raise exception 'FORBIDDEN' using errcode='42501';
 end if;
 update hamood_day.bedtime_jobs set digest=null
 where digest=ticket_hash and created>=now()-interval '90 seconds' returning * into job;
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('sid',a.sid,'box',a.box)),'[]'::jsonb)
 into targets from hamood_day.alert_devices a
 join hamood_day.sessions s on s.id=a.sid and s.child_family=job.fid and s.expires>now()
 join hamood_day.families f on f.id=job.fid
 cross join lateral hamood_day.bedtime_due(f.data,now()) b
 where a.fid=job.fid and b.day=job.day and b.bed=job.bed;
 return jsonb_build_object('ok',true,'targets',targets);
end $$;
revoke all on function hamood_day.claim_bedtime(text) from public,anon,authenticated;
grant execute on function hamood_day.claim_bedtime(text) to anon;
create function public.hamood_bedtime_claim(ticket_hash text) returns jsonb
language sql security invoker set search_path='' as $$select hamood_day.claim_bedtime(ticket_hash)$$;
revoke all on function public.hamood_bedtime_claim(text) from public,anon,authenticated;
grant execute on function public.hamood_bedtime_claim(text) to anon;

select cron.schedule('hamood_day_bedtime','* * * * *','select hamood_day.schedule_bedtime();');
