-- Daily usage counts for free accounts (already applied to the "scriptorium" Supabase project).
-- Only the site's server writes here, with the secret key. People can't read or change it.
create table if not exists public.usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default ((now() at time zone 'America/Phoenix')::date),
  kind text not null constraint usage_kind_check check (kind in ('questions','deeper','nlt','esv')),
  count integer not null default 0,
  primary key (user_id, day, kind)
);
alter table public.usage enable row level security;
revoke all on public.usage from anon, authenticated;

-- Adds one use and returns the new count, or -1 (without counting) when the daily limit is already reached.
create or replace function public.bump_usage(p_user uuid, p_kind text, p_limit integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare d date := (now() at time zone 'America/Phoenix')::date; n integer;
begin
  insert into public.usage(user_id, day, kind, count) values (p_user, d, p_kind, 0)
  on conflict (user_id, day, kind) do nothing;
  update public.usage set count = count + 1
   where user_id = p_user and day = d and kind = p_kind and count < p_limit
  returning count into n;
  return coalesce(n, -1);
end $$;
revoke all on function public.bump_usage(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.bump_usage(uuid, text, integer) to service_role;
grant select, insert, update on public.usage to service_role;
