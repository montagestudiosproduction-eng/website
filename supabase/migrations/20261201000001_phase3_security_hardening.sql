-- Phase 3 Security Hardening Migration (Additive — do not alter 20261128000001/20261128000002)
-- 1. Prune stale expired/unconsumed otp_challenges safely respecting form_submissions FK (on delete restrict).
-- 2. Split verification into IP rate-limit-first prepare_otp_verification + row-locked finalize_otp_verification
--    so rate-limited IPs never execute challenge lookups.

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
#variable_conflict use_column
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
    delete from public.otp_rate_limits rl
    where rl.created_at < v_now - interval '24 hours';

    -- Opportunistic cleanup of stale expired & unconsumed OTP challenges (> 24 hours past expiry),
    -- excluding any row referenced by form_submissions (on delete restrict).
    delete from public.otp_challenges c
    where c.expires_at < v_now - interval '24 hours'
      and c.consumed_at is null
      and not exists (
          select 1 from public.form_submissions fs
          where fs.challenge_id = c.id
      );

    if p_challenge_id is not null then
        select c.* into v_existing
        from public.otp_challenges c
        where c.id = p_challenge_id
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

    select max(rl.created_at) into v_recent_email_send
    from public.otp_rate_limits rl
    where rl.scope = 'email'
      and rl.subject_hash = p_email_hash
      and rl.action = 'otp_send'
      and rl.created_at > v_now - make_interval(secs => p_cooldown_seconds);

    if v_recent_email_send is not null then
        return query select
            'COOLDOWN'::text,
            p_challenge_id,
            null::timestamptz,
            v_recent_email_send + make_interval(secs => p_cooldown_seconds),
            greatest(1, ceil(extract(epoch from ((v_recent_email_send + make_interval(secs => p_cooldown_seconds)) - v_now)))::integer);
        return;
    end if;

    select count(*), min(rl.created_at)
    into v_email_count, v_oldest_email
    from public.otp_rate_limits rl
    where rl.scope = 'email'
      and rl.subject_hash = p_email_hash
      and rl.action = 'otp_send'
      and rl.created_at >= v_window_start;

    if v_email_count >= p_email_window_limit then
        return query select
            'EMAIL_RATE_LIMITED'::text,
            p_challenge_id,
            null::timestamptz,
            null::timestamptz,
            greatest(1, ceil(extract(epoch from ((v_oldest_email + make_interval(mins => p_window_minutes)) - v_now)))::integer);
        return;
    end if;

    select count(*), min(rl.created_at)
    into v_ip_count, v_oldest_ip
    from public.otp_rate_limits rl
    where rl.scope = 'ip'
      and rl.subject_hash = p_ip_hash
      and rl.action = 'otp_send'
      and rl.created_at >= v_window_start;

    if v_ip_count >= p_ip_window_limit then
        return query select
            'IP_RATE_LIMITED'::text,
            p_challenge_id,
            null::timestamptz,
            null::timestamptz,
            greatest(1, ceil(extract(epoch from ((v_oldest_ip + make_interval(mins => p_window_minutes)) - v_now)))::integer);
        return;
    end if;

    if p_challenge_id is not null then
        update public.otp_challenges c
        set code_hash = p_code_hash,
            code_salt = p_code_salt,
            attempts = 0,
            resend_count = c.resend_count + 1,
            ip_hash = p_ip_hash,
            expires_at = v_expires_at,
            resend_available_at = v_resend_at
        where c.id = p_challenge_id
        returning c.id into v_new_id;
    else
        update public.otp_challenges c
        set expires_at = least(c.expires_at, v_now)
        where c.email = p_email
          and c.form_type = p_form_type
          and c.consumed_at is null
          and c.expires_at > v_now;

        insert into public.otp_challenges (
            email, form_type, code_hash, code_salt, ip_hash, expires_at, resend_available_at
        )
        values (
            p_email, p_form_type, p_code_hash, p_code_salt, p_ip_hash, v_expires_at, v_resend_at
        )
        returning id into v_new_id;
    end if;

    insert into public.otp_rate_limits (scope, subject_hash, action)
    values
        ('email', p_email_hash, 'otp_send'),
        ('ip', p_ip_hash, 'otp_send');

    return query select 'ISSUED'::text, v_new_id, v_expires_at, v_resend_at, 0;
