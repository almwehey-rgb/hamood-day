alter table hamood_day.history add column id uuid primary key default gen_random_uuid();
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='hamood_day' loop
 execute format('create policy deny_clients on hamood_day.%I as restrictive for all to anon, authenticated using (false) with check (false)',t);
 end loop;
end $$;
