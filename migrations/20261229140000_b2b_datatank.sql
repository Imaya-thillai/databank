-- DataTank B2B Platform — AWS Amplify Gen 3 PostgreSQL Schema
-- SIMULATOR ONLY: No real telecom connection. Zero telecom brands or currency values.
-- Whole MB accounting · Per-SIM enrolment · Unique tx_id idempotency · Separate roles.

create table public.app_users (
  user_id         text primary key default auth.uid() references auth."user"(id) on delete cascade,
  role            text not null default 'subscriber' check (role in ('subscriber', 'operator')),
  is_demo         boolean not null default false,
  consent_granted boolean not null default false,
  consent_at      timestamptz,
  created_at      timestamptz not null default now()
);

create table public.plan_rules (
  plan_id                  text primary key,
  label                    text not null,
  is_unlimited             boolean not null default false,
  is_eligible              boolean not null default true,
  daily_quota_mb           integer not null check (daily_quota_mb >= 0),
  cap_mb                   integer not null default 10240 check (cap_mb >= 0),
  validity_days            integer not null default 30 check (validity_days > 0),
  daily_redemption_limit_mb integer not null default 2048 check (daily_redemption_limit_mb >= 0),
  off_peak_start           time not null default '22:00',
  off_peak_end             time not null default '06:00',
  updated_at               timestamptz not null default now(),
  -- Unlimited plans are NEVER eligible for data wallet rollover
  constraint unlimited_not_eligible check (not (is_unlimited and is_eligible))
);

create table public.sims (
  sim_id               uuid primary key default gen_random_uuid(),
  owner_id             text not null default auth.uid() references auth."user"(id) on delete cascade,
  slot_label           text not null check (slot_label in ('SIM 1', 'SIM 2')),
  masked_msisdn        text not null,
  plan_id              text not null references public.plan_rules(plan_id),
  enrolled             boolean not null default false,
  operator_link_status text not null default 'linked'
    check (operator_link_status in ('linked', 'missing', 'reverify_required', 'ported_locked')),
  signup_date          date not null,
  demo_today           date,
  created_at           timestamptz not null default now(),
  unique (owner_id, slot_label)
);

create index sims_owner_idx on public.sims (owner_id);

create table public.daily_usage (
  id                 bigint generated always as identity primary key,
  sim_id             uuid not null references public.sims(sim_id) on delete cascade,
  owner_id           text not null default auth.uid() references auth."user"(id) on delete cascade,
  usage_date         date not null,
  operator_used_mb   integer not null default 0 check (operator_used_mb >= 0),
  device_estimate_mb integer check (device_estimate_mb is null or device_estimate_mb >= 0),
  settled            boolean not null default false,
  settled_at         timestamptz,
  unique (sim_id, usage_date)
);

create index daily_usage_owner_idx on public.daily_usage (owner_id, usage_date desc);

create table public.credits (
  id           bigint generated always as identity primary key,
  tx_id        text not null unique,
  sim_id       uuid not null references public.sims(sim_id) on delete cascade,
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  source_date  date not null,
  original_mb  integer not null check (original_mb > 0),
  remaining_mb integer not null check (remaining_mb >= 0 and remaining_mb <= original_mb),
  expires_at   date not null,
  created_at   timestamptz not null default now(),
  unique (sim_id, source_date)
);

create index credits_sim_expiry_idx on public.credits (sim_id, expires_at, id) where remaining_mb > 0;
create index credits_owner_idx on public.credits (owner_id);

