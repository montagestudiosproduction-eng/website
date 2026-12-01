import { errorResponse, jsonResponse, resolveCors } from './cors.mjs';
import {
    OTP_COOLDOWN_SECONDS,
    OTP_EXPIRY_SECONDS,
    constantTimeEqual,
    extractClientIp,
    generateOtpCode,
    generateSaltHex,
    hashOtpCode,
    hashSubject,
    isValidEmail,
    isValidOtpCode,
    isValidUuid,
    normalizeEmail,
    sanitizeSingleLine,
    validateBrainstormSubmission,
    validateContactSubmission,
} from './otp-core.mjs';
import {
    RECIPIENT_EMAIL,
    buildOtpEmail,
    buildSubmissionEmail,
    checkResendConfig,
    sendResendEmail,
} from './resend.mjs';
import { createSupabaseRestClient } from './supabase-rest.mjs';

function getPepper(getEnv) {
    return (getEnv('OTP_HASH_PEPPER') || '').trim();
}

function getDbClient(getEnv, dbClientFactory, fetchImpl) {
    if (dbClientFactory) return dbClientFactory(getEnv, fetchImpl);
    const url = (getEnv('SUPABASE_URL') || '').trim();
    const serviceRoleKey = (getEnv('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    if (!url || !serviceRoleKey) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }
    return createSupabaseRestClient({ url, serviceRoleKey, fetchImpl });
}

export function createOtpRequestHandler({ getEnv = () => '', dbClientFactory = null, fetchImpl = fetch } = {}) {
    return async function handleOtpRequest(req) {
        const cors = resolveCors(req, getEnv);
        if (!cors.allowed) {
            return errorResponse(403, 'CORS_ORIGIN_DENIED', 'Origin not allowed.', {}, cors.headers);
        }

        if (req.method === 'OPTIONS') {
            return new Response('ok', { status: 200, headers: cors.headers });
        }
        if (req.method !== 'POST') {
            return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Method not allowed. Use POST.', {}, cors.headers);
        }

        let body;
        try {
            body = await req.json();
        } catch {
            return errorResponse(400, 'INVALID_JSON', 'Invalid JSON request body.', {}, cors.headers);
        }

        const email = normalizeEmail(body?.email);
        const formType = typeof body?.formType === 'string' ? body.formType.trim() : '';
        const challengeId = body?.challengeId ? String(body.challengeId).trim() : null;
        const name = sanitizeSingleLine(body?.name, 120);

        if (!isValidEmail(email)) {
            return errorResponse(400, 'INVALID_EMAIL', 'Please enter a valid email address.', {}, cors.headers);
        }
        if (formType !== 'contact' && formType !== 'brainstorm') {
            return errorResponse(400, 'INVALID_FORM_TYPE', 'formType must be "contact" or "brainstorm".', {}, cors.headers);
        }
        if (challengeId !== null && !isValidUuid(challengeId)) {
            return errorResponse(400, 'INVALID_CHALLENGE_ID', 'challengeId must be a valid UUID.', {}, cors.headers);
        }

        const resendConfig = checkResendConfig(getEnv);
        if (!resendConfig.ok) {
            return errorResponse(
                503,
                'EMAIL_PROVIDER_NOT_CONFIGURED',
                `Email verification is unavailable because server secrets are not configured (${resendConfig.missingSecrets.join(', ')}).`,
                { missingSecrets: resendConfig.missingSecrets },
                cors.headers,
            );
        }

        const pepper = getPepper(getEnv);
        if (!pepper) {
            return errorResponse(500, 'SERVER_MISCONFIGURED', 'Missing server cryptographic configuration.', {}, cors.headers);
        }

        const db = getDbClient(getEnv, dbClientFactory, fetchImpl);
        const clientIp = extractClientIp(req.headers);
        const emailHash = await hashSubject(pepper, email);
        const ipHash = await hashSubject(pepper, clientIp);

        const otpCode = generateOtpCode();
        const codeSalt = generateSaltHex(16);
        const codeHash = await hashOtpCode({ pepper, salt: codeSalt, email, formType, code: otpCode });

        const rows = await db.rpc('issue_otp_challenge', {
            p_email: email,
            p_form_type: formType,
            p_code_hash: codeHash,
            p_code_salt: codeSalt,
            p_email_hash: emailHash,
            p_ip_hash: ipHash,
            p_challenge_id: challengeId,
            p_cooldown_seconds: OTP_COOLDOWN_SECONDS,
            p_expiry_seconds: OTP_EXPIRY_SECONDS,
        });

        const result = Array.isArray(rows) ? rows[0] : rows;
        if (!result || !result.status) {
            return errorResponse(500, 'OTP_ISSUE_ERROR', 'Unexpected response creating verification challenge.', {}, cors.headers);
        }

        if (result.status === 'COOLDOWN') {
            return errorResponse(
                429,
                'RESEND_COOLDOWN',
                `Please wait ${result.retry_after_seconds}s before requesting another verification code.`,
                {
                    retryAfterSeconds: result.retry_after_seconds,
                    resendAvailableAt: result.resend_available_at,
                },
                cors.headers,
            );
        }

        if (result.status === 'EMAIL_RATE_LIMITED' || result.status === 'IP_RATE_LIMITED') {
            return errorResponse(
                429,
                result.status,
                `Too many verification requests. Please try again in ${Math.ceil((result.retry_after_seconds || 60) / 60)} minute(s).`,
                { retryAfterSeconds: result.retry_after_seconds },
                cors.headers,
            );
        }

        if (result.status !== 'ISSUED') {
            return errorResponse(400, result.status, 'Unable to resend verification code for this session.', {}, cors.headers);
        }

        const otpEmail = buildOtpEmail({
            name,
            formType,
            otpCode,
            expiryMinutes: Math.round(OTP_EXPIRY_SECONDS / 60),
        });

        const mailRes = await sendResendEmail({
            apiKey: resendConfig.apiKey,
            from: resendConfig.fromEmail,
            to: email,
            subject: otpEmail.subject,
            html: otpEmail.html,
            text: otpEmail.text,
            fetchImpl,
        });

        if (!mailRes.ok) {
            await db
                .rpc('rollback_otp_send', {
                    p_challenge_id: result.challenge_id,
                    p_email_hash: emailHash,
                    p_ip_hash: ipHash,
                    p_was_resend: Boolean(challengeId),
                })
                .catch(() => {});

            return errorResponse(
                502,
                'EMAIL_DELIVERY_FAILED',
                `Could not send verification email: ${mailRes.error}`,
                {},
                cors.headers,
            );
        }

        return jsonResponse(
            {
                ok: true,
                challengeId: result.challenge_id,
                expiresAt: result.expires_at,
                resendAvailableAt: result.resend_available_at,
                cooldownSeconds: OTP_COOLDOWN_SECONDS,
                expirySeconds: OTP_EXPIRY_SECONDS,
                message: `A 6-digit verification code has been sent to ${email}.`,
            },
            200,
            cors.headers,
        );
    };
}

function mapVerificationFailure(verifyRes, corsHeaders) {
    if (verifyRes.status === 'IP_RATE_LIMITED') {
        return errorResponse(
            429,
            'IP_RATE_LIMITED',
            'Too many verification attempts. Please try again later.',
            {},
            corsHeaders,
        );
    }
    if (verifyRes.status === 'NOT_FOUND') {
        return errorResponse(
            404,
            'CHALLENGE_NOT_FOUND',
            'Verification session not found. Please request a new code.',
            {},
            corsHeaders,
        );
    }
    if (verifyRes.status === 'MISMATCH') {
        return errorResponse(
            400,
            'CHALLENGE_MISMATCH',
            'Verification session does not match this email or form.',
            {},
            corsHeaders,
        );
    }
    if (verifyRes.status === 'ALREADY_CONSUMED') {
        return errorResponse(
            409,
            'ALREADY_CONSUMED',
            'This verification code has already been used.',
            {},
            corsHeaders,
        );
    }
    if (verifyRes.status === 'EXPIRED') {
        return errorResponse(
            410,
            'OTP_EXPIRED',
            'This verification code has expired. Please request a new code.',
            {},
            corsHeaders,
        );
    }
    if (verifyRes.status === 'MAX_ATTEMPTS') {
        return errorResponse(
            429,
            'MAX_ATTEMPTS',
            'Maximum verification attempts reached (5/5). Please request a new code.',
            { attemptsUsed: verifyRes.attempts_used, attemptsRemaining: 0 },
            corsHeaders,
        );
    }
    if (verifyRes.status === 'INVALID_CODE') {
        return errorResponse(
            400,
            'INVALID_CODE',
            `Incorrect verification code. ${verifyRes.attempts_remaining} attempt(s) remaining.`,
            {
                attemptsUsed: verifyRes.attempts_used,
                attemptsRemaining: verifyRes.attempts_remaining,
            },
            corsHeaders,
        );
    }
    return errorResponse(400, verifyRes.status, 'Verification failed.', {}, corsHeaders);
}

export function createOtpVerifyHandler({ getEnv = () => '', dbClientFactory = null, fetchImpl = fetch } = {}) {
    return async function handleOtpVerify(req) {
        const cors = resolveCors(req, getEnv);
        if (!cors.allowed) {
            return errorResponse(403, 'CORS_ORIGIN_DENIED', 'Origin not allowed.', {}, cors.headers);
        }

        if (req.method === 'OPTIONS') {
            return new Response('ok', { status: 200, headers: cors.headers });
        }
        if (req.method !== 'POST') {
            return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Method not allowed. Use POST.', {}, cors.headers);
        }

        let body;
        try {
            body = await req.json();
        } catch {
            return errorResponse(400, 'INVALID_JSON', 'Invalid JSON request body.', {}, cors.headers);
        }

        const challengeId = body?.challengeId ? String(body.challengeId).trim() : '';
        const email = normalizeEmail(body?.email);
        const formType = typeof body?.formType === 'string' ? body.formType.trim() : '';
        const code = typeof body?.code === 'string' ? body.code.trim() : '';

        if (!isValidUuid(challengeId)) {
            return errorResponse(400, 'INVALID_CHALLENGE_ID', 'Valid challengeId is required.', {}, cors.headers);
        }
        if (!isValidEmail(email)) {
            return errorResponse(400, 'INVALID_EMAIL', 'Please enter a valid email address.', {}, cors.headers);
        }
        if (formType !== 'contact' && formType !== 'brainstorm') {
            return errorResponse(400, 'INVALID_FORM_TYPE', 'formType must be "contact" or "brainstorm".', {}, cors.headers);
        }
        if (!isValidOtpCode(code)) {
            return errorResponse(400, 'INVALID_CODE_FORMAT', 'Please enter the 6-digit verification code.', {}, cors.headers);
        }

        const validation =
            formType === 'contact'
                ? validateContactSubmission(body?.submission)
                : validateBrainstormSubmission(body?.submission);

        if (!validation.ok) {
            return errorResponse(400, 'INVALID_SUBMISSION', validation.error, {}, cors.headers);
        }

        const submissionEmail =
            formType === 'contact' ? validation.data.email : validation.data.contact.email;
        if (submissionEmail !== email) {
            return errorResponse(
                400,
                'EMAIL_MISMATCH',
                'The verified email must match the email on your submission.',
                {},
                cors.headers,
            );
        }

        const resendConfig = checkResendConfig(getEnv);
        if (!resendConfig.ok) {
            return errorResponse(
                503,
                'EMAIL_PROVIDER_NOT_CONFIGURED',
                `Email delivery is unavailable because server secrets are not configured (${resendConfig.missingSecrets.join(', ')}).`,
                { missingSecrets: resendConfig.missingSecrets },
                cors.headers,
            );
        }

        const pepper = getPepper(getEnv);
        if (!pepper) {
            return errorResponse(500, 'SERVER_MISCONFIGURED', 'Missing server cryptographic configuration.', {}, cors.headers);
        }

        const db = getDbClient(getEnv, dbClientFactory, fetchImpl);
        const clientIp = extractClientIp(req.headers);
        const ipHash = await hashSubject(pepper, clientIp);

        // Enforce IP verification rate-limit in Postgres before looking up otp_challenges.
        const prepRows = await db.rpc('prepare_otp_verification', {
            p_challenge_id: challengeId,
            p_email: email,
            p_form_type: formType,
            p_ip_hash: ipHash,
        });

        const prepRes = Array.isArray(prepRows) ? prepRows[0] : prepRows;
        if (!prepRes || !prepRes.status) {
            return errorResponse(500, 'OTP_VERIFY_ERROR', 'Unexpected error preparing code verification.', {}, cors.headers);
        }

        if (prepRes.status !== 'READY') {
            return mapVerificationFailure(prepRes, cors.headers);
        }

        let isMatch = false;
        if (prepRes.code_salt && prepRes.code_hash) {
            const candidateHash = await hashOtpCode({
                pepper,
                salt: prepRes.code_salt,
                email,
                formType,
                code,
            });
            isMatch = constantTimeEqual(candidateHash, prepRes.code_hash);
        }

        const finalRows = await db.rpc('finalize_otp_verification', {
            p_challenge_id: challengeId,
            p_email: email,
            p_form_type: formType,
            p_is_match: isMatch,
        });

        const verifyRes = Array.isArray(finalRows) ? finalRows[0] : finalRows;
        if (!verifyRes || !verifyRes.status) {
            return errorResponse(500, 'OTP_VERIFY_ERROR', 'Unexpected error verifying code.', {}, cors.headers);
        }

        if (verifyRes.status !== 'VERIFIED') {
            return mapVerificationFailure(verifyRes, cors.headers);
        }

        const sub = validation.data;
        const rowToInsert =
            formType === 'contact'
                ? {
                      challenge_id: challengeId,
                      form_type: 'contact',
                      name: sub.name,
                      email: sub.email,
                      message: sub.message,
                      payload: sub,
                      email_delivery_status: 'pending',
                      ip_hash: ipHash,
                  }
                : {
                      challenge_id: challengeId,
                      form_type: 'brainstorm',
                      name: sub.contact.name,
                      email: sub.contact.email,
                      company: sub.contact.company || null,
                      phone: sub.contact.phone || null,
                      instagram: sub.contact.ig || null,
                      project_name: sub.contact.project,
                      message: sub.story || sub.unsureText || null,
                      payload: sub,
                      email_delivery_status: 'pending',
                      ip_hash: ipHash,
                  };

        const inserted = await db.insertSubmission(rowToInsert);
        const submissionId = inserted?.id;

        const mailContent = buildSubmissionEmail({
            formType,
            submission: sub,
            submissionId,
        });

        const mailRes = await sendResendEmail({
            apiKey: resendConfig.apiKey,
            from: resendConfig.fromEmail,
            to: RECIPIENT_EMAIL,
            replyTo: email,
            subject: mailContent.subject,
            html: mailContent.html,
            text: mailContent.text,
            fetchImpl,
        });

        if (!mailRes.ok) {
            await db
                .updateSubmission(submissionId, {
                    email_delivery_status: 'failed',
                    email_delivery_error: mailRes.error,
                })
                .catch(() => {});

            return errorResponse(
                502,
                'EMAIL_DELIVERY_FAILED',
                `Your email was verified and your submission was saved, but delivery to ${RECIPIENT_EMAIL} failed: ${mailRes.error}`,
                { submissionSaved: true, submissionId },
                cors.headers,
            );
        }

        await db
            .updateSubmission(submissionId, {
                email_delivery_status: 'sent',
                resend_email_id: mailRes.id,
            })
            .catch(() => {});

        return jsonResponse(
            {
                ok: true,
                submissionId,
                emailId: mailRes.id,
                message:
                    formType === 'contact'
                        ? 'Email verified. Your inquiry has been sent to RED SWITCH.'
                        : 'Email verified. Your project brief has been sent to RED SWITCH.',
            },
            200,
            cors.headers,
        );
    };
}
