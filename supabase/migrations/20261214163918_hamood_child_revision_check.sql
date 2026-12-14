-- A short foreground check validates the linked device and revision only.
-- Keep the full child view behind the existing authenticated read.
create function hamood_day.child_current(p jsonb) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists (
   select 1 from hamood_day.gateway
   where digest=encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-hamood-key','UTF8')),'hex')
 ) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 return exists (
   select 1 from hamood_day.sessions s
   join hamood_day.families f on f.id=s.child_family
   where s.digest=p->>'token' and s.id::text=p->>'session'
    and s.uid is null and s.expires>now() and f.rev::text=p->>'rev'
 );
end $$;
revoke all on function hamood_day.child_current(jsonb) from public,anon,authenticated;
grant execute on function hamood_day.child_current(jsonb) to anon;
create function public.hamood_child_current(p jsonb) returns boolean
language sql stable security invoker set search_path=''
as $$select hamood_day.child_current(p)$$;
revoke all on function public.hamood_child_current(jsonb) from public,anon,authenticated;
grant execute on function public.hamood_child_current(jsonb) to anon;
