import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function extractLastInlineScript(html) {
    const matches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(matches.length > 0, 'Expected inline script block');
    return matches[matches.length - 1][1];
}

function createFakeElement({ id = '', tagName = 'DIV', value = '', textContent = '' } = {}) {
    const attrs = {};
    const classes = new Set();
    const listeners = {};
    const el = {
        id,
        tagName,
        value,
        textContent,
        innerHTML: '',
        disabled: false,
        style: {},
        dataset: {},
        attrs,
        listeners,
        childrenList: [],
        childrenBySelector: {},
        classList: {
            add: (...c) => c.forEach((x) => classes.add(x)),
            remove: (...c) => c.forEach((x) => classes.delete(x)),
            contains: (c) => classes.has(c),
            toggle: (c) => {
                if (classes.has(c)) {
                    classes.delete(c);
                    return false;
                }
                classes.add(c);
                return true;
            },
        },
        setAttribute(k, v) {
            attrs[k] = String(v);
        },
        getAttribute(k) {
            return attrs[k];
        },
        addEventListener(ev, fn) {
            if (!listeners[ev]) listeners[ev] = [];
            listeners[ev].push(fn);
        },
        async dispatchEvent(evObj) {
            const list = listeners[evObj.type] || [];
            for (const fn of list) {
                await fn(evObj);
            }
        },
        focus() {
            el.focused = true;
        },
        scrollIntoView() {},
        reset() {
            el.wasReset = true;
            if (el.onReset) el.onReset();
        },
        appendChild(child) {
            el.childrenList.push(child);
        },
        querySelector(sel) {
            return el.childrenBySelector[sel] || null;
        },
        querySelectorAll(sel) {
            return el.childrenListBySelector?.[sel] || [];
        },
    };
    return el;
}

function mountOtpDomChildren(panelEl) {
    const inputEl = createFakeElement({ tagName: 'INPUT' });
    const emailEl = createFakeElement({ tagName: 'STRONG' });
    const expiryEl = createFakeElement({ tagName: 'SPAN', textContent: 'Expires in 10:00' });
    const resendEl = createFakeElement({ tagName: 'BUTTON', textContent: 'Resend Code' });
    resendEl.addEventListener('click', () => {});
    panelEl.childrenBySelector = {
        '.rs-otp-input': inputEl,
        '.rs-otp-email': emailEl,
        '.rs-otp-expiry': expiryEl,
        '.rs-otp-resend': resendEl,
    };
    return { inputEl, emailEl, expiryEl, resendEl };
}

test('security hygiene: frontend pages have no hardcoded secrets and remove form mailto redirects', () => {
    const contactHtml = fs.readFileSync(new URL('../contact.html', import.meta.url), 'utf8');
    const brainstormHtml = fs.readFileSync(new URL('../brainstorm.html', import.meta.url), 'utf8');
    const otpJs = fs.readFileSync(new URL('../assets/js/supabase-otp.js', import.meta.url), 'utf8');

    for (const [label, src] of [
        ['contact.html', contactHtml],
        ['brainstorm.html', brainstormHtml],
        ['assets/js/supabase-otp.js', otpJs],
    ]) {
        assert.equal(/service_role/i.test(src), false, `${label} must never contain service_role credentials`);
        assert.equal(/OTP_HASH_PEPPER/i.test(src), false, `${label} must never contain OTP_HASH_PEPPER`);
        assert.equal(/\bre_[A-Za-z0-9]{16,}/.test(src), false, `${label} must never contain Resend API keys`);
    }

    assert.match(otpJs, /https:\/\/ecekehsbcxdderswmigq\.supabase\.co/);
    assert.match(contactHtml, /novalidate/);
    assert.equal(contactHtml.includes('mailtoUrl'), false, 'contact form script must not use mailto redirect');
    assert.equal(brainstormHtml.includes('window.location.href = mailto'), false, 'brainstorm brief script must not use mailto redirect');
});

