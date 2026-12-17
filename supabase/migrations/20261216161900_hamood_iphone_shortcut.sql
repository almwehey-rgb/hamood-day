-- Store only the last access to each family's read-only shortcut. No app names.
create table hamood_day.phone_seen (
 fid uuid primary key references hamood_day.families(id) on delete cascade,
 link uuid not null,
 seen timestamptz not null default now()
);
alter table hamood_day.phone_seen enable row level security;
revoke all on table hamood_day.phone_seen from public,anon,authenticated;

-- The server first verifies the URL signature. Only return timing data for
-- the current day, never profiles, session credentials, goals or book data.
create function hamood_day.iphone_check(link_id uuid, touch boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d jsonb; family_id uuid; zone_name text; today text; seen_at timestamptz; periods jsonb;
begin
 if not exists(select 1 from hamood_day.gateway where digest=encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-hamood-key','UTF8')),'hex')) then
  raise exception 'FORBIDDEN' using errcode='42501';
 end if;
 select id,data into family_id,d from hamood_day.families where data#>>'{iphone,id}'=link_id::text;
 if not found then return '{"linked":false}'::jsonb; end if;
 if not touch then
  select seen into seen_at from hamood_day.phone_seen where fid=family_id and link=link_id;
  return jsonb_build_object('linked',true,'seen',seen_at);
 end if;
 zone_name:=d#>>'{config,zone}';
 today:=to_char(now() at time zone zone_name,'YYYY-MM-DD');
 select jsonb_object_agg(k,(
  select coalesce(jsonb_agg(jsonb_build_object('start',r->'start','end',r->'end','screen',r->>'id'='screen' or r->>'icon'='screen')),'[]'::jsonb)
  from jsonb_array_elements(v) r
 )) into periods from (values
  ('actual',coalesce(d->'days'->today,d->'exceptions'->today)),
  ('school',d#>'{config,school}'),('holiday',d#>'{config,holiday}')
 ) as plans(k,v) where jsonb_typeof(v)='array';
 insert into hamood_day.phone_seen as h(fid,link) values(family_id,link_id)
 on conflict(fid) do update set link=excluded.link,seen=now() where h.link<>excluded.link or h.seen<now()-interval '5 seconds';
 return jsonb_build_object('linked',true,'published',d->'published','iphone',d->'iphone','calendarMode',d->'calendarMode',
  'earlyWinter',d->'earlyWinter','date',today,'periods',periods,
  'config',jsonb_build_object('zone',zone_name,'week',d#>'{config,week}'));
end $$;
revoke all on function hamood_day.iphone_check(uuid,boolean) from public,anon,authenticated;
grant execute on function hamood_day.iphone_check(uuid,boolean) to anon;
create function public.hamood_iphone_check(link_id uuid,touch boolean) returns jsonb
 language sql security invoker set search_path='' as $$select hamood_day.iphone_check(link_id,touch)$$;
revoke all on function public.hamood_iphone_check(uuid,boolean) from public,anon,authenticated;
grant execute on function public.hamood_iphone_check(uuid,boolean) to anon;
