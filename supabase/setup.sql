-- HOLLY & HOME. Run ONCE in a NEW, separate Supabase project.
-- The final result returns two private, single-use invitation codes.
begin;
create extension if not exists pgcrypto with schema extensions;
set local search_path = public, extensions;

create table public.holly_members (
 id uuid primary key default gen_random_uuid(),
 username text not null unique check(username ~ '^[a-z0-9_]{3,24}$'),
 display_name text not null check(char_length(display_name) between 1 and 40),
 password_hash text not null,
 role text not null check(role in ('owner','partner','family')),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create unique index holly_one_owner on public.holly_members(role) where role='owner';
create unique index holly_one_partner on public.holly_members(role) where role='partner';

create table public.holly_invites(
 id uuid primary key default gen_random_uuid(),
 code_hash text not null unique check(length(code_hash)=64),
 role text not null check(role in ('owner','partner','family')),
 label text not null default '',
 created_by uuid references public.holly_members(id),
 used_by uuid references public.holly_members(id),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 revoked boolean not null default false
);
create table public.holly_sessions(
 token_hash text primary key check(length(token_hash)=64),
 member_id uuid not null references public.holly_members(id) on delete cascade,
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
create index holly_sessions_member on public.holly_sessions(member_id);
create table public.holly_messages(
 id uuid primary key default gen_random_uuid(),
 room text not null check(room in ('couple','family')),
 sender_id uuid not null references public.holly_members(id) on delete restrict,
 body text not null check(char_length(body) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index holly_message_room_time on public.holly_messages(room,created_at desc,id desc);
create table public.holly_reactions(
 message_id uuid not null references public.holly_messages(id) on delete cascade,
 member_id uuid not null references public.holly_members(id) on delete cascade,
 emoji text not null check(emoji in ('❤️','😂','🎄','🫂','✨','👍')),
 primary key(message_id, member_id)
);
create table public.holly_limits(
 key text not null,
 bucket bigint not null,
 attempts int not null default 1,
 primary key(key,bucket)
);

alter table public.holly_members enable row level security;
alter table public.holly_invites enable row level security;
alter table public.holly_sessions enable row level security;
alter table public.holly_messages enable row level security;
alter table public.holly_reactions enable row level security;
alter table public.holly_limits enable row level security;
revoke all on public.holly_members,public.holly_invites,public.holly_sessions,public.holly_messages,public.holly_reactions,public.holly_limits from public,anon,authenticated;
grant select,insert,update,delete on public.holly_members,public.holly_invites,public.holly_sessions,public.holly_messages,public.holly_reactions,public.holly_limits to service_role;
grant usage on schema public to service_role;

-- Single-use invitation claim is atomic. The password hash is generated on the server.
create function public.holly_claim_invite(p_code_hash text,p_username text,p_display_name text,p_password_hash text)
returns table(id uuid,username text,display_name text,role text) language plpgsql set search_path=public as $$
declare invite public.holly_invites%rowtype; new_member public.holly_members%rowtype;
begin
 select * into invite from public.holly_invites i where i.code_hash=p_code_hash for update;
 if invite.id is null or invite.revoked or invite.used_by is not null or invite.expires_at<=now() then
  raise exception 'INVITE_INVALID';
 end if;
 if invite.role in ('owner','partner') and exists(select 1 from public.holly_members m where m.role=invite.role) then
  raise exception 'INVITE_INVALID';
 end if;
 insert into public.holly_members(username,display_name,password_hash,role)
 values(p_username,p_display_name,p_password_hash,invite.role)
 returning * into new_member;
 update public.holly_invites i set used_by=new_member.id where i.id=invite.id;
 return query select new_member.id,new_member.username,new_member.display_name,new_member.role;
end $$;
revoke all on function public.holly_claim_invite(text,text,text,text) from public,anon,authenticated;
grant execute on function public.holly_claim_invite(text,text,text,text) to service_role;

create function public.holly_consume_limit(p_key text,p_bucket bigint,p_limit int)
returns boolean language plpgsql set search_path=public as $$
declare n int;
begin
 insert into public.holly_limits(key,bucket,attempts) values(p_key,p_bucket,1)
 on conflict(key,bucket) do update set attempts=holly_limits.attempts+1 returning attempts into n;
 delete from public.holly_limits where bucket < p_bucket-96;
 return n<=p_limit;
end $$;
revoke all on function public.holly_consume_limit(text,bigint,integer) from public,anon,authenticated;
grant execute on function public.holly_consume_limit(text,bigint,integer) to service_role;

create function public.holly_health() returns boolean language sql set search_path=public as $$select true$$;
revoke all on function public.holly_health() from public,anon,authenticated;
grant execute on function public.holly_health() to service_role;

-- A backup defence: enforce the couple/family room boundary at the write layer.
create function public.holly_message_room_guard() returns trigger language plpgsql set search_path=public as $$
declare m public.holly_members%rowtype;
begin
 select * into m from public.holly_members where id=new.sender_id for share;
 if m.id is null or not m.active or (new.room='couple' and m.role not in ('owner','partner')) then raise exception 'ROOM_FORBIDDEN'; end if;
 return new;
end $$;
create trigger holly_message_guard before insert on public.holly_messages for each row execute function public.holly_message_room_guard();

-- The two initial invitation codes are NOT stored in plaintext.
-- Save the results privately; claim each code once within 7 days.
commit;
set search_path = public, extensions;
with codes as materialized (
 select 'owner'::text as role,'Alexander'::text as label,encode(gen_random_bytes(20),'hex') as code
 union all
 select 'partner','Lilian',encode(gen_random_bytes(20),'hex')
), inserted as (
 insert into public.holly_invites(code_hash,role,label,expires_at)
 select encode(digest(code,'sha256'),'hex'),role,label,now()+interval '7 days' from codes
 returning code_hash
)
select role,label,code as private_invitation_code
from codes join inserted on inserted.code_hash=encode(digest(codes.code,'sha256'),'hex');
