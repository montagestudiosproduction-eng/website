import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

import {
    OTP_COOLDOWN_SECONDS,
    OTP_EXPIRY_SECONDS,
} from '../supabase/functions/_shared/otp-core.mjs';
import {
    createOtpRequestHandler,
    createOtpVerifyHandler,
} from '../supabase/functions/_shared/handlers.mjs';

function createPostgresLikeState() {
    const challenges = new Map();
    const rateLimits = [];
    const submissions = new Map();

    const cleanupStale = (nowMs) => {
        for (let i = rateLimits.length - 1; i >= 0; i -= 1) {
            if (rateLimits[i].createdAt < nowMs - 24 * 3600 * 1000) {
                rateLimits.splice(i, 1);
            }
        }
        for (const [cid, c] of challenges.entries()) {
            const referenced = Array.from(submissions.values()).some((s) => s.challenge_id === cid);
            if (!referenced && !c.consumed_at && c.expires_at_ms < nowMs - 24 * 3600 * 1000) {
                challenges.delete(cid);
            }
        }
    };

    const db = {
        challenges,
        rateLimits,
        submissions,
        challengeLookupCount: 0,
        async rpc(fnName, params) {
            const nowMs = Date.now();
            if (fnName === 'issue_otp_challenge') {
                cleanupStale(nowMs);
                const cooldownSecs = params.p_cooldown_seconds ?? OTP_COOLDOWN_SECONDS;
                const expirySecs = params.p_expiry_seconds ?? OTP_EXPIRY_SECONDS;
                const emailLimit = params.p_email_window_limit ?? 5;
                const ipLimit = params.p_ip_window_limit ?? 10;
                const windowMs = (params.p_window_minutes ?? 15) * 60 * 1000;

                if (params.p_challenge_id) {
                    const existing = challenges.get(params.p_challenge_id);
                    if (!existing) return [{ status: 'NOT_FOUND' }];
                    if (existing.email !== params.p_email || existing.form_type !== params.p_form_type) {
                        return [{ status: 'MISMATCH' }];
                    }
                    if (existing.consumed_at) return [{ status: 'ALREADY_CONSUMED' }];
                    if (nowMs < existing.resend_available_ms) {
                        return [{
                            status: 'COOLDOWN',
                            challenge_id: existing.id,
                            expires_at: existing.expires_at,
                            resend_available_at: existing.resend_available_at,
                            retry_after_seconds: Math.max(1, Math.ceil((existing.resend_available_ms - nowMs) / 1000)),
                        }];
                    }
                }

                const recentSend = rateLimits
                    .filter((r) => r.scope === 'email' && r.subject_hash === params.p_email_hash && r.action === 'otp_send' && r.createdAt > nowMs - cooldownSecs * 1000)
                    .sort((a, b) => b.createdAt - a.createdAt)[0];
                if (recentSend) {
                    return [{
                        status: 'COOLDOWN',
                        challenge_id: params.p_challenge_id,
                        retry_after_seconds: Math.max(1, Math.ceil((recentSend.createdAt + cooldownSecs * 1000 - nowMs) / 1000)),
                    }];
                }

                const emailEvents = rateLimits.filter(
                    (r) => r.scope === 'email' && r.subject_hash === params.p_email_hash && r.action === 'otp_send' && r.createdAt >= nowMs - windowMs,
                );
                if (emailEvents.length >= emailLimit) {
                    return [{ status: 'EMAIL_RATE_LIMITED', retry_after_seconds: 60 }];
                }

                const ipEvents = rateLimits.filter(
                    (r) => r.scope === 'ip' && r.subject_hash === params.p_ip_hash && r.action === 'otp_send' && r.createdAt >= nowMs - windowMs,
                );
                if (ipEvents.length >= ipLimit) {
                    return [{ status: 'IP_RATE_LIMITED', retry_after_seconds: 60 }];
                }

                const expiresMs = nowMs + expirySecs * 1000;
                const resendMs = nowMs + cooldownSecs * 1000;
                let id = params.p_challenge_id;
                if (id) {
                    const row = challenges.get(id);
                    Object.assign(row, {
                        code_hash: params.p_code_hash,
                        code_salt: params.p_code_salt,
                        attempts: 0,
                        resend_count: row.resend_count + 1,
                        expires_at_ms: expiresMs,
                        expires_at: new Date(expiresMs).toISOString(),
                        resend_available_ms: resendMs,
                        resend_available_at: new Date(resendMs).toISOString(),
                    });
                } else {
                    id = crypto.randomUUID();
                    challenges.set(id, {
                        id,
                        email: params.p_email,
                        form_type: params.p_form_type,
                        code_hash: params.p_code_hash,
                        code_salt: params.p_code_salt,
                        attempts: 0,
                        max_attempts: 5,
                        resend_count: 0,
                        expires_at_ms: expiresMs,
                        expires_at: new Date(expiresMs).toISOString(),
                        resend_available_ms: resendMs,
                        resend_available_at: new Date(resendMs).toISOString(),
                        consumed_at: null,
                    });
                }
                rateLimits.push(
                    { scope: 'email', subject_hash: params.p_email_hash, action: 'otp_send', createdAt: nowMs },
                    { scope: 'ip', subject_hash: params.p_ip_hash, action: 'otp_send', createdAt: nowMs },
                );
                return [{
                    status: 'ISSUED',
                    challenge_id: id,
                    expires_at: new Date(expiresMs).toISOString(),
                    resend_available_at: new Date(resendMs).toISOString(),
                    retry_after_seconds: 0,
                }];
            }

            if (fnName === 'rollback_otp_send') {
                if (!params.p_was_resend) challenges.delete(params.p_challenge_id);
                return null;
            }

            if (fnName === 'prepare_otp_verification') {
                const limit = params.p_ip_verify_limit ?? 25;
                const windowMs = (params.p_window_minutes ?? 15) * 60 * 1000;
                const count = rateLimits.filter(
                    (r) => r.scope === 'ip' && r.subject_hash === params.p_ip_hash && r.action === 'otp_verify' && r.createdAt >= nowMs - windowMs,
                ).length;
                if (count >= limit) {
                    return [{ status: 'IP_RATE_LIMITED', code_hash: null, code_salt: null, attempts_used: 0, attempts_remaining: 0 }];
                }
                rateLimits.push({ scope: 'ip', subject_hash: params.p_ip_hash, action: 'otp_verify', createdAt: nowMs });

                db.challengeLookupCount += 1;
                const row = challenges.get(params.p_challenge_id);
                if (!row) return [{ status: 'NOT_FOUND', code_hash: null, code_salt: null, attempts_used: 0, attempts_remaining: 0 }];
                if (row.email !== params.p_email || row.form_type !== params.p_form_type) {
                    return [{ status: 'MISMATCH', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: Math.max(0, row.max_attempts - row.attempts) }];
                }
                if (row.consumed_at) {
                    return [{ status: 'ALREADY_CONSUMED', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                if (nowMs > row.expires_at_ms) {
                    return [{ status: 'EXPIRED', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                if (row.attempts >= row.max_attempts) {
                    return [{ status: 'MAX_ATTEMPTS', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                return [{
                    status: 'READY',
                    code_hash: row.code_hash,
                    code_salt: row.code_salt,
                    attempts_used: row.attempts,
                    attempts_remaining: Math.max(0, row.max_attempts - row.attempts),
                }];
            }

            if (fnName === 'finalize_otp_verification') {
                const row = challenges.get(params.p_challenge_id);
                if (!row) return [{ status: 'NOT_FOUND', attempts_used: 0, attempts_remaining: 0 }];
                if (row.consumed_at) return [{ status: 'ALREADY_CONSUMED', attempts_used: row.attempts, attempts_remaining: 0 }];
                if (nowMs > row.expires_at_ms) return [{ status: 'EXPIRED', attempts_used: row.attempts, attempts_remaining: 0 }];
                if (row.attempts >= row.max_attempts) return [{ status: 'MAX_ATTEMPTS', attempts_used: row.attempts, attempts_remaining: 0 }];
                if (!params.p_is_match) {
                    row.attempts += 1;
                    return [{
                        status: row.attempts >= row.max_attempts ? 'MAX_ATTEMPTS' : 'INVALID_CODE',
                        attempts_used: row.attempts,
                        attempts_remaining: Math.max(0, row.max_attempts - row.attempts),
                    }];
                }
                row.consumed_at = new Date(nowMs).toISOString();
                return [{ status: 'VERIFIED', attempts_used: row.attempts, attempts_remaining: Math.max(0, row.max_attempts - row.attempts) }];
            }

            throw new Error(`Unexpected RPC ${fnName}`);
        },
        async insertSubmission(row) {
            if (Array.from(submissions.values()).some((s) => s.challenge_id === row.challenge_id)) {
                throw new Error('duplicate challenge_id');
            }
            const id = crypto.randomUUID();
            const saved = { id, ...row };
            submissions.set(id, saved);
            return saved;
        },
        async updateSubmission(id, patch) {
            const existing = submissions.get(id);
            if (existing) Object.assign(existing, patch);
        },
    };
    return db;
}

async function startLocalEdgeHarness() {
    const db = createPostgresLikeState();
    const capturedEmails = [];
    const env = {
        OTP_HASH_PEPPER: 'local-integration-pepper',
        RESEND_API_KEY: 're_local_test_only',
        RESEND_FROM_EMAIL: 'RED SWITCH <noreply@redswitchstudios.com>',
        ALLOWED_CORS_ORIGINS: 'http://127.0.0.1:4173',
    };

    const mockResendFetch = async (url, opts) => {
        assert.equal(url, 'https://api.resend.com/emails');
        const payload = JSON.parse(opts.body);
        capturedEmails.push(payload);
        return new Response(JSON.stringify({ id: `re_local_${capturedEmails.length}` }), { status: 200 });
    };

    const reqHandler = createOtpRequestHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
        fetchImpl: mockResendFetch,
    });
    const verifyHandler = createOtpVerifyHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
        fetchImpl: mockResendFetch,
    });

    const server = http.createServer(async (req, res) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const bodyBuf = Buffer.concat(chunks);
        const fullUrl = `http://127.0.0.1${req.url}`;
        const webReq = new Request(fullUrl, {
            method: req.method,
            headers: req.headers,
            body: req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : bodyBuf,
        });

        const webRes = req.url.endsWith('/otp-request')
            ? await reqHandler(webReq)
            : req.url.endsWith('/otp-verify')
              ? await verifyHandler(webReq)
              : new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });

        const headersObj = {};
        webRes.headers.forEach((v, k) => {
            headersObj[k] = v;
        });
        res.writeHead(webRes.status, headersObj);
        res.end(Buffer.from(await webRes.arrayBuffer()));
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    return {
        baseUrl: `http://127.0.0.1:${port}`,
        db,
        capturedEmails,
        close: () => new Promise((resolve) => server.close(resolve)),
    };
}

test('http-integration: end-to-end HTTP Edge handler CORS, rate-limit ordering, sanitization, stale cleanup & delivery', async () => {
    const harness = await startLocalEdgeHarness();
    try {
        // 1. Disallowed Origin blocked on preflight & POST
        const badOpt = await fetch(`${harness.baseUrl}/otp-request`, {
            method: 'OPTIONS',
            headers: { Origin: 'https://untrusted.example' },
        });
        assert.equal(badOpt.status, 403);
        assert.equal(badOpt.headers.get('access-control-allow-origin'), null);

        // 2. Approved production Origin allowed cleanly
        const okOpt = await fetch(`${harness.baseUrl}/otp-request`, {
            method: 'OPTIONS',
            headers: { Origin: 'https://redswitchstudios.com' },
        });
        assert.equal(okOpt.status, 200);
        assert.equal(okOpt.headers.get('access-control-allow-origin'), 'https://redswitchstudios.com');
        assert.equal(okOpt.headers.get('vary'), 'Origin');

        // 3. Stale unconsumed challenge older than 24h past expiry is cleaned up while referenced submission challenge is preserved
        const staleId = crypto.randomUUID();
        const keptId = crypto.randomUUID();
        harness.db.challenges.set(staleId, {
            id: staleId,
            email: 'old@example.test',
            form_type: 'contact',
            code_hash: 'x',
            code_salt: 'y',
            attempts: 0,
            max_attempts: 5,
            resend_count: 0,
            expires_at_ms: Date.now() - 26 * 3600 * 1000,
            expires_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
            resend_available_ms: Date.now(),
            consumed_at: null,
        });
        harness.db.challenges.set(keptId, {
            id: keptId,
            email: 'kept@example.test',
            form_type: 'contact',
            code_hash: 'x',
            code_salt: 'y',
            attempts: 0,
            max_attempts: 5,
            resend_count: 0,
            expires_at_ms: Date.now() - 26 * 3600 * 1000,
            expires_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
            resend_available_ms: Date.now(),
            consumed_at: null,
        });
        await harness.db.insertSubmission({ challenge_id: keptId, form_type: 'contact', name: 'Kept', email: 'kept@example.test' });

        // 4. Send Contact OTP request with injected CR/LF name -> sanitized cleanly
        const reqRes = await fetch(`${harness.baseUrl}/otp-request`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Origin: 'https://redswitchstudios.com',
                'x-forwarded-for': '9.9.9.9, 198.51.100.77, 10.0.0.5',
            },
            body: JSON.stringify({
                email: 'client@redswitch-test.example',
                formType: 'contact',
                name: "Meera\r\nBcc: evil@attacker.test",
            }),
        });
        assert.equal(reqRes.status, 200);
        const reqJson = await reqRes.json();
        assert.equal(reqJson.ok, true);
        assert.equal(harness.db.challenges.has(staleId), false, 'stale unconsumed challenge must be pruned');
        assert.equal(harness.db.challenges.has(keptId), true, 'submission-referenced challenge must be preserved');

        const otpCode = harness.capturedEmails[0].text.match(/\b(\d{6})\b/)[1];

        // 5. Verify OTP + submit Contact inquiry over HTTP -> delivers sanitized email to create@redswitchstudios.com
        const verifyRes = await fetch(`${harness.baseUrl}/otp-verify`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Origin: 'https://www.redswitchstudios.com',
                'x-forwarded-for': '9.9.9.9, 198.51.100.77, 10.0.0.5',
            },
            body: JSON.stringify({
                challengeId: reqJson.challengeId,
                email: 'client@redswitch-test.example',
                formType: 'contact',
                code: otpCode,
                submission: {
                    name: "Meera\r\nBcc: evil@attacker.test",
                    email: 'client@redswitch-test.example',
                    message: 'Commercial film shoot inquiry.',
                },
            }),
        });
        assert.equal(verifyRes.status, 200);
        assert.equal(verifyRes.headers.get('access-control-allow-origin'), 'https://www.redswitchstudios.com');
        const verifyJson = await verifyRes.json();
        assert.equal(verifyJson.ok, true);
        assert.equal(harness.capturedEmails.length, 2);
        assert.deepEqual(harness.capturedEmails[1].to, ['create@redswitchstudios.com']);
        assert.equal(/[\r\n]/.test(harness.capturedEmails[1].subject), false);

        // 6. Rate-limit ordering over HTTP: spam 25 wrong verify attempts from another IP; 26th must stop BEFORE challengeLookupCount increases
        const bruteChallengeRes = await fetch(`${harness.baseUrl}/otp-request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.88' },
            body: JSON.stringify({
                email: 'second@redswitch-test.example',
                formType: 'brainstorm',
                name: 'Vikram',
            }),
        });
        const bruteChallengeId = (await bruteChallengeRes.json()).challengeId;

        for (let i = 0; i < 25; i += 1) {
            await fetch(`${harness.baseUrl}/otp-verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.88' },
                body: JSON.stringify({
                    challengeId: bruteChallengeId,
                    email: 'second@redswitch-test.example',
                    formType: 'brainstorm',
                    code: '000001',
                    submission: {
                        contact: { name: 'Vikram', email: 'second@redswitch-test.example', project: 'Campaign' },
                    },
                }),
            });
        }
        const lookupsBefore = harness.db.challengeLookupCount;
        const limitedRes = await fetch(`${harness.baseUrl}/otp-verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.88' },
            body: JSON.stringify({
                challengeId: bruteChallengeId,
                email: 'second@redswitch-test.example',
                formType: 'brainstorm',
                code: '000001',
                submission: {
                    contact: { name: 'Vikram', email: 'second@redswitch-test.example', project: 'Campaign' },
                },
            }),
        });
        assert.equal(limitedRes.status, 429);
        assert.equal((await limitedRes.json()).code, 'IP_RATE_LIMITED');
        assert.equal(harness.db.challengeLookupCount, lookupsBefore, 'rate-limited IP must not query otp_challenges');
    } finally {
        await harness.close();
    }
});
