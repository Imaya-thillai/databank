-- Additive migration (never edit already-applied 20261229140000_b2b_datatank.sql)
-- Adds VAS features: Data Freeze dates, Savings Streak counter, and B2B Team Data Pool.

alter table public.sims
  add column if not exists frozen_dates date[] not null default '{}',
  add column if not exists monthly_freeze_limit integer not null default 3 check (monthly_freeze_limit >= 0),
  add column if not exists streak_days integer not null default 0 check (streak_days >= 0);

create table if not exists public.team_pool_members (
  member_id       text primary key,
  owner_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  label           text not null,
  role_label      text not null,
  daily_quota_mb  integer not null default 2048 check (daily_quota_mb >= 0),
  used_today_mb   integer not null default 0 check (used_today_mb >= 0),
  contributed_mb  integer not null default 0 check (contributed_mb >= 0),
  received_mb     integer not null default 0 check (received_mb >= 0),
  updated_at      timestamptz not null default now()
);

create index if not exists team_pool_owner_idx on public.team_pool_members (owner_id);

alter table public.team_pool_members enable row level security;

create policy "team_pool_select_own_or_op" on public.team_pool_members for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

-- Read-only browser grant; allocations run through server-side RPCs only.
grant select on public.team_pool_members to authenticated;
