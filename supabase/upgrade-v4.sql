-- HOLLY & HOME v2: run in the EXISTING Holly & Home project, not a new project.
-- Keeps all accounts, usernames, passwords, invitations, sessions and messages.
begin;
update public.holly_members set display_name='Alexander' where role='owner';
update public.holly_invites set label='Alexander' where role='owner' and used_by is null;
create table if not exists public.holly_festive (
 id uuid primary key default gen_random_uuid(),
 scope text not null check(scope in ('couple','family')),
 kind text not null check(kind in ('gratitude','memory','poll','vote','celebration','capsule','hug','game','couplequiz','challenge','claim','approval','prize','santa','tree')),
 author uuid not null references public.holly_members(id) on delete restrict,
 slot text,
 payload jsonb not null default '{}'::jsonb,
 photo text check(photo is null or length(photo)<=320000),
 created_at timestamptz not null default now(),
 unique(scope,kind,author,slot)
);
create index if not exists holly_festive_scope_time on public.holly_festive(scope,created_at desc);
alter table public.holly_festive enable row level security;
revoke all on public.holly_festive from public,anon,authenticated;
grant select,insert,update,delete on public.holly_festive to service_role;
create or replace function public.holly_message_room_guard() returns trigger language plpgsql set search_path=public as $$
declare m public.holly_members%rowtype;
begin
 select * into m from public.holly_members where id=new.sender_id for share;
 if m.id is null or not m.active or (new.room='couple' and m.role not in ('owner','partner')) or (new.room='family' and m.role not in ('owner','family')) then raise exception 'ROOM_FORBIDDEN'; end if;
 return new;
end $$;
create or replace function public.holly_festive_guard() returns trigger language plpgsql set search_path=public as $$
declare m public.holly_members%rowtype;
begin
 select * into m from public.holly_members where id=new.author for share;
 if m.id is null or not m.active or (new.scope='couple' and m.role not in ('owner','partner')) or (new.scope='family' and m.role not in ('owner','family')) then raise exception 'ROOM_FORBIDDEN'; end if;
 return new;
end $$;
drop trigger if exists holly_festive_guard_trigger on public.holly_festive;
create trigger holly_festive_guard_trigger before insert or update on public.holly_festive for each row execute function public.holly_festive_guard();
create or replace function public.holly_v2_health() returns boolean language sql set search_path=public as $$select exists(select 1 from information_schema.tables where table_schema='public' and table_name='holly_festive')$$;
revoke all on function public.holly_v2_health() from public,anon,authenticated;
grant execute on function public.holly_v2_health() to service_role;
commit;
select 'Holly & Home v2 ready — existing data retained' as result;
begin;
alter table public.holly_festive drop constraint if exists holly_festive_kind_check;
alter table public.holly_festive add constraint holly_festive_kind_check check(kind in ('gratitude','memory','poll','vote','celebration','capsule','hug','game','couplequiz','challenge','claim','approval','prize','santa','tree','galleryComment','galleryHeart'));
create or replace function public.holly_v3_health() returns boolean language sql set search_path=public as $$select exists(select 1 from information_schema.tables where table_schema='public' and table_name='holly_festive') and exists(select 1 from pg_constraint where conrelid='public.holly_festive'::regclass and conname='holly_festive_kind_check' and pg_get_constraintdef(oid) like '%galleryComment%')$$;
revoke all on function public.holly_v3_health() from public,anon,authenticated;
grant execute on function public.holly_v3_health() to service_role;
commit;
select 'Holly & Home v3 ready — existing data retained' as result;
-- Holly & Home v4: named, single-use family invitations.
begin;
alter table public.holly_invites add column if not exists personalized boolean not null default false;

