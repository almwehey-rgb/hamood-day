begin;
create schema hd_test_auth;
create table hd_test_auth.users (id uuid primary key,email text,email_confirmed_at timestamptz default now(),deleted_at timestamptz,banned_until timestamptz);
create table hd_test_auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
-- MIGRATIONS
do $$
declare key_text text:=gen_random_uuid()::text;
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 pa uuid:=gen_random_uuid();pb uuid:=gen_random_uuid();pc uuid:=gen_random_uuid();
 r jsonb; q jsonb; old_rev int; fid1 uuid; child_id uuid;
begin
 insert into hd_test_store.gateway values(encode(sha256(convert_to(key_text,'UTF8')),'hex'));
 perform set_config('request.headers',jsonb_build_object('x-hamood-key',key_text)::text,true);
 insert into hd_test_auth.users(id,email) values(a,'a@example.invalid'),(b,'b@example.invalid'),(c,'c@example.invalid');
 insert into hd_test_auth.sessions(id,user_id) values(pa,a),(pb,b),(pc,c);
 perform hd_test_store.dispatch(jsonb_build_object('op','login','uid',a,'provider',pa,'newToken','a0'));
 perform hd_test_store.dispatch(jsonb_build_object('op','login','uid',b,'provider',pb,'newToken','b0'));
 perform hd_test_store.dispatch(jsonb_build_object('op','login','uid',c,'provider',pc,'newToken','c0'));
 perform hd_test_store.dispatch('{"op":"create","token":"a0","newToken":"a","name":"A","locale":"ar","data":{"name":"alpha","balance":0}}');
 perform hd_test_store.dispatch(jsonb_build_object('op','invite','token','a','reauth',a,'emailHash',encode(sha256(convert_to('b@example.invalid','UTF8')),'hex'),'invite','code'));
 begin
  perform hd_test_store.dispatch('{"op":"accept","token":"c0","invite":"code","name":"X","locale":"en","newToken":"X"}');
  raise exception 'mismatched email accepted';
 exception when others then if sqlerrm<>'INVITE_EXPIRED' then raise;end if;end;
 perform hd_test_store.dispatch('{"op":"accept","token":"b0","invite":"code","name":"B","locale":"en","newToken":"b"}');
 begin
  perform hd_test_store.dispatch('{"op":"accept","token":"c0","invite":"code","name":"X","locale":"en","newToken":"X"}');
  raise exception 'reused code accepted';
 exception when others then if sqlerrm<>'INVITE_EXPIRED' then raise;end if;end;
 perform hd_test_store.dispatch('{"op":"create","token":"c0","newToken":"c","name":"C","locale":"ar","data":{"name":"beta","balance":0}}');
 r:=hd_test_store.dispatch('{"op":"read","token":"a"}');
 old_rev:=(r->>'rev')::int;
 fid1:=(r->'me'->>'fid')::uuid;
 if jsonb_array_length(r->'members')<>2 then raise exception 'membership';end if;
 r:=hd_test_store.dispatch(jsonb_build_object('op','read','token','c','fid',fid1));
 if r->'data'->>'name'<>'beta' then raise exception 'isolation';end if;
 q:=jsonb_build_object('op','commit','token','a','rev',old_rev,'rid',gen_random_uuid(),'hash','h','data','{"balance":1,"name":"alpha"}'::jsonb,'entry','{"source":"1","type":"earn","amount":1}'::jsonb);
 perform hd_test_store.dispatch(q);
 begin
  perform hd_test_store.dispatch(q||jsonb_build_object('token','b','rid',gen_random_uuid()));
  raise exception 'stale revision';
 exception when others then if sqlerrm<>'RETRY' then raise;end if;end;
 r:=hd_test_store.dispatch('{"op":"read","token":"b"}');
 if jsonb_array_length(r->'ledger')<>1 or r->'data'->>'balance'<>'1' then raise exception 'ledger';end if;
 begin
  perform hd_test_store.dispatch(jsonb_build_object('op','delete','token','b','confirm','alpha','reauth',b));
  raise exception 'non-owner deletion';
 exception when others then if sqlerrm<>'FORBIDDEN' then raise;end if;end;
 perform hd_test_store.dispatch('{"op":"link","token":"b","newToken":"child"}');
 begin
  perform hd_test_store.dispatch('{"op":"read","token":"b"}');
  raise exception 'adult still active';
 exception when others then if sqlerrm<>'AUTH_REQUIRED' then raise;end if;end;
 r:=hd_test_store.dispatch('{"op":"read","token":"child"}');
 perform hd_test_store.dispatch(jsonb_build_object('op','device','token','a','id',r->>'session'));
 perform hd_test_store.dispatch(jsonb_build_object('op','remove','token','a','reauth',a,'id',b));
 perform hd_test_store.dispatch(jsonb_build_object('op','delete','token','a','reauth',a,'confirm','alpha'));
 if exists(select 1 from hd_test_store.families where id=fid1) then raise exception 'delete';end if;
end $$;
select 'OK' as family_integration;
rollback;
