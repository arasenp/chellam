begin;
create schema if not exists chellam;
revoke all on schema chellam from public,anon,authenticated;
create table chellam.people(
 id uuid primary key references auth.users on delete cascade,
 slot smallint unique not null check(slot in(1,2)),
 name text not null check(length(name) between 1 and 40),
 zone text not null,
 hidden int[] not null default '{}',
 water int not null default 10 check(water between 1 and 30),
 reminder time not null default '07:30'
);
create table chellam.letters(
 sender uuid references chellam.people on delete cascade,
 recipient uuid not null references chellam.people on delete cascade,
 d date not null, body text not null check(length(trim(body)) between 1 and 1000),
 stamp timestamptz not null default now(),opened boolean not null default false,fav boolean not null default false,
 primary key(sender,d),check(recipient<>sender)
);
create table chellam.entries(
 owner uuid references chellam.people on delete cascade,d date,g int check(g between 0 and 9),
 v int not null check(v between 0 and 1440),target int not null,
 note text check(length(note)<=500),version int not null default 1,
 primary key(owner,d,g),
 check(case when g=0 then target between 1 and 30 and v<=target when g=3 then target=480 else target=1 and v<=1 end)
);
create table chellam.devices(
 owner uuid primary key references chellam.people on delete cascade,
 sub jsonb not null, last_sent date, lease timestamptz
);
alter table chellam.people enable row level security;
alter table chellam.letters enable row level security;
alter table chellam.entries enable row level security;
alter table chellam.devices enable row level security;
revoke all on all tables in schema chellam from public,anon,authenticated;
-- No direct table policies. The only client surface is this identity-checked RPC.
create or replace function public.chellam_app(c jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 m chellam.people; p chellam.people; a text:=coalesce(c->>'action','read');
 dt date:=(c->>'d')::date; gidx int:=(c->>'g')::int; s jsonb:=c->'sub';
begin
 select * into m from chellam.people where id=auth.uid();
 if m.id is null then raise exception 'No invitation';end if;
 select * into p from chellam.people where id<>m.id;
 if p.id is null then raise exception 'Waiting for pairing';end if;
 if a in ('send','goal') and (dt is null or dt>(now() at time zone m.zone)::date+1 or dt<(now() at time zone m.zone)::date-365) then raise exception 'Invalid day';end if;
 if a='send' then
   insert into chellam.letters(sender,recipient,d,body) values(m.id,p.id,dt,c->>'body')
   on conflict(sender,d) do nothing;
   if not found and not exists(select from chellam.letters where sender=m.id and d=dt and body=c->>'body') then raise exception 'Already sent';end if;
 elsif a='open' then
   update chellam.letters set opened=true where sender=p.id and recipient=m.id and d=dt;
 elsif a='fav' then
   update chellam.letters set fav=(c->>'flag')::boolean where sender=p.id and recipient=m.id and d=dt and opened;
 elsif a='goal' then
   if (c->>'version')::int=0 then
    insert into chellam.entries(owner,d,g,v,target,note) values(m.id,dt,gidx,(c->>'v')::int,(c->>'target')::int,c->>'note')
    on conflict do nothing;
   else
    update chellam.entries set v=(c->>'v')::int,target=(c->>'target')::int,note=c->>'note',version=version+1
    where owner=m.id and d=dt and g=gidx and version=(c->>'version')::int;
   end if;
   if not found and not exists(select from chellam.entries where owner=m.id and d=dt and g=gidx and v=(c->>'v')::int and target=(c->>'target')::int and note is not distinct from (c->>'note')) then raise exception 'Goal conflict';end if;
 elsif a='settings' then
   if not exists(select from pg_catalog.pg_timezone_names where name=c->>'zone') then raise exception 'Invalid timezone';end if;
   update chellam.people set zone=c->>'zone',hidden=array(select jsonb_array_elements_text(c->'hidden')::int),
   water=(c->>'water')::int, reminder=(c->>'reminder')::time where id=m.id returning * into m;
 elsif a='subscribe' then
   if length(s::text)>4096 or coalesce(s->>'endpoint','') !~ '^https://([a-z0-9-]+[.])*push[.]apple[.]com/[A-Za-z0-9_./=-]+$'
      or coalesce(s#>>'{keys,p256dh}','') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(s#>>'{keys,auth}','') !~ '^[A-Za-z0-9_-]{22}$'
   then raise exception 'Expected an Apple Web Push subscription'; end if;
   insert into chellam.devices(owner,sub) values(m.id,s) on conflict(owner) do update set sub=excluded.sub;
 elsif a='unsubscribe' then delete from chellam.devices where owner=m.id;
 elsif a<>'read' then raise exception 'Invalid action';end if;
 return jsonb_build_object(
 'me',jsonb_build_object('id',m.id,'name',m.name,'zone',m.zone),
 'other',jsonb_build_object('id',p.id,'name',p.name,'zone',p.zone),
 'water',m.water,'hidden',m.hidden,'reminder',to_char(m.reminder,'HH24:MI'),
 'letters',coalesce((select jsonb_agg(jsonb_build_object('sender',sender,'d',d,'body',case when sender=m.id or opened then body end,'opened',opened,'fav',recipient=m.id and fav,'stamp',stamp) order by stamp desc)
 from chellam.letters where (sender=m.id and recipient=p.id) or (sender=p.id and recipient=m.id)),'[]'::jsonb),
 'entries',coalesce((select jsonb_agg(case when e.owner=m.id then to_jsonb(e)
 else jsonb_build_object('owner',e.owner,'d',e.d,'g',e.g,'v',(e.v>=e.target)::int,'target',1,'version',0) end)
 from chellam.entries e where e.owner=m.id or (e.owner=p.id and e.d=(now() at time zone p.zone)::date and not (e.g=any(p.hidden)))),'[]'::jsonb),
 'visible',array(select i from generate_series(0,9) i where not(i=any(p.hidden)))
 );
end $$;
revoke execute on function public.chellam_app(jsonb) from public,anon;
grant execute on function public.chellam_app(jsonb) to authenticated;
create function public.chellam_due() returns table(person uuid,subscription jsonb,local_day date)
language sql security definer set search_path='' as $$
 update chellam.devices d set lease=now()+interval '3 minutes'
 from chellam.people p where p.id=d.owner and (d.lease is null or d.lease<now())
 and (d.last_sent is null or d.last_sent<(now() at time zone p.zone)::date)
 and (now() at time zone p.zone)::time>=p.reminder
 and (now() at time zone p.zone)::time-p.reminder<interval '30 minutes'
 returning p.id,d.sub,(now() at time zone p.zone)::date
$$;
create function public.chellam_result(person uuid,ep text,local_day date,status int) returns void
language plpgsql security definer set search_path='' as $$
begin
 if status in (404,410) then delete from chellam.devices where owner=person and sub->>'endpoint'=ep;
 elsif status between 200 and 299 then update chellam.devices set last_sent=local_day,lease=null where owner=person and sub->>'endpoint'=ep;
 end if;
end $$;
revoke execute on function public.chellam_due(),public.chellam_result(uuid,text,date,int) from public,anon,authenticated;
grant execute on function public.chellam_due(),public.chellam_result(uuid,text,date,int) to service_role;
commit;
