-- Shared across family devices. Never include audio in the regular day payload.
create table hamood_day.narrations (
 fid uuid not null references hamood_day.families on delete cascade,
 phrase text not null check(phrase ~ '^[0-9a-f]{64}$'),
 ticket uuid not null,
 reserved timestamptz not null default now(),
 retry_at timestamptz not null default now()+interval '2 minutes',
 clip jsonb,
 primary key(fid,phrase)
);
alter table hamood_day.narrations enable row level security;
revoke all on hamood_day.narrations from public,anon,authenticated;

create function hamood_day.narrate(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; family_id uuid; op text:=p->>'op'; k text:=p->>'phrase';
 item hamood_day.narrations; ticket_id uuid;
begin
 -- dispatch authenticates the gateway and locks the family row.
 st:=hamood_day.dispatch(jsonb_build_object('op','read','token',p->>'token'));
 if (st->>'session') is distinct from (p->>'session') or coalesce(st->>'role','') not in ('adult','child')
 then raise exception 'FORBIDDEN';end if;
 if st->>'role'='adult' then family_id:=(st#>>'{me,fid}')::uuid;
 else select child_family into strict family_id from hamood_day.sessions where id=(st->>'session')::uuid;end if;
 if op='list' then
  return jsonb_build_object('ready',coalesce((select jsonb_agg(phrase) from hamood_day.narrations where fid=family_id and clip is not null),'[]'::jsonb));
 end if;
 if k is null or k !~ '^[0-9a-f]{64}$' then raise exception 'INVALID';end if;
 select * into item from hamood_day.narrations where fid=family_id and phrase=k for update;
 if op='listen' then return jsonb_build_object('clip',item.clip);end if;
 if st->>'role'<>'adult' then raise exception 'FORBIDDEN';end if;
 if item.clip is not null then return '{"ready":true}';end if;
 if op='reserve' then
  if item.retry_at>now() then return '{"waiting":true}';end if;
  if (select count(*) from hamood_day.narrations where fid=family_id and reserved>now()-interval '24 hours')>=50
    or (select count(*) from hamood_day.narrations where fid=family_id and reserved>now()-interval '30 days')>=200
  then return '{"limited":true}';end if;
  ticket_id:=gen_random_uuid();
  insert into hamood_day.narrations(fid,phrase,ticket) values(family_id,k,ticket_id)
  on conflict(fid,phrase) do update set ticket=excluded.ticket,reserved=now(),retry_at=excluded.retry_at;
  return jsonb_build_object('ticket',ticket_id,'fid',family_id);
 end if;
 if item.ticket is null or (item.ticket::text is distinct from (p->>'ticket')) then raise exception 'CONFLICT';end if;
 if op='failed' then
  update hamood_day.narrations set retry_at=now()+interval '1 hour' where fid=family_id and phrase=k;
  return '{"waiting":true}';
 end if;
 if op<>'finish' or (p#>>'{clip,id}') is distinct from family_id::text or coalesce(length(p#>>'{clip,box}'),0) not between 2000 and 1450000
 then raise exception 'INVALID';end if;
 update hamood_day.narrations set clip=p->'clip' where fid=family_id and phrase=k;
 return '{"ready":true}';
end $$;
revoke all on function hamood_day.narrate(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.narrate(jsonb) to anon;
create function public.hamood_narrate(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.narrate(p)$$;
revoke all on function public.hamood_narrate(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_narrate(jsonb) to anon;