test('contact.html OTP journey: validation, loading/double-submit lock, failure & expiry recovery, email edit, and verified submit', async () => {
    const contactHtml = fs.readFileSync(new URL('../contact.html', import.meta.url), 'utf8');
    const otpJs = fs.readFileSync(new URL('../assets/js/supabase-otp.js', import.meta.url), 'utf8');
    const contactScript = extractLastInlineScript(contactHtml);

    const formEl = createFakeElement({ id: 'project-form', tagName: 'FORM' });
    const nameInput = createFakeElement({ id: 'form-name', tagName: 'INPUT' });
    const emailInput = createFakeElement({ id: 'form-email', tagName: 'INPUT' });
    const msgInput = createFakeElement({ id: 'form-message', tagName: 'TEXTAREA' });
    const statusEl = createFakeElement({ id: 'form-status', tagName: 'DIV' });
    const panelEl = createFakeElement({ id: 'otp-verification-panel', tagName: 'DIV' });
    const submitBtn = createFakeElement({ tagName: 'BUTTON', textContent: 'Send Inquiry' });
    const otpParts = mountOtpDomChildren(panelEl);

    formEl.childrenBySelector = { '.submit-btn': submitBtn };
    formEl.onReset = () => {
        nameInput.value = '';
        emailInput.value = '';
        msgInput.value = '';
    };

    const byId = {
        'project-form': formEl,
        'form-name': nameInput,
        'form-email': emailInput,
        'form-message': msgInput,
        'form-status': statusEl,
        'otp-verification-panel': panelEl,
    };

    const intervals = [];
    const fetchCalls = [];
    let reqPlan = [];
    let verifyPlan = [];
    let resolveDeferredReq = null;

    const fakeFetch = async (url, opts) => {
        const body = JSON.parse(opts.body);
        fetchCalls.push({ url, headers: opts.headers, body });
        assert.ok(url.startsWith('https://ecekehsbcxdderswmigq.supabase.co/functions/v1/'));
        assert.ok(opts.headers.Authorization.startsWith('Bearer '));
        assert.ok(opts.headers.apikey);

        if (url.endsWith('/otp-request')) {
            const next = reqPlan.shift();
            if (typeof next === 'function') return next(body);
            return next;
        }
        const next = verifyPlan.shift();
        if (typeof next === 'function') return next(body);
        return next;
    };

    const sandbox = {
        window: null,
        document: {
            getElementById: (id) => byId[id] || null,
            querySelectorAll: () => [],
            querySelector: () => null,
        },
        fetch: fakeFetch,
        setInterval: (fn) => {
            intervals.push(fn);
            return intervals.length;
        },
        clearInterval: () => {},
        console,
    };
    sandbox.window = sandbox;

    vm.runInNewContext(otpJs, sandbox);
    vm.runInNewContext(contactScript, sandbox);

    // 1. Empty form validation fails locally without calling backend
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(fetchCalls.length, 0);
    assert.match(statusEl.textContent, /Please fill out all fields/);

    // 2. Invalid email fails locally while preserving inputs
    nameInput.value = 'Ananya';
    emailInput.value = 'bad-email';
    msgInput.value = 'Keep my project notes';
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(fetchCalls.length, 0);
    assert.match(statusEl.textContent, /valid email address/);
    assert.equal(msgInput.value, 'Keep my project notes');

    // 3. Loading state + duplicate concurrent submit prevented while otp-request in-flight
    emailInput.value = 'Ananya@Studio.co';
    reqPlan.push(
        () =>
            new Promise((resolve) => {
                resolveDeferredReq = resolve;
            }),
    );
    const p1 = formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    assert.equal(submitBtn.disabled, true);
    assert.equal(submitBtn.getAttribute('aria-busy'), 'true');
    assert.equal(submitBtn.textContent, 'Sending Code...');
    // Second click while busy must not fire another fetch
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    assert.equal(fetchCalls.length, 1);

    resolveDeferredReq({
        ok: true,
        status: 200,
        json: async () => ({
            ok: true,
            challengeId: '11111111-1111-4111-8111-111111111111',
            cooldownSeconds: 60,
            expirySeconds: 600,
            message: 'A 6-digit verification code has been sent to ananya@studio.co.',
        }),
    });
    await p1;
    await flushPromises();

    assert.equal(panelEl.style.display, 'block');
    assert.equal(submitBtn.textContent, 'Verify Code & Send Inquiry');
    assert.equal(otpParts.resendEl.disabled, true);
    assert.equal(otpParts.resendEl.textContent, 'Resend in 60s');
    assert.equal(nameInput.value, 'Ananya');
    assert.equal(msgInput.value, 'Keep my project notes');

    // 4. Wrong OTP keeps all form fields intact
    otpParts.inputEl.value = '000000';
    verifyPlan.push({
        ok: false,
        status: 400,
        json: async () => ({ ok: false, code: 'INVALID_CODE', error: 'Incorrect verification code. 4 attempt(s) remaining.' }),
    });
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.match(statusEl.textContent, /4 attempt\(s\) remaining/);
    assert.equal(msgInput.value, 'Keep my project notes');

    // 5. Server OTP_EXPIRED updates expiry indicator, clears code, keeps form fields
    otpParts.inputEl.value = '123456';
    verifyPlan.push({
        ok: false,
        status: 410,
        json: async () => ({ ok: false, code: 'OTP_EXPIRED', error: 'This verification code has expired.' }),
    });
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(otpParts.expiryEl.textContent, 'Code expired — click Resend Code');
    assert.equal(otpParts.inputEl.value, '');
    assert.equal(msgInput.value, 'Keep my project notes');

    // 6. Advance cooldown ticks to 0 so Resend becomes enabled, then resend new OTP
    for (let i = 0; i < 60; i += 1) {
        intervals[intervals.length - 1]();
    }
    assert.equal(otpParts.resendEl.disabled, false);
    assert.equal(otpParts.resendEl.textContent, 'Resend Code');

    reqPlan.push({
        ok: true,
        status: 200,
        json: async () => ({
            ok: true,
            challengeId: '11111111-1111-4111-8111-111111111111',
            cooldownSeconds: 60,
            expirySeconds: 600,
            message: 'Resent',
        }),
    });
    await otpParts.resendEl.dispatchEvent({ type: 'click' });
    await flushPromises();
    assert.equal(fetchCalls[1].body.challengeId, '11111111-1111-4111-8111-111111111111');
    assert.equal(msgInput.value, 'Keep my project notes');

    // 7. Editing email resets challenge cleanly while preserving name and message
    emailInput.value = 'ananya.alt@studio.co';
    await emailInput.dispatchEvent({ type: 'input' });
    assert.equal(panelEl.style.display, 'none');
    assert.equal(submitBtn.textContent, 'Send Inquiry');
    assert.equal(nameInput.value, 'Ananya');
    assert.equal(msgInput.value, 'Keep my project notes');

    // 8. Request OTP for updated email and verify delivery -> resets form and shows confirmation
    reqPlan.push({
        ok: true,
        status: 200,
        json: async () => ({
            ok: true,
            challengeId: '22222222-2222-4222-8222-222222222222',
            cooldownSeconds: 60,
            expirySeconds: 600,
        }),
    });
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(panelEl.style.display, 'block');

    otpParts.inputEl.value = '654321';
    verifyPlan.push({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, submissionId: 'sub-contact-1', message: 'Delivered' }),
    });
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();

    const lastVerifyCall = fetchCalls[fetchCalls.length - 1];
    assert.equal(lastVerifyCall.body.formType, 'contact');
    assert.equal(lastVerifyCall.body.email, 'ananya.alt@studio.co');
    assert.equal(lastVerifyCall.body.submission.message, 'Keep my project notes');
    assert.equal(nameInput.value, '');
    assert.equal(panelEl.style.display, 'none');
    assert.match(statusEl.textContent, /verified and your inquiry has been delivered to RED SWITCH/);
});

