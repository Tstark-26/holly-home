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
