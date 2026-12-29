-- EWT TCET "The Open Book" (A.Y. 2026-27)
-- Production migration for live Admin CMS + Member Hours/AICTE Roster
-- Run AFTER supabase/schema.sql and supabase/rls.sql.

-- 1. site_state (stores full editable CMS payload: journey chapters, upcoming events, team page, pages copy, snapshot overrides)
create table if not exists public.site_state (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_state enable row level security;

drop policy if exists site_state_public_read on public.site_state;
create policy site_state_public_read on public.site_state
  for select using (true);

drop policy if exists site_state_admin_write on public.site_state;
create policy site_state_admin_write on public.site_state
  for all using (public.is_admin_or_faculty())
  with check (public.is_admin_or_faculty());

-- 2. ewt_event_columns (spreadsheet matrix columns managed from /admin)
create table if not exists public.ewt_event_columns (
  id text primary key,
  label text not null,
  event_date text not null default '',
  category text not null default 'Campus Drives',
  source text not null default 'Admin entry',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.ewt_event_columns enable row level security;

drop policy if exists ewt_event_columns_read on public.ewt_event_columns;
create policy ewt_event_columns_read on public.ewt_event_columns
  for select using (true);

drop policy if exists ewt_event_columns_admin_write on public.ewt_event_columns;
create policy ewt_event_columns_admin_write on public.ewt_event_columns
  for all using (public.is_admin_or_faculty())
  with check (public.is_admin_or_faculty());

-- 3. ewt_members (member roster + salted SHA-256 credentials + auto-calculated AICTE points = hours / 4)
create table if not exists public.ewt_members (
  username text primary key,
  sr_no integer not null default 0,
  password_salt text not null,
  password_hash text not null,
  name text not null,
  email text not null,
  roll_no text not null,
  class_div text not null default 'TBA',
  branch_year text not null default 'TCET Engineering',
  role_type text not null default 'Member' check (role_type in ('Core', 'Working Committee', 'Member')),
  position text not null default 'EWT Volunteer',
  dlle_project text not null default 'Education for All (EFA) · TCET-EWT',
  previous_aicte_pts numeric(6,2) not null default 0,
  faculty_signed_off boolean not null default false,
  report_submitted boolean not null default false,
  activities jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.ewt_members enable row level security;

-- Only admin/faculty can browse or mutate the full member table directly.
-- Members authenticate via the RPC below so one student cannot read another's record.
drop policy if exists ewt_members_admin_all on public.ewt_members;
create policy ewt_members_admin_all on public.ewt_members
  for all using (public.is_admin_or_faculty())
  with check (public.is_admin_or_faculty());

-- 4. Opaque member session tokens (hashed at rest so members can auto-refresh live hours safely)
create table if not exists public.ewt_member_sessions (
  token_hash text primary key,
  username text not null references public.ewt_members (username) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

alter table public.ewt_member_sessions enable row level security;

drop policy if exists ewt_member_sessions_admin_all on public.ewt_member_sessions;
create policy ewt_member_sessions_admin_all on public.ewt_member_sessions
  for all using (public.is_admin_or_faculty())
  with check (public.is_admin_or_faculty());

-- 5. Secure member login RPC (returns strictly ONE member row matching username + password + opaque sessionToken)
create or replace function public.ewt_member_login(p_identifier text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  m record;
  computed text;
  raw_token text;
  tok_hash text;
begin
  select * into m
  from public.ewt_members
  where lower(username) = lower(trim(p_identifier))
     or lower(email) = lower(trim(p_identifier))
     or lower(roll_no) = lower(trim(p_identifier))
  limit 1;

  if not found then
    return null;
  end if;

  computed := encode(digest('ewt-tcet-v1:' || m.password_salt || ':' || p_password, 'sha256'), 'hex');
  if computed <> m.password_hash then
    return null;
  end if;

  -- Clean up expired tokens for this member and mint a fresh 30-day opaque session token
  delete from public.ewt_member_sessions
  where username = m.username and expires_at < now();

  raw_token := encode(gen_random_bytes(24), 'hex');
  tok_hash := encode(digest('ewt-sess-v1:' || raw_token, 'sha256'), 'hex');

  insert into public.ewt_member_sessions (token_hash, username, expires_at)
  values (tok_hash, m.username, now() + interval '30 days');

  return jsonb_build_object(
    'srNo', m.sr_no,
    'username', m.username,
    'name', m.name,
    'email', m.email,
    'rollNo', m.roll_no,
    'classDiv', m.class_div,
    'branchYear', m.branch_year,
    'roleType', m.role_type,
    'position', m.position,
    'dlleProject', m.dlle_project,
    'previousAictePts', m.previous_aicte_pts,
    'facultySignedOff', m.faculty_signed_off,
    'reportSubmitted', m.report_submitted,
    'activities', m.activities,
    'updatedAt', m.updated_at,
    'sessionToken', raw_token
  );
end;
$$;

-- 5b. Secure live profile refresh RPC (used by /member to pull latest Admin hour edits instantly)
create or replace function public.ewt_member_get_me(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  tok_hash text;
  m record;
begin
  if length(coalesce(trim(p_token), '')) < 16 then
    return null;
  end if;

  tok_hash := encode(digest('ewt-sess-v1:' || trim(p_token), 'sha256'), 'hex');

  select mem.* into m
  from public.ewt_member_sessions s
  join public.ewt_members mem on mem.username = s.username
  where s.token_hash = tok_hash
    and s.expires_at > now()
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'srNo', m.sr_no,
    'username', m.username,
    'name', m.name,
    'email', m.email,
    'rollNo', m.roll_no,
    'classDiv', m.class_div,
    'branchYear', m.branch_year,
    'roleType', m.role_type,
    'position', m.position,
    'dlleProject', m.dlle_project,
    'previousAictePts', m.previous_aicte_pts,
    'facultySignedOff', m.faculty_signed_off,
    'reportSubmitted', m.report_submitted,
    'activities', m.activities,
    'updatedAt', m.updated_at
  );
end;
$$;

-- 5c. Revoke opaque member session token on sign-out
create or replace function public.ewt_member_logout(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  tok_hash text;
begin
  if length(coalesce(trim(p_token), '')) < 16 then
    return false;
  end if;
  tok_hash := encode(digest('ewt-sess-v1:' || trim(p_token), 'sha256'), 'hex');
  delete from public.ewt_member_sessions where token_hash = tok_hash;
  return true;
end;
$$;

-- 5. Secure member self-service password change RPC
create or replace function public.ewt_member_change_password(
  p_identifier text,
  p_current_password text,
  p_new_password text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  m record;
  current_hash text;
  new_salt text;
  new_hash text;
begin
  if length(coalesce(trim(p_new_password), '')) < 8 then
    return false;
  end if;

  select * into m
  from public.ewt_members
  where lower(username) = lower(trim(p_identifier))
     or lower(email) = lower(trim(p_identifier))
     or lower(roll_no) = lower(trim(p_identifier))
  limit 1;

  if not found then
    return false;
  end if;

  current_hash := encode(digest('ewt-tcet-v1:' || m.password_salt || ':' || p_current_password, 'sha256'), 'hex');
  if current_hash <> m.password_hash then
    return false;
  end if;

  new_salt := encode(gen_random_bytes(8), 'hex');
  new_hash := encode(digest('ewt-tcet-v1:' || new_salt || ':' || trim(p_new_password), 'sha256'), 'hex');

  update public.ewt_members
  set password_salt = new_salt,
      password_hash = new_hash,
      updated_at = now()
  where username = m.username;

  return true;
end;
$$;

-- 6. Member hour/attendance correction request inbox (read/managed by admin, submitted from /member)
create table if not exists public.ewt_correction_requests (
  id text primary key,
  username text not null,
  member_name text not null,
  roll_no text not null,
  class_div text not null default '',
  event_title text not null,
  requested_hours numeric(5,2),
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'resolved', 'declined')),
  admin_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.ewt_correction_requests enable row level security;

drop policy if exists ewt_corrections_insert on public.ewt_correction_requests;
create policy ewt_corrections_insert on public.ewt_correction_requests
  for insert with check (status = 'pending');

drop policy if exists ewt_corrections_admin_all on public.ewt_correction_requests;
create policy ewt_corrections_admin_all on public.ewt_correction_requests
  for all using (public.is_admin_or_faculty())
  with check (public.is_admin_or_faculty());

revoke all on function public.ewt_member_login(text, text) from public;
grant execute on function public.ewt_member_login(text, text) to anon, authenticated;
revoke all on function public.ewt_member_get_me(text) from public;
grant execute on function public.ewt_member_get_me(text) to anon, authenticated;
revoke all on function public.ewt_member_logout(text) from public;
grant execute on function public.ewt_member_logout(text) to anon, authenticated;
grant execute on function public.ewt_member_change_password(text, text, text) to anon, authenticated;

-- Storage bucket note:
-- Create a public bucket named `ewt-media` in Supabase Dashboard -> Storage
-- and add INSERT/UPDATE/DELETE policies allowing public.is_admin_or_faculty() only.