test('brainstorm.html OTP journey: preserves full 20-field brief through OTP request, failures, resend, and post-submit lock', async () => {
    const brainstormHtml = fs.readFileSync(new URL('../brainstorm.html', import.meta.url), 'utf8');
    const otpJs = fs.readFileSync(new URL('../assets/js/supabase-otp.js', import.meta.url), 'utf8');
    const brainstormScript = extractLastInlineScript(brainstormHtml);

    const stepIds = [
        'step-start',
        'step-service',
        'step-unsure',
        'step-objective',
        'step-direction',
        'step-references',
        'step-deliverables',
        'step-production',
        'step-timeline',
        'step-story',
        'step-contact',
        'step-review',
    ];
    const byId = {};
    const stepEls = [];
    for (const id of stepIds) {
        const el = createFakeElement({ id, tagName: 'DIV' });
        byId[id] = el;
        stepEls.push(el);
    }

    const inputDefaults = {
        'unsure-text': '',
        'audience-text': 'Design-forward founders',
        'vibe-text': 'Warm tungsten, 35mm texture',
        'production-notes': 'Studio + coastal dawn shoot',
        'deadline-date': '2027-04-01',
        'deadline-reason': 'Global product drop',
        'story-text': 'Our hero film story <script>evil()<\\/script>',
        'contact-name': 'Kabir Mehta',
        'contact-company': 'Atelier Noir',
        'contact-email': 'kabir@ateliernoir.co',
        'contact-phone': '+91 9876543210',
        'contact-ig': '@ateliernoir',
        'contact-project': 'Monsoon Drop 2027',
    };
    for (const [id, val] of Object.entries(inputDefaults)) {
        byId[id] = createFakeElement({ id, tagName: 'INPUT', value: val });
    }

    const wizardNav = createFakeElement({ id: 'wizard-nav', tagName: 'DIV' });
    const progressText = createFakeElement({ id: 'progress-text', tagName: 'DIV' });
    const prevBtn = createFakeElement({ id: 'prev-btn', tagName: 'BUTTON', textContent: 'Back' });
    const nextBtn = createFakeElement({ id: 'next-btn', tagName: 'BUTTON', textContent: 'Continue' });
    const contactErrEl = createFakeElement({ id: 'contact-step-error', tagName: 'DIV' });
    const reviewContentEl = createFakeElement({ id: 'review-content', tagName: 'DIV' });
    const panelEl = createFakeElement({ id: 'brainstorm-otp-panel', tagName: 'DIV' });
    const statusEl = createFakeElement({ id: 'brainstorm-status', tagName: 'DIV' });
    const otpParts = mountOtpDomChildren(panelEl);

    const refBlock = createFakeElement({ tagName: 'DIV' });
    refBlock.childrenBySelector = {
        '.ref-url': createFakeElement({ value: 'https://vimeo.com/12345' }),
        '.ref-notes': createFakeElement({ value: 'Color grade & pacing' }),
    };

    Object.assign(byId, {
        'wizard-nav': wizardNav,
        'progress-text': progressText,
        'prev-btn': prevBtn,
        'next-btn': nextBtn,
        'contact-step-error': contactErrEl,
        'review-content': reviewContentEl,
        'brainstorm-otp-panel': panelEl,
        'brainstorm-status': statusEl,
    });

    const storage = new Map();
    const localStorageMock = {
        setItem: (k, v) => storage.set(k, String(v)),
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        removeItem: (k) => storage.delete(k),
    };

    let pdfSavedFilename = '';
    const jsPdfMock = {
        jsPDF: function MockJsPdf() {
            return {
                setFillColor() {},
                rect() {},
                setDrawColor() {},
        line() {},
        setTextColor() {},
                setFontSize() {},
                text() {},
                splitTextToSize: (txt) => [String(txt)],
                addPage() {},
                save(filename) {
                    pdfSavedFilename = filename;
                },
            };
        },
    };

    const intervals = [];
    const fetchCalls = [];
    let nextFetchResponse = null;

    const sandbox = {
        window: null,
        document: {
            getElementById: (id) => byId[id] || null,
            querySelectorAll: (sel) => {
                if (sel === '.step-container') return stepEls;
                if (sel === '.reference-block') return [refBlock];
                return [];
            },
            addEventListener: () => {},
        },
        localStorage: localStorageMock,
        fetch: async (url, opts) => {
            const body = JSON.parse(opts.body);
            fetchCalls.push({ url, body });
            return nextFetchResponse;
        },
        setInterval: (fn) => {
            intervals.push(fn);
            return intervals.length;
        },
        clearInterval: () => {},
        console,
    };
    sandbox.window = sandbox;
    sandbox.window.jspdf = jsPdfMock;
    sandbox.window.addEventListener = () => {};

    vm.createContext(sandbox);
    vm.runInContext(otpJs, sandbox);
    vm.runInContext(brainstormScript, sandbox);

    // Populate multi-select / single-select state across steps
    sandbox.setInitialPath('know');
    vm.runInContext(`
        projectData.service = 'Brand Film';
        projectData.projectJob = ['Build trust', 'Launch something'];
        projectData.feel = ['Cinematic', 'Luxury'];
        projectData.audienceFeel = ['Inspired'];
        projectData.deliverables = ['Main Film', 'Social Cutdowns'];
        projectData.volume = 'Full campaign';
        projectData.location = 'Mumbai & Goa';
        projectData.talent = ['Models/Actors'];
        projectData.special = ['VFX'];
        projectData.timeline = '1-3 Months';
    `, sandbox);

    // Walk through steps to step-contact (idx 9)
    while (vm.runInContext('currentStepIdx', sandbox) < 9) {
        sandbox.nextStep();
    }

    // Invalid email on step-contact blocks progression and preserves fields
    byId['contact-email'].value = 'not-an-email';
    sandbox.nextStep();
    assert.equal(vm.runInContext('currentStepIdx', sandbox), 9);
    assert.equal(contactErrEl.style.display, 'block');
    assert.equal(byId['contact-project'].value, 'Monsoon Drop 2027');

    // Fix email and advance to step-review
    byId['contact-email'].value = 'kabir@ateliernoir.co';
    sandbox.nextStep();
    assert.equal(vm.runInContext('currentStepIdx', sandbox), 10);
    assert.equal(contactErrEl.style.display, 'none');
    assert.equal(reviewContentEl.innerHTML.includes('<script>'), false);
    assert.match(reviewContentEl.innerHTML, /&lt;script&gt;/);

    // Click primary button -> requests OTP
    nextFetchResponse = {
        ok: true,
        status: 200,
        json: async () => ({
            ok: true,
            challengeId: '33333333-3333-4333-8333-333333333333',
            cooldownSeconds: 60,
            expirySeconds: 600,
        }),
    };
    await sandbox.submitProject();
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].body.formType, 'brainstorm');
    assert.equal(panelEl.style.display, 'block');
    assert.equal(nextBtn.textContent, 'VERIFY CODE & SEND BRIEF');
    assert.ok(localStorageMock.getItem('redswitch_brainstorm'), 'draft should stay in localStorage prior to verification');

    // Client cooldown guard blocks premature handleResend() even if DOM button was tampered
    otpParts.resendEl.disabled = false;
    await vm.runInContext('brainstormOtp.handleResend()', sandbox);
    assert.equal(fetchCalls.length, 1);

    // Tick local cooldown to 0, then verify server 429 RESEND_COOLDOWN handling & brief preservation
    for (let i = 0; i < 60; i += 1) {
        intervals[intervals.length - 1]();
    }
    nextFetchResponse = {
        ok: false,
        status: 429,
        json: async () => ({ ok: false, code: 'RESEND_COOLDOWN', retryAfterSeconds: 45, error: 'Please wait 45s' }),
    };
    await vm.runInContext('brainstormOtp.handleResend()', sandbox);
    assert.equal(fetchCalls.length, 2);
    assert.equal(otpParts.resendEl.textContent, 'Resend in 45s');
    assert.equal(vm.runInContext('projectData.vibe', sandbox), 'Warm tungsten, 35mm texture');

    // Verify OTP -> sends full 20-field creative brief, downloads PDF, clears localStorage, locks controls
    otpParts.inputEl.value = '778899';
    nextFetchResponse = {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, submissionId: 'sub-brief-1', message: 'Brief delivered' }),
    };
    await sandbox.submitProject();

    const verifyPayload = fetchCalls[fetchCalls.length - 1].body;
    assert.equal(verifyPayload.formType, 'brainstorm');
    assert.equal(verifyPayload.code, '778899');
    assert.equal(verifyPayload.submission.service, 'Brand Film');
    assert.deepEqual(verifyPayload.submission.references, [{ url: 'https://vimeo.com/12345', notes: 'Color grade & pacing' }]);
    assert.equal(verifyPayload.submission.story, 'Our hero film story <script>evil()<\\/script>');
    assert.equal(verifyPayload.submission.contact.project, 'Monsoon Drop 2027');

    assert.equal(pdfSavedFilename, 'RED_SWITCH_Brief_Monsoon Drop 2027.pdf');
    assert.equal(localStorageMock.getItem('redswitch_brainstorm'), null);
    assert.equal(nextBtn.textContent, 'SENT!');
    assert.equal(nextBtn.disabled, true);
    assert.equal(prevBtn.disabled, true);

    // Duplicate submit or prevStep after SENT! is blocked and does not re-persist draft
    const callsAfterDone = fetchCalls.length;
    await sandbox.submitProject();
    sandbox.prevStep();
    assert.equal(fetchCalls.length, callsAfterDone);
    assert.equal(vm.runInContext('currentStepIdx', sandbox), 10);
    assert.equal(localStorageMock.getItem('redswitch_brainstorm'), null);
});

