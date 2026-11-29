-- Waitlist storage. Row-level security is on and there are no policies, so the anon and
-- authenticated roles can read, change or delete nothing. The only thing the anon key can do
-- is call join_waitlist, which inserts one row and returns nothing.

create table public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (length(email) <= 254 and email = lower(email)),
  consent_at timestamptz not null,
  research_ok boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.waitlist_signups enable row level security;
alter table public.waitlist_signups force row level security;
revoke all on table public.waitlist_signups from public, anon, authenticated;

create function public.join_waitlist(p_email text, p_consent boolean, p_research_ok boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_consent is distinct from true then
    raise exception 'consent required' using errcode = '22023';
  end if;
  if p_email is null or length(p_email) > 254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;
  -- An address already on the list is left as it is; the caller gets the same answer.
  insert into public.waitlist_signups (email, consent_at, research_ok)
  values (lower(p_email), now(), coalesce(p_research_ok, false))
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.join_waitlist(text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.join_waitlist(text, boolean, boolean) to anon;

-- Owner-only helpers, run from the Supabase SQL editor (see docs/runbooks/waitlist-deletion.md).
create function public.delete_waitlist_signup(p_email text)
returns integer
language sql
security definer
set search_path = ''
as $$
  with gone as (delete from public.waitlist_signups where email = lower(trim(p_email)) returning 1)
  select count(*)::integer from gone;
$$;

create function public.purge_expired_waitlist(p_days integer default 90)
returns integer
language sql
security definer
set search_path = ''
as $$
  with gone as (delete from public.waitlist_signups where created_at < now() - make_interval(days => p_days) returning 1)
  select count(*)::integer from gone;
$$;

revoke all on function public.delete_waitlist_signup(text) from public, anon, authenticated;
revoke all on function public.purge_expired_waitlist(integer) from public, anon, authenticated;
