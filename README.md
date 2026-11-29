# COI Tracker (working name)

Waitlist for a certificate-of-insurance tracker aimed at small contractors and property
managers. Status: Gate 1, validating demand. The application itself is not built.

- Why this niche: `docs/trend-brief.md`.
- Settings and launch steps: `docs/environment.md`.
- Removal and 90-day deletion: `docs/runbooks/waitlist-deletion.md`.

## Commands

```
npm ci
npm run typecheck
npm test
npm run build      # also checks the browser bundle for secrets
npm run dev
```

## What the page promises, and what enforces it

| Promise | Enforced by |
|---|---|
| Nothing collected until the privacy notice is complete | `src/lib/site.ts`: six required settings, otherwise closed |
| Consent is explicit | Unticked checkbox; API and database both refuse without `consent: true` |
| No one can read the list through the site | RLS on, no policies, table access revoked; anon may only run `join_waitlist` (`tests/rls.test.ts`) |
| No secret reaches the browser | No `NEXT_PUBLIC_` settings; `scripts/check-bundle.mjs` after every build |
| Bots and floods are limited | Cloudflare Turnstile, honeypot field, per-IP and per-instance limits, 4 KB body cap |
| Signup status is not leaked | Same answer for new and existing addresses |