function createBrainstormHarness(overrides = {}) {
    const brainstormHtml = fs.readFileSync(new URL('../brainstorm.html', import.meta.url), 'utf8');
    const otpJs = fs.readFileSync(new URL('../assets/js/supabase-otp.js', import.meta.url), 'utf8');
    const brainstormScript = extractLastInlineScript(brainstormHtml);

    const stepIds = [
        'step-start',
        'step-service',
        'step-unsure',
        'step-objective',
        'step-direction',
        'step-references',
        'step-deliverables',
        'step-production',
        'step-timeline',
        'step-story',
        'step-contact',
        'step-review',
    ];
    const byId = {};
    const stepEls = [];
    for (const id of stepIds) {
        const el = createFakeElement({ id, tagName: 'DIV' });
        byId[id] = el;
        stepEls.push(el);
    }

    const inputDefaults = {
        'unsure-text': overrides.unsureText ?? 'Exploring flagship film direction',
        'audience-text': overrides.audience ?? 'Design-forward founders',
        'vibe-text': overrides.vibe ?? 'Warm tungsten, 35mm texture',
        'production-notes': overrides.productionNotes ?? 'Studio + coastal dawn shoot',
        'deadline-date': overrides.deadlineDate ?? '2027-04-01',
        'deadline-reason': overrides.deadlineReason ?? 'Global product drop',
        'story-text': overrides.story ?? 'Our hero film story',
        'contact-name': overrides.contactName ?? 'Kabir Mehta',
        'contact-company': overrides.contactCompany ?? 'Atelier Noir',
        'contact-email': overrides.contactEmail ?? 'kabir@ateliernoir.co',
        'contact-phone': overrides.contactPhone ?? '+91 9876543210',
        'contact-ig': overrides.contactIg ?? '@ateliernoir',
        'contact-project': overrides.contactProject ?? 'Monsoon Drop 2027',
    };
    for (const [id, val] of Object.entries(inputDefaults)) {
        byId[id] = createFakeElement({ id, tagName: 'INPUT', value: val });
    }

    const wizardNav = createFakeElement({ id: 'wizard-nav', tagName: 'DIV' });
    const progressText = createFakeElement({ id: 'progress-text', tagName: 'DIV' });
    const prevBtn = createFakeElement({ id: 'prev-btn', tagName: 'BUTTON', textContent: 'Back' });
    const nextBtn = createFakeElement({ id: 'next-btn', tagName: 'BUTTON', textContent: 'Continue' });
    const contactErrEl = createFakeElement({ id: 'contact-step-error', tagName: 'DIV' });
    const reviewContentEl = createFakeElement({ id: 'review-content', tagName: 'DIV' });
    const panelEl = createFakeElement({ id: 'brainstorm-otp-panel', tagName: 'DIV' });
    const statusEl = createFakeElement({ id: 'brainstorm-status', tagName: 'DIV' });
    const otpParts = mountOtpDomChildren(panelEl);

    const refBlocks = (overrides.references ?? [{ url: 'https://vimeo.com/12345', notes: 'Pacing' }]).map((r) => {
        const blk = createFakeElement({ tagName: 'DIV' });
        blk.childrenBySelector = {
            '.ref-url': createFakeElement({ value: r.url }),
            '.ref-notes': createFakeElement({ value: r.notes }),
        };
        return blk;
    });

    Object.assign(byId, {
        'wizard-nav': wizardNav,
        'progress-text': progressText,
        'prev-btn': prevBtn,
        'next-btn': nextBtn,
        'contact-step-error': contactErrEl,
        'review-content': reviewContentEl,
        'brainstorm-otp-panel': panelEl,
        'brainstorm-status': statusEl,
    });

    const storage = new Map();
    const localStorageMock = {
        setItem: (k, v) => storage.set(k, String(v)),
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        removeItem: (k) => storage.delete(k),
    };

    const pdfCalls = { pages: 1, savedFilename: '', drawnText: [], maxYUsed: 0 };
    const jsPdfMock = {
        jsPDF: function MockJsPdf() {
            return {
                setFillColor() {},
                rect() {},
                setDrawColor() {},
                line() {},
                setTextColor() {},
                setFontSize() {},
                text(txt, x, y) {
                    pdfCalls.drawnText.push(String(txt));
                    if (y > pdfCalls.maxYUsed) pdfCalls.maxYUsed = y;
                    assert.ok(y <= 280, `PDF text must not overflow bottom margin (y=${y})`);
                },
                splitTextToSize: (txt) => {
                    const str = String(txt);
                    const lines = [];
                    for (const para of str.split('\n')) {
                        if (para.length <= 80) {
                            lines.push(para);
                        } else {
                            for (let i = 0; i < para.length; i += 80) {
                                lines.push(para.slice(i, i + 80));
                            }
                        }
                    }
                    return lines;
                },
                addPage() {
                    pdfCalls.pages += 1;
                },
                save(filename) {
                    pdfCalls.savedFilename = filename;
                },
            };
        },
    };

    const fetchCalls = [];
    const responses = [];
    const sandbox = {
        window: null,
        document: {
            getElementById: (id) => byId[id] || null,
            querySelectorAll: (sel) => {
                if (sel === '.step-container') return stepEls;
                if (sel === '.reference-block') return refBlocks;
                return [];
            },
            addEventListener: () => {},
        },
        localStorage: localStorageMock,
        fetch: async (url, opts) => {
            fetchCalls.push({ url, body: JSON.parse(opts.body) });
            return responses.shift();
        },
        setInterval: () => 1,
        clearInterval: () => {},
        console,
    };
    sandbox.window = sandbox;
    sandbox.window.jspdf = jsPdfMock;
    sandbox.window.addEventListener = () => {};

    vm.createContext(sandbox);
    vm.runInContext(otpJs, sandbox);
    vm.runInContext(brainstormScript, sandbox);

    return { sandbox, byId, prevBtn, nextBtn, panelEl, statusEl, otpParts, localStorageMock, pdfCalls, fetchCalls, responses };
}

