-- AWS Amplify Gen 3 PostgreSQL migration for Data Bank
-- Rules verified:
--   - owner_id uses text with default auth.uid() referencing auth."user"(id)
--   - Every table enables RLS, defines explicit policies using (select auth.uid())
--   - Explicit GRANTs for the authenticated role (required by Amplify Gen 3 Data API)
--   - UNIQUE (owner_id, credit_date) enforces idempotent midnight rollovers

create table public.user_profiles (
  owner_id              text primary key default auth.uid() references auth."user"(id) on delete cascade,
  phone_number          text not null default '+91 98765 43210',
  plan_id               text not null default 'carrier-a-2gb',
  daily_quota_mb        integer not null default 2048 check (daily_quota_mb > 0),
  rollover_cap_mb       integer not null default 10240 check (rollover_cap_mb > 0),
  expiry_days           integer not null default 30 check (expiry_days > 0),
  consent_granted       boolean not null default false,
  auto_use_saved_data   boolean not null default true,
  notifications_enabled boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.wallet_layers (
  id           bigint generated always as identity primary key,
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  credit_date  date not null,
  original_mb  integer not null check (original_mb > 0),
  remaining_mb integer not null check (remaining_mb >= 0 and remaining_mb <= original_mb),
  expires_at   date not null,
  created_at   timestamptz not null default now(),
  -- Idempotency guarantee: a user can never be double-credited for the same day
  unique (owner_id, credit_date)
);

create index wallet_layers_owner_expiry_idx
  on public.wallet_layers (owner_id, expires_at)
  where remaining_mb > 0;

create table public.ledger_entries (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind        text not null check (kind in ('saved', 'used', 'expired', 'shared')),
  amount_mb   integer not null check (amount_mb > 0),
  entry_date  date not null,
  title       text not null,
  subtitle    text not null default '',
  share_code  text,
  created_at  timestamptz not null default now()
);

create index ledger_entries_owner_date_idx
  on public.ledger_entries (owner_id, entry_date desc);

create table public.alerts (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind       text not null check (kind in ('expiry', 'low-balance', 'rollover', 'cap', 'info')),
  title      text not null,
  body       text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

create index alerts_owner_unread_idx
  on public.alerts (owner_id, is_read, created_at desc);

-- Enable Row Level Security on every table
alter table public.user_profiles enable row level security;
alter table public.wallet_layers enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.alerts enable row level security;

-- user_profiles policies
create policy "user_profiles_select_own" on public.user_profiles for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "user_profiles_insert_own" on public.user_profiles for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "user_profiles_update_own" on public.user_profiles for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- wallet_layers policies
create policy "wallet_layers_select_own" on public.wallet_layers for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "wallet_layers_insert_own" on public.wallet_layers for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "wallet_layers_update_own" on public.wallet_layers for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "wallet_layers_delete_own" on public.wallet_layers for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- ledger_entries policies
create policy "ledger_entries_select_own" on public.ledger_entries for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "ledger_entries_insert_own" on public.ledger_entries for insert
  to authenticated with check ((select auth.uid()) = owner_id);

-- alerts policies
create policy "alerts_select_own" on public.alerts for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "alerts_insert_own" on public.alerts for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "alerts_update_own" on public.alerts for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "alerts_delete_own" on public.alerts for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Explicit Data API grants
grant select, insert, update on public.user_profiles to authenticated;
grant select, insert, update, delete on public.wallet_layers to authenticated;
grant select, insert on public.ledger_entries to authenticated;
grant select, insert, update, delete on public.alerts to authenticated;
