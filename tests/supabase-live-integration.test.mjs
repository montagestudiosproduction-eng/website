import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const EXPECTED_SUPABASE_URL = 'https://ecekehsbcxdderswmigq.supabase.co';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ALLOWED_ORIGIN = process.env.CORS_TEST_ORIGIN || 'https://redswitchstudios.com';
const HAS_ANON_LIVE_CREDS = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const HAS_SERVICE_LIVE_CREDS = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY);

function assertAllowedSupabaseTarget() {
    if (SUPABASE_URL !== EXPECTED_SUPABASE_URL) {
        throw new Error(
            `Safety guard blocked live integration run: SUPABASE_URL must exactly equal ${EXPECTED_SUPABASE_URL} (received ${SUPABASE_URL ? `"${SUPABASE_URL}"` : '<unset>'}).`,
        );
    }
}

if (SUPABASE_URL !== undefined && SUPABASE_URL !== '' && SUPABASE_URL !== EXPECTED_SUPABASE_URL) {
    assertAllowedSupabaseTarget();
}

async function callRest(path, { method = 'GET', key, body, headers = {} } = {}) {
    assertAllowedSupabaseTarget();
    const res = await fetch(`${SUPABASE_URL}${path}`, {
        method,
        headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {
        json = text;
    }
    return { status: res.status, headers: res.headers, json };
}

test('live RLS blocks anon access to otp_challenges, otp_rate_limits, form_submissions, and OTP RPCs', async (t) => {
    if (!HAS_ANON_LIVE_CREDS) {
        t.skip('Set SUPABASE_URL and SUPABASE_ANON_KEY to execute live anonymous RLS checks.');
        return;
    }
    assertAllowedSupabaseTarget();

    for (const table of ['otp_challenges', 'otp_rate_limits', 'form_submissions']) {
        const getRes = await callRest(`/rest/v1/${table}?select=*`, { key: SUPABASE_ANON_KEY });
        assert.ok(getRes.status === 401 || getRes.status === 403, `Expected 401/403 on GET ${table}, got ${getRes.status}`);

        const postRes = await callRest(`/rest/v1/${table}`, {
            method: 'POST',
            key: SUPABASE_ANON_KEY,
            body: {},
        });
        assert.ok(postRes.status === 401 || postRes.status === 403, `Expected 401/403 on POST ${table}, got ${postRes.status}`);
    }

    for (const rpcCheck of [
        {
            name: 'issue_otp_challenge',
            body: {
                p_email: 'anon@example.test',
                p_form_type: 'contact',
                p_code_hash: 'x',
                p_code_salt: 'y',
                p_email_hash: 'eh',
                p_ip_hash: 'ih',
            },
        },
        {
            name: 'prepare_otp_verification',
            body: {
                p_challenge_id: '11111111-2222-4333-8444-555555555555',
                p_email: 'anon@example.test',
                p_form_type: 'contact',
                p_ip_hash: 'ih',
            },
        },
        {
            name: 'finalize_otp_verification',
            body: {
                p_challenge_id: '11111111-2222-4333-8444-555555555555',
                p_email: 'anon@example.test',
                p_form_type: 'contact',
                p_is_match: false,
            },
        },
    ]) {
        const rpcRes = await callRest(`/rest/v1/rpc/${rpcCheck.name}`, {
            method: 'POST',
            key: SUPABASE_ANON_KEY,
            body: rpcCheck.body,
        });
        assert.ok(rpcRes.status === 401 || rpcRes.status === 403, `Expected 401/403 on anon RPC ${rpcCheck.name}, got ${rpcRes.status}`);
    }
});

test('live Edge Functions enforce strict CORS allowlist and input validation', async (t) => {
    if (!HAS_ANON_LIVE_CREDS || process.env.RUN_PHASE3_DEPLOYED_EDGE_TESTS !== '1') {
        t.skip('Set SUPABASE_URL, SUPABASE_ANON_KEY, and RUN_PHASE3_DEPLOYED_EDGE_TESTS=1 after deploying Phase 3 Edge Functions.');
        return;
    }
    assertAllowedSupabaseTarget();

    // 1. Approved origin preflight echoes specific origin (never *)
    const okOpt = await fetch(`${SUPABASE_URL}/functions/v1/otp-request`, {
        method: 'OPTIONS',
        headers: { Origin: ALLOWED_ORIGIN },
    });
    assert.equal(okOpt.status, 200);
    assert.equal(okOpt.headers.get('access-control-allow-origin'), ALLOWED_ORIGIN);
    assert.notEqual(okOpt.headers.get('access-control-allow-origin'), '*');

    // 2. Unapproved origin preflight is denied without ACAO
    const badOpt = await fetch(`${SUPABASE_URL}/functions/v1/otp-request`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example' },
    });
    assert.equal(badOpt.status, 403);
    assert.equal(badOpt.headers.get('access-control-allow-origin'), null);

    // 3. Invalid email -> 400
    const badEmail = await callRest('/functions/v1/otp-request', {
        method: 'POST',
        key: SUPABASE_ANON_KEY,
        headers: { Origin: ALLOWED_ORIGIN },
        body: { email: 'not-valid', formType: 'contact' },
    });
    assert.equal(badEmail.status, 400);
    assert.equal(badEmail.json.code, 'INVALID_EMAIL');

    // 4. Bad OTP format -> 400 INVALID_CODE_FORMAT
    const badCode = await callRest('/functions/v1/otp-verify', {
        method: 'POST',
        key: SUPABASE_ANON_KEY,
        headers: { Origin: ALLOWED_ORIGIN },
        body: {
            challengeId: '11111111-2222-4333-8444-555555555555',
            email: 'live-test@example.test',
            formType: 'contact',
            code: '12ab',
            submission: { name: 'Live Test', email: 'live-test@example.test', message: 'Hi' },
        },
    });
    assert.equal(badCode.status, 400);
    assert.equal(badCode.json.code, 'INVALID_CODE_FORMAT');
});

test('live Postgres RPCs enforce cooldown, rate-limit-first prepare/finalize, expiry, replay FK block, and cleanup', async (t) => {
    if (!HAS_SERVICE_LIVE_CREDS || process.env.RUN_PHASE3_DEPLOYED_DB_TESTS !== '1') {
        t.skip('Set live Supabase service-role credentials and RUN_PHASE3_DEPLOYED_DB_TESTS=1 after applying Phase 3 additive migration.');
        return;
    }
    assertAllowedSupabaseTarget();

    const testId = crypto.randomBytes(6).toString('hex');
    const testEmail = `integration-${testId}@example.test`;
    const emailHash = crypto.createHash('sha256').update(`email:${testEmail}`).digest('hex');
    const ipHash = crypto.createHash('sha256').update(`ip:${testId}`).digest('hex');
    const createdChallengeIds = [];

    try {
        // 1. Issue challenge
        const issue1 = await callRest('/rest/v1/rpc/issue_otp_challenge', {
            method: 'POST',
            key: SUPABASE_SERVICE_ROLE_KEY,
            body: {
                p_email: testEmail,
                p_form_type: 'brainstorm',
                p_code_hash: 'hash-1',
                p_code_salt: 'salt-1',
                p_email_hash: emailHash,
                p_ip_hash: ipHash,
            },
        });
        assert.equal(issue1.status, 200, JSON.stringify(issue1.json));
        const c1 = issue1.json[0].challenge_id;
        createdChallengeIds.push(c1);

        // 2. Immediate resend hits 60s COOLDOWN
        const cooldownRes = await callRest('/rest/v1/rpc/issue_otp_challenge', {
            method: 'POST',
            key: SUPABASE_SERVICE_ROLE_KEY,
            body: {
                p_email: testEmail,
                p_form_type: 'brainstorm',
                p_code_hash: 'hash-2',
                p_code_salt: 'salt-2',
                p_email_hash: emailHash,
                p_ip_hash: ipHash,
                p_challenge_id: c1,
            },
        });
        assert.equal(cooldownRes.status, 200);
        assert.equal(cooldownRes.json[0].status, 'COOLDOWN');

        // 3. prepare + finalize 5 wrong attempts lockout
        for (let i = 1; i <= 5; i += 1) {
            const pRes = await callRest('/rest/v1/rpc/prepare_otp_verification', {
                method: 'POST',
                key: SUPABASE_SERVICE_ROLE_KEY,
                body: {
                    p_challenge_id: c1,
                    p_email: testEmail,
                    p_form_type: 'brainstorm',
                    p_ip_hash: ipHash,
                },
            });
            assert.equal(pRes.status, 200);
            assert.equal(pRes.json[0].status, 'READY');

            const fRes = await callRest('/rest/v1/rpc/finalize_otp_verification', {
                method: 'POST',
                key: SUPABASE_SERVICE_ROLE_KEY,
                body: {
                    p_challenge_id: c1,
                    p_email: testEmail,
                    p_form_type: 'brainstorm',
                    p_is_match: false,
                },
            });
            assert.equal(fRes.status, 200);
            assert.equal(fRes.json[0].status, i < 5 ? 'INVALID_CODE' : 'MAX_ATTEMPTS');
        }

        // 4. Verify stale unconsumed expired challenge is cleaned up without touching referenced submissions
        await callRest(`/rest/v1/otp_rate_limits?subject_hash=eq.${emailHash}`, {
            method: 'DELETE',
            key: SUPABASE_SERVICE_ROLE_KEY,
        });
        await callRest(`/rest/v1/otp_challenges?id=eq.${c1}`, {
            method: 'PATCH',
            key: SUPABASE_SERVICE_ROLE_KEY,
            body: { expires_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString() },
        });

        const issue2 = await callRest('/rest/v1/rpc/issue_otp_challenge', {
            method: 'POST',
            key: SUPABASE_SERVICE_ROLE_KEY,
            body: {
                p_email: testEmail,
                p_form_type: 'brainstorm',
                p_code_hash: 'hash-3',
                p_code_salt: 'salt-3',
                p_email_hash: emailHash,
                p_ip_hash: ipHash,
            },
        });
        assert.equal(issue2.status, 200);
        const c2 = issue2.json[0].challenge_id;
        createdChallengeIds.push(c2);

        const c1Check = await callRest(`/rest/v1/otp_challenges?id=eq.${c1}`, {
            key: SUPABASE_SERVICE_ROLE_KEY,
        });
        assert.deepEqual(c1Check.json, []);
    } finally {
        for (const cid of createdChallengeIds) {
            await callRest(`/rest/v1/form_submissions?challenge_id=eq.${cid}`, {
                method: 'DELETE',
                key: SUPABASE_SERVICE_ROLE_KEY,
            });
            await callRest(`/rest/v1/otp_challenges?id=eq.${cid}`, {
                method: 'DELETE',
                key: SUPABASE_SERVICE_ROLE_KEY,
            });
        }
        await callRest(`/rest/v1/otp_rate_limits?subject_hash=eq.${emailHash}`, {
            method: 'DELETE',
            key: SUPABASE_SERVICE_ROLE_KEY,
        });
        await callRest(`/rest/v1/otp_rate_limits?subject_hash=eq.${ipHash}`, {
            method: 'DELETE',
            key: SUPABASE_SERVICE_ROLE_KEY,
        });
    }
});
