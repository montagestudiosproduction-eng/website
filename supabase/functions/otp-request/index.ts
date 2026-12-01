import { createOtpRequestHandler } from '../_shared/handlers.mjs';
import { errorResponse, resolveCors } from '../_shared/cors.mjs';

const getEnv = (key) => Deno.env.get(key);
const handler = createOtpRequestHandler({ getEnv });

Deno.serve(async (req) => {
    try {
        return await handler(req);
    } catch (err) {
        console.error('otp-request unhandled error:', err);
        const cors = resolveCors(req, getEnv);
        return errorResponse(
            500,
            'INTERNAL_ERROR',
            'Unexpected server error processing verification request.',
            {},
            cors.headers,
        );
    }
});
