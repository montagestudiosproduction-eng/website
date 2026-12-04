import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
    OTP_COOLDOWN_SECONDS,
    OTP_EXPIRY_SECONDS,
    constantTimeEqual,
    extractClientIp,
    generateOtpCode,
    generateSaltHex,
    hashOtpCode,
    isValidEmail,
    isValidOtpCode,
    isValidUuid,
    normalizeEmail,
    sanitizeSingleLine,
    validateBrainstormSubmission,
    validateContactSubmission,
} from '../supabase/functions/_shared/otp-core.mjs';
import {
    PRODUCTION_ALLOWED_ORIGINS,
    getAllowedOrigins,
    resolveCors,
} from '../supabase/functions/_shared/cors.mjs';
import {
    RECIPIENT_EMAIL,
    buildOtpEmail,
    buildSubmissionEmail,
    checkResendConfig,
    sendResendEmail,
} from '../supabase/functions/_shared/resend.mjs';
import {
    createOtpRequestHandler,
    createOtpVerifyHandler,
} from '../supabase/functions/_shared/handlers.mjs';

test('otp-core: email, uuid, otp format validation, generation & single-line sanitization', () => {
    assert.equal(normalizeEmail('  Test@Example.COM '), 'test@example.com');
    assert.equal(isValidEmail('client@brand.co'), true);
    assert.equal(isValidEmail('bad-email'), false);
    assert.equal(isValidUuid('11111111-2222-4333-8444-555555555555'), true);
    assert.equal(isValidUuid('not-a-uuid'), false);
    assert.equal(isValidOtpCode('048291'), true);
    assert.equal(isValidOtpCode('12345'), false);
    assert.equal(isValidOtpCode('12345a'), false);
    assert.equal(sanitizeSingleLine("Ava\r\nBcc: attacker@evil.test\x00"), 'Ava Bcc: attacker@evil.test');

    for (let i = 0; i < 20; i += 1) {
        const code = generateOtpCode();
        assert.match(code, /^\d{6}$/);
    }
});

test('otp-core: salted OTP hashing binds to email, formType, and code', async () => {
    const salt = generateSaltHex(16);
    const pepper = 'test-pepper';
    const h1 = await hashOtpCode({ pepper, salt, email: 'User@Example.com', formType: 'contact', code: '123456' });
    const h2 = await hashOtpCode({ pepper, salt, email: 'user@example.com', formType: 'contact', code: '123456' });
    const h3 = await hashOtpCode({ pepper, salt, email: 'user@example.com', formType: 'brainstorm', code: '123456' });
    const h4 = await hashOtpCode({ pepper, salt, email: 'user@example.com', formType: 'contact', code: '654321' });

    assert.equal(constantTimeEqual(h1, h2), true);
    assert.equal(constantTimeEqual(h1, h3), false);
    assert.equal(constantTimeEqual(h1, h4), false);
});

test('otp-core: hardened extractClientIp resists spoofed cf-connecting-ip and left-side XFF', () => {
    // Gateway x-real-ip overrides spoofed cf-connecting-ip
    const h1 = new Headers({ 'cf-connecting-ip': '198.51.100.99', 'x-real-ip': '203.0.113.5' });
    assert.equal(extractClientIp(h1), '203.0.113.5');

    // x-envoy-external-address overrides lower-precedence headers
    const h2 = new Headers({
        'x-envoy-external-address': '203.0.113.8',
        'x-real-ip': '198.51.100.5',
        'cf-connecting-ip': '192.0.2.1',
    });
    assert.equal(extractClientIp(h2), '203.0.113.8');

    // Scans XFF rightmost-first, skipping internal proxy hop 10.0.0.1 while ignoring left spoofed 1.2.3.4
    const h3 = new Headers({ 'x-forwarded-for': '1.2.3.4, 198.51.100.2, 10.0.0.1' });
    assert.equal(extractClientIp(h3), '198.51.100.2');

    // Rejects header-injection / malformed IPs safely
    const h4 = new Headers({ 'x-real-ip': 'not-an-ip;evil', 'cf-connecting-ip': 'also bad' });
    assert.equal(extractClientIp(h4), 'unknown');

    assert.equal(extractClientIp(new Headers()), 'unknown');
});

