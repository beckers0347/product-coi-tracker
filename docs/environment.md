# Environment and launch steps

The waitlist collects nothing until all six values below are set. With any one missing, the
page says "not open yet" and the API answers 503.

| Variable | Where it comes from | Secret? |
|---|---|---|
| `OPERATOR_NAME` | Your name or business name, shown in the privacy notice | No |
| `CONTACT_EMAIL` | The address people write to for removal. Use a dedicated one, not a personal inbox | No |
| `TURNSTILE_SITE_KEY` | Cloudflare dashboard, Turnstile, add a widget for your domain | No |
| `TURNSTILE_SECRET_KEY` | Same widget | **Yes** |
| `SUPABASE_URL` | Supabase project settings, API, Project URL (https) | No |
| `SUPABASE_ANON_KEY` | Supabase, Project Settings, API Keys: the **publishable** key (`sb_publishable_...`). Older projects: the legacy `anon` key | Kept server-side |

None of these use the `NEXT_PUBLIC_` prefix, so none are built into browser code. The anon key
can only run `join_waitlist`; even so it is never sent to the browser. **The service-role key
is not used anywhere and must not be added.**

Set them in Vercel (Project, Settings, Environment Variables). Never commit a `.env` file:
`.gitignore` blocks them and the ops cron aborts if it finds one.

## Local development

Cloudflare publishes always-pass test keys: site key `1x00000000000000000000AA`, secret
`1x0000000000000000000000000000000AA`. With those and a Supabase project, `npm run dev`
runs the whole flow. With no settings the page renders in its closed state.

## Launch checklist (owner)

1. Create a Supabase project. In the SQL editor, run `supabase/migrations/20261129000000_waitlist.sql`.
2. Prove the lock-down by hand, once, with the anon key (replace the two values):
   ```
   curl -s "$SUPABASE_URL/rest/v1/waitlist_signups?select=*" -H "apikey: $ANON" -H "authorization: Bearer $ANON"
   ```
   Expect an error or `[]`, never rows. Then call `rpc/delete_waitlist_signup` and
   `rpc/purge_expired_waitlist` the same way with `-X POST -d '{}'`: both must be refused.
3. Schedule the 90-day deletion (see `docs/runbooks/waitlist-deletion.md`).
4. Create the Turnstile widget for the final domain.
5. Create the Vercel project from this repo and set the six variables. Set the Production
   Branch to `release`.
6. Deploy a preview, sign up once with your own address, confirm the row appears in the
   Supabase table editor, then remove it with the runbook.

## Not covered by the automated tests

The tests check the migration text and the API logic with fakes. Nothing has run against a
real Supabase database yet: step 2 above is that check.
