---
title: Vendor information
description: Company details and tax forms for setting up Earendil as a vendor
template: page
page_class: page--prose
aria_label: Vendor information for Earendil
i18n_key: page.vendor
aria_i18n_key: vendor
---

<!--
  Self-serve page for customers' finance teams who are setting Earendil up as a vendor.
  Entity facts below must match the signed documents stored for the API (api/vendor.ts).
  TODO before merge (Jakob): fill in the legal name, address and tax classification.
-->

<p data-i18n="content.vendor.intro">Setting up Earendil as a vendor? Everything your finance team usually asks for is on this page. You do not need to email us.</p>

<h2 data-i18n="content.vendor.entity.heading">Legal entity</h2>

<dl class="vendor-facts">
  <dt data-i18n="content.vendor.entity.name">Legal name</dt>
  <dd translate="no">Earendil Works [legal name to confirm]</dd>
  <dt data-i18n="content.vendor.entity.type">Entity type</dt>
  <dd translate="no">[to confirm]</dd>
  <dt data-i18n="content.vendor.entity.country">Country of organization</dt>
  <dd translate="no">United States</dd>
  <dt data-i18n="content.vendor.entity.address">Registered address</dt>
  <dd translate="no">[to confirm]</dd>
  <dt data-i18n="content.vendor.entity.contact">Contact for vendor questions</dt>
  <dd><a href="mailto:vendor@earendil.com" translate="no">vendor@earendil.com</a></dd>
</dl>

<h2 data-i18n="content.vendor.w9.heading">IRS Form W-9</h2>

<p data-i18n="content.vendor.w9.intro">Enter your work email address and we will email you our signed, current W-9 right away. We keep a record of each request.</p>

<form id="vendor-w9-form" class="vendor-form" novalidate>
  <input type="hidden" name="entity" value="earendil-works" />
  <p class="updates-form-area">
    <span class="updates-input-wrapper">
      <input type="email" name="email" id="vendor-email" class="updates-input" required autocomplete="email" placeholder="you@company.com" data-i18n-placeholder="content.vendor.form.emailPlaceholder" aria-label="Work email address" data-i18n-aria="content.vendor.form.emailLabel" />
    </span>
  </p>
  <p class="updates-form-area">
    <span class="updates-input-wrapper">
      <input type="text" name="company" id="vendor-company" class="updates-input" autocomplete="organization" maxlength="200" placeholder="Your company" data-i18n-placeholder="content.vendor.form.companyPlaceholder" aria-label="Your company" data-i18n-aria="content.vendor.form.companyLabel" />
    </span>
  </p>
  <!-- Honeypot: people never see or fill this field. -->
  <p class="visually-hidden" aria-hidden="true">
    <label>Website <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
  </p>
  <p><button type="submit" class="vendor-submit" data-i18n="content.vendor.form.submit">Email me the W-9</button></p>
  <p id="vendor-message" class="vendor-message" role="status" aria-live="polite"></p>
</form>

<h2 data-i18n="content.vendor.other.heading">Other documents</h2>

<p data-i18n="content.vendor.other.body">For a W-8BEN-E, a certificate of insurance, security questionnaires or anything else, write to vendor@earendil.com.</p>

<p data-i18n="content.vendor.bank">We never send bank details through this page. To set up or change payment details, write to vendor@earendil.com and we will confirm them with you directly. If you receive an unexpected request to change our bank details, please verify it with us before paying.</p>

<script>
  (function () {
    var API = 'https://earendil-subscribe-api.earendil-subscribe.workers.dev/api/vendor/request';
    var form = document.getElementById('vendor-w9-form');
    var messageEl = document.getElementById('vendor-message');
    var busy = false;

    function t(key, fallback) {
      var value = window.i18n && window.i18n.t ? window.i18n.t(key) : '';
      return value && value !== key ? value : fallback;
    }

    function show(key, fallback) {
      messageEl.textContent = t(key, fallback);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var email = (form.email.value || '').trim();
      if (!email || email.indexOf('@') < 1) {
        show('content.vendor.form.invalidEmail', 'Please enter a valid email address.');
        return;
      }
      busy = true;
      show('content.vendor.form.sending', 'Sending…');

      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          company: (form.company.value || '').trim(),
          entity: form.entity.value,
          document: 'w9',
          website: form.website.value
        })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            if (response.status === 429) throw new Error('rate_limited');
            if (!response.ok || !body.ok) throw new Error(body.error || 'request_failed');
          });
        })
        .then(function () {
          show('content.vendor.form.success', 'Sent. Check your inbox for an email from vendor@earendil.com.');
          form.email.disabled = true;
          form.company.disabled = true;
        })
        .catch(function (err) {
          if (err && err.message === 'rate_limited') {
            show('content.vendor.form.rateLimited', 'Too many requests. Please try again later or write to vendor@earendil.com.');
          } else {
            show('content.vendor.form.error', 'Something went wrong. Please write to vendor@earendil.com.');
          }
        })
        .finally(function () {
          busy = false;
        });
    });
  })();
</script>