test('cors: strict production allowlist, ALLOWED_CORS_ORIGINS override, and wildcard/unapproved rejection', () => {
    assert.deepEqual([...PRODUCTION_ALLOWED_ORIGINS], [
        'https://redswitchstudios.com',
        'https://www.redswitchstudios.com',
    ]);

    const allowedApex = resolveCors(
        new Request('https://example.test', { headers: { Origin: 'https://redswitchstudios.com' } }),
    );
    assert.equal(allowedApex.allowed, true);
    assert.equal(allowedApex.headers['Access-Control-Allow-Origin'], 'https://redswitchstudios.com');
    assert.equal(allowedApex.headers.Vary, 'Origin');

    const allowedWww = resolveCors(
        new Request('https://example.test', { headers: { Origin: 'https://www.redswitchstudios.com' } }),
    );
    assert.equal(allowedWww.allowed, true);
    assert.equal(allowedWww.headers['Access-Control-Allow-Origin'], 'https://www.redswitchstudios.com');

    // Localhost denied unless explicitly listed in ALLOWED_CORS_ORIGINS
    const localDenied = resolveCors(
        new Request('https://example.test', { headers: { Origin: 'http://127.0.0.1:4173' } }),
    );
    assert.equal(localDenied.allowed, false);
    assert.equal(localDenied.headers['Access-Control-Allow-Origin'], undefined);

    const localAllowed = resolveCors(
        new Request('https://example.test', { headers: { Origin: 'http://127.0.0.1:4173' } }),
        (k) => (k === 'ALLOWED_CORS_ORIGINS' ? '*, http://127.0.0.1:4173' : ''),
    );
    assert.equal(localAllowed.allowed, true);
    assert.equal(localAllowed.headers['Access-Control-Allow-Origin'], 'http://127.0.0.1:4173');
    assert.equal(getAllowedOrigins((k) => (k === 'ALLOWED_CORS_ORIGINS' ? '*' : '')).has('*'), false);

    // Unapproved external origin rejected
    const evilOrigin = resolveCors(
        new Request('https://example.test', { headers: { Origin: 'https://evil.example' } }),
    );
    assert.equal(evilOrigin.allowed, false);
    assert.equal(evilOrigin.headers['Access-Control-Allow-Origin'], undefined);

    // Non-browser server calls without Origin do not emit wildcard ACAO
    const noOrigin = resolveCors(new Request('https://example.test'));
    assert.equal(noOrigin.allowed, true);
    assert.equal(noOrigin.headers['Access-Control-Allow-Origin'], undefined);
});

test('otp-core: contact & brainstorm payload validation strips CR/LF in header fields & preserves brief', () => {
    assert.equal(validateContactSubmission({ name: '', email: 'a@b.co', message: 'hi' }).ok, false);
    const c = validateContactSubmission({
        name: " Ava\r\nSubject: Injected ",
        email: 'AVA@Brand.com',
        message: ' Film inquiry\nLine 2 ',
    });
    assert.equal(c.ok, true);
    assert.deepEqual(c.data, {
        name: 'Ava Subject: Injected',
        email: 'ava@brand.com',
        message: 'Film inquiry\nLine 2',
    });

    const b = validateBrainstormSubmission({
        path: 'know',
        service: 'Brand Film',
        objective: ['Launch something'],
        projectJob: ['Tell a story'],
        audience: 'Design-conscious founders',
        feel: ['Cinematic', 'Luxury'],
        audienceFeel: ['Inspired'],
        vibe: 'Warm tungsten & crisp shadows',
        references: [{ url: 'https://vimeo.com/123', notes: 'Pacing' }],
        deliverables: ['Main Film', 'Social Cutdowns'],
        volume: 'A full campaign',
        location: 'Studio',
        talent: ['Models/Actors'],
        productionNotes: 'Need 35mm texture',
        special: ['VFX'],
        timeline: '1-3 Months',
        deadlineDate: '2027-02-01',
        deadlineReason: 'Product launch',
        story: 'Full story details <script>alert(1)</script>',
        contact: {
            name: 'Riya',
            company: 'Atelier',
            email: 'Riya@Atelier.co',
            phone: '+91 9999999999',
            ig: '@atelier',
            project: "Monsoon Drop\r\nBcc: evil@attacker.test",
        },
    });
    assert.equal(b.ok, true);
    assert.equal(b.data.contact.email, 'riya@atelier.co');
    assert.equal(b.data.contact.project, 'Monsoon Drop Bcc: evil@attacker.test');
    assert.equal(b.data.references.length, 1);
    assert.equal(b.data.deliverables.length, 2);
});

