-- Private encrypted illustrations. Only small readiness flags sync with the day.
create table hamood_day.story_art (
 fid uuid not null references hamood_day.families on delete cascade,
 book uuid not null, sheet smallint not null check(sheet between 0 and 5),
 claim uuid not null, started timestamptz not null default now(),
 sealed jsonb,
 primary key(fid,book,sheet)
);
alter table hamood_day.story_art enable row level security;
revoke all on hamood_day.story_art from public,anon,authenticated;

create function hamood_day.story_picture(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; fam uuid; op text:=p->>'op'; bid uuid:=(p->>'book')::uuid;
 part smallint:=(p->>'sheet')::smallint; ticket uuid:=(p->>'claim')::uuid;
 idx int; flags jsonb; slot hamood_day.story_art;
begin
 -- Existing dispatcher verifies server header, member, session and locks family.
 st:=hamood_day.dispatch(jsonb_build_object('op','read','token',p->>'token'));
 if st->>'session' is null or (st->>'session') is distinct from (p->>'session')
  or coalesce(st->>'role','') not in ('adult','child') then raise exception 'FORBIDDEN'; end if;
 if st->>'role'='adult' then fam:=(st#>>'{me,fid}')::uuid;
 else select child_family into strict fam from hamood_day.sessions where id=(st->>'session')::uuid;end if;
 select (ord-1)::int, coalesce(b#>'{story,2,art}','{}'::jsonb) into idx,flags
 from jsonb_array_elements(st#>'{data,aiBooks}') with ordinality as items(b,ord)
 where b->>'id'=bid::text and b#>>'{story,2,kind}'='hamood-friends-v1';
 if idx is null or part is null or part not between 0 and 5 then raise exception 'INVALID';end if;
 select * into slot from hamood_day.story_art where fid=fam and book=bid and sheet=part;
 if op='load' then
  if slot.sealed is null or (st->>'role'='child' and (st#>>'{data,published}') is distinct from 'true') then raise exception 'FORBIDDEN';end if;
  return slot.sealed;
 end if;
 if st->>'role'<>'adult' or (st->>'owner') is distinct from 'true' or ticket is null then raise exception 'FORBIDDEN';end if;
 if op='reserve' then
  if (st#>>'{data,storyQuota,paused}')='true' then return '{"paused":true}';end if;
  if slot.sealed is not null then return '{"ready":true}';end if;
  if slot.claim=ticket or slot.started>now()-interval '130 seconds' then return '{"busy":true}';end if;
  delete from hamood_day.story_art s where fid=fam and not exists
   (select from jsonb_array_elements(st#>'{data,aiBooks}') b where b->>'id'=s.book::text);
  insert into hamood_day.story_art(fid,book,sheet,claim) values(fam,bid,part,ticket)
   on conflict(fid,book,sheet) do update set started=now(),claim=ticket;
  return '{"reserved":true}';
 end if;
 if slot.claim is distinct from ticket or slot.sealed is not null then raise exception 'CONFLICT';end if;
 if op='pause' then
  update hamood_day.families set data=jsonb_set(data,'{storyQuota}',coalesce(data->'storyQuota','{}'::jsonb)||'{"paused":true}'::jsonb),rev=rev+1 where id=fam;
  return '{"paused":true}';
 end if;
 if op='save' then
  if (p#>>'{sealed,id}') is distinct from fam::text or coalesce(length(p#>>'{sealed,box}'),0) not between 300 and 3200100 then raise exception 'INVALID';end if;
  update hamood_day.story_art set sealed=p->'sealed' where fid=fam and book=bid and sheet=part;
  flags:=flags||jsonb_build_object(part::text,true);
  update hamood_day.families set data=jsonb_set(data,array['aiBooks',idx::text,'story','2','art'],flags),rev=rev+1 where id=fam;
  return '{"ready":true}';
 end if;
 raise exception 'INVALID';
end $$;
revoke all on function hamood_day.story_picture(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.story_picture(jsonb) to anon;
create function public.hamood_story_picture(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.story_picture(p)$$;
revoke all on function public.hamood_story_picture(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_story_picture(jsonb) to anon;
