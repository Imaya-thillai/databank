-- DataTank — AWS Amplify Gen 3 PostgreSQL Schema & Transactional Banking RPCs
-- SIMULATOR ONLY: No real telecom connection. Zero carrier names or logos.
--
-- Data rules (whole MB):
--   DAILY_QUOTA_MB       = 2048
--   WALLET_CAP_MB        = 10240
--   CREDIT_VALIDITY_DAYS = 30
--   Day boundary         = Asia/Kolkata (real users); profiles.demo_today (demo only)
--
-- Security model (verified against aws-amplify skill):
--   1. Every owner_id is text default auth.uid() references auth."user"(id) on delete cascade.
--   2. Every table in public enables RLS and wraps auth.uid() as (select auth.uid()).
--   3. Authenticated users get SELECT ONLY on all tables — the browser CANNOT insert,
--      update, or delete usage, credits, ledger, profiles, or settings directly.
--   4. Every mutation goes through SECURITY DEFINER RPCs with set search_path = '',
--      explicit auth.uid() checks, and row locks (FOR UPDATE on profiles + credits)
--      inside a single transaction so balances never go negative and double settlement
--      or concurrent double spends are impossible.
--   5. Internal helpers live in schema `private` (not exposed by /rest/rpc).

-- ── 1. Tables ────────────────────────────────────────────────────────────────
create table public.profiles (
  owner_id        text primary key default auth.uid() references auth."user"(id) on delete cascade,
  is_demo         boolean not null default false,
  signup_date     date not null,
  demo_today      date,
  consent_granted boolean not null default false,
  consent_at      timestamptz,
  created_at      timestamptz not null default now(),
  constraint profiles_demo_today_chk check (
    (is_demo = true and demo_today is not null) or (is_demo = false and demo_today is null)
  )
);

create table public.settings (
  owner_id       text primary key default auth.uid() references auth."user"(id) on delete cascade,
  auto_use_saved boolean not null default true,
  updated_at     timestamptz not null default now()
);

create table public.daily_usage (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  usage_date  date not null,
  used_mb     integer not null default 0 check (used_mb >= 0),
  settled     boolean not null default false,
  settled_at  timestamptz,
  updated_at  timestamptz not null default now(),
  constraint daily_usage_owner_date_uq unique (owner_id, usage_date)
);

create index daily_usage_owner_unsettled_idx
  on public.daily_usage (owner_id, usage_date)
  where settled = false;

create table public.credits (
  id           bigint generated always as identity primary key,
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  source_date  date not null,
  original_mb  integer not null check (original_mb > 0),
  remaining_mb integer not null check (remaining_mb >= 0 and remaining_mb <= original_mb),
  expires_at   date not null,
  created_at   timestamptz not null default now(),
  constraint credits_owner_source_uq unique (owner_id, source_date)
);

create index credits_owner_expiry_idx
  on public.credits (owner_id, expires_at, id)
  where remaining_mb > 0;

create table public.ledger (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  event_type text not null check (event_type in ('saved', 'used', 'expired')),
  event_date date not null,
  amount_mb  integer not null check (amount_mb > 0),
  credit_id  bigint references public.credits(id) on delete set null,
  note       text not null default '',
  created_at timestamptz not null default now()
);

create index ledger_owner_date_idx
  on public.ledger (owner_id, event_date desc, id desc);

create index ledger_credit_id_idx
  on public.ledger (credit_id)
  where credit_id is not null;

-- ── 2. Row Level Security & READ-ONLY browser grants ─────────────────────────
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.daily_usage enable row level security;
alter table public.credits enable row level security;
alter table public.ledger enable row level security;

create policy "profiles_select_own" on public.profiles for select
  to authenticated using ((select auth.uid()) = owner_id);

create policy "settings_select_own" on public.settings for select
  to authenticated using ((select auth.uid()) = owner_id);

create policy "daily_usage_select_own" on public.daily_usage for select
  to authenticated using ((select auth.uid()) = owner_id);

create policy "credits_select_own" on public.credits for select
  to authenticated using ((select auth.uid()) = owner_id);

create policy "ledger_select_own" on public.ledger for select
  to authenticated using ((select auth.uid()) = owner_id);

