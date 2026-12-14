create table hamood_day.voice_tasks (
 fid uuid not null references hamood_day.families on delete cascade,
 id uuid not null, label text not null check(char_length(label) between 1 and 60),
 points smallint not null check(points between 1 and 5),
 creator uuid not null, created timestamptz not null default now(),
 status text not null default 'open' check(status in ('open','pending','approved','retry')),
 clip jsonb, revision int not null default 1,
 approved timestamptz, reviewer uuid,
 primary key(fid,id),
 check ((status='approved' and clip is null and approved is not null) or
        (status<>'approved' and clip is not null and approved is null))
);
alter table hamood_day.voice_tasks enable row level security;
revoke all on hamood_day.voice_tasks from public,anon,authenticated;

-- Recurring reads carry metadata only. Reuse the gateway, account and session
-- checks and the family row lock before any access to recorded audio.
create function hamood_day.voice_call(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; family_id uuid; adult boolean; op text:=p->>'op';
 task_id uuid; task hamood_day.voice_tasks; caller uuid; listing jsonb;
begin
 st:=hamood_day.dispatch(jsonb_build_object('op','read','token',p->>'token'));
 if st->>'role'='setup' and op='read' then return st;end if;
 if st->>'role' not in ('adult','child') then raise exception 'FORBIDDEN';end if;
 adult:=st->>'role'='adult';
 caller:=(st->>'actor')::uuid;
 if adult then family_id:=(st#>>'{me,fid}')::uuid;
 else select child_family into strict family_id from hamood_day.sessions where id=(st->>'session')::uuid;end if;
 if op='read' then
  select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'label',v.label,'points',v.points,'status',v.status,'revision',v.revision)
    order by (v.status='approved'),v.created desc),'[]'::jsonb) into listing
    from hamood_day.voice_tasks v where v.fid=family_id and (v.approved is null or v.approved>now()-interval '12 hours');
  return st||jsonb_build_object('voices',listing);
 end if;
 if (st->>'session') is distinct from (p->>'session') then raise exception 'FORBIDDEN';end if;
 task_id:=(p->>'id')::uuid;
 select * into task from hamood_day.voice_tasks where fid=family_id and id=task_id for update;
 if op='create' then
  if not adult then raise exception 'FORBIDDEN'; end if;
  if task.id is not null then
   if task.creator=caller then return '{"ok":true}';end if;
   raise exception 'CONFLICT';
  end if;
  if (select count(*) from hamood_day.voice_tasks where fid=family_id and approved is null)>=10 then raise exception 'VOICE_FULL';end if;
  if (p#>>'{clip,id}') is distinct from family_id::text or coalesce(length(p#>>'{clip,box}'),0) not between 2000 and 1280100 then raise exception 'INVALID';end if;
  insert into hamood_day.voice_tasks(fid,id,label,points,creator,clip)
    values(family_id,task_id,btrim(p->>'label'),(p->>'points')::smallint,caller,p->'clip');
 else
  if task.id is null or task.status='approved' then raise exception 'EXPIRED';end if;
  if op='listen' then return jsonb_build_object('clip',task.clip);end if;
  if task.revision is distinct from (p->>'revision')::int then raise exception 'ALREADY_REVIEWED';end if;
  if op='submit' and not adult and task.status in ('open','retry') then
    update hamood_day.voice_tasks set status='pending',revision=revision+1 where fid=family_id and id=task_id;
  elsif op='remove' and adult then
    delete from hamood_day.voice_tasks where fid=family_id and id=task_id;
  elsif op='retry' and adult and task.status='pending' then
    update hamood_day.voice_tasks set status='retry',revision=revision+1 where fid=family_id and id=task_id;
  elsif op='approve' and adult and task.status='pending' then
    insert into hamood_day.ledger(fid,source,kind,amount,actor,reason)
     select family_id,'voice.'||task_id::text||'.'||i,'earn',1,caller,task.label from generate_series(1,task.points) i;
    update hamood_day.families set data=jsonb_set(data,'{balance}',to_jsonb((data->>'balance')::int+task.points)) where id=family_id;
    update hamood_day.voice_tasks set status='approved',clip=null,approved=now(),reviewer=caller,revision=revision+1 where fid=family_id and id=task_id;
  else raise exception 'FORBIDDEN'; end if;
 end if;
 update hamood_day.families set rev=rev+1 where id=family_id;
 return '{"ok":true}';
end $$;
revoke all on function hamood_day.voice_call(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.voice_call(jsonb) to anon;
create function public.hamood_voice(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.voice_call(p)$$;
revoke all on function public.hamood_voice(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_voice(jsonb) to anon;
