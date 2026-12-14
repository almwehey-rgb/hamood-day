-- Serialise starts with all family edits. The child cannot set a price or a balance.
create function hamood_day.movie_start(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st jsonb; fam uuid; sid uuid; d jsonb; video jsonb;
 k text:=p->>'id'; seen int; stars int; playback uuid:=(p->>'playback')::uuid;
begin
 st:=hamood_day.dispatch(jsonb_build_object('op','read','token',p->>'token'));
 if (st->>'session') is distinct from (p->>'session') or (st->>'role') is distinct from 'child'
 then raise exception 'FORBIDDEN';end if;
 sid:=(st->>'session')::uuid;
 select child_family into strict fam from hamood_day.sessions where id=sid;
 d:=st->'data'; video:=d->'movie';
 if k is null or k !~ '^[A-Za-z0-9_-]{11}$' or (video->>'id') is distinct from k
   or (video->>'revision') is distinct from (p->>'revision') or playback is null then raise exception 'EXPIRED';end if;
 seen:=(video->>'views')::int;stars:=(d->>'balance')::int;
 if (d#>>'{lastMovieStart,id}')=playback::text and (d#>>'{lastMovieStart,session}')=sid::text then
  return jsonb_build_object('views',seen,'balance',stars);
 end if;
 if seen is null or seen not in (0,1) or seen::text is distinct from (p->>'views') then raise exception 'EXPIRED';end if;
 if seen=1 then
  if (p->'confirmed') is distinct from 'true'::jsonb then raise exception 'FORBIDDEN';end if;
  if stars<2 then raise exception 'INSUFFICIENT_STARS';end if;
  insert into hamood_day.ledger(fid,source,kind,amount,actor,reason)
   values(fam,'movie_'||k,'redeem',-2,sid,'إعادة مشاهدة المقطع');
  stars:=stars-2;
 end if;
 d:=jsonb_set(d,'{movie,views}',to_jsonb(seen+1))||jsonb_build_object(
  'balance',stars,'lastMovieStart',jsonb_build_object('id',playback,'session',sid),
  'movieHistory',coalesce(d->'movieHistory','{}'::jsonb)||jsonb_build_object(k,seen+1));
 update hamood_day.families set data=d,rev=rev+1 where id=fam;
 return jsonb_build_object('views',seen+1,'balance',stars);
end $$;
revoke all on function hamood_day.movie_start(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.movie_start(jsonb) to anon;
create function public.hamood_movie_start(p jsonb) returns jsonb language sql security invoker set search_path=''
 as $$select hamood_day.movie_start(p)$$;
revoke all on function public.hamood_movie_start(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_movie_start(jsonb) to anon;
