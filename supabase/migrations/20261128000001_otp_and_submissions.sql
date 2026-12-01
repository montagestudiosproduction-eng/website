-- Red Switch Website: Email OTP Verification, Rate Limiting & Form Submissions
-- Independent of Red Switch App. Strict RLS: only service_role (Edge Functions) can access tables.

-- 1. OTP Challenges
create table if not exists public.otp_challenges (
    id uuid primary key default gen_random_uuid(),
    email text not null,
    form_type text not null check (form_type in ('contact', 'brainstorm')),
    code_hash text not null,
    code_salt text not null,
    attempts integer not null default 0 check (attempts >= 0),
    max_attempts integer not null default 5 check (max_attempts > 0),
    resend_count integer not null default 0 check (resend_count >= 0),
    ip_hash text not null,
    expires_at timestamptz not null,
    resend_available_at timestamptz not null,
    verified_at timestamptz,
    consumed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_otp_challenges_email_type_created
    on public.otp_challenges (email, form_type, created_at desc);

create index if not exists idx_otp_challenges_expires_at
    on public.otp_challenges (expires_at);

-- 2. Rate Limits (sliding window for email & IP)
create table if not exists public.otp_rate_limits (
    id bigint generated always as identity primary key,
    scope text not null check (scope in ('email', 'ip')),
    subject_hash text not null,
    action text not null check (action in ('otp_send', 'otp_verify')),
    created_at timestamptz not null default now()
);

create index if not exists idx_otp_rate_limits_lookup
    on public.otp_rate_limits (scope, subject_hash, action, created_at desc);

create index if not exists idx_otp_rate_limits_created_at
    on public.otp_rate_limits (created_at);

-- 3. Verified Form Submissions (Contact & Brainstorm)
create table if not exists public.form_submissions (
    id uuid primary key default gen_random_uuid(),
    challenge_id uuid not null unique references public.otp_challenges(id) on delete restrict,
    form_type text not null check (form_type in ('contact', 'brainstorm')),
    name text not null,
    email text not null,
    company text,
    phone text,
    instagram text,
    project_name text,
    message text,
    payload jsonb not null default '{}'::jsonb,
    email_delivery_status text not null default 'pending' check (email_delivery_status in ('pending', 'sent', 'failed')),
    resend_email_id text,
    email_delivery_error text,
    ip_hash text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_form_submissions_type_created
    on public.form_submissions (form_type, created_at desc);

create index if not exists idx_form_submissions_email_created
    on public.form_submissions (email, created_at desc);

-- 4. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_otp_challenges_updated_at on public.otp_challenges;
create trigger trg_otp_challenges_updated_at
    before update on public.otp_challenges
    for each row execute function public.set_updated_at();

drop trigger if exists trg_form_submissions_updated_at on public.form_submissions;
create trigger trg_form_submissions_updated_at
    before update on public.form_submissions
    for each row execute function public.set_updated_at();

-- 5. Strict Row Level Security (Default Deny for anon & authenticated)
alter table public.otp_challenges enable row level security;
alter table public.otp_challenges force row level security;

alter table public.otp_rate_limits enable row level security;
alter table public.otp_rate_limits force row level security;

alter table public.form_submissions enable row level security;
alter table public.form_submissions force row level security;

revoke all on table public.otp_challenges from public, anon, authenticated;
revoke all on table public.otp_rate_limits from public, anon, authenticated;
revoke all on table public.form_submissions from public, anon, authenticated;

grant all on table public.otp_challenges to service_role;
grant all on table public.otp_rate_limits to service_role;
grant all on table public.form_submissions to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 6. Atomic OTP Issuance & Resend RPC (with 60s cooldown, 10m expiry, IP & email rate limits)
create or replace function public.issue_otp_challenge(
    p_email text,
    p_form_type text,
    p_code_hash text,
    p_code_salt text,
    p_email_hash text,
    p_ip_hash text,
    p_challenge_id uuid default null,
    p_cooldown_seconds integer default 60,
    p_expiry_seconds integer default 600,
    p_email_window_limit integer default 5,
    p_ip_window_limit integer default 10,
    p_window_minutes integer default 15
)
returns table (
    status text,
    challenge_id uuid,
    expires_at timestamptz,
    resend_available_at timestamptz,
    retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_now timestamptz := now();
    v_existing public.otp_challenges%rowtype;
    v_recent_email_send timestamptz;
    v_email_count integer;
    v_ip_count integer;
    v_oldest_email timestamptz;
    v_oldest_ip timestamptz;
    v_new_id uuid;
    v_expires_at timestamptz := v_now + make_interval(secs => p_expiry_seconds);
    v_resend_at timestamptz := v_now + make_interval(secs => p_cooldown_seconds);
    v_window_start timestamptz := v_now - make_interval(mins => p_window_minutes);
begin
    -- Opportunistic cleanup of old rate-limit events (> 24 hours)
    delete from public.otp_rate_limits
    where created_at < v_now - interval '24 hours';

    -- If resending for a specific challenge, lock and validate it first
    if p_challenge_id is not null then
        select * into v_existing
        from public.otp_challenges
        where id = p_challenge_id
        for update;

        if not found then
            return query select 'NOT_FOUND'::text, null::uuid, null::timestamptz, null::timestamptz, 0;
            return;
        end if;

        if v_existing.email <> p_email or v_existing.form_type <> p_form_type then
            return query select 'MISMATCH'::text, null::uuid, null::timestamptz, null::timestamptz, 0;
            return;
        end if;

        if v_existing.consumed_at is not null then
            return query select 'ALREADY_CONSUMED'::text, null::uuid, null::timestamptz, null::timestamptz, 0;
            return;
        end if;

        if v_now < v_existing.resend_available_at then
            return query select
                'COOLDOWN'::text,
                v_existing.id,
                v_existing.expires_at,
                v_existing.resend_available_at,
                greatest(1, ceil(extract(epoch from (v_existing.resend_available_at - v_now)))::integer);
            return;
        end if;
    end if;

    -- Prevent bypassing 60s cooldown by starting a new challenge for the same email
    select max(created_at) into v_recent_email_send
    from public.otp_rate_limits
    where scope = 'email'
      and subject_hash = p_email_hash
      and action = 'otp_send'
      and created_at > v_now - make_interval(secs => p_cooldown_seconds);

    if v_recent_email_send is not null then
        return query select
            'COOLDOWN'::text,
            p_challenge_id,
            null::timestamptz,
            v_recent_email_send + make_interval(secs => p_cooldown_seconds),
            greatest(1, ceil(extract(epoch from ((v_recent_email_send + make_interval(secs => p_cooldown_seconds)) - v_now)))::integer);
        return;
    end if;

    -- Per-email sliding-window rate limit
    select count(*), min(created_at)
    into v_email_count, v_oldest_email
    from public.otp_rate_limits
    where scope = 'email'
      and subject_hash = p_email_hash
      and action = 'otp_send'
      and created_at >= v_window_start;

    if v_email_count >= p_email_window_limit then
        return query select
            'EMAIL_RATE_LIMITED'::text,
            p_challenge_id,
            null::timestamptz,
            null::timestamptz,
            greatest(1, ceil(extract(epoch from ((v_oldest_email + make_interval(mins => p_window_minutes)) - v_now)))::integer);
        return;
    end if;

    -- Per-IP sliding-window rate limit
    select count(*), min(created_at)
    into v_ip_count, v_oldest_ip
    from public.otp_rate_limits
    where scope = 'ip'
      and subject_hash = p_ip_hash
      and action = 'otp_send'
      and created_at >= v_window_start;

    if v_ip_count >= p_ip_window_limit then
        return query select
            'IP_RATE_LIMITED'::text,
            p_challenge_id,
            null::timestamptz,
            null::timestamptz,
            greatest(1, ceil(extract(epoch from ((v_oldest_ip + make_interval(mins => p_window_minutes)) - v_now)))::integer);
        return;
    end if;

    -- Issue or refresh the challenge
    if p_challenge_id is not null then
        update public.otp_challenges
        set code_hash = p_code_hash,
            code_salt = p_code_salt,
            attempts = 0,
            resend_count = resend_count + 1,
            ip_hash = p_ip_hash,
            expires_at = v_expires_at,
            resend_available_at = v_resend_at
        where id = p_challenge_id
        returning id into v_new_id;
    else
        -- Expire any previous unconsumed challenges for this email & form_type
        update public.otp_challenges
        set expires_at = least(expires_at, v_now)
        where email = p_email
          and form_type = p_form_type
          and consumed_at is null
          and expires_at > v_now;

        insert into public.otp_challenges (
            email, form_type, code_hash, code_salt, ip_hash, expires_at, resend_available_at
        )
        values (
            p_email, p_form_type, p_code_hash, p_code_salt, p_ip_hash, v_expires_at, v_resend_at
        )
        returning id into v_new_id;
    end if;

    -- Record rate-limit events
    insert into public.otp_rate_limits (scope, subject_hash, action)
    values
        ('email', p_email_hash, 'otp_send'),
        ('ip', p_ip_hash, 'otp_send');

    return query select 'ISSUED'::text, v_new_id, v_expires_at, v_resend_at, 0;
end;
$$;

-- 7. Rollback OTP send if email provider fails transiently
create or replace function public.rollback_otp_send(
    p_challenge_id uuid,
    p_email_hash text,
    p_ip_hash text,
    p_was_resend boolean default false
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    -- Remove the latest rate-limit rows for this failed attempt so the user can retry cleanly
    delete from public.otp_rate_limits
    where id in (
        select id from public.otp_rate_limits
        where scope = 'email' and subject_hash = p_email_hash and action = 'otp_send'
        order by created_at desc
        limit 1
    );

    delete from public.otp_rate_limits
    where id in (
        select id from public.otp_rate_limits
        where scope = 'ip' and subject_hash = p_ip_hash and action = 'otp_send'
        order by created_at desc
        limit 1
    );

    if p_challenge_id is not null then
        if p_was_resend then
            update public.otp_challenges
            set resend_available_at = now()
            where id = p_challenge_id and consumed_at is null;
        else
            delete from public.otp_challenges
            where id = p_challenge_id and consumed_at is null;
        end if;
    end if;
end;
$$;

-- 8. Atomic OTP Verification Result Recorder (row-locked, enforces 10-min expiry & max 5 attempts)
create or replace function public.record_otp_verification(
    p_challenge_id uuid,
    p_email text,
    p_form_type text,
    p_is_match boolean,
    p_ip_hash text,
    p_ip_verify_limit integer default 25,
    p_window_minutes integer default 15
)
returns table (
    status text,
    attempts_used integer,
    attempts_remaining integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_now timestamptz := now();
    v_row public.otp_challenges%rowtype;
    v_ip_verify_count integer;
    v_window_start timestamptz := v_now - make_interval(mins => p_window_minutes);
begin
    select count(*) into v_ip_verify_count
    from public.otp_rate_limits
    where scope = 'ip'
      and subject_hash = p_ip_hash
      and action = 'otp_verify'
      and created_at >= v_window_start;

    if v_ip_verify_count >= p_ip_verify_limit then
        return query select 'IP_RATE_LIMITED'::text, 0, 0;
        return;
    end if;

    insert into public.otp_rate_limits (scope, subject_hash, action)
    values ('ip', p_ip_hash, 'otp_verify');

    select * into v_row
    from public.otp_challenges
    where id = p_challenge_id
    for update;

    if not found then
        return query select 'NOT_FOUND'::text, 0, 0;
        return;
    end if;

    if v_row.email <> p_email or v_row.form_type <> p_form_type then
        return query select 'MISMATCH'::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
        return;
    end if;

    if v_row.consumed_at is not null then
        return query select 'ALREADY_CONSUMED'::text, v_row.attempts, 0;
        return;
    end if;

    if v_now > v_row.expires_at then
        return query select 'EXPIRED'::text, v_row.attempts, 0;
        return;
    end if;

    if v_row.attempts >= v_row.max_attempts then
        return query select 'MAX_ATTEMPTS'::text, v_row.attempts, 0;
        return;
    end if;

    if not p_is_match then
        update public.otp_challenges
        set attempts = attempts + 1
        where id = p_challenge_id
        returning attempts into v_row.attempts;

        if v_row.attempts >= v_row.max_attempts then
            return query select 'MAX_ATTEMPTS'::text, v_row.attempts, 0;
        else
            return query select 'INVALID_CODE'::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
        end if;
        return;
    end if;

    update public.otp_challenges
    set verified_at = v_now,
        consumed_at = v_now
    where id = p_challenge_id;

    return query select 'VERIFIED'::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.issue_otp_challenge(text, text, text, text, text, text, uuid, integer, integer, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.rollback_otp_send(uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.record_otp_verification(uuid, text, text, boolean, text, integer, integer) from public, anon, authenticated;

grant execute on function public.issue_otp_challenge(text, text, text, text, text, text, uuid, integer, integer, integer, integer, integer) to service_role;
grant execute on function public.rollback_otp_send(uuid, text, text, boolean) to service_role;
grant execute on function public.record_otp_verification(uuid, text, text, boolean, text, integer, integer) to service_role;