test('brainstorm.html generateBriefPdf: parity across all 20 brief fields + 6 contact fields, empty handling, and page overflow', () => {
    // 1. Complete 20-field + 6-contact-field brief with long multi-paragraph story triggering page breaks
    const longStory = Array.from({ length: 40 }, (_, i) => `Story line ${i + 1}: Cinematic frame transition detail.`).join('\n');
    const h = createBrainstormHarness({ story: longStory });
    h.sandbox.setInitialPath('unsure');
    vm.runInContext(`
        projectData.service = 'Brand Film';
        projectData.objective = ['Launch something', 'Build a brand'];
        projectData.projectJob = ['Tell a story'];
        projectData.feel = ['Cinematic', 'Luxury'];
        projectData.audienceFeel = ['Inspired'];
        projectData.deliverables = ['Main Film', 'Social Cutdowns'];
        projectData.volume = 'Full campaign';
        projectData.location = 'Mumbai Studio';
        projectData.talent = ['Models/Actors'];
        projectData.special = ['Drone', 'VFX'];
        projectData.timeline = '1-3 Months';
        projectData.contact = {
            name: 'Kabir Mehta',
            company: 'Atelier Noir',
            email: 'Kabir@AtelierNoir.co',
            phone: '+91 9876543210',
            ig: '@ateliernoir',
            project: 'Monsoon Drop 2027',
        };
        projectData.unsureText = 'Exploring flagship film direction';
        projectData.audience = 'Design-forward founders';
        projectData.vibe = 'Warm tungsten, 35mm texture';
        projectData.references = [{ url: 'https://vimeo.com/12345', notes: 'Pacing' }];
        projectData.productionNotes = 'Studio + coastal dawn shoot';
        projectData.deadlineDate = '2027-04-01';
        projectData.deadlineReason = 'Global product drop';
        projectData.story = ${JSON.stringify(longStory)};
    `, h.sandbox);

    const payload = vm.runInContext('getBrainstormSubmissionPayload()', h.sandbox);
    assert.equal(h.sandbox.generateBriefPdf(payload), true);

    const fullText = h.pdfCalls.drawnText.join('\n');
    const expectedValues = [
        'Monsoon Drop 2027',
        'Kabir Mehta',
        'kabir@ateliernoir.co',
        'Atelier Noir',
        '+91 9876543210',
        '@ateliernoir',
        'unsure',
        'Brand Film',
        'Launch something, Build a brand',
        'Exploring flagship film direction',
        'Tell a story',
        'Design-forward founders',
        'Cinematic, Luxury',
        'Inspired',
        'Warm tungsten, 35mm texture',
        'https://vimeo.com/12345',
        'Main Film, Social Cutdowns',
        'Full campaign',
        'Mumbai Studio',
        'Models/Actors',
        'Studio + coastal dawn shoot',
        'Drone, VFX',
        '1-3 Months',
        '2027-04-01',
        'Global product drop',
        'Story line 1:',
        'Story line 40:',
    ];
    for (const val of expectedValues) {
        assert.ok(fullText.includes(val), `PDF missing brief value: ${val}`);
    }
    assert.ok(h.pdfCalls.pages >= 2, `Long brief should cleanly paginate across >=2 pages (pages=${h.pdfCalls.pages})`);

    // 2. Empty/optional fields handled cleanly without "undefined" or empty labels
    const minHarness = createBrainstormHarness({
        unsureText: '',
        audience: '',
        vibe: '',
        productionNotes: '',
        deadlineDate: '',
        deadlineReason: '',
        story: '',
        contactCompany: '',
        contactPhone: '',
        contactIg: '',
        references: [],
    });
    vm.runInContext(`
        projectData.path = 'know';
        projectData.contact = {
            name: 'Aria',
            company: '',
            email: 'aria@brand.co',
            phone: '',
            ig: '',
            project: 'Minimal Brief',
        };
    `, minHarness.sandbox);
    assert.equal(minHarness.sandbox.generateBriefPdf(), true);
    const minText = minHarness.pdfCalls.drawnText.join('\n');
    assert.equal(minText.includes('undefined'), false);
    assert.equal(minText.includes('COMPANY / BRAND'), false);
    assert.equal(minText.includes('FIXED DEADLINE'), false);
    assert.match(minText, /Minimal Brief/);
    assert.match(minText, /aria@brand\.co/);
});

