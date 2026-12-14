create table hamood_day.companion (
 fid uuid primary key references hamood_day.families on delete cascade,
 pin text, failures int not null default 0, locked_until timestamptz, last_seen timestamptz
);
create table hamood_day.alert_devices (
 sid uuid primary key references hamood_day.sessions on delete cascade,
 fid uuid not null references hamood_day.families on delete cascade, box jsonb not null,
 endpoint text not null unique, updated timestamptz default now()
);
create index on hamood_day.alert_devices(fid);
create table hamood_day.greetings (
 fid uuid references hamood_day.families on delete cascade, id uuid, author uuid not null,
 due timestamptz not null, clip jsonb not null, primary key(fid,id)
);
alter table hamood_day.companion enable row level security;
alter table hamood_day.alert_devices enable row level security;
alter table hamood_day.greetings enable row level security;
revoke all on hamood_day.companion,hamood_day.alert_devices,hamood_day.greetings from public,anon,authenticated;

create function hamood_day.companion_call(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; fam uuid; adult boolean; op text:=p->>'op'; device uuid;
 settings hamood_day.companion; result jsonb; due_at timestamptz; msg uuid;
begin
 -- Reuse the gateway check, verified identity and family row lock.
 st:=hamood_day.voice_call(jsonb_build_object('op','read','token',p->>'token'));
 if st->>'role'='setup' and op='read' then return st; end if;
 if coalesce(st->>'role','') not in ('adult','child') then raise exception 'FORBIDDEN'; end if;
 adult:=st->>'role'='adult'; device:=(st->>'session')::uuid;
 if adult then fam:=(st#>>'{me,fid}')::uuid;
 else select child_family into strict fam from hamood_day.sessions where id=device;end if;
 if op='read' then
  if not adult and p->>'active'='true' then
   insert into hamood_day.companion(fid,last_seen) values(fam,now())
    on conflict(fid) do update set last_seen=now() where hamood_day.companion.last_seen is null or hamood_day.companion.last_seen<now()-interval '30 seconds';
  end if;
  delete from hamood_day.greetings where fid=fam and due<=now()-interval '7 days';
  select * into settings from hamood_day.companion where fid=fam;
  select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'due',floor(extract(epoch from g.due)*1000),'sender',coalesce(m.name,'')) order by g.due desc),'[]') into result
   from hamood_day.greetings g left join hamood_day.members m on m.uid=g.author and m.fid=g.fid
   where g.fid=fam and g.due>now()-interval '7 days' and (adult or g.due<=now());
  return st||jsonb_build_object('hasPin',settings.pin is not null,'lastSeen',case when adult then settings.last_seen end,
   'subscribed',exists(select 1 from hamood_day.alert_devices where sid=device and fid=fam),'greetings',result);
 end if;
 if (p->>'session') is distinct from (st->>'session') then raise exception 'FORBIDDEN';end if;
 if op='setPin' and adult and st->>'owner'='true' then
  if p->>'pin' is not null and (p->>'pin')!~'^[0-9a-f]{64}$' then raise exception 'INVALID';end if;
  insert into hamood_day.companion(fid,pin) values(fam,p->>'pin')
   on conflict(fid) do update set pin=excluded.pin,failures=0,locked_until=null;
 elsif op='unlock' and not adult then
  select * into settings from hamood_day.companion where fid=fam;
  if settings.locked_until>now() then return '{"error":"RATE"}';end if;
  if settings.pin is not null and settings.pin is distinct from (p->>'pin') then
   update hamood_day.companion set failures=(failures+1)%5,locked_until=case when failures>=4 then now()+interval '5 minutes' end where fid=fam;
   return '{"error":"BAD_PIN"}';
  end if;
  update hamood_day.companion set failures=0,locked_until=null where fid=fam;
 elsif op='subscribe' then
  delete from hamood_day.alert_devices where sid=device or (fid=fam and endpoint=p->>'endpoint');
  if p->'box' is not null then
   if p#>>'{box,id}' is distinct from device::text or length(p#>>'{box,box}')>10000 then raise exception 'INVALID';end if;
   insert into hamood_day.alert_devices(sid,fid,box,endpoint) values(device,fam,p->'box',p->>'endpoint');
  end if;
 elsif op='targets' then
  select coalesce(jsonb_agg(jsonb_build_object('sid',d.sid,'box',d.box)),'[]') into result from
   (select a.sid,a.box from hamood_day.alert_devices a join hamood_day.sessions s on a.sid=s.id
    where a.fid=fam and s.expires>now() and
     (case when p->>'kind'='test' then a.sid=device
      when adult then s.child_family=fam
      else exists(select 1 from hamood_day.members m where m.uid=s.uid and m.fid=fam) end)
    order by a.updated desc limit 16) d;
  return jsonb_build_object('targets',result);
 elsif op='prune' then
  delete from hamood_day.alert_devices where fid=fam and sid=(p->>'sid')::uuid and box=p->'box';
 elsif op in ('greet','hear','drop') then
  msg:=(p->>'id')::uuid;
  if op='hear' then
   select clip into result from hamood_day.greetings where fid=fam and id=msg and due>now()-interval '7 days' and (adult or due<=now());
   if result is null then raise exception 'EXPIRED';end if;
   return jsonb_build_object('clip',result);
  end if;
  if not adult then raise exception 'FORBIDDEN';end if;
  delete from hamood_day.greetings where fid=fam and due<=now()-interval '7 days';
  if op='drop' then delete from hamood_day.greetings where fid=fam and id=msg;
  else
   due_at:=to_timestamp((p->>'due')::double precision/1000);
   if due_at not between now()-interval '5 minutes' and now()+interval '31 days' or
      (p#>>'{clip,id}') is distinct from fam::text or coalesce(length(p#>>'{clip,box}'),0) not between 2000 and 1280100 then raise exception 'INVALID';end if;
   if exists(select 1 from hamood_day.greetings where fid=fam and id=msg) then return '{"duplicate":true}';end if;
   if (select count(*) from hamood_day.greetings where fid=fam)>=12 then raise exception 'VOICE_FULL';end if;
   insert into hamood_day.greetings values(fam,msg,(st->>'actor')::uuid,due_at,p->'clip');
  end if;
 else raise exception 'FORBIDDEN';end if;
 if op in ('setPin','greet','drop') then update hamood_day.families set rev=rev+1 where id=fam;end if;
 return '{"ok":true}';
end $$;
revoke all on function hamood_day.companion_call(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.companion_call(jsonb) to anon;
create function public.hamood_companion(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.companion_call(p)$$;
revoke all on function public.hamood_companion(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_companion(jsonb) to anon;