-- Strictly SELECT only. All writes go through validated SECURITY DEFINER RPCs.
grant select on public.profiles to authenticated;
grant select on public.settings to authenticated;
grant select on public.daily_usage to authenticated;
grant select on public.credits to authenticated;
grant select on public.ledger to authenticated;

-- ── 3. Private internal helpers (NOT exposed on /rest/rpc) ───────────────────
create schema private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.ist_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (pg_catalog.now() at time zone 'Asia/Kolkata')::date;
$$;

create or replace function private.user_today(p_owner_id text)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.is_demo then p.demo_today
    else private.ist_today()
  end
  from public.profiles p
  where p.owner_id = p_owner_id;
$$;

create or replace function private.expire_credits_on(p_owner_id text, p_on_date date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rec record;
  v_expired_total integer := 0;
begin
  for v_rec in
    select c.id, c.remaining_mb, c.source_date
    from public.credits c
    where c.owner_id = p_owner_id
      and c.remaining_mb > 0
      and c.expires_at <= p_on_date
    order by c.expires_at asc, c.id asc
    for update
  loop
    update public.credits
    set remaining_mb = 0
    where id = v_rec.id;

    insert into public.ledger (owner_id, event_type, event_date, amount_mb, credit_id, note)
    values (
      p_owner_id,
      'expired',
      p_on_date,
      v_rec.remaining_mb,
      v_rec.id,
      'Expired after 30 days (saved ' || pg_catalog.to_char(v_rec.source_date, 'DD Mon') || ')'
    );

    v_expired_total := v_expired_total + v_rec.remaining_mb;
  end loop;

  return v_expired_total;
end;
$$;

create or replace function private.settle_one_day(p_owner_id text, p_day date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_quota constant integer := 2048;
  c_cap   constant integer := 10240;
  c_valid constant integer := 30;
  v_usage_row public.daily_usage%rowtype;
  v_live_balance integer;
  v_unused_mb integer;
  v_credit_mb integer;
  v_credit_id bigint;
begin
  -- Ensure row exists so settlement flag is persisted idempotently (missed day = 0 used)
  insert into public.daily_usage (owner_id, usage_date, used_mb, settled)
  values (p_owner_id, p_day, 0, false)
  on conflict (owner_id, usage_date) do nothing;

  select * into v_usage_row
  from public.daily_usage du
  where du.owner_id = p_owner_id
    and du.usage_date = p_day
  for update;

  -- Idempotency check: never settle the same day twice
  if v_usage_row.settled then
    return 0;
  end if;

  -- First expire any credits whose expiry arrived on or before the end of p_day
  perform private.expire_credits_on(p_owner_id, p_day);

  -- Compute live unexpired balance right at settlement time
  select pg_catalog.coalesce(pg_catalog.sum(c.remaining_mb), 0)::integer
  into v_live_balance
  from public.credits c
  where c.owner_id = p_owner_id
    and c.remaining_mb > 0
    and c.expires_at > p_day;

  v_unused_mb := pg_catalog.greatest(0, c_quota - pg_catalog.least(v_usage_row.used_mb, c_quota));
  v_credit_mb := pg_catalog.greatest(0, pg_catalog.least(v_unused_mb, c_cap - v_live_balance));

  if v_credit_mb > 0 then
    insert into public.credits (owner_id, source_date, original_mb, remaining_mb, expires_at)
    values (p_owner_id, p_day, v_credit_mb, v_credit_mb, p_day + c_valid)
    on conflict (owner_id, source_date) do nothing
    returning id into v_credit_id;

    if v_credit_id is not null then
      insert into public.ledger (owner_id, event_type, event_date, amount_mb, credit_id, note)
      values (
        p_owner_id,
        'saved',
        p_day,
        v_credit_mb,
        v_credit_id,
        'Saved unused data from ' || pg_catalog.to_char(p_day, 'DD Mon')
      );
    end if;
  end if;

  update public.daily_usage
  set settled = true,
      settled_at = pg_catalog.now(),
      updated_at = pg_catalog.now()
  where id = v_usage_row.id;

  return pg_catalog.coalesce(v_credit_mb, 0);
end;
$$;

create or replace function private.settle_pending_days(p_owner_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_today date;
  v_day date;
  v_settled_count integer := 0;
  v_credited_total integer := 0;
  v_expired_total integer := 0;
begin
  select * into v_profile
  from public.profiles p
  where p.owner_id = p_owner_id
  for update;

  if not found then
    return pg_catalog.jsonb_build_object('settled_days', 0, 'credited_mb', 0, 'expired_mb', 0);
  end if;

  v_today := case when v_profile.is_demo then v_profile.demo_today else private.ist_today() end;

  -- Settle every past unsettled day from signup_date through (v_today - 1), oldest first
  v_day := v_profile.signup_date;
  while v_day < v_today loop
    if not exists (
      select 1 from public.daily_usage du
      where du.owner_id = p_owner_id
        and du.usage_date = v_day
        and du.settled = true
    ) then
      v_credited_total := v_credited_total + private.settle_one_day(p_owner_id, v_day);
      v_settled_count := v_settled_count + 1;
    end if;
    v_day := v_day + 1;
  end loop;

  -- Finally expire anything that expires on v_today
  v_expired_total := private.expire_credits_on(p_owner_id, v_today);

  return pg_catalog.jsonb_build_object(
    'settled_days', v_settled_count,
    'credited_mb', v_credited_total,
    'expired_mb', v_expired_total
  );
end;
$$;

create or replace function private.build_snapshot(p_owner_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_settings public.settings%rowtype;
  v_today date;
  v_used_today integer;
  v_saved_mb integer;
  v_next_expiry date;
  v_expiring_soon_mb integer;
begin
  select * into v_profile from public.profiles where owner_id = p_owner_id;
  select * into v_settings from public.settings where owner_id = p_owner_id;

  if v_profile.owner_id is null then
    return pg_catalog.jsonb_build_object('initialized', false);
  end if;

  v_today := case when v_profile.is_demo then v_profile.demo_today else private.ist_today() end;

  select pg_catalog.coalesce(du.used_mb, 0) into v_used_today
  from public.daily_usage du
  where du.owner_id = p_owner_id and du.usage_date = v_today;

  v_used_today := pg_catalog.coalesce(v_used_today, 0);

  select
    pg_catalog.coalesce(pg_catalog.sum(c.remaining_mb), 0)::integer,
    pg_catalog.min(c.expires_at),
    pg_catalog.coalesce(
      pg_catalog.sum(c.remaining_mb) filter (where c.expires_at <= v_today + 3),
      0
    )::integer
  into v_saved_mb, v_next_expiry, v_expiring_soon_mb
  from public.credits c
  where c.owner_id = p_owner_id
    and c.remaining_mb > 0
    and c.expires_at > v_today;

  return pg_catalog.jsonb_build_object(
    'initialized', true,
    'today', v_today,
    'timezone', 'Asia/Kolkata',
    'quota_mb', 2048,
    'cap_mb', 10240,
    'validity_days', 30,
    'is_demo', v_profile.is_demo,
    'signup_date', v_profile.signup_date,
    'consent_granted', v_profile.consent_granted,
    'auto_use_saved', pg_catalog.coalesce(v_settings.auto_use_saved, true),
    'used_today_mb', v_used_today,
    'saved_mb', v_saved_mb,
    'next_expiry', v_next_expiry,
    'expiring_soon_mb', v_expiring_soon_mb,
    'credits', pg_catalog.coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id', c.id,
            'source_date', c.source_date,
            'original_mb', c.original_mb,
            'remaining_mb', c.remaining_mb,
            'expires_at', c.expires_at
          ) order by c.expires_at asc, c.id asc
        )
        from public.credits c
        where c.owner_id = p_owner_id
          and c.remaining_mb > 0
          and c.expires_at > v_today
      ),
      '[]'::jsonb
    ),
    'daily_usage', pg_catalog.coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'usage_date', du.usage_date,
            'used_mb', du.used_mb,
            'settled', du.settled
          ) order by du.usage_date desc
        )
        from (
          select usage_date, used_mb, settled
          from public.daily_usage
          where owner_id = p_owner_id
          order by usage_date desc
          limit 14
        ) du
      ),
      '[]'::jsonb
    ),
    'ledger', pg_catalog.coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id', l.id,
            'event_type', l.event_type,
            'event_date', l.event_date,
            'amount_mb', l.amount_mb,
            'credit_id', l.credit_id,
            'note', l.note,
            'created_at', l.created_at
          ) order by l.event_date desc, l.id desc
        )
        from (
          select id, event_type, event_date, amount_mb, credit_id, note, created_at
          from public.ledger
          where owner_id = p_owner_id
          order by event_date desc, id desc
          limit 200
        ) l
      ),
      '[]'::jsonb
    )
  );
