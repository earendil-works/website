# Earendil Subscribe API

Cloudflare Worker that adds contacts to a Resend audience.

## Endpoint

`POST /api/subscribe` with `{"email": "..."}` → `{"ok": true}`

**Production:** https://earendil-subscribe-api.earendil-subscribe.workers.dev

## Local dev

```bash
npm install
npx wrangler dev
```

## Deploy

```bash
npm run deploy
```

## Secrets (set via `wrangler secret put`)

- `RESEND_API_KEY`
- `RESEND_SEGMENT_ID`

## Vendor documents (`/api/vendor/request`)

Backs [earendil.com/vendor](https://earendil.com/vendor): a customer's finance team enters an email address and gets
our signed W-9 by email. Every request is logged in D1, and a copy of each record goes to `VENDOR_NOTIFY`.
Bank details are never sent this way.

`POST /api/vendor/request` with `{"email", "company", "entity": "earendil-works", "document": "w9"}` → `{"ok": true}`
(errors: `invalid_email`, `unknown_document`, `rate_limited` (429), `document_unavailable` (503), `send_failed` (502)).

- Entities and documents: `ENTITIES` in `vendor.ts`. Add an entity (e.g. Earendil Works GmbH with a W-8BEN-E) there
  and on `vendor.md`.
- Documents: private R2 bucket `earendil-vendor-docs`. Replace a form by uploading the new signed PDF under the same key:
  `npx wrangler r2 object put earendil-vendor-docs/earendil-works/w9.pdf --file W-9.pdf --content-type application/pdf --remote`
- Log: D1 database `earendil-vendor`, table `vendor_requests`:
  `npx wrangler d1 execute earendil-vendor --remote --command "SELECT created_at, email, company, status FROM vendor_requests ORDER BY id DESC LIMIT 50"`
- Limits: 5 requests per IP per hour, 3 emails per address per day; a hidden honeypot field drops bots.
- Mail goes out through Resend from `VENDOR_FROM` (`vendor@earendil.com`, on a verified domain).

One-time setup:

```bash
npx wrangler r2 bucket create earendil-vendor-docs
npx wrangler d1 create earendil-vendor        # put the id into wrangler.toml
npx wrangler d1 migrations apply earendil-vendor --remote
```

New migrations are not applied by the deploy workflow yet; run the last command after adding one (or add it as a step
to `.github/workflows/deploy-api.yml`).
