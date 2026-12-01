export const PRODUCTION_ALLOWED_ORIGINS = Object.freeze([
    'https://redswitchstudios.com',
    'https://www.redswitchstudios.com',
]);

const BASE_CORS_HEADERS = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Origin',
};

function normalizeOrigin(origin) {
    if (typeof origin !== 'string') return '';
    const trimmed = origin.trim().replace(/\/+$/, '');
    if (!trimmed || trimmed === '*' || trimmed.toLowerCase() === 'null') return '';
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
        return parsed.origin;
    } catch {
        return '';
    }
}

export function getAllowedOrigins(getEnv = () => '') {
    const allowed = new Set(PRODUCTION_ALLOWED_ORIGINS);
    const rawOverride = typeof getEnv === 'function' ? String(getEnv('ALLOWED_CORS_ORIGINS') || '') : '';
    if (rawOverride.trim()) {
        for (const item of rawOverride.split(',')) {
            const normalized = normalizeOrigin(item);
            if (normalized) {
                allowed.add(normalized);
            }
        }
    }
    return allowed;
}

export function resolveCors(req, getEnv = () => '') {
    const rawOrigin = req?.headers?.get ? req.headers.get('origin') : null;
    if (rawOrigin === null || rawOrigin === undefined || rawOrigin === '') {
        return {
            allowed: true,
            origin: null,
            headers: { ...BASE_CORS_HEADERS },
        };
    }

    const normalized = normalizeOrigin(rawOrigin);
    const allowlist = getAllowedOrigins(getEnv);
    if (!normalized || !allowlist.has(normalized)) {
        return {
            allowed: false,
            origin: null,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                Vary: 'Origin',
            },
        };
    }

    return {
        allowed: true,
        origin: normalized,
        headers: {
            ...BASE_CORS_HEADERS,
            'Access-Control-Allow-Origin': normalized,
        },
    };
}

export function jsonResponse(body, status = 200, corsHeaders = BASE_CORS_HEADERS) {
    return new Response(JSON.stringify(body), {
        status,
        headers: corsHeaders,
    });
}

export function errorResponse(status, code, error, extra = {}, corsHeaders = BASE_CORS_HEADERS) {
    return jsonResponse(
        {
            ok: false,
            code,
            error,
            ...extra,
        },
        status,
        corsHeaders,
    );
}
