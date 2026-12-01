import { sanitizeSingleLine } from './otp-core.mjs';

export const RECIPIENT_EMAIL = 'create@redswitchstudios.com';

export function checkResendConfig(getEnv) {
    const apiKey = (getEnv('RESEND_API_KEY') || '').trim();
    const fromEmail = (getEnv('RESEND_FROM_EMAIL') || '').trim();
    const missingSecrets = [];
    if (!apiKey) missingSecrets.push('RESEND_API_KEY');
    if (!fromEmail) missingSecrets.push('RESEND_FROM_EMAIL');

    if (missingSecrets.length > 0) {
        return {
            ok: false,
            missingSecrets,
        };
    }

    return {
        ok: true,
        apiKey,
        fromEmail,
    };
}

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function buildOtpEmail({ name, formType, otpCode, expiryMinutes = 10 }) {
    const safeName = sanitizeSingleLine(name || '', 120);
    const safeCode = sanitizeSingleLine(otpCode || '', 16);
    const greetingName = safeName ? ` ${escapeHtml(safeName)}` : '';
    const contextLabel = formType === 'brainstorm' ? 'Project Discovery Brief' : 'Project Inquiry';
    const subject = sanitizeSingleLine(`${safeCode} is your RED SWITCH verification code`, 200);

    const text = [
        `RED SWITCH — Email Verification`,
        ``,
        `Hello${safeName ? ` ${safeName}` : ''},`,
        `Use the 6-digit verification code below to submit your ${contextLabel} to RED SWITCH:`,
        ``,
        `    ${otpCode}`,
        ``,
        `This code expires in ${expiryMinutes} minutes. If you did not request this, you can safely ignore this email.`,
    ].join('\n');

    const html = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:32px 16px;background:#FAF6F3;font-family:Inter,Arial,sans-serif;color:#000000;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(220,9,21,0.22);border-radius:16px;padding:36px;">
    <div style="font-size:12px;letter-spacing:0.28em;text-transform:uppercase;color:#DC0915;font-weight:700;">RED SWITCH®</div>
    <h1 style="margin:14px 0 12px;font-size:24px;line-height:1.2;color:#000000;">Verify your email</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:rgba(0,0,0,0.72);">
      Hello${greetingName}, enter this 6-digit code to verify your email and send your ${escapeHtml(contextLabel)} to RED SWITCH:
    </p>
    <div style="background:#FAF6F3;border:1px solid rgba(220,9,21,0.25);border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
      <span style="font-size:34px;font-weight:700;letter-spacing:0.35em;color:#000000;font-family:monospace;">${escapeHtml(otpCode)}</span>
    </div>
    <p style="margin:0;font-size:13px;line-height:1.6;color:rgba(0,0,0,0.58);">
      This code expires in ${expiryMinutes} minutes and allows up to 5 verification attempts. If you didn't request this, ignore this email.
    </p>
  </div>
</body>
</html>`.trim();

    return { subject, html, text };
}

function formatRow(label, value) {
    if (value === undefined || value === null) return null;
    const display = Array.isArray(value) ? value.filter(Boolean).join(', ') : String(value).trim();
    if (!display) return null;
    return { label, display };
}

export function buildSubmissionEmail({ formType, submission, submissionId }) {
    if (formType === 'contact') {
        const safeName = sanitizeSingleLine(submission?.name || 'Client', 120) || 'Client';
        const subject = sanitizeSingleLine(`New Project Inquiry — ${safeName}`, 200);
        const rows = [
            formatRow('Name', submission.name),
            formatRow('Email (Verified)', submission.email),
            formatRow('Submission ID', submissionId),
            formatRow('Project Details', submission.message),
        ].filter(Boolean);

        const text = [
            'RED SWITCH — VERIFIED PROJECT INQUIRY',
            '======================================',
            ...rows.map((r) => `${r.label}: ${r.display}`),
        ].join('\n');

        const htmlRows = rows
            .map(
                (r) =>
                    `<tr><td style="padding:10px 14px;border-bottom:1px solid #eee;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:#DC0915;font-weight:700;width:160px;vertical-align:top;">${escapeHtml(r.label)}</td><td style="padding:10px 14px;border-bottom:1px solid #eee;font-size:14px;color:#000;white-space:pre-wrap;">${escapeHtml(r.display)}</td></tr>`,
            )
            .join('');

        const html = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:32px 16px;background:#FAF6F3;font-family:Inter,Arial,sans-serif;color:#000;">
  <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(220,9,21,0.22);border-radius:16px;padding:32px;">
    <div style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#DC0915;font-weight:700;">RED SWITCH® — VERIFIED LEAD</div>
    <h1 style="margin:10px 0 20px;font-size:24px;color:#000;">New Project Inquiry</h1>
    <table style="width:100%;border-collapse:collapse;">${htmlRows}</table>
  </div>
</body>
</html>`.trim();

        return { subject, html, text };
    }

    const c = submission.contact || {};
    const safeProject = sanitizeSingleLine(c.project || 'Project Brief', 200) || 'Project Brief';
    const subject = sanitizeSingleLine(`New Project Brief: ${safeProject}`, 200);
    const refsFormatted =
        submission.references && submission.references.length > 0
            ? submission.references.map((r, i) => `${i + 1}. ${r.url}${r.notes ? ` — ${r.notes}` : ''}`).join('\n')
            : '';

    const rows = [
        formatRow('Project Name', c.project),
        formatRow('Client Name', c.name),
        formatRow('Email (Verified)', c.email),
        formatRow('Company / Brand', c.company),
        formatRow('Phone / WhatsApp', c.phone),
        formatRow('Instagram', c.ig),
        formatRow('Path', submission.path),
        formatRow('Service', submission.service),
        formatRow('Unsure Objectives', submission.objective),
        formatRow('Unsure Notes', submission.unsureText),
        formatRow('Project Job', submission.projectJob),
        formatRow('Target Audience', submission.audience),
        formatRow('Project Feel', submission.feel),
        formatRow('Audience Feel', submission.audienceFeel),
        formatRow('Vibe Notes', submission.vibe),
        formatRow('References', refsFormatted),
        formatRow('Deliverables', submission.deliverables),
        formatRow('Content Volume', submission.volume),
        formatRow('Location', submission.location),
        formatRow('Talent / People', submission.talent),
        formatRow('Production Notes', submission.productionNotes),
        formatRow('Special Requirements', submission.special),
        formatRow('Timeline', submission.timeline),
        formatRow('Fixed Deadline', submission.deadlineDate),
        formatRow('Deadline Reason', submission.deadlineReason),
        formatRow('Full Story', submission.story),
        formatRow('Submission ID', submissionId),
    ].filter(Boolean);

    const text = [
        'RED SWITCH — VERIFIED PROJECT DISCOVERY BRIEF',
        '=============================================',
        ...rows.map((r) => `${r.label}:\n${r.display}\n`),
    ].join('\n');

    const htmlRows = rows
        .map(
            (r) =>
                `<tr><td style="padding:10px 14px;border-bottom:1px solid #eee;font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#DC0915;font-weight:700;width:190px;vertical-align:top;">${escapeHtml(r.label)}</td><td style="padding:10px 14px;border-bottom:1px solid #eee;font-size:14px;color:#000;white-space:pre-wrap;">${escapeHtml(r.display)}</td></tr>`,
        )
        .join('');

    const html = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:32px 16px;background:#FAF6F3;font-family:Inter,Arial,sans-serif;color:#000;">
  <div style="max-width:680px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(220,9,21,0.22);border-radius:16px;padding:32px;">
    <div style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#DC0915;font-weight:700;">RED SWITCH® — VERIFIED CREATIVE BRIEF</div>
    <h1 style="margin:10px 0 20px;font-size:24px;color:#000;">${escapeHtml(c.project)}</h1>
    <table style="width:100%;border-collapse:collapse;">${htmlRows}</table>
  </div>
</body>
</html>`.trim();

    return { subject, html, text };
}

export async function sendResendEmail({
    apiKey,
    from,
    to,
    replyTo,
    subject,
    html,
    text,
    fetchImpl = fetch,
}) {
    const cleanTo = Array.isArray(to) ? to.map((addr) => sanitizeSingleLine(addr, 320)).filter(Boolean) : [sanitizeSingleLine(to, 320)];
    const payload = {
        from: sanitizeSingleLine(from, 320),
        to: cleanTo,
        subject: sanitizeSingleLine(subject, 240),
        html,
        text,
    };
    if (replyTo) {
        payload.reply_to = sanitizeSingleLine(replyTo, 320);
    }

    try {
        const res = await fetchImpl('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            return {
                ok: false,
                status: res.status,
                error: data?.message || data?.error || `Resend returned HTTP ${res.status}`,
            };
        }

        return {
            ok: true,
            id: data?.id || null,
        };
    } catch (err) {
        return {
            ok: false,
            status: 502,
            error: err instanceof Error ? err.message : 'Network error calling Resend',
        };
    }
}