end;
$$;

-- Check and record IP verify rate limit strictly BEFORE looking up otp_challenges.
create or replace function public.prepare_otp_verification(
    p_challenge_id uuid,
    p_email text,
    p_form_type text,
    p_ip_hash text,
    p_ip_verify_limit integer default 25,
    p_window_minutes integer default 15
)
returns table (
    status text,
    code_hash text,
    code_salt text,
    attempts_used integer,
    attempts_remaining integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
    v_now timestamptz := now();
    v_row public.otp_challenges%rowtype;
    v_ip_verify_count integer;
    v_window_start timestamptz := v_now - make_interval(mins => p_window_minutes);
begin
    select count(*) into v_ip_verify_count
    from public.otp_rate_limits rl
    where rl.scope = 'ip'
      and rl.subject_hash = p_ip_hash
      and rl.action = 'otp_verify'
      and rl.created_at >= v_window_start;

    if v_ip_verify_count >= p_ip_verify_limit then
        return query select 'IP_RATE_LIMITED'::text, null::text, null::text, 0, 0;
        return;
    end if;

    insert into public.otp_rate_limits (scope, subject_hash, action)
    values ('ip', p_ip_hash, 'otp_verify');

    select c.* into v_row
    from public.otp_challenges c
    where c.id = p_challenge_id;

    if not found then
        return query select 'NOT_FOUND'::text, null::text, null::text, 0, 0;
        return;
    end if;

    if v_row.email <> p_email or v_row.form_type <> p_form_type then
        return query select 'MISMATCH'::text, null::text, null::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
        return;
    end if;

    if v_row.consumed_at is not null then
        return query select 'ALREADY_CONSUMED'::text, null::text, null::text, v_row.attempts, 0;
        return;
    end if;

    if v_now > v_row.expires_at then
        return query select 'EXPIRED'::text, null::text, null::text, v_row.attempts, 0;
        return;
    end if;

    if v_row.attempts >= v_row.max_attempts then
        return query select 'MAX_ATTEMPTS'::text, null::text, null::text, v_row.attempts, 0;
        return;
    end if;

    return query select
        'READY'::text,
        v_row.code_hash,
        v_row.code_salt,
        v_row.attempts,
        greatest(0, v_row.max_attempts - v_row.attempts);
end;
$$;

-- Row-locked finalization after Edge Function verifies salted+peppered hash match.
create or replace function public.finalize_otp_verification(
    p_challenge_id uuid,
    p_email text,
    p_form_type text,
    p_is_match boolean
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
#variable_conflict use_column
declare
    v_now timestamptz := now();
    v_row public.otp_challenges%rowtype;
begin
    select c.* into v_row
    from public.otp_challenges c
    where c.id = p_challenge_id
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
        update public.otp_challenges c
        set attempts = c.attempts + 1
        where c.id = p_challenge_id
        returning c.attempts into v_row.attempts;

        if v_row.attempts >= v_row.max_attempts then
            return query select 'MAX_ATTEMPTS'::text, v_row.attempts, 0;
        else
            return query select 'INVALID_CODE'::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
        end if;
        return;
    end if;

    update public.otp_challenges c
    set verified_at = v_now,
        consumed_at = v_now
    where c.id = p_challenge_id;

    return query select 'VERIFIED'::text, v_row.attempts, greatest(0, v_row.max_attempts - v_row.attempts);
end;
$$;

revoke all on function public.prepare_otp_verification(uuid, text, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.finalize_otp_verification(uuid, text, text, boolean) from public, anon, authenticated;

grant execute on function public.prepare_otp_verification(uuid, text, text, text, integer, integer) to service_role;
grant execute on function public.finalize_otp_verification(uuid, text, text, boolean) to service_role;