create or replace function public.holly_create_named_invites(p_host uuid,p_cards jsonb)
returns table(recipient text,status text,expires_at timestamptz)
language plpgsql set search_path=public as $$
declare card jsonb; person text; hash text; expiry timestamptz;
begin
 -- Serialize named invitation creation and claims through the host row.
 perform 1 from public.holly_members m where m.id=p_host and m.role='owner' and m.active for update;
 if not found then raise exception 'HOST_REQUIRED'; end if;
 if jsonb_typeof(p_cards) is distinct from 'array' then raise exception 'INVITE_INVALID'; end if;
 if jsonb_array_length(p_cards) not between 1 and 4 then raise exception 'INVITE_INVALID'; end if;
 for card in select value from jsonb_array_elements(p_cards) loop
  person:=card->>'label'; hash:=card->>'code_hash';
  if person is null or person not in ('Mum','Dad','Martha','Wilfred') or hash is null or hash !~ '^[a-f0-9]{64}$' then raise exception 'INVITE_INVALID'; end if;
  if (select count(*) from jsonb_array_elements(p_cards) c where c->>'label'=person)>1 then raise exception 'INVITE_INVALID'; end if;
  if exists(select 1 from public.holly_members m where m.role='family' and m.active and (lower(trim(m.display_name))=lower(person) or exists(select 1 from public.holly_invites i where i.used_by=m.id and lower(trim(i.label))=lower(person)))) then
   recipient:=person; status:='joined'; expires_at:=null; return next;
  else
   update public.holly_invites i set revoked=true where i.role='family' and lower(trim(i.label))=lower(person) and i.used_by is null and not i.revoked;
   expiry:=now()+interval '7 days';
   insert into public.holly_invites(code_hash,role,label,created_by,expires_at,personalized)
   values(hash,'family',person,p_host,expiry,true);
   recipient:=person; status:='created'; expires_at:=expiry; return next;
  end if;
 end loop;
end $$;
revoke all on function public.holly_create_named_invites(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.holly_create_named_invites(uuid,jsonb) to service_role;

create or replace function public.holly_claim_invite(p_code_hash text,p_username text,p_display_name text,p_password_hash text)
returns table(id uuid,username text,display_name text,role text) language plpgsql set search_path=public as $$
declare invite public.holly_invites%rowtype; new_member public.holly_members%rowtype;
begin
 -- Lock the host before locking the invitation to avoid a replacement/claim race.
 select * into invite from public.holly_invites i where i.code_hash=p_code_hash;
 if invite.created_by is not null then
  perform 1 from public.holly_members m where m.id=invite.created_by for update;
 end if;
 select * into invite from public.holly_invites i where i.code_hash=p_code_hash for update;
 if invite.id is null or invite.revoked or invite.used_by is not null or invite.expires_at<=now() then raise exception 'INVITE_INVALID'; end if;
 if invite.role in ('owner','partner') and exists(select 1 from public.holly_members m where m.role=invite.role) then raise exception 'INVITE_INVALID'; end if;
 if invite.personalized and lower(trim(p_display_name)) is distinct from lower(invite.label) then raise exception 'INVITE_NAME'; end if;
 if invite.personalized and exists(select 1 from public.holly_members m where m.role='family' and m.active and lower(trim(m.display_name))=lower(invite.label)) then raise exception 'INVITE_INVALID'; end if;
 insert into public.holly_members(username,display_name,password_hash,role)
 values(p_username,case when invite.personalized then invite.label else p_display_name end,p_password_hash,invite.role)
 returning * into new_member;
 update public.holly_invites i set used_by=new_member.id where i.id=invite.id;
 return query select new_member.id,new_member.username,new_member.display_name,new_member.role;
end $$;
revoke all on function public.holly_claim_invite(text,text,text,text) from public,anon,authenticated;
grant execute on function public.holly_claim_invite(text,text,text,text) to service_role;

create or replace function public.holly_v4_health() returns boolean language sql set search_path=public as $$
 select public.holly_v3_health() and exists(select 1 from information_schema.columns where table_schema='public' and table_name='holly_invites' and column_name='personalized')
 and to_regprocedure('public.holly_create_named_invites(uuid,jsonb)') is not null
$$;
revoke all on function public.holly_v4_health() from public,anon,authenticated;
grant execute on function public.holly_v4_health() to service_role;
commit;
notify pgrst,'reload schema';
select 'Holly & Home v4 ready — personalized family invitations enabled' as result;