test('contact.html EMAIL_DELIVERY_FAILED with submissionSaved=true locks resubmission, keeps inputs & displays submission ID warning', async () => {
    const contactHtml = fs.readFileSync(new URL('../contact.html', import.meta.url), 'utf8');
    const otpJs = fs.readFileSync(new URL('../assets/js/supabase-otp.js', import.meta.url), 'utf8');
    const contactScript = extractLastInlineScript(contactHtml);

    const formEl = createFakeElement({ id: 'project-form', tagName: 'FORM' });
    const nameInput = createFakeElement({ id: 'form-name', tagName: 'INPUT', value: 'Neha' });
    const emailInput = createFakeElement({ id: 'form-email', tagName: 'INPUT', value: 'neha@studio.co' });
    const msgInput = createFakeElement({ id: 'form-message', tagName: 'TEXTAREA', value: 'Saved inquiry details' });
    const statusEl = createFakeElement({ id: 'form-status', tagName: 'DIV' });
    const panelEl = createFakeElement({ id: 'otp-verification-panel', tagName: 'DIV' });
    const submitBtn = createFakeElement({ tagName: 'BUTTON', textContent: 'Send Inquiry' });
    const otpParts = mountOtpDomChildren(panelEl);
    formEl.childrenBySelector = { '.submit-btn': submitBtn };

    const byId = {
        'project-form': formEl,
        'form-name': nameInput,
        'form-email': emailInput,
        'form-message': msgInput,
        'form-status': statusEl,
        'otp-verification-panel': panelEl,
    };

    const fetchCalls = [];
    const queue = [
        {
            ok: true,
            status: 200,
            json: async () => ({
                ok: true,
                challengeId: '44444444-4444-4444-8444-444444444444',
                cooldownSeconds: 60,
                expirySeconds: 600,
            }),
        },
        {
            ok: false,
            status: 400,
            json: async () => ({ ok: false, code: 'INVALID_CODE', error: 'Incorrect verification code. 4 attempt(s) remaining.' }),
        },
        {
            ok: false,
            status: 502,
            json: async () => ({
                ok: false,
                code: 'EMAIL_DELIVERY_FAILED',
                error: 'Transient SMTP failure',
                submissionSaved: true,
                submissionId: 'sub-saved-789',
            }),
        },
    ];

    const sandbox = {
        window: null,
        document: {
            getElementById: (id) => byId[id] || null,
            querySelectorAll: () => [],
            querySelector: () => null,
        },
        fetch: async (url, opts) => {
            fetchCalls.push({ url, body: JSON.parse(opts.body) });
            return queue.shift();
        },
        setInterval: () => 1,
        clearInterval: () => {},
        console,
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(otpJs, sandbox);
    vm.runInContext(contactScript, sandbox);

    // Request OTP
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(panelEl.style.display, 'block');

    // Ordinary wrong OTP still preserves inputs & allows valid retry
    otpParts.inputEl.value = '000000';
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(nameInput.value, 'Neha');
    assert.equal(submitBtn.disabled, false);

    // Retry with correct OTP -> backend returns 502 EMAIL_DELIVERY_FAILED with submissionSaved=true
    otpParts.inputEl.value = '123456';
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();

    assert.equal(panelEl.style.display, 'none');
    assert.equal(submitBtn.disabled, true);
    assert.equal(submitBtn.textContent, 'Submission Saved — Email Pending');
    assert.equal(nameInput.readOnly, true);
    assert.equal(emailInput.readOnly, true);
    assert.equal(msgInput.readOnly, true);
    assert.equal(msgInput.value, 'Saved inquiry details');
    assert.match(statusEl.textContent, /sub-saved-789/);
    assert.match(statusEl.textContent, /create@redswitchstudios\.com/);
    assert.equal(/delivered/i.test(statusEl.textContent) && !/could not be delivered/i.test(statusEl.textContent), false);

    // Subsequent submit / email input edit must NOT reset or create duplicate submission
    const countAfterSaved = fetchCalls.length;
    await emailInput.dispatchEvent({ type: 'input' });
    await formEl.dispatchEvent({ type: 'submit', preventDefault() {} });
    await flushPromises();
    assert.equal(fetchCalls.length, countAfterSaved);
});

test('brainstorm.html EMAIL_DELIVERY_FAILED with submissionSaved=true generates PDF, clears draft, locks navigation & displays warning', async () => {
    const h = createBrainstormHarness();
    h.sandbox.setInitialPath('know');
    while (vm.runInContext('currentStepIdx', h.sandbox) < 10) {
        h.sandbox.nextStep();
    }

    h.responses.push(
        {
            ok: true,
            status: 200,
            json: async () => ({
                ok: true,
                challengeId: '55555555-5555-4555-8555-555555555555',
                cooldownSeconds: 60,
                expirySeconds: 600,
            }),
        },
        {
            ok: false,
            status: 502,
            json: async () => ({
                ok: false,
                code: 'EMAIL_DELIVERY_FAILED',
                error: 'Resend API timeout',
                submissionSaved: true,
                submissionId: 'brief-saved-456',
            }),
        },
    );

    await h.sandbox.submitProject();
    h.otpParts.inputEl.value = '112233';
    await h.sandbox.submitProject();

    assert.equal(h.panelEl.style.display, 'none');
    assert.equal(h.pdfCalls.savedFilename, 'RED_SWITCH_Brief_Monsoon Drop 2027.pdf');
    assert.equal(h.localStorageMock.getItem('redswitch_brainstorm'), null);
    assert.equal(h.nextBtn.disabled, true);
    assert.equal(h.nextBtn.textContent, 'SAVED — EMAIL PENDING');
    assert.equal(h.prevBtn.disabled, true);
    assert.match(h.statusEl.textContent, /brief-saved-456/);
    assert.match(h.statusEl.textContent, /create@redswitchstudios\.com/);
    assert.match(h.statusEl.textContent, /could not be delivered/i);

    const callsCount = h.fetchCalls.length;
    await h.sandbox.submitProject();
    h.sandbox.prevStep();
    await vm.runInContext('brainstormOtp.handleResend()', h.sandbox);
    assert.equal(h.fetchCalls.length, callsCount);
});
