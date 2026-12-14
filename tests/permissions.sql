begin;
do $$
declare test_key text:=gen_random_uuid()::text; fam uuid; test_sid uuid; body jsonb; r jsonb;
begin
 insert into hamood_day.gateway values(encode(sha256(convert_to(test_key,'UTF8')),'hex'));
 perform set_config('request.headers',jsonb_build_object('x-hamood-key',test_key)::text,true);
 insert into hamood_day.families(owner_id,data) values(gen_random_uuid(),'{"balance":0,"notes":"private","days":{}}') returning id into fam;
 insert into hamood_day.sessions(child_family,digest,expires) values(fam,test_key,now()+interval '1 minute') returning id into test_sid;
 r:=public.hamood_api(jsonb_build_object('op','read','token',test_key));
 if r->>'role'<>'child' then raise exception 'child session failed';end if;
 body:=jsonb_build_object('op','commit','token',test_key,'rid',gen_random_uuid(),'hash','test','rev',1,'data',r->'data'||'{"help":[]}'::jsonb);
 perform public.hamood_api(body);
 r:=public.hamood_api(body);
 if not (r->>'duplicate')::boolean then raise exception 'deduplication failed'; end if;
 begin
 perform public.hamood_api(body||jsonb_build_object('rid',gen_random_uuid(),'rev',2,'data','{"balance":4}'::jsonb));
 raise exception 'balance write accepted';
 exception when others then if sqlerrm<>'FORBIDDEN' then raise;end if;end;
 perform public.hamood_api(jsonb_build_object('op','logout','token',test_key));
 begin
 perform public.hamood_api(body);
 raise exception 'revocation failed';
 exception when others then if sqlerrm<>'AUTH_REQUIRED' then raise;end if;end;
end $$;
select 'OK' as isolated_child_test;
rollback;
