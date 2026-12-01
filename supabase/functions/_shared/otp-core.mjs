const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OTP_RE = /^\d{6}$/;
const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV6_RE = /^[0-9a-f:]{2,39}$/i;

export const OTP_EXPIRY_SECONDS = 600;
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;

export function normalizeEmail(value) {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase();
}

export function isValidEmail(value) {
    const email = normalizeEmail(value);
    return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email);
}

export function isValidUuid(value) {
    return typeof value === 'string' && UUID_RE.test(value.trim());
}

export function isValidOtpCode(value) {
    return typeof value === 'string' && OTP_RE.test(value.trim());
}

export function sanitizeSingleLine(value, maxLen = 200) {
    if (typeof value !== 'string') return '';
    return value
        .replace(/[\r\n\u0000-\u001F\u007F]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

export function generateOtpCode() {
    const limit = Math.floor(0x100000000 / 1_000_000) * 1_000_000;
    const buf = new Uint32Array(1);
    while (true) {
        crypto.getRandomValues(buf);
        if (buf[0] < limit) {
            return String(buf[0] % 1_000_000).padStart(6, '0');
        }
    }
}

export function generateSaltHex(byteLength = 16) {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashOtpCode({ pepper, salt, email, formType, code }) {
    const normalized = normalizeEmail(email);
    return sha256Hex(`${pepper}:${salt}:${normalized}:${formType}:${code}`);
}

export async function hashSubject(pepper, value) {
    return sha256Hex(`${pepper}:${value}`);
}

export function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
        return false;
    }
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

function normalizeIpCandidate(raw) {
    if (typeof raw !== 'string') return '';
    let value = sanitizeSingleLine(raw, 64);
    if (!value) return '';
    if (value.startsWith('[') && value.includes(']')) {
        value = value.slice(1, value.indexOf(']'));
    } else if (IPV4_RE.test(value.split(':')[0]) && value.includes(':')) {
        value = value.split(':')[0];
    }
    if (IPV4_RE.test(value)) return value;
    if (value.includes(':') && IPV6_RE.test(value)) return value.toLowerCase();
    return '';
}

function isPrivateOrLoopbackIp(ip) {
    if (!ip) return true;
    if (IPV4_RE.test(ip)) {
        const parts = ip.split('.').map(Number);
        if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
        if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
        if (parts[0] === 192 && parts[1] === 168) return true;
        if (parts[0] === 169 && parts[1] === 254) return true;
        return false;
    }
    const lower = ip.toLowerCase();
    return (
        lower === '::1' ||
        lower === '::' ||
        lower.startsWith('fc') ||
        lower.startsWith('fd') ||
        lower.startsWith('fe80:')
    );
}

/**
 * Extract client IP without trusting client-spoofable left-side XFF entries
 * or prioritizing cf-connecting-ip over gateway-set peer headers.
 */
export function extractClientIp(headers) {
    if (!headers || typeof headers.get !== 'function') return 'unknown';

    const envoyIp = normalizeIpCandidate(headers.get('x-envoy-external-address'));
    if (envoyIp) return envoyIp;

    const realIp = normalizeIpCandidate(headers.get('x-real-ip'));
    if (realIp) return realIp;

    const forwarded = headers.get('x-forwarded-for');
    if (forwarded && forwarded.trim()) {
        const candidates = forwarded
            .split(',')
            .map((part) => normalizeIpCandidate(part))
            .filter(Boolean);

        // Scan rightmost-first so client-prepended values cannot spoof the peer IP,
        // skipping trailing internal proxy/VPC hops where possible.
        for (let i = candidates.length - 1; i >= 0; i -= 1) {
            if (!isPrivateOrLoopbackIp(candidates[i])) {
                return candidates[i];
            }
        }
        if (candidates.length > 0) {
            return candidates[candidates.length - 1];
        }
    }

    const cfIp = normalizeIpCandidate(headers.get('cf-connecting-ip'));
    if (cfIp) return cfIp;

    return 'unknown';
}

function cleanText(value, maxLen = 2000) {
    if (typeof value !== 'string') return '';
    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+/g, '')
        .trim()
        .slice(0, maxLen);
}

function cleanStringArray(value, maxItems = 30, maxLen = 200) {
    if (!Array.isArray(value)) return [];
    return value
        .map((item) => sanitizeSingleLine(item, maxLen))
        .filter(Boolean)
        .slice(0, maxItems);
}

export function validateContactSubmission(raw) {
    if (!raw || typeof raw !== 'object') {
        return { ok: false, error: 'Missing contact submission payload.' };
    }
    const name = sanitizeSingleLine(raw.name, 120);
    const email = normalizeEmail(raw.email);
    const message = cleanText(raw.message, 5000);

    if (!name) return { ok: false, error: 'Please provide your name.' };
    if (!isValidEmail(email)) return { ok: false, error: 'Please provide a valid email address.' };
    if (!message) return { ok: false, error: 'Please tell us about your project.' };

    return {
        ok: true,
        data: {
            name,
            email,
            message,
        },
    };
}

export function validateBrainstormSubmission(raw) {
    if (!raw || typeof raw !== 'object') {
        return { ok: false, error: 'Missing brainstorm submission payload.' };
    }
    const contactRaw = raw.contact && typeof raw.contact === 'object' ? raw.contact : {};
    const name = sanitizeSingleLine(contactRaw.name, 120);
    const email = normalizeEmail(contactRaw.email);
    const project = sanitizeSingleLine(contactRaw.project, 200);
    const company = sanitizeSingleLine(contactRaw.company, 160);
    const phone = sanitizeSingleLine(contactRaw.phone, 60);
    const ig = sanitizeSingleLine(contactRaw.ig, 120);

    if (!name) return { ok: false, error: 'Please provide your name on the Contact step.' };
    if (!isValidEmail(email)) return { ok: false, error: 'Please provide a valid email address on the Contact step.' };
    if (!project) return { ok: false, error: 'Please provide a project name on the Contact step.' };

    const references = Array.isArray(raw.references)
        ? raw.references
              .filter((r) => r && typeof r === 'object')
              .map((r) => ({
                  url: sanitizeSingleLine(r.url, 500),
                  notes: cleanText(r.notes, 500),
              }))
              .filter((r) => r.url || r.notes)
              .slice(0, 20)
        : [];

    const brief = {
        path: sanitizeSingleLine(raw.path, 40),
        service: sanitizeSingleLine(raw.service, 120),
        objective: cleanStringArray(raw.objective),
        unsureText: cleanText(raw.unsureText, 4000),
        projectJob: cleanStringArray(raw.projectJob),
        audience: cleanText(raw.audience, 1000),
        feel: cleanStringArray(raw.feel),
        audienceFeel: cleanStringArray(raw.audienceFeel),
        vibe: cleanText(raw.vibe, 4000),
        references,
        deliverables: cleanStringArray(raw.deliverables),
        volume: sanitizeSingleLine(raw.volume, 160),
        location: sanitizeSingleLine(raw.location, 160),
        talent: cleanStringArray(raw.talent),
        productionNotes: cleanText(raw.productionNotes, 2000),
        special: cleanStringArray(raw.special),
        timeline: sanitizeSingleLine(raw.timeline, 160),
        deadlineDate: sanitizeSingleLine(raw.deadlineDate, 40),
        deadlineReason: sanitizeSingleLine(raw.deadlineReason, 500),
        story: cleanText(raw.story, 8000),
        contact: {
            name,
            company,
            email,
            phone,
            ig,
            project,
        },
    };

    return { ok: true, data: brief };
}
