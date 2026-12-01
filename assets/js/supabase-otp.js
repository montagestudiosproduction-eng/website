(function (global) {
    'use strict';

    const SUPABASE_URL = 'https://ecekehsbcxdderswmigq.supabase.co';
    const SUPABASE_ANON_KEY =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjZWtlaHNiY3hkZGVyc3dtaWdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjI0NTEsImV4cCI6MjExMTQzODQ1MX0.cU29aMlYOfNuSVaGAR5k4y0USVUYQtIHZl-dHJQzFk4';

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const OTP_RE = /^\d{6}$/;

    function normalizeEmail(value) {
        return typeof value === 'string' ? value.trim().toLowerCase() : '';
    }

    function isValidEmail(value) {
        const email = normalizeEmail(value);
        return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email);
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    async function invokeEdgeFunction(fnName, payload) {
        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    apikey: SUPABASE_ANON_KEY,
                    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json().catch(() => ({}));
            return {
                ok: response.ok && Boolean(data && data.ok),
                status: response.status,
                data: data || {},
            };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                data: {
                    ok: false,
                    code: 'NETWORK_ERROR',
                    error: 'Unable to reach verification server. Please check your connection and try again.',
                },
            };
        }
    }

    function setStatusBox(el, type, message) {
        if (!el) return;
        if (typeof el.setAttribute === 'function') {
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
        }
        if (!message) {
            el.style.display = 'none';
            el.textContent = '';
            return;
        }
        el.style.display = 'block';
        el.textContent = message;

        if (type === 'error') {
            el.style.color = '#DC0915';
            el.style.border = '1px solid rgba(220, 9, 21, 0.35)';
            el.style.background = 'rgba(220, 9, 21, 0.08)';
        } else if (type === 'warning') {
            el.style.color = '#7A4B00';
            el.style.border = '1px solid rgba(180, 110, 0, 0.45)';
            el.style.background = 'rgba(255, 244, 224, 0.92)';
        } else if (type === 'success') {
            el.style.color = '#0F5132';
            el.style.border = '1px solid rgba(25, 135, 84, 0.35)';
            el.style.background = 'rgba(25, 135, 84, 0.08)';
        } else {
            el.style.color = '#000000';
            el.style.border = '1px solid rgba(220, 9, 21, 0.35)';
            el.style.background = 'rgba(233, 199, 175, 0.35)';
        }
    }

    function createOtpController(config) {
        const {
            formType,
            panelEl,
            statusEl,
            submitBtn,
            idleButtonText,
            requestingButtonText = 'Sending Code...',
            verifyButtonText = 'Verify Code & Send',
            verifyingButtonText = 'Verifying...',
            savedWarningButtonText = 'Submission Saved — Email Pending',
            getEmail,
            getName,
            validateBeforeRequest,
            getSubmission,
            onSuccess,
            onSavedWithWarning,
        } = config;

        const state = {
            challengeId: null,
            targetEmail: '',
            cooldownRemaining: 0,
            cooldownTimer: null,
            expiresAtMs: 0,
            busy: false,
            completed: false,
            submissionSaved: false,
        };

        let codeInputEl = null;
        let targetEmailEl = null;
        let expiryEl = null;
        let resendBtnEl = null;

        function ensurePanelMarkup() {
            if (!panelEl || panelEl.dataset.otpMounted === '1') return;
            panelEl.dataset.otpMounted = '1';
            const panelUid = `${formType || 'form'}-${Math.random().toString(36).slice(2, 8)}`;
            const hintId = `rs-otp-hint-${panelUid}`;
            const expiryId = `rs-otp-expiry-${panelUid}`;
            panelEl.innerHTML = `
                <div class="rs-otp-box" style="box-sizing:border-box;max-width:100%;margin-bottom:22px;padding:18px;border-radius:16px;border:1px solid rgba(220,9,21,0.28);background:#FFFFFF;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                        <span style="font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#DC0915;">Email Verification</span>
                        <span id="${expiryId}" class="rs-otp-expiry" style="font-size:11px;letter-spacing:0.06em;color:rgba(0,0,0,0.55);">Expires in 10:00</span>
                    </div>
                    <p id="${hintId}" class="rs-otp-hint" style="margin:0 0 14px;font-size:13px;line-height:1.6;color:rgba(0,0,0,0.72);overflow-wrap:anywhere;">
                        Enter the 6-digit code sent to <strong class="rs-otp-email" style="color:#000000;overflow-wrap:anywhere;"></strong>.
                    </p>
                    <div class="rs-otp-row" style="display:flex;gap:12px;align-items:stretch;flex-wrap:wrap;max-width:100%;">
                        <input
                            type="text"
                            inputmode="numeric"
                            pattern="[0-9]{6}"
                            maxlength="6"
                            autocomplete="one-time-code"
                            placeholder="000000"
                            aria-label="6-digit verification code"
                            aria-describedby="${hintId} ${expiryId}"
                            class="rs-otp-input"
                            style="box-sizing:border-box;flex:1 1 150px;min-width:0;min-height:48px;margin-bottom:0;padding:12px 14px;border:1px solid rgba(0,0,0,0.18);border-radius:12px;background:#FAF6F3;color:#000000;font-size:20px;font-weight:700;letter-spacing:0.28em;text-align:center;"
                        />
                        <button
                            type="button"
                            class="rs-otp-resend"
                            style="box-sizing:border-box;flex:1 1 132px;min-width:0;min-height:48px;padding:12px 16px;border-radius:12px;border:1px solid rgba(0,0,0,0.2);background:transparent;color:#000000;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;white-space:nowrap;transition:all 0.25s ease;"
                        >Resend Code</button>
                    </div>
                </div>
            `;

            codeInputEl = panelEl.querySelector('.rs-otp-input');
            targetEmailEl = panelEl.querySelector('.rs-otp-email');
            expiryEl = panelEl.querySelector('.rs-otp-expiry');
            resendBtnEl = panelEl.querySelector('.rs-otp-resend');

            codeInputEl.addEventListener('input', () => {
                const digitsOnly = codeInputEl.value.replace(/\D/g, '').slice(0, 6);
                if (codeInputEl.value !== digitsOnly) {
                    codeInputEl.value = digitsOnly;
                }
            });

            codeInputEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    handlePrimaryAction();
                }
            });

            resendBtnEl.addEventListener('click', () => {
                handleResend();
            });
        }

        function stopCooldownTimer() {
            if (state.cooldownTimer) {
                clearInterval(state.cooldownTimer);
                state.cooldownTimer = null;
            }
        }

        function updateExpiryLabel() {
            if (!expiryEl || !state.expiresAtMs) return;
            const remainingSecs = Math.max(0, Math.ceil((state.expiresAtMs - Date.now()) / 1000));
            if (remainingSecs <= 0) {
                expiryEl.textContent = 'Code expired — click Resend Code';
                expiryEl.style.color = '#DC0915';
                return;
            }
            const mins = Math.floor(remainingSecs / 60);
            const secs = String(remainingSecs % 60).padStart(2, '0');
            expiryEl.textContent = `Expires in ${mins}:${secs}`;
            expiryEl.style.color = 'rgba(0,0,0,0.55)';
        }

        function updateResendButton() {
            if (!resendBtnEl) return;
            if (typeof resendBtnEl.setAttribute === 'function') {
                resendBtnEl.setAttribute('aria-busy', state.busy ? 'true' : 'false');
            }
            if (state.cooldownRemaining > 0) {
                resendBtnEl.disabled = true;
                resendBtnEl.style.opacity = '0.55';
                resendBtnEl.style.cursor = 'not-allowed';
                resendBtnEl.textContent = `Resend in ${state.cooldownRemaining}s`;
            } else {
                resendBtnEl.disabled = state.busy;
                resendBtnEl.style.opacity = state.busy ? '0.55' : '1';
                resendBtnEl.style.cursor = state.busy ? 'not-allowed' : 'pointer';
                resendBtnEl.textContent = 'Resend Code';
            }
        }

        function startCooldown(seconds) {
            stopCooldownTimer();
            state.cooldownRemaining = Math.max(0, Math.ceil(Number(seconds) || 0));
            updateResendButton();
            updateExpiryLabel();
            if (state.cooldownRemaining <= 0 && !state.expiresAtMs) return;
            state.cooldownTimer = setInterval(() => {
                if (state.cooldownRemaining > 0) {
                    state.cooldownRemaining = Math.max(0, state.cooldownRemaining - 1);
                    updateResendButton();
                }
                updateExpiryLabel();
                const expired = !state.expiresAtMs || state.expiresAtMs <= Date.now();
                if (state.cooldownRemaining <= 0 && expired) {
                    stopCooldownTimer();
                }
            }, 1000);
        }

        function showPanel(email) {
            ensurePanelMarkup();
            if (targetEmailEl) targetEmailEl.textContent = email;
            if (panelEl) panelEl.style.display = 'block';
            if (submitBtn && !state.completed) {
                submitBtn.textContent = verifyButtonText;
            }
            if (codeInputEl) {
                codeInputEl.value = '';
                codeInputEl.focus();
            }
        }

        function hidePanel() {
            if (panelEl) panelEl.style.display = 'none';
            if (codeInputEl) codeInputEl.value = '';
        }

        function resetChallenge() {
            stopCooldownTimer();
            state.challengeId = null;
            state.targetEmail = '';
            state.cooldownRemaining = 0;
            state.expiresAtMs = 0;
            state.completed = false;
            state.submissionSaved = false;
            hidePanel();
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = idleButtonText;
                if (typeof submitBtn.setAttribute === 'function') {
                    submitBtn.setAttribute('aria-busy', 'false');
                }
            }
        }

        function syncEmail(email) {
            if (state.completed) return;
            const normalized = normalizeEmail(email);
            if (state.challengeId && state.targetEmail && normalized !== state.targetEmail) {
                resetChallenge();
                setStatusBox(statusEl, '', '');
            }
        }

        function setBusy(isBusy, btnLabel) {
            state.busy = isBusy;
            if (submitBtn) {
                submitBtn.disabled = isBusy || state.completed;
                if (btnLabel) submitBtn.textContent = btnLabel;
                if (typeof submitBtn.setAttribute === 'function') {
                    submitBtn.setAttribute('aria-busy', isBusy ? 'true' : 'false');
                }
            }
            updateResendButton();
        }

        async function requestCode({ isResend = false } = {}) {
            if (state.busy || state.completed) return;
            const validationError = validateBeforeRequest ? validateBeforeRequest() : '';
            if (validationError) {
                setStatusBox(statusEl, 'error', validationError);
                return;
            }

            const email = normalizeEmail(getEmail());
            if (!isValidEmail(email)) {
                setStatusBox(statusEl, 'error', 'Please enter a valid email address.');
                return;
            }

            setBusy(true, isResend ? verifyButtonText : requestingButtonText);
            setStatusBox(statusEl, 'info', `Sending 6-digit verification code to ${email}...`);

            const res = await invokeEdgeFunction('otp-request', {
                email,
                formType,
                name: getName ? String(getName() || '').trim() : '',
                challengeId: isResend ? state.challengeId : null,
            });

            if (!res.ok) {
                if (res.data.code === 'RESEND_COOLDOWN' && res.data.retryAfterSeconds) {
                    startCooldown(res.data.retryAfterSeconds);
                }
                setBusy(false, state.challengeId ? verifyButtonText : idleButtonText);
                setStatusBox(
                    statusEl,
                    'error',
                    res.data.error || 'Could not send verification code. Please try again.',
                );
                return;
            }

            state.challengeId = res.data.challengeId;
            state.targetEmail = email;
            const parsedExpiry = res.data.expiresAt ? Date.parse(res.data.expiresAt) : NaN;
            const expirySecs = Number(res.data.expirySeconds) || 600;
            state.expiresAtMs = Number.isFinite(parsedExpiry) ? parsedExpiry : Date.now() + expirySecs * 1000;
            showPanel(email);
            startCooldown(res.data.cooldownSeconds || 60);
            setBusy(false, verifyButtonText);
            setStatusBox(
                statusEl,
                'info',
                res.data.message || `Verification code sent to ${email}. Enter the 6-digit code below.`,
            );
        }

        async function handleResend() {
            if (state.busy || state.completed || state.cooldownRemaining > 0 || !state.challengeId) return;
            await requestCode({ isResend: true });
        }

        async function verifyAndSubmit() {
            const email = normalizeEmail(getEmail());
            if (!state.challengeId || email !== state.targetEmail) {
                await requestCode({ isResend: false });
                return;
            }

            if (state.expiresAtMs && Date.now() > state.expiresAtMs) {
                if (codeInputEl) codeInputEl.value = '';
                updateExpiryLabel();
                setStatusBox(
                    statusEl,
                    'error',
                    'This verification code has expired. Please click Resend Code to receive a new 6-digit code.',
                );
                if (resendBtnEl && !resendBtnEl.disabled && typeof resendBtnEl.focus === 'function') {
                    resendBtnEl.focus();
                }
                return;
            }

            const code = codeInputEl ? codeInputEl.value.trim() : '';
            if (!OTP_RE.test(code)) {
                setStatusBox(statusEl, 'error', 'Please enter the 6-digit verification code sent to your email.');
                if (codeInputEl) codeInputEl.focus();
                return;
            }

            const validationError = validateBeforeRequest ? validateBeforeRequest() : '';
            if (validationError) {
                setStatusBox(statusEl, 'error', validationError);
                return;
            }

            setBusy(true, verifyingButtonText);
            setStatusBox(statusEl, 'info', 'Verifying code and sending to RED SWITCH...');

            const res = await invokeEdgeFunction('otp-verify', {
                challengeId: state.challengeId,
                email,
                formType,
                code,
                submission: getSubmission(),
            });

            if (!res.ok) {
                const errCode = res.data.code;
                if (errCode === 'EMAIL_DELIVERY_FAILED' && res.data.submissionSaved === true) {
                    stopCooldownTimer();
                    state.completed = true;
                    state.submissionSaved = true;
                    state.challengeId = null;
                    state.expiresAtMs = 0;
                    hidePanel();
                    setBusy(false, savedWarningButtonText);
                    const subRef = res.data.submissionId ? ` Submission ID: ${res.data.submissionId}.` : '';
                    const warningMsg =
                        `Your email was verified and your submission was saved, but the email notification could not be delivered.${subRef} Do not resubmit — please contact create@redswitchstudios.com directly if urgent.`;
                    setStatusBox(statusEl, 'warning', warningMsg);
                    if (onSavedWithWarning) {
                        await onSavedWithWarning(res.data, warningMsg);
                    }
                    return;
                }
                if (errCode === 'ALREADY_CONSUMED' || errCode === 'CHALLENGE_NOT_FOUND') {
                    resetChallenge();
                    setBusy(false, idleButtonText);
                } else {
                    setBusy(false, verifyButtonText);
                    if (errCode === 'OTP_EXPIRED') {
                        state.expiresAtMs = Date.now() - 1000;
                        updateExpiryLabel();
                        if (codeInputEl) codeInputEl.value = '';
                    } else if (errCode === 'MAX_ATTEMPTS') {
                        if (expiryEl) {
                            expiryEl.textContent = '5/5 attempts used — click Resend Code';
                            expiryEl.style.color = '#DC0915';
                        }
                        if (codeInputEl) codeInputEl.value = '';
                    }
                }
                setStatusBox(
                    statusEl,
                    'error',
                    res.data.error || 'Verification failed. Please check your code and try again.',
                );
                return;
            }

            stopCooldownTimer();
            state.completed = true;
            state.submissionSaved = true;
            state.challengeId = null;
            state.expiresAtMs = 0;
            hidePanel();
            setBusy(false, verifyButtonText);
            setStatusBox(statusEl, 'success', res.data.message || 'Verified and delivered to RED SWITCH.');
            if (onSuccess) {
                await onSuccess(res.data);
            }
        }

        async function handlePrimaryAction() {
            if (state.busy || state.completed) return;
            const email = normalizeEmail(getEmail());
            syncEmail(email);
            if (!state.challengeId) {
                await requestCode({ isResend: false });
            } else {
                await verifyAndSubmit();
            }
        }

        return {
            handlePrimaryAction,
            handleResend,
            syncEmail,
            resetChallenge,
            setStatus: (type, msg) => setStatusBox(statusEl, type, msg),
            getState: () => ({ ...state }),
        };
    }

    global.RedSwitchOtp = {
        SUPABASE_URL,
        SUPABASE_ANON_KEY,
        normalizeEmail,
        isValidEmail,
        escapeHtml,
        invokeEdgeFunction,
        createOtpController,
    };
})(window);