test('resend: config check, HTML escaping, CR/LF subject sanitization, and Resend email formatting', async () => {
    const missing = checkResendConfig(() => '');
    assert.equal(missing.ok, false);
    assert.deepEqual(missing.missingSecrets, ['RESEND_API_KEY', 'RESEND_FROM_EMAIL']);

    const otpMail = buildOtpEmail({ name: "Riya\r\n<Studio>", formType: 'brainstorm', otpCode: '654321' });
    assert.match(otpMail.subject, /654321/);
    assert.equal(/[\r\n]/.test(otpMail.subject), false);
    assert.match(otpMail.html, /Riya &lt;Studio&gt;/);
    assert.match(otpMail.html, />RED SWITCH</);
    assert.equal(/\u00ae|&reg;|&#174;/i.test(otpMail.html + otpMail.text + otpMail.subject), false);
    assert.match(otpMail.text, /10 minutes/);

    const contactMail = buildSubmissionEmail({
        formType: 'contact',
        submissionId: 'sub-0',
        submission: {
            name: "Evil\r\nBcc: spy@attacker.test",
            email: 'ava@brand.co',
            message: 'Line 1\nLine 2',
        },
    });
    assert.equal(/[\r\n\u0000-\u001F\u007F]/.test(contactMail.subject), false);
    assert.equal(contactMail.subject, 'New Project Inquiry — Evil Bcc: spy@attacker.test');
    assert.match(contactMail.html, /RED SWITCH — VERIFIED LEAD/);
    assert.equal(/\u00ae|&reg;|&#174;/i.test(contactMail.html + contactMail.text + contactMail.subject), false);

    const briefMail = buildSubmissionEmail({
        formType: 'brainstorm',
        submissionId: 'sub-1',
        submission: {
            path: 'know',
            service: 'Brand Film',
            objective: [],
            unsureText: '',
            projectJob: ['Tell a story'],
            audience: 'Founders',
            feel: ['Cinematic'],
            audienceFeel: ['Trust'],
            vibe: 'Moody',
            references: [{ url: 'https://vimeo.com/1', notes: 'Lighting' }],
            deliverables: ['Main Film'],
            volume: 'One main piece',
            location: 'Studio',
            talent: ['Myself'],
            productionNotes: 'None',
            special: ['Drone'],
            timeline: 'ASAP',
            deadlineDate: '2027-01-15',
            deadlineReason: 'Launch',
            story: 'Story <tag>',
            contact: {
                name: 'Riya',
                company: 'Atelier',
                email: 'riya@atelier.co',
                phone: '+911234',
                ig: '@atelier',
                project: "Project X\r\nCc: leak@evil.test",
            },
        },
    });
    assert.equal(/[\r\n]/.test(briefMail.subject), false);
    assert.match(briefMail.subject, /Project X Cc: leak@evil\.test/);
    assert.match(briefMail.html, /Story &lt;tag&gt;/);
    assert.match(briefMail.html, /RED SWITCH — VERIFIED CREATIVE BRIEF/);
    assert.equal(/\u00ae|&reg;|&#174;/i.test(briefMail.html + briefMail.text + briefMail.subject), false);
    assert.match(briefMail.text, /https:\/\/vimeo\.com\/1/);

    let capturedRequest = null;
    const mockFetch = async (url, opts) => {
        capturedRequest = { url, opts };
        return new Response(JSON.stringify({ id: 're_123' }), { status: 200 });
    };
    const sent = await sendResendEmail({
        apiKey: 're_test_key',
        from: 'RED SWITCH <noreply@redswitchstudios.com>',
        to: RECIPIENT_EMAIL,
        replyTo: "riya@atelier.co\r\nBcc: x@y.z",
        subject: "Subject\r\nBcc: x@y.z",
        html: briefMail.html,
        text: briefMail.text,
        fetchImpl: mockFetch,
    });
    assert.equal(sent.ok, true);
    assert.equal(sent.id, 're_123');
    assert.equal(capturedRequest.url, 'https://api.resend.com/emails');
    const parsedBody = JSON.parse(capturedRequest.opts.body);
    assert.deepEqual(parsedBody.to, ['create@redswitchstudios.com']);
    assert.equal(/[\r\n]/.test(parsedBody.subject), false);
    assert.equal(/[\r\n]/.test(parsedBody.reply_to), false);
});

function createInMemoryDb() {
    const challenges = new Map();
    const submissions = new Map();
    const rpcLog = [];
    const getChallengeCalls = [];
    const ipVerifyAttempts = new Map();
    let seq = 0;

    return {
        challenges,
        submissions,
        rpcLog,
        getChallengeCalls,
        ipVerifyAttempts,
        async rpc(name, params) {
            rpcLog.push({ name, params });
            if (name === 'issue_otp_challenge') {
                const nowMs = Date.now();
                for (const [cid, c] of challenges.entries()) {
                    if (
                        new Date(c.expires_at).getTime() < nowMs - 24 * 3600 * 1000 &&
                        !c.consumed_at &&
                        !Array.from(submissions.values()).some((s) => s.challenge_id === cid)
                    ) {
                        challenges.delete(cid);
                    }
                }

                if (params.p_challenge_id) {
                    const existing = challenges.get(params.p_challenge_id);
                    if (!existing) return [{ status: 'NOT_FOUND' }];
                    if (existing.email !== params.p_email || existing.form_type !== params.p_form_type) {
                        return [{ status: 'MISMATCH' }];
                    }
                    if (existing.consumed_at) return [{ status: 'ALREADY_CONSUMED' }];
                    if (existing.cooldownActive) {
                        return [{ status: 'COOLDOWN', retry_after_seconds: 42, resend_available_at: existing.resend_available_at }];
                    }
                    existing.code_hash = params.p_code_hash;
                    existing.code_salt = params.p_code_salt;
                    existing.attempts = 0;
                    existing.resend_count += 1;
                    existing.expires_at = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();
                    return [{
                        status: 'ISSUED',
                        challenge_id: existing.id,
                        expires_at: existing.expires_at,
                        resend_available_at: existing.resend_available_at,
                        retry_after_seconds: 0,
                    }];
                }
                seq += 1;
                const id = `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
                const row = {
                    id,
                    email: params.p_email,
                    form_type: params.p_form_type,
                    code_hash: params.p_code_hash,
                    code_salt: params.p_code_salt,
                    attempts: 0,
                    max_attempts: 5,
                    resend_count: 0,
                    expires_at: new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString(),
                    resend_available_at: new Date(Date.now() + OTP_COOLDOWN_SECONDS * 1000).toISOString(),
                    consumed_at: null,
                    cooldownActive: false,
                };
                challenges.set(id, row);
                return [{
                    status: 'ISSUED',
                    challenge_id: id,
                    expires_at: row.expires_at,
                    resend_available_at: row.resend_available_at,
                    retry_after_seconds: 0,
                }];
            }

            if (name === 'rollback_otp_send') {
                if (!params.p_was_resend) challenges.delete(params.p_challenge_id);
                return null;
            }

            if (name === 'prepare_otp_verification') {
                const count = ipVerifyAttempts.get(params.p_ip_hash) || 0;
                const limit = params.p_ip_verify_limit ?? 25;
                if (count >= limit) {
                    return [{ status: 'IP_RATE_LIMITED', code_hash: null, code_salt: null, attempts_used: 0, attempts_remaining: 0 }];
                }
                ipVerifyAttempts.set(params.p_ip_hash, count + 1);

                const row = challenges.get(params.p_challenge_id);
                if (!row) return [{ status: 'NOT_FOUND', code_hash: null, code_salt: null, attempts_used: 0, attempts_remaining: 0 }];
                if (row.email !== params.p_email || row.form_type !== params.p_form_type) {
                    return [{ status: 'MISMATCH', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: Math.max(0, row.max_attempts - row.attempts) }];
                }
                if (row.consumed_at) {
                    return [{ status: 'ALREADY_CONSUMED', code_hash: null, code_salt: null, attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                if (new Date(row.expires_at).getTime() < Date.now()) {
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

            if (name === 'finalize_otp_verification') {
                const row = challenges.get(params.p_challenge_id);
                if (!row) return [{ status: 'NOT_FOUND', attempts_used: 0, attempts_remaining: 0 }];
                if (row.consumed_at) return [{ status: 'ALREADY_CONSUMED', attempts_used: row.attempts, attempts_remaining: 0 }];
                if (new Date(row.expires_at).getTime() < Date.now()) {
                    return [{ status: 'EXPIRED', attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                if (row.attempts >= row.max_attempts) {
                    return [{ status: 'MAX_ATTEMPTS', attempts_used: row.attempts, attempts_remaining: 0 }];
                }
                if (!params.p_is_match) {
                    row.attempts += 1;
                    if (row.attempts >= row.max_attempts) {
                        return [{ status: 'MAX_ATTEMPTS', attempts_used: row.attempts, attempts_remaining: 0 }];
                    }
                    return [{ status: 'INVALID_CODE', attempts_used: row.attempts, attempts_remaining: row.max_attempts - row.attempts }];
                }
                row.consumed_at = new Date().toISOString();
                return [{ status: 'VERIFIED', attempts_used: row.attempts, attempts_remaining: row.max_attempts - row.attempts }];
            }
            throw new Error(`Unknown RPC: ${name}`);
        },
        async getChallenge(id) {
            getChallengeCalls.push(id);
            return challenges.get(id) || null;
        },
        async insertSubmission(row) {
            const id = `sub-${submissions.size + 1}`;
            const saved = { id, ...row };
            submissions.set(id, saved);
            return saved;
        },
        async updateSubmission(id, patch) {
            const cur = submissions.get(id);
            if (cur) Object.assign(cur, patch);
        },
    };
}

test('handlers: missing Resend secrets returns structured 503 config error without faking success', async () => {
    const db = createInMemoryDb();
    const env = { OTP_HASH_PEPPER: 'pepper' };
    const reqHandler = createOtpRequestHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
    });

    const res = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: 'https://redswitchstudios.com' },
            body: JSON.stringify({ email: 'client@brand.co', formType: 'contact', name: 'Ava' }),
        }),
    );
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('access-control-allow-origin'), 'https://redswitchstudios.com');
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, 'EMAIL_PROVIDER_NOT_CONFIGURED');
    assert.deepEqual(body.missingSecrets, ['RESEND_API_KEY', 'RESEND_FROM_EMAIL']);
    assert.equal(db.challenges.size, 0);
});

test('handlers: fail closed with 500 SERVER_MISCONFIGURED when OTP_HASH_PEPPER is absent (no service-role fallback)', async () => {
    const db = createInMemoryDb();
    const env = {
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret-must-not-be-used-as-pepper',
        RESEND_API_KEY: 're_test',
        RESEND_FROM_EMAIL: 'RED SWITCH <noreply@redswitchstudios.com>',
    };
    const reqHandler = createOtpRequestHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
    });
    const verifyHandler = createOtpVerifyHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
    });

    const rReq = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'client@brand.co', formType: 'contact', name: 'Ava' }),
        }),
    );
    assert.equal(rReq.status, 500);
    assert.equal((await rReq.json()).code, 'SERVER_MISCONFIGURED');
    assert.equal(db.rpcLog.length, 0);

    const rVerify = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                challengeId: '11111111-2222-4333-8444-555555555555',
                email: 'client@brand.co',
                formType: 'contact',
                code: '123456',
                submission: { name: 'Ava', email: 'client@brand.co', message: 'Hello' },
            }),
        }),
    );
    assert.equal(rVerify.status, 500);
    assert.equal((await rVerify.json()).code, 'SERVER_MISCONFIGURED');
    assert.equal(db.rpcLog.length, 0);
});

test('handlers: CORS enforces strict origin allowlist on OPTIONS & POST', async () => {
    const db = createInMemoryDb();
    const env = {
        OTP_HASH_PEPPER: 'unit-pepper',
        RESEND_API_KEY: 're_test',
        RESEND_FROM_EMAIL: 'RED SWITCH <noreply@redswitchstudios.com>',
        ALLOWED_CORS_ORIGINS: 'http://127.0.0.1:4173',
    };
    const reqHandler = createOtpRequestHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
    });

    const badPreflight = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'OPTIONS',
            headers: { Origin: 'https://evil.example' },
        }),
    );
    assert.equal(badPreflight.status, 403);
    assert.equal(badPreflight.headers.get('access-control-allow-origin'), null);

    const badPost = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
            body: JSON.stringify({ email: 'client@brand.co', formType: 'contact' }),
        }),
    );
    assert.equal(badPost.status, 403);
    assert.equal((await badPost.json()).code, 'CORS_ORIGIN_DENIED');
    assert.equal(badPost.headers.get('access-control-allow-origin'), null);

    const previewPreflight = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'OPTIONS',
            headers: { Origin: 'http://127.0.0.1:4173' },
        }),
    );
    assert.equal(previewPreflight.status, 200);
    assert.equal(previewPreflight.headers.get('access-control-allow-origin'), 'http://127.0.0.1:4173');
    assert.equal(previewPreflight.headers.get('vary'), 'Origin');
});

test('handlers: verification enforces IP rate-limit ahead of challenge lookup without direct getChallenge calls', async () => {
    const db = createInMemoryDb();
    const env = {
        OTP_HASH_PEPPER: 'unit-pepper',
        RESEND_API_KEY: 're_test',
        RESEND_FROM_EMAIL: 'RED SWITCH <noreply@redswitchstudios.com>',
    };
    const verifyHandler = createOtpVerifyHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
    });

    // Simulate 25 prior failed verify calls from same IP hitting limit
    const { hashSubject } = await import('../supabase/functions/_shared/otp-core.mjs');
    const ipHash = await hashSubject('unit-pepper', '203.0.113.44');
    db.ipVerifyAttempts.set(ipHash, 25);

    const res = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.44' },
            body: JSON.stringify({
                challengeId: '11111111-2222-4333-8444-555555555555',
                email: 'ava@brand.co',
                formType: 'contact',
                code: '123456',
                submission: { name: 'Ava', email: 'ava@brand.co', message: 'Hi' },
            }),
        }),
    );

    assert.equal(res.status, 429);
    assert.equal((await res.json()).code, 'IP_RATE_LIMITED');
    assert.equal(db.getChallengeCalls.length, 0);
    assert.deepEqual(
        db.rpcLog.map((x) => x.name),
        ['prepare_otp_verification'],
    );
});

test('handlers: full OTP lifecycle (issue, cooldown, expiry, 5 wrong attempts lockout, resend, valid verify & replay block)', async () => {
    const db = createInMemoryDb();
    const sentEmails = [];
    const env = {
        OTP_HASH_PEPPER: 'unit-test-pepper',
        RESEND_API_KEY: 're_test',
        RESEND_FROM_EMAIL: 'RED SWITCH <noreply@redswitchstudios.com>',
    };
    const mockFetch = async (url, opts) => {
        sentEmails.push({ url, body: JSON.parse(opts.body) });
        return new Response(JSON.stringify({ id: `email_${sentEmails.length}` }), { status: 200 });
    };

    const reqHandler = createOtpRequestHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
        fetchImpl: mockFetch,
    });
    const verifyHandler = createOtpVerifyHandler({
        getEnv: (k) => env[k],
        dbClientFactory: () => db,
        fetchImpl: mockFetch,
    });

    // 1. Issue OTP for contact form
    const r1 = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({ email: 'Ava@Brand.co', formType: 'contact', name: 'Ava' }),
        }),
    );
    assert.equal(r1.status, 200);
    const d1 = await r1.json();
    assert.equal(d1.ok, true);
    assert.equal(d1.cooldownSeconds, 60);
    assert.equal(d1.expirySeconds, 600);
    assert.equal(sentEmails.length, 1);
    const otpMatch = sentEmails[0].body.text.match(/\b(\d{6})\b/);
    assert.ok(otpMatch, 'OTP email should contain 6-digit code');
    const firstCode = otpMatch[1];

    // 2. Cooldown enforcement on resend
    db.challenges.get(d1.challengeId).cooldownActive = true;
    const rCooldown = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                email: 'ava@brand.co',
                formType: 'contact',
                challengeId: d1.challengeId,
            }),
        }),
    );
    assert.equal(rCooldown.status, 429);
    const dCooldown = await rCooldown.json();
    assert.equal(dCooldown.code, 'RESEND_COOLDOWN');
    assert.equal(dCooldown.retryAfterSeconds, 42);

    // 3. Expired challenge rejects even correct code with 410 OTP_EXPIRED
    db.challenges.get(d1.challengeId).expires_at = new Date(Date.now() - 60_000).toISOString();
    const rExpired = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                challengeId: d1.challengeId,
                email: 'ava@brand.co',
                formType: 'contact',
                code: firstCode,
                submission: { name: 'Ava', email: 'ava@brand.co', message: 'Hello' },
            }),
        }),
    );
    assert.equal(rExpired.status, 410);
    assert.equal((await rExpired.json()).code, 'OTP_EXPIRED');

    // Restore expiry to test 5 failed attempt lockout
    db.challenges.get(d1.challengeId).expires_at = new Date(Date.now() + 600_000).toISOString();

    const wrongCode = firstCode === '000000' ? '999999' : '000000';
    for (let attempt = 1; attempt <= 5; attempt += 1) {
        const rv = await verifyHandler(
            new Request('https://example.test/otp-verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
                body: JSON.stringify({
                    challengeId: d1.challengeId,
                    email: 'ava@brand.co',
                    formType: 'contact',
                    code: wrongCode,
                    submission: { name: 'Ava', email: 'ava@brand.co', message: 'Hello' },
                }),
            }),
        );
        const dv = await rv.json();
        if (attempt < 5) {
            assert.equal(rv.status, 400);
            assert.equal(dv.code, 'INVALID_CODE');
            assert.equal(dv.attemptsRemaining, 5 - attempt);
        } else {
            assert.equal(rv.status, 429);
            assert.equal(dv.code, 'MAX_ATTEMPTS');
            assert.equal(dv.attemptsRemaining, 0);
        }
    }

    // Even correct code must now fail because max attempts reached
    const rAfterLock = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                challengeId: d1.challengeId,
                email: 'ava@brand.co',
                formType: 'contact',
                code: firstCode,
                submission: { name: 'Ava', email: 'ava@brand.co', message: 'Hello' },
            }),
        }),
    );
    assert.equal(rAfterLock.status, 429);

    // 4. Resend after cooldown clears attempts and allows verification -> delivers to create@redswitchstudios.com
    db.challenges.get(d1.challengeId).cooldownActive = false;
    const rResend = await reqHandler(
        new Request('https://example.test/otp-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                email: 'ava@brand.co',
                formType: 'contact',
                name: 'Ava',
                challengeId: d1.challengeId,
            }),
        }),
    );
    assert.equal(rResend.status, 200);
    const secondCode = sentEmails[1].body.text.match(/\b(\d{6})\b/)[1];

    const rVerifyOk = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                challengeId: d1.challengeId,
                email: 'ava@brand.co',
                formType: 'contact',
                code: secondCode,
                submission: { name: 'Ava', email: 'ava@brand.co', message: 'Shoot in Mumbai' },
            }),
        }),
    );
    assert.equal(rVerifyOk.status, 200);
    const dOk = await rVerifyOk.json();
    assert.equal(dOk.ok, true);
    assert.equal(sentEmails.length, 3);
    assert.deepEqual(sentEmails[2].body.to, ['create@redswitchstudios.com']);
    assert.equal(sentEmails[2].body.reply_to, 'ava@brand.co');
    assert.equal(db.submissions.get(dOk.submissionId).email_delivery_status, 'sent');
    assert.equal(db.getChallengeCalls.length, 0);

    // 5. Replay must fail with 409 ALREADY_CONSUMED
    const rReplay = await verifyHandler(
        new Request('https://example.test/otp-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.9' },
            body: JSON.stringify({
                challengeId: d1.challengeId,
                email: 'ava@brand.co',
                formType: 'contact',
                code: secondCode,
                submission: { name: 'Ava', email: 'ava@brand.co', message: 'Shoot in Mumbai' },
            }),
        }),
    );
    assert.equal(rReplay.status, 409);
    assert.equal((await rReplay.json()).code, 'ALREADY_CONSUMED');
});

test('migration: Phase 3 additive SQL enforces RLS/grants, safe challenge cleanup, and rate-limit ordering', () => {
    const sqlUrl = new URL('../supabase/migrations/20261201000001_phase3_security_hardening.sql', import.meta.url);
    const sql = fs.readFileSync(sqlUrl, 'utf8');

    assert.match(sql, /#variable_conflict use_column/);
    assert.match(sql, /not exists\s*\(\s*select 1 from public\.form_submissions fs\s+where fs\.challenge_id = c\.id/is);
    assert.match(sql, /c\.consumed_at is null/i);
    assert.match(sql, /create or replace function public\.prepare_otp_verification/i);
    assert.match(sql, /create or replace function public\.finalize_otp_verification/i);
    assert.match(sql, /revoke all on function public\.prepare_otp_verification.*from public, anon, authenticated/i);
    assert.match(sql, /grant execute on function public\.prepare_otp_verification.*to service_role/i);

    const prepMatch = sql.match(/create or replace function public\.prepare_otp_verification[\s\S]*?final/i) || [sql];
    const prepBlock = sql.slice(sql.indexOf('function public.prepare_otp_verification'), sql.indexOf('function public.finalize_otp_verification'));
    const rateLimitIdx = prepBlock.indexOf('from public.otp_rate_limits');
    const challengeLookupIdx = prepBlock.indexOf('from public.otp_challenges');
    assert.ok(rateLimitIdx > 0 && challengeLookupIdx > rateLimitIdx, 'otp_rate_limits check must precede otp_challenges lookup');
    assert.ok(prepMatch);
});

test('config.toml: declares verify_jwt = false for otp-request and otp-verify', () => {
    const cfgUrl = new URL('../supabase/config.toml', import.meta.url);
    const cfg = fs.readFileSync(cfgUrl, 'utf8');
    assert.match(cfg, /\[functions\.otp-request\]\s+verify_jwt = false/);
    assert.match(cfg, /\[functions\.otp-verify\]\s+verify_jwt = false/);
});

test('frontend module assets/js/supabase-otp.js loads cleanly regardless of CWD and preserves form state across OTP lifecycle', async () => {
    const jsUrl = new URL('../assets/js/supabase-otp.js', import.meta.url);
    const src = fs.readFileSync(jsUrl, 'utf8');
    const fetchCalls = [];
    let verifyMode = 'ok';
    const windowObj = {
        fetch: async (url, opts) => {
            fetchCalls.push({ url, body: JSON.parse(opts.body) });
            if (url.endsWith('/otp-request')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        ok: true,
                        challengeId: '11111111-2222-4333-8444-555555555555',
                        cooldownSeconds: 60,
                        message: 'Sent',
                    }),
                };
            }
            if (verifyMode === 'consumed') {
                return {
                    ok: false,
                    status: 409,
                    json: async () => ({ ok: false, code: 'ALREADY_CONSUMED', error: 'Already used' }),
                };
            }
            return {
                ok: true,
                status: 200,
                json: async () => ({ ok: true, submissionId: 'sub-99', message: 'Delivered' }),
            };
        },
        setInterval: () => 1,
        clearInterval: () => {},
    };
    windowObj.window = windowObj;
    vm.runInNewContext(src, { ...windowObj, fetch: windowObj.fetch, setInterval: windowObj.setInterval, clearInterval: windowObj.clearInterval });

    assert.ok(windowObj.RedSwitchOtp, 'RedSwitchOtp global should be defined');
    assert.match(windowObj.RedSwitchOtp.SUPABASE_URL, /^https:\/\/ecekehsbcxdderswmigq\.supabase\.co$/);

    const makeEl = () => ({
        style: {},
        dataset: {},
        attrs: {},
        textContent: '',
        value: '',
        disabled: false,
        listeners: {},
        setAttribute(k, v) {
            this.attrs[k] = v;
        },
        addEventListener(ev, fn) {
            this.listeners[ev] = fn;
        },
        focus() {},
        querySelector(sel) {
            return this.children[sel];
        },
    });
    const panelEl = makeEl();
    panelEl.children = {
        '.rs-otp-input': makeEl(),
        '.rs-otp-email': makeEl(),
        '.rs-otp-resend': makeEl(),
    };
    const statusEl = makeEl();
    const submitBtn = makeEl();
    const formValues = { name: 'Ava', email: 'ava@brand.co', message: 'Preserve me' };
    let successCalled = false;

    const ctrl = windowObj.RedSwitchOtp.createOtpController({
        formType: 'contact',
        panelEl,
        statusEl,
        submitBtn,
        idleButtonText: 'Send Inquiry',
        getEmail: () => formValues.email,
        getName: () => formValues.name,
        getSubmission: () => ({ ...formValues }),
        onSuccess: () => {
            successCalled = true;
        },
    });

    await ctrl.handlePrimaryAction();
    assert.equal(fetchCalls.length, 1);
    assert.equal(panelEl.style.display, 'block');
    assert.equal(panelEl.children['.rs-otp-resend'].textContent, 'Resend in 60s');
    assert.equal(formValues.message, 'Preserve me');

    // Consumed replay error resets challenge cleanly without wiping form fields
    verifyMode = 'consumed';
    panelEl.children['.rs-otp-input'].value = '123456';
    await ctrl.handlePrimaryAction();
    assert.equal(ctrl.getState().challengeId, null);
    assert.equal(submitBtn.textContent, 'Send Inquiry');
    assert.equal(formValues.message, 'Preserve me');

    // Request fresh code and verify successfully
    verifyMode = 'ok';
    await ctrl.handlePrimaryAction();
    panelEl.children['.rs-otp-input'].value = '123456';
    await ctrl.handlePrimaryAction();
    assert.equal(successCalled, true);
    assert.equal(statusEl.attrs.role, 'status');
});