end;
$$;

create or replace function private.seed_demo_rows(p_owner_id text, p_today date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_c1 bigint;
  v_c2 bigint;
  v_c3 bigint;
  v_c4 bigint;
begin
  delete from public.ledger where owner_id = p_owner_id;
  delete from public.credits where owner_id = p_owner_id;
  delete from public.daily_usage where owner_id = p_owner_id;

  -- Mark every historical day from (p_today - 28) through (p_today - 1) as settled
  -- so lazy settlement never back-credits synthetic gap days in the demo wallet.
  insert into public.daily_usage (owner_id, usage_date, used_mb, settled, settled_at)
  select p_owner_id, d::date, 2048, true, pg_catalog.now()
  from pg_catalog.generate_series(p_today - 28, p_today - 1, interval '1 day') as d
  on conflict (owner_id, usage_date) do nothing;

  -- Override realistic 7-day daily usage history (past days settled, today partially used)
  insert into public.daily_usage (owner_id, usage_date, used_mb, settled, settled_at) values
    (p_owner_id, p_today - 28, 1248, true, pg_catalog.now()),
    (p_owner_id, p_today - 12, 1148, true, pg_catalog.now()),
    (p_owner_id, p_today - 7,  1320, true, pg_catalog.now()),
    (p_owner_id, p_today - 6,  1100, true, pg_catalog.now()),
    (p_owner_id, p_today - 5,  1480, true, pg_catalog.now()),
    (p_owner_id, p_today - 4,  920,  true, pg_catalog.now()),
    (p_owner_id, p_today - 3,  1260, true, pg_catalog.now()),
    (p_owner_id, p_today - 2,  1048, true, pg_catalog.now()),
    (p_owner_id, p_today - 1,  848,  true, pg_catalog.now()),
    (p_owner_id, p_today,      1228, false, null)
  on conflict (owner_id, usage_date) do update
  set used_mb = excluded.used_mb,
      settled = excluded.settled,
      settled_at = excluded.settled_at;

  -- Credits (oldest expiring in 2 days -> AMBER warning immediately visible!)
  insert into public.credits (owner_id, source_date, original_mb, remaining_mb, expires_at)
  values (p_owner_id, p_today - 28, 800, 800, p_today + 2)
  returning id into v_c1;

  insert into public.credits (owner_id, source_date, original_mb, remaining_mb, expires_at)
  values (p_owner_id, p_today - 12, 900, 900, p_today + 18)
  returning id into v_c2;

  insert into public.credits (owner_id, source_date, original_mb, remaining_mb, expires_at)
  values (p_owner_id, p_today - 2, 1000, 1000, p_today + 28)
  returning id into v_c3;

  insert into public.credits (owner_id, source_date, original_mb, remaining_mb, expires_at)
  values (p_owner_id, p_today - 1, 1200, 1200, p_today + 29)
  returning id into v_c4;

  -- Ledger (total live credits = 800 + 900 + 1000 + 1200 = 3900 MB ≈ 3.8 GB)
  insert into public.ledger (owner_id, event_type, event_date, amount_mb, credit_id, note) values
    (p_owner_id, 'saved',   p_today - 28, 800,  v_c1, 'Saved unused data (expiring soon)'),
    (p_owner_id, 'saved',   p_today - 12, 900,  v_c2, 'Saved unused data'),
    (p_owner_id, 'expired', p_today - 9,  240,  null, 'Expired after 30 days'),
    (p_owner_id, 'used',    p_today - 5,  320,  null, 'Used saved data (oldest first)'),
    (p_owner_id, 'saved',   p_today - 2,  1000, v_c3, 'Saved unused data'),
    (p_owner_id, 'saved',   p_today - 1,  1200, v_c4, 'Saved unused data');
end;
$$;

-- ── 4. Public Transactional RPCs (Data API /rest/rpc/*) ──────────────────────

create or replace function public.init_wallet(p_consent boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_today date := private.ist_today();
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  insert into public.profiles (owner_id, is_demo, signup_date, demo_today, consent_granted, consent_at)
  values (v_uid, false, v_today, null, p_consent, case when p_consent then pg_catalog.now() else null end)
  on conflict (owner_id) do nothing;

  insert into public.settings (owner_id, auto_use_saved)
  values (v_uid, true)
  on conflict (owner_id) do nothing;

  perform private.settle_pending_days(v_uid);
  return private.build_snapshot(v_uid);
end;
$$;

create or replace function public.init_demo_wallet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_today date := private.ist_today();
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  select * into v_profile from public.profiles where owner_id = v_uid for update;

  if not found then
    insert into public.profiles (owner_id, is_demo, signup_date, demo_today, consent_granted, consent_at)
    values (v_uid, true, v_today - 28, v_today, false, null);

    insert into public.settings (owner_id, auto_use_saved)
    values (v_uid, true)
    on conflict (owner_id) do nothing;

    perform private.seed_demo_rows(v_uid, v_today);
  elsif not v_profile.is_demo then
    raise exception 'FORBIDDEN_NON_DEMO' using errcode = '42501';
  end if;

  return private.build_snapshot(v_uid);
end;
$$;

create or replace function public.set_consent(p_granted boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  update public.profiles
  set consent_granted = p_granted,
      consent_at = case when p_granted then pg_catalog.now() else null end
  where owner_id = v_uid;

  return private.build_snapshot(v_uid);
end;
$$;

create or replace function public.update_settings(p_auto_use_saved boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  insert into public.settings (owner_id, auto_use_saved, updated_at)
  values (v_uid, p_auto_use_saved, pg_catalog.now())
  on conflict (owner_id) do update
  set auto_use_saved = excluded.auto_use_saved,
      updated_at = pg_catalog.now();

  return private.build_snapshot(v_uid);
end;
$$;

create or replace function public.settle_and_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_settlement jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  perform 1 from public.profiles where owner_id = v_uid for update;
  if not found then
    return pg_catalog.jsonb_build_object('initialized', false);
  end if;

  v_settlement := private.settle_pending_days(v_uid);
  return private.build_snapshot(v_uid) || pg_catalog.jsonb_build_object('last_settlement', v_settlement);
end;
$$;

create or replace function public.spend_data(p_amount_mb integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_quota constant integer := 2048;
  v_uid text := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_auto_use boolean;
  v_today date;
  v_used_today integer;
  v_quota_left integer;
  v_from_quota integer;
  v_from_saved integer;
  v_saved_available integer;
  v_remaining_to_take integer;
  v_take integer;
  v_credit record;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  if p_amount_mb is null or p_amount_mb <= 0 then
    raise exception 'INVALID_AMOUNT' using errcode = '22023';
  end if;

  -- Serialize all concurrent spends & settlements for this user
  select * into v_profile from public.profiles where owner_id = v_uid for update;
  if not found then
    raise exception 'WALLET_NOT_INITIALIZED' using errcode = 'P0002';
  end if;

  -- Always settle past unsettled days and expire due credits first
  perform private.settle_pending_days(v_uid);

  v_today := case when v_profile.is_demo then v_profile.demo_today else private.ist_today() end;

  select pg_catalog.coalesce(s.auto_use_saved, true) into v_auto_use
  from public.settings s where s.owner_id = v_uid;
  v_auto_use := pg_catalog.coalesce(v_auto_use, true);

  insert into public.daily_usage (owner_id, usage_date, used_mb, settled)
  values (v_uid, v_today, 0, false)
  on conflict (owner_id, usage_date) do nothing;

  select du.used_mb into v_used_today
  from public.daily_usage du
  where du.owner_id = v_uid and du.usage_date = v_today
  for update;

  v_quota_left := pg_catalog.greatest(0, c_quota - v_used_today);
  v_from_quota := pg_catalog.least(p_amount_mb, v_quota_left);
  v_from_saved := p_amount_mb - v_from_quota;

  if v_from_saved > 0 then
    if not v_auto_use then
      raise exception 'AUTO_USE_DISABLED' using errcode = 'P0001',
        hint = 'Turn on auto-use saved data in Settings to spend past your daily quota.';
    end if;

    -- Lock eligible credits in deterministic FIFO order (earliest expiry first)
    select pg_catalog.coalesce(pg_catalog.sum(c.remaining_mb), 0)::integer
    into v_saved_available
    from (
      select remaining_mb
      from public.credits
      where owner_id = v_uid
        and remaining_mb > 0
        and expires_at > v_today
      order by expires_at asc, id asc
      for update
    ) c;

    if v_saved_available < v_from_saved then
      raise exception 'NOT_ENOUGH_DATA' using errcode = 'P0001',
        hint = 'Not enough saved data to cover this request.';
    end if;

    v_remaining_to_take := v_from_saved;
    for v_credit in
      select id, remaining_mb, source_date
      from public.credits
      where owner_id = v_uid
        and remaining_mb > 0
        and expires_at > v_today
      order by expires_at asc, id asc
      for update
    loop
      exit when v_remaining_to_take <= 0;
      v_take := pg_catalog.least(v_credit.remaining_mb, v_remaining_to_take);

      update public.credits
      set remaining_mb = remaining_mb - v_take
      where id = v_credit.id;

      insert into public.ledger (owner_id, event_type, event_date, amount_mb, credit_id, note)
      values (
        v_uid,
        'used',
        v_today,
        v_take,
        v_credit.id,
        'Used saved data (from ' || pg_catalog.to_char(v_credit.source_date, 'DD Mon') || ')'
      );

      v_remaining_to_take := v_remaining_to_take - v_take;
    end loop;
  end if;

  if v_from_quota > 0 then
    update public.daily_usage
    set used_mb = used_mb + v_from_quota,
        updated_at = pg_catalog.now()
    where owner_id = v_uid and usage_date = v_today;
  end if;

  return private.build_snapshot(v_uid) || pg_catalog.jsonb_build_object(
    'last_spend', pg_catalog.jsonb_build_object(
      'requested_mb', p_amount_mb,
      'from_quota_mb', v_from_quota,
      'from_saved_mb', v_from_saved
    )
  );
end;
$$;

create or replace function public.advance_demo_day()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_settlement jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  select * into v_profile from public.profiles where owner_id = v_uid for update;
  if not found then
    raise exception 'WALLET_NOT_INITIALIZED' using errcode = 'P0002';
  end if;

  if not v_profile.is_demo then
    raise exception 'FORBIDDEN_NON_DEMO' using errcode = '42501',
      hint = 'The demo clock only applies to demo accounts.';
  end if;

  update public.profiles
  set demo_today = demo_today + 1
  where owner_id = v_uid;

  v_settlement := private.settle_pending_days(v_uid);
  return private.build_snapshot(v_uid) || pg_catalog.jsonb_build_object('last_settlement', v_settlement);
end;
$$;

create or replace function public.reset_demo_wallet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_today date := private.ist_today();
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED' using errcode = '28000';
  end if;

  select * into v_profile from public.profiles where owner_id = v_uid for update;
  if not found or not v_profile.is_demo then
    raise exception 'FORBIDDEN_NON_DEMO' using errcode = '42501';
  end if;

  update public.profiles
  set signup_date = v_today - 28,
      demo_today = v_today
  where owner_id = v_uid;

  perform private.seed_demo_rows(v_uid, v_today);
  return private.build_snapshot(v_uid);
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke execute on function public.init_wallet(boolean) from public, anon;
revoke execute on function public.init_demo_wallet() from public, anon;
revoke execute on function public.set_consent(boolean) from public, anon;
revoke execute on function public.update_settings(boolean) from public, anon;
revoke execute on function public.settle_and_snapshot() from public, anon;
revoke execute on function public.spend_data(integer) from public, anon;
revoke execute on function public.advance_demo_day() from public, anon;
revoke execute on function public.reset_demo_wallet() from public, anon;

grant execute on function public.init_wallet(boolean) to authenticated;
grant execute on function public.init_demo_wallet() to authenticated;
grant execute on function public.set_consent(boolean) to authenticated;
grant execute on function public.update_settings(boolean) to authenticated;
grant execute on function public.settle_and_snapshot() to authenticated;
grant execute on function public.spend_data(integer) to authenticated;
grant execute on function public.advance_demo_day() to authenticated;
grant execute on function public.reset_demo_wallet() to authenticated;
