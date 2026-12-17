-- Supabase SQL setup for The Belmonts · Project Showcase (/register)
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.showcase_registrations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  clan text not null check (char_length(trim(clan)) > 0),
  event_date text not null check (char_length(trim(event_date)) > 0),
  time_slot text not null check (char_length(trim(time_slot)) > 0),
  slot text not null check (char_length(trim(slot)) > 0),
  teammate text not null default '',
  project_title text not null check (char_length(trim(project_title)) > 0),
  git_url text not null default '' check (git_url = '' or git_url ~* '^https?://[^[:space:].]+\.[^[:space:]]+$'),
  joined boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.showcase_registrations
  alter column git_url set default '';
do $$
declare
  c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_attribute att
      on att.attrelid = con.conrelid
     and att.attnum = any(con.conkey)
    where con.conrelid = 'public.showcase_registrations'::regclass
      and con.contype = 'c'
      and att.attname = 'git_url'
  loop
    execute format('alter table public.showcase_registrations drop constraint if exists %I', c.conname);
  end loop;
end $$;
alter table public.showcase_registrations
  add constraint showcase_registrations_git_url_check
  check (git_url = '' or git_url ~* '^https?://[^[:space:].]+\.[^[:space:]]+$');

create index if not exists idx_showcase_registrations_slot
  on public.showcase_registrations (slot);

create or replace function public.enforce_showcase_slot_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  new.slot := trim(new.event_date) || ' · ' || trim(new.time_slot);
  perform pg_advisory_xact_lock(hashtext(new.slot));

  select count(*)::integer
    into v_count
    from public.showcase_registrations
   where slot = new.slot;

  if v_count >= 5 then
    raise exception 'SLOT_FULL: % has reached the maximum of 5 registrations', new.slot
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_showcase_slot_limit on public.showcase_registrations;
create trigger trg_enforce_showcase_slot_limit
  before insert on public.showcase_registrations
  for each row
  execute function public.enforce_showcase_slot_limit();

create or replace function public.get_showcase_slot_counts()
returns table (
  slot text,
  booked_count integer
)
language sql
security definer
set search_path = public
as $$
  select r.slot, count(*)::integer as booked_count
    from public.showcase_registrations r
   group by r.slot;
$$;

create or replace function public.register_showcase_slot(
  p_name text,
  p_clan text,
  p_event_date text,
  p_time_slot text,
  p_teammate text default '',
  p_project_title text default '',
  p_git_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.showcase_registrations;
  v_counts jsonb;
begin
  insert into public.showcase_registrations (
    name,
    clan,
    event_date,
    time_slot,
    slot,
    teammate,
    project_title,
    git_url,
    joined
  )
  values (
    coalesce(trim(p_name), ''),
    coalesce(trim(p_clan), ''),
    coalesce(trim(p_event_date), ''),
    coalesce(trim(p_time_slot), ''),
    coalesce(trim(p_event_date), '') || ' · ' || coalesce(trim(p_time_slot), ''),
    coalesce(trim(p_teammate), ''),
    coalesce(trim(p_project_title), ''),
    coalesce(trim(p_git_url), ''),
    true
  )
  returning * into v_row;

  select coalesce(jsonb_object_agg(s.slot, s.booked_count), '{}'::jsonb)
    into v_counts
    from public.get_showcase_slot_counts() s;

  return jsonb_build_object(
    'ok', true,
    'id', v_row.id,
    'created_at', v_row.created_at,
    'counts', v_counts,
    'limit', 5
  );
exception
  when sqlstate 'P0001' then
    select coalesce(jsonb_object_agg(s.slot, s.booked_count), '{}'::jsonb)
      into v_counts
      from public.get_showcase_slot_counts() s;

    return jsonb_build_object(
      'ok', false,
      'full', true,
      'counts', v_counts,
      'limit', 5,
      'error', 'This time slot is full (5/5). Please choose another slot.'
    );
end;
$$;

alter table public.showcase_registrations enable row level security;

drop policy if exists "Allow public register insert" on public.showcase_registrations;
create policy "Allow public register insert"
  on public.showcase_registrations
  for insert
  to anon, authenticated
  with check (joined = true);

revoke all on function public.get_showcase_slot_counts() from public;
grant execute on function public.get_showcase_slot_counts() to anon, authenticated;

revoke all on function public.register_showcase_slot(text, text, text, text, text, text, text) from public;
grant execute on function public.register_showcase_slot(text, text, text, text, text, text, text) to anon, authenticated;
