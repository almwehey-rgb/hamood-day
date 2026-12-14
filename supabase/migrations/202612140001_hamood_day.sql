-- This schema is intentionally not a PostgREST exposed schema.
create schema hamood_day;
revoke all on schema hamood_day from public,anon,authenticated;
create table hamood_day.gateway (digest text primary key);
create table hamood_day.families (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null,
 data jsonb not null, rev bigint not null default 1, check((data->>'balance')::int>=0)
);
create table hamood_day.members (
 uid uuid primary key references auth.users(id) on delete cascade,
 fid uuid references hamood_day.families on delete cascade not null,
 name text not null, locale text not null default 'ar', clock24 boolean default false
);
create index on hamood_day.members(fid);
create table hamood_day.sessions (
 id uuid primary key default gen_random_uuid(), digest text unique not null,
 uid uuid references auth.users on delete cascade, provider uuid,
 child_family uuid references hamood_day.families on delete cascade,
 expires timestamptz not null, created timestamptz default now(),
 check ((uid is null)<>(child_family is null))
);
create index on hamood_day.sessions(uid);
create index on hamood_day.sessions(child_family);
create table hamood_day.invites (
 id uuid primary key default gen_random_uuid(), fid uuid references hamood_day.families on delete cascade,
 email_digest text not null, digest text not null unique, expires timestamptz not null
);
create index on hamood_day.invites(fid);
create table hamood_day.history (
 fid uuid references hamood_day.families on delete cascade, actor uuid, event text, at timestamptz default now()
);
create index on hamood_day.history(fid);
create table hamood_day.ledger (
 fid uuid references hamood_day.families on delete cascade,
 source text not null, kind text not null, amount int not null, actor uuid not null, at timestamptz default now(), reason text,
 primary key(fid,kind,source),
 check ((kind='earn' and amount=1) or (kind='redeem' and amount<0) or (kind='refund' and amount>0) or (kind='correction' and abs(amount)=1 and length(reason)>0))
);
create table hamood_day.requests (
 fid uuid references hamood_day.families on delete cascade, rid uuid not null, actor text not null, digest text not null, created timestamptz default now(),primary key(fid,rid)
);
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='hamood_day' loop
 execute format('alter table hamood_day.%I enable row level security',t);
 end loop;