create table public.redemptions (
  tx_id           text primary key,
  sim_id          uuid not null references public.sims(sim_id) on delete cascade,
  owner_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  amount_mb       integer not null check (amount_mb > 0),
  status          text not null check (status in ('pending', 'confirmed', 'retrying', 'failed_refunded')),
  attempts        integer not null default 0,
  max_attempts    integer not null default 3,
  slices_json     jsonb not null default '[]'::jsonb,
  operator_ack_id text,
  last_error      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index redemptions_owner_status_idx on public.redemptions (owner_id, status);

create table public.ledger (
  id           bigint generated always as identity primary key,
  tx_id        text not null unique,
  sim_id       uuid not null references public.sims(sim_id) on delete cascade,
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  event_type   text not null check (event_type in ('credit_saved', 'debit_pending', 'debit_confirmed', 'debit_refunded', 'credit_expired')),
  event_date   date not null,
  amount_mb    integer not null check (amount_mb > 0),
  source_label text not null default 'operator_record' check (source_label in ('operator_record', 'system_rule')),
  note         text not null default '',
  created_at   timestamptz not null default now()
);

create index ledger_owner_date_idx on public.ledger (owner_id, event_date desc, id desc);

create table public.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   text,
  actor_role text not null,
  action     text not null,
  target_id  text not null,
  summary    text not null,
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  ticket_id    bigint generated always as identity primary key,
  sim_id       uuid references public.sims(sim_id) on delete set null,
  owner_id     text references auth."user"(id) on delete set null,
  tx_id        text,
  subject      text not null,
  status       text not null default 'open' check (status in ('open', 'investigating', 'resolved')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index support_tickets_owner_idx on public.support_tickets (owner_id);

create table public.pilot_requests (
  id           bigint generated always as identity primary key,
  name         text not null,
  work_email   text not null,
  organization text not null,
  sim_band     text not null default '',
  notes        text not null default '',
  created_at   timestamptz not null default now()
);

create table public.vouchers (
  tx_id        text primary key,
  code         text not null unique,
  sim_id       uuid not null references public.sims(sim_id) on delete cascade,
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind         text not null check (kind in ('data_voucher', 'partner_perk_estimate')),
  amount_mb    integer not null check (amount_mb > 0),
  status       text not null default 'issued' check (status in ('issued', 'redeemed')),
  note         text not null default '',
  created_date date not null,
  created_at   timestamptz not null default now()
);

create index vouchers_owner_idx on public.vouchers (owner_id, created_at desc);

create table public.rate_limits (
  bucket_key text not null,
  window_ts  timestamptz not null default now(),
  id         bigint generated always as identity primary key
);

create index rate_limits_key_ts_idx on public.rate_limits (bucket_key, window_ts desc);

-- Seed default generic plan rules (1.5 GB, 2.0 GB, 3.0 GB, Unlimited ineligible — no telecom brand names)
insert into public.plan_rules (plan_id, label, is_unlimited, is_eligible, daily_quota_mb, cap_mb, validity_days, daily_redemption_limit_mb)
values
  ('fixed-1.5gb', 'Prepaid Fixed 1,536 MB/day (1.5 GB)', false, true, 1536, 10240, 30, 1536),
  ('fixed-2gb', 'Prepaid Fixed 2,048 MB/day (2.0 GB)', false, true, 2048, 10240, 30, 2048),
  ('fixed-3gb', 'Prepaid Fixed 3,072 MB/day (3.0 GB)', false, true, 3072, 10240, 30, 3072),
  ('unlimited-plan', 'Unlimited Data Plan (Ineligible)', true, false, 0, 0, 30, 0)
on conflict (plan_id) do nothing;

-- Role helper in private schema (not exposed over /rest/rpc)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.is_operator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_users u
    where u.user_id = (select auth.uid())
      and u.role = 'operator'
  );
$$;

grant usage on schema private to authenticated;
revoke execute on function private.is_operator() from public, anon;
grant execute on function private.is_operator() to authenticated;

-- Enable Row Level Security on every table
alter table public.app_users enable row level security;
alter table public.plan_rules enable row level security;
alter table public.sims enable row level security;
alter table public.daily_usage enable row level security;
alter table public.credits enable row level security;
alter table public.redemptions enable row level security;
alter table public.ledger enable row level security;
alter table public.audit_log enable row level security;
alter table public.support_tickets enable row level security;
alter table public.vouchers enable row level security;
alter table public.pilot_requests enable row level security;
alter table public.rate_limits enable row level security;

-- Read-only policies (all writes happen through server-side RPCs)
create policy "app_users_select_own" on public.app_users for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "plan_rules_select_all" on public.plan_rules for select to anon, authenticated
  using (true);

create policy "sims_select_own_or_op" on public.sims for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "daily_usage_select_own_or_op" on public.daily_usage for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "credits_select_own_or_op" on public.credits for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "redemptions_select_own_or_op" on public.redemptions for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "ledger_select_own_or_op" on public.ledger for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "audit_select_op" on public.audit_log for select to authenticated
  using ((select private.is_operator()));

create policy "tickets_select_own_or_op" on public.support_tickets for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "vouchers_select_own_or_op" on public.vouchers for select to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_operator()));

create policy "pilot_select_op" on public.pilot_requests for select to authenticated
  using ((select private.is_operator()));

-- Explicit SELECT-only browser grants (zero INSERT/UPDATE/DELETE grants)
grant select on public.plan_rules to anon, authenticated;
grant select on public.app_users, public.sims, public.daily_usage, public.credits,
  public.redemptions, public.vouchers, public.ledger, public.audit_log, public.support_tickets, public.pilot_requests
  to authenticated;

-- Rate-limited public pilot submission RPC
create or replace function public.submit_pilot_request(
  p_name text,
  p_work_email text,
  p_organization text,
  p_sim_band text default '',
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bucket text := 'pilot:' || pg_catalog.lower(pg_catalog.trim(p_work_email));
  v_recent integer;
begin
  select pg_catalog.count(*)::integer into v_recent
  from public.rate_limits
  where bucket_key = v_bucket
    and window_ts > pg_catalog.now() - interval '10 minutes';

  if v_recent >= 3 then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;

  insert into public.rate_limits (bucket_key) values (v_bucket);
  insert into public.pilot_requests (name, work_email, organization, sim_band, notes)
  values (pg_catalog.trim(p_name), pg_catalog.trim(p_work_email), pg_catalog.trim(p_organization), p_sim_band, p_notes);

  return pg_catalog.jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.submit_pilot_request(text, text, text, text, text) to anon, authenticated;
