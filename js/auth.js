/* ============================================================
   LE LOUVRE — Account gate
   Talks to the Vercel Functions in /api. Sessions are HttpOnly
   cookies; passwords are scrypt-hashed on the server.
   ============================================================ */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  async function api(path, options) {
    let res;
    try {
      res = await fetch(path, Object.assign({
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }
      }, options || {}));
    } catch (err) {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    }
    let data = {};
    try { data = await res.json(); } catch (err) { data = {}; }
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  /* ---------- validation helpers ---------- */
  function setError(name, message) {
    const el = document.querySelector('[data-error="' + name + '"]');
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('show', !!message);
    const input = $(name);
    if (input && input.closest('.field')) input.closest('.field').classList.toggle('invalid', !!message);
  }
  function clearErrors() {
    document.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; el.classList.remove('show'); });
    document.querySelectorAll('.field.invalid').forEach((el) => el.classList.remove('invalid'));
  }
  function scorePassword(v) {
    let score = 0;
    if (v.length >= 8) score++;
    if (v.length >= 12) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) score++;
    return Math.max(0, Math.min(4, score));
  }
  function busy(form, state) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    if (state) {
      if (!btn.dataset.label) btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = 'Please wait…';
    } else {
      btn.disabled = false;
      if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    }
  }

  /* ---------- tabs ---------- */
  function switchTab(which) {
    const signup = which === 'signup';
    $('tab-signup').classList.toggle('active', signup);
    $('tab-signin').classList.toggle('active', !signup);
    $('tab-signup').setAttribute('aria-selected', String(signup));
    $('tab-signin').setAttribute('aria-selected', String(!signup));
    $('signup-form').classList.toggle('hidden', !signup);
    $('signin-form').classList.toggle('hidden', signup);
    $('auth-kicker').textContent = signup ? 'YOUR PRIVATE VISIT' : 'WELCOME BACK';
    $('auth-title').textContent = signup ? 'Welcome to the Louvre' : 'Good to see you again';
    $('auth-subtitle').textContent = signup
      ? 'Create your free account to unlock the galleries.'
      : 'Sign in to continue your visit where you left off.';
    clearErrors();
  }

  /* ---------- submit handlers ---------- */
  async function handleSignup(e) {
    e.preventDefault();
    clearErrors();
    const form = $('signup-form');
    const name = $('su-name').value.trim();
    const email = $('su-email').value.trim().toLowerCase();
    const password = $('su-password').value;
    const confirm = $('su-confirm').value;
    const ageConfirmed = $('su-age').checked;
    const country = ($('su-country') || {}).value || '';
    const consents = {
      terms: $('su-terms').checked,
      privacy: $('su-c-privacy').checked,
      processing: $('su-c-processing').checked,
      marketing: $('su-c-marketing').checked,
      sharing: $('su-c-sharing').checked
    };
    let ok = true;

    if (name.length < 2 || !/^[\p{L}\s'’.-]+$/u.test(name)) { setError('su-name', 'Please enter your full name.'); ok = false; }
    if (!EMAIL_RE.test(email)) { setError('su-email', 'Enter a valid email address.'); ok = false; }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('su-password', 'Use 8+ characters, including a letter and a number.'); ok = false;
    }
    if (confirm !== password) { setError('su-confirm', 'Passwords do not match.'); ok = false; }
    if (!ageConfirmed || !consents.terms || !consents.privacy || !consents.processing) {
      setError('su-consents', 'Confirm your age and accept the required terms and consents.'); ok = false;
    }
    if (!ok) return;

    busy(form, true);
    try {
      const data = await api('/api/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: name, email: email, password: password, country: country,
          ageConfirmed: ageConfirmed, consents: consents,
          version: (window.LOUVRE_CONSENT_VERSIONS || {}).terms
        })
      });
      if (window.LouvreUI) window.LouvreUI.toast('Welcome, <b>' + escapeHtml(data.user.name.split(' ')[0]) + '</b>! Your starter gallery is ready.');
      if (window.LouvreApp) window.LouvreApp.onAuthenticated(data.user);
    } catch (err) {
      setError('su-email', err.message);
    } finally {
      busy(form, false);
    }
  }

  async function handleSignin(e) {
    e.preventDefault();
    clearErrors();
    const form = $('signin-form');
    const email = $('si-email').value.trim().toLowerCase();
    const password = $('si-password').value;
    let ok = true;
    if (!EMAIL_RE.test(email)) { setError('si-email', 'Enter a valid email address.'); ok = false; }
    if (!password) { setError('si-password', 'Enter your password.'); ok = false; }
    if (!ok) return;

    busy(form, true);
    try {
      const data = await api('/api/signin', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
      if (window.LouvreUI) window.LouvreUI.toast('Welcome back, <b>' + escapeHtml(data.user.name.split(' ')[0]) + '</b>.');
      if (window.LouvreApp) window.LouvreApp.onAuthenticated(data.user);
    } catch (err) {
      setError('si-password', err.message);
    } finally {
      busy(form, false);
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- init ---------- */
  function init() {
    $('tab-signup').addEventListener('click', () => switchTab('signup'));
    $('tab-signin').addEventListener('click', () => switchTab('signin'));
    $('signup-form').addEventListener('submit', handleSignup);
    $('signin-form').addEventListener('submit', handleSignin);

    document.querySelectorAll('.pw-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.dataset.toggle);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? '◉' : '◎';
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });

    $('su-password').addEventListener('input', (e) => {
      const score = scorePassword(e.target.value);
      const bars = document.querySelectorAll('#signup-form .strength-bar i');
      const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
      bars.forEach((bar, i) => {
        bar.className = i < score ? 'on' + (score <= 1 ? ' weak' : score === 2 ? ' mid' : '') : '';
      });
      $('strength-label').textContent = e.target.value ? labels[score] : 'Password strength';
    });

    document.querySelectorAll('[data-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const terms = btn.dataset.modal === 'terms';
        if (window.LouvreUI) {
          window.LouvreUI.showModal(
            terms ? 'Terms of visit' : 'Privacy policy',
            terms
              ? '<p>This is a free, demonstration virtual walkthrough of the Musée du Louvre. The museum, its galleries and its artworks are represented in a stylised, interpretive way — this experience is not affiliated with the Musée du Louvre.</p><p>Navigate respectfully, enjoy the art, and come back any time. Accounts may be closed on request.</p>'
              : '<p>We store your name, email address, country (or a two-letter code inferred from your connection), a salted one-way password hash, and the masterpieces you have discovered. Passwords are hashed on the server and never stored in plain text.</p><p>Your session is kept in a secure, HttpOnly cookie. We use no advertising or third-party analytics. Google Fonts may be requested from Google’s servers to render the typography.</p>'
          );
        }
      });
    });
  }

  async function currentUser() {
    try { const data = await api('/api/me'); return data.user || null; }
    catch (err) { return null; }
  }
  async function signOut() {
    try { await api('/api/signout', { method: 'POST' }); } catch (err) { /* still leave the app */ }
  }
  async function updateCountry(country) {
    const data = await api('/api/me', { method: 'POST', body: JSON.stringify({ country: country }) });
    return data.user || null;
  }

  window.LouvreAuth = { init: init, currentUser: currentUser, signOut: signOut, updateCountry: updateCountry };
})();
