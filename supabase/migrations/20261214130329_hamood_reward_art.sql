-- Encrypted thumbnails stay out of the frequently synced family payload.
create table hamood_day.reward_art (
 fid uuid not null references hamood_day.families on delete cascade,
 art_id text not null check (art_id ~ '^pic-[a-f0-9]{32}$'),
 created timestamptz not null default now(),
 sealed jsonb not null,
 primary key(fid,art_id)
);
create table hamood_day.reward_draws (
 fid uuid not null references hamood_day.families on delete cascade,
 started timestamptz not null default now(),
 exhausted boolean not null default false,
 primary key(fid,started)
);
alter table hamood_day.reward_art enable row level security;
alter table hamood_day.reward_draws enable row level security;
revoke all on hamood_day.reward_art,hamood_day.reward_draws from public,anon,authenticated;

create function hamood_day.reward_picture(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; family_id uuid; op text:=p->>'op'; k text:=p->>'id';
begin
 -- dispatch verifies the server secret, session expiry and membership and locks the family.
 st:=hamood_day.dispatch(jsonb_build_object('op','read','token',p->>'token'));
 if (st->>'session') is distinct from (p->>'session') or coalesce(st->>'role','') not in ('adult','child')
 then raise exception 'FORBIDDEN';end if;
 if st->>'role'='adult' then family_id:=(st#>>'{me,fid}')::uuid;
 else select child_family into strict family_id from hamood_day.sessions where id=(st->>'session')::uuid;end if;
 if op='load' then
  if st->>'role'='child' and not exists (
   select from jsonb_array_elements(st#>'{data,config,rewards}') r where r->>'icon'=k and r->>'active'='true'
   union all select from jsonb_array_elements(st#>'{data,orders}') o where o#>>'{reward,icon}'=k and o->>'state'<>'cancelled'
  ) then raise exception 'FORBIDDEN';end if;
  return (select sealed from hamood_day.reward_art where fid=family_id and art_id=k);
 end if;
 if st->>'role'<>'adult' then raise exception 'FORBIDDEN';end if;
 if op='save' then
  if (p#>>'{sealed,id}') is distinct from family_id::text or coalesce(length(p#>>'{sealed,box}'),0) not between 300 and 160100
  then raise exception 'INVALID';end if;
  if (select count(*) from hamood_day.reward_art where fid=family_id and created>now()-interval '24 hours')>=60
  then raise exception 'RATE';end if;
  delete from hamood_day.reward_art a where fid=family_id and created<now()-interval '7 days'
    and not exists(select from jsonb_array_elements(st#>'{data,config,rewards}') r where r->>'icon'=a.art_id)
    and not exists(select from jsonb_array_elements(st#>'{data,rewardMemory}') r where r->>'icon'=a.art_id)
    and not exists(select from jsonb_array_elements(st#>'{data,orders}') o where o#>>'{reward,icon}'=a.art_id);
  insert into hamood_day.reward_art(fid,art_id,sealed) values(family_id,k,p->'sealed');
  return jsonb_build_object('icon',k);
 end if;
 if (st->>'owner') is distinct from 'true' then raise exception 'FORBIDDEN';end if;
 if op='pause' then
  update hamood_day.reward_draws set exhausted=true where fid=family_id;
  return '{"paused":true}';
 end if;
 if op='reserve' then
  if exists(select from hamood_day.reward_draws where fid=family_id and exhausted)
  then return '{"paused":true}';end if;
  if (select count(*) from hamood_day.reward_draws where fid=family_id and started>now()-interval '24 hours')>=5
  then return '{"limited":true}';end if;
  insert into hamood_day.reward_draws(fid) values(family_id);
  return '{"reserved":true}';
 end if;
 raise exception 'INVALID';
end $$;
revoke all on function hamood_day.reward_picture(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.reward_picture(jsonb) to anon;
create function public.hamood_reward_picture(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.reward_picture(p)$$;
revoke all on function public.hamood_reward_picture(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_reward_picture(jsonb) to anon;
