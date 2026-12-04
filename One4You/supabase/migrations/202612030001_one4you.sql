begin;

create table public.one4you_content (
  id integer primary key check (id = 1),
  revision integer not null check (revision > 0),
  payload jsonb not null
);
create table public.one4you_admin_factors (
  user_id uuid primary key references auth.users(id) on delete cascade,
  factor_id uuid not null unique
);
create table public.one4you_admin_sessions (
  token_hash text primary key check (length(token_hash) = 64),
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
create index one4you_admin_sessions_expiry on public.one4you_admin_sessions (expires_at);

create table public.one4you_auth_limits (
  action text not null check (action in ('password', 'enroll', 'totp')),
  window_start timestamptz not null,
  attempts integer not null,
  primary key (action, window_start)
);
create table public.one4you_daily_pageviews (
  day date primary key,
  visits bigint not null check (visits > 0)
);

alter table public.one4you_content enable row level security;
alter table public.one4you_admin_factors enable row level security;
alter table public.one4you_admin_sessions enable row level security;
alter table public.one4you_auth_limits enable row level security;
alter table public.one4you_daily_pageviews enable row level security;

revoke all on public.one4you_content, public.one4you_admin_factors, public.one4you_admin_sessions,
  public.one4you_auth_limits, public.one4you_daily_pageviews from public, anon, authenticated;
grant select, insert, update, delete on public.one4you_content, public.one4you_admin_factors, public.one4you_admin_sessions,
  public.one4you_auth_limits, public.one4you_daily_pageviews to service_role;

create function public.one4you_save_content(p_revision integer, p_payload jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_revision = 0 then
    insert into public.one4you_content (id, revision, payload)
    values (1, 1, p_payload)
    on conflict (id) do nothing;
  else
    update public.one4you_content
    set revision = revision + 1, payload = p_payload
    where id = 1 and revision = p_revision;
  end if;
  return found;
end;
$$;

create function public.one4you_auth_attempt(p_action text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  slot timestamptz := date_bin('5 minutes', now(), '2000-01-01 UTC'::timestamptz);
  limit_attempts integer := case p_action when 'password' then 10 when 'enroll' then 5 else 15 end;
  new_count integer;
begin
  delete from public.one4you_auth_limits where window_start < slot - interval '5 minutes';
  insert into public.one4you_auth_limits (action, window_start, attempts)
  values (p_action, slot, 1)
  on conflict (action, window_start) do update
    set attempts = one4you_auth_limits.attempts + 1
    where one4you_auth_limits.attempts < limit_attempts
  returning attempts into new_count;
  return new_count is not null;
end;
$$;

create function public.one4you_count_pageview()
returns void language sql security invoker set search_path = '' as $$
  insert into public.one4you_daily_pageviews (day, visits)
  values ((now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (day) do update set visits = one4you_daily_pageviews.visits + 1;
$$;

revoke all on function public.one4you_save_content(integer,jsonb), public.one4you_auth_attempt(text),
  public.one4you_count_pageview() from public, anon, authenticated;
grant execute on function public.one4you_save_content(integer,jsonb), public.one4you_auth_attempt(text),
  public.one4you_count_pageview() to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('one4you-media', 'one4you-media', true, 4194304,
  array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

commit;
