export function createSupabaseRestClient({ url, serviceRoleKey, fetchImpl = fetch }) {
    const baseUrl = url.replace(/\/+$/, '');
    const baseHeaders = {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
    };

    return {
        async rpc(fnName, params) {
            const res = await fetchImpl(`${baseUrl}/rest/v1/rpc/${fnName}`, {
                method: 'POST',
                headers: baseHeaders,
                body: JSON.stringify(params),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                throw new Error(`RPC ${fnName} failed (${res.status}): ${data?.message || JSON.stringify(data)}`);
            }
            return data;
        },

        async getChallenge(challengeId) {
            const urlObj = new URL(`${baseUrl}/rest/v1/otp_challenges`);
            urlObj.searchParams.set('id', `eq.${challengeId}`);
            urlObj.searchParams.set('select', 'id,email,form_type,code_hash,code_salt,attempts,max_attempts,expires_at,consumed_at');
            const res = await fetchImpl(urlObj.toString(), {
                method: 'GET',
                headers: baseHeaders,
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                throw new Error(`Select otp_challenges failed (${res.status}): ${data?.message || JSON.stringify(data)}`);
            }
            return Array.isArray(data) && data.length > 0 ? data[0] : null;
        },

        async insertSubmission(row) {
            const res = await fetchImpl(`${baseUrl}/rest/v1/form_submissions`, {
                method: 'POST',
                headers: {
                    ...baseHeaders,
                    Prefer: 'return=representation',
                },
                body: JSON.stringify(row),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                throw new Error(`Insert form_submissions failed (${res.status}): ${data?.message || JSON.stringify(data)}`);
            }
            return Array.isArray(data) ? data[0] : data;
        },

        async updateSubmission(submissionId, patch) {
            const urlObj = new URL(`${baseUrl}/rest/v1/form_submissions`);
            urlObj.searchParams.set('id', `eq.${submissionId}`);
            const res = await fetchImpl(urlObj.toString(), {
                method: 'PATCH',
                headers: baseHeaders,
                body: JSON.stringify(patch),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(`Update form_submissions failed (${res.status}): ${data?.message || JSON.stringify(data)}`);
            }
        },
    };
}