end $$;
revoke all on all tables in schema hamood_day from public,anon,authenticated;
-- Only digests of server-generated tokens reach the data layer.
create function hamood_day.dispatch(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 op text:=p->>'op'; s hamood_day.sessions; m hamood_day.members; f hamood_day.families;
 i hamood_day.invites; u auth.users; old_req hamood_day.requests; j jsonb:=p->'entry';
 actor text; other_id uuid; result jsonb; family_id uuid;
begin
 if not exists(select 1 from hamood_day.gateway where digest=encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-hamood-key','UTF8')),'hex')) then
  raise exception 'FORBIDDEN' using errcode='42501';
 end if;
 if op='ping' then return '{"ok":true}'; end if;
 if op='login' then
  select * into u from auth.users where id=(p->>'uid')::uuid and email_confirmed_at is not null and deleted_at is null;
  if u.id is null or not exists(select 1 from auth.sessions where id=(p->>'provider')::uuid and user_id=u.id) then raise exception 'AUTH_REQUIRED';end if;
  delete from hamood_day.sessions where digest=p->>'token' or expires<now();
  insert into hamood_day.sessions(uid,digest,provider,expires) values(u.id,p->>'newToken',(p->>'provider')::uuid,now()+interval '12 hours');
  return '{"ok":true}';
 end if;
 select * into s from hamood_day.sessions where digest=p->>'token' and expires>now();
 if s.id is null then raise exception 'AUTH_REQUIRED';end if;
 if op='logout' then delete from hamood_day.sessions where id=s.id;return '{"ok":true}';end if;
 if s.uid is not null then
  select * into u from auth.users where id=s.uid and deleted_at is null and email_confirmed_at is not null and (banned_until is null or banned_until<now());
  if u.id is null or not exists(select 1 from auth.sessions where id=s.provider and user_id=s.uid and (not_after is null or not_after>now())) then raise exception 'AUTH_REQUIRED';end if;
  select * into m from hamood_day.members where uid=s.uid;
 end if;
 family_id:=coalesce(m.fid,s.child_family);
 if family_id is null then
  if op='read' then return jsonb_build_object('role','setup','uid',s.uid);end if;
  if op='create' then
   insert into hamood_day.families(owner_id,data) values(s.uid,p->'data') returning id into family_id;
  elsif op='accept' then
   select * into i from hamood_day.invites where digest=p->>'invite' and expires>now();
   perform 1 from hamood_day.families where id=i.fid for update;
   delete from hamood_day.invites where id=i.id and expires>now() and email_digest=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex') returning fid into family_id;
   if family_id is null or (select count(*) from hamood_day.members where fid=family_id)>=2 then raise exception 'INVITE_EXPIRED';end if;
   update hamood_day.families set rev=rev+1 where id=family_id;
  else raise exception 'FORBIDDEN';end if;
  insert into hamood_day.members(uid,fid,name,locale) values(s.uid,family_id,p->>'name',p->>'locale');
  update hamood_day.sessions set digest=p->>'newToken' where id=s.id;
  insert into hamood_day.history values(family_id,s.uid,op,now());
  return '{"ok":true}';
 end if;
 select * into f from hamood_day.families where id=family_id for update;
 if f.id is null or not exists(select 1 from hamood_day.sessions where id=s.id and digest=p->>'token') then raise exception 'AUTH_REQUIRED';end if;
 actor:=coalesce(s.uid,s.id)::text;
 if op='read' then
  result:=jsonb_build_object('role',case when s.uid is null then 'child' else 'adult' end,'data',f.data,'rev',f.rev,'session',s.id,'actor',actor);
  if s.uid is null then return result;end if;
  return result||jsonb_build_object('email',u.email,'owner',f.owner_id=s.uid,'me',to_jsonb(m),
   'members',(select jsonb_agg(to_jsonb(z)-'fid') from hamood_day.members z where fid=f.id),
   'devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'uid',uid,'created',created)) from hamood_day.sessions where (child_family=f.id or uid in(select uid from hamood_day.members where fid=f.id)) and expires>now()),'[]'),
   'invites',coalesce((select jsonb_agg(jsonb_build_object('id',id,'expires',expires)) from hamood_day.invites where fid=f.id and expires>now()),'[]'),
   'history',coalesce((select jsonb_agg(to_jsonb(z)-'fid') from hamood_day.history z where fid=f.id),'[]'),
   'ledger',coalesce((select jsonb_agg(to_jsonb(z)-'fid' order by at desc) from hamood_day.ledger z where fid=f.id),'[]'));
 end if;
 if op in ('commit','check','prepare') then
  if op<>'prepare' then
   select * into old_req from hamood_day.requests where fid=f.id and rid=(p->>'rid')::uuid;
   if found then
    if old_req.actor<>actor or old_req.digest<>p->>'hash' then raise exception 'CONFLICT';end if;
    return '{"ok":true,"duplicate":true}';
   end if;
   if op='check' then return '{"duplicate":false}';end if;
  end if;
  if f.rev<>(p->>'rev')::bigint then raise exception 'RETRY'; end if;
  if s.uid is null and ((p->'data')-array['days','profile','help','feeling','orders','exceptions']) is distinct from (f.data-array['days','profile','help','feeling','orders','exceptions']) then raise exception 'FORBIDDEN';end if;
  if j is not null and j<>'null' then
   if s.uid is null then raise exception 'FORBIDDEN';end if;
   if j->>'type'='refund' and not exists(select 1 from hamood_day.ledger where fid=f.id and kind='redeem' and source=j->>'source' and amount=-(j->>'amount')::int) then raise exception 'INVALID';end if;
   insert into hamood_day.ledger(fid,source,kind,amount,actor,reason) values(f.id,j->>'source',j->>'type',(j->>'amount')::int,s.uid,j->>'reason');
  end if;
  if (p->'data'->>'balance')::int<>(select coalesce(sum(amount),0) from hamood_day.ledger where fid=f.id) then raise exception 'INVALID';end if;
  if op='commit' then insert into hamood_day.requests values(f.id,(p->>'rid')::uuid,actor,p->>'hash',now());end if;
  update hamood_day.families set data=p->'data',rev=rev+1 where id=f.id;
  return '{"ok":true}';
 end if;
 if s.uid is null then raise exception 'FORBIDDEN';end if;
 if op='link' then
  delete from hamood_day.sessions where id=s.id;
  insert into hamood_day.sessions(child_family,digest,expires) values(f.id,p->>'newToken',now()+interval '30 days');
 elsif op='device' then
  delete from hamood_day.sessions where id=(p->>'id')::uuid and (child_family=f.id or uid=s.uid);
  if not found then raise exception 'FORBIDDEN';end if;
 elsif op='member' then
  update hamood_day.members set name=p->>'name',locale=p->>'locale',clock24=(p->>'clock24')::boolean where uid=s.uid;
 elsif s.uid<>f.owner_id or p->>'reauth' is distinct from s.uid::text then raise exception 'FORBIDDEN';
 elsif op='invite' then
  if (select count(*) from hamood_day.members where fid=f.id)>1 then raise exception 'FULL'; end if;
  delete from hamood_day.invites where fid=f.id;
  insert into hamood_day.invites(fid,email_digest,digest,expires) values(f.id,p->>'emailHash',p->>'invite',now()+interval '1 day');
 elsif op='revoke' then delete from hamood_day.invites where fid=f.id and id=(p->>'id')::uuid;
 elsif op in ('remove','transfer') then
  select uid into other_id from hamood_day.members where fid=f.id and uid=(p->>'id')::uuid and uid<>s.uid;
  if other_id is null then raise exception 'FORBIDDEN';end if;
  delete from hamood_day.sessions where uid=other_id;
  if op='remove' then delete from hamood_day.members where uid=other_id;
  else
   update hamood_day.families set owner_id=other_id where id=f.id;
   delete from hamood_day.sessions where uid=s.uid;
  end if;
 elsif op='delete' and p->>'confirm'=f.data->>'name' then
  delete from hamood_day.sessions where uid in(select uid from hamood_day.members where fid=f.id);
  delete from hamood_day.families where id=f.id;return '{"ok":true}';
 else raise exception 'FORBIDDEN';end if;
 insert into hamood_day.history values(f.id,s.uid,op,now());
 update hamood_day.families set rev=rev+1 where id=f.id;
 return '{"ok":true}';
end $$;
revoke all on function hamood_day.dispatch(jsonb) from public,authenticated,anon;
grant usage on schema hamood_day to anon;
grant execute on function hamood_day.dispatch(jsonb) to anon;
create function public.hamood_api(p jsonb) returns jsonb language sql security invoker set search_path='' as $$ select hamood_day.dispatch(p) $$;
revoke all on function public.hamood_api(jsonb) from public,authenticated,anon;
grant execute on function public.hamood_api(jsonb) to anon;
