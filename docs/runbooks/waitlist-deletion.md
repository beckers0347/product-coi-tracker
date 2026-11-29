# Waitlist deletion runbook

The privacy notice promises two things: removal on request, acted on within 30 days, and
automatic deletion 90 days after signup. Both run in the Supabase SQL editor, which only the
owner can open. The anon key cannot call either function.

## Removal on request

1. Check the request came from the address being removed (it was sent from that address, or
   the person replied from it when asked).
2. Run:
   ```sql
   select public.delete_waitlist_signup('person@example.com');
   ```
   It returns `1` if a row was deleted and `0` if the address was not on the list.
3. Reply to confirm removal. Keep no copy of the address beyond that email thread.

A request to see what is held: run
`select email, consent_at, research_ok, created_at from public.waitlist_signups where email = lower('person@example.com');`
and send the result.

## Automatic 90-day deletion

Enable the `pg_cron` extension (Database, Extensions), then schedule it once:

```sql
select cron.schedule('purge-waitlist', '17 3 * * *', $$select public.purge_expired_waitlist(90)$$);
```

Check it is running: `select * from cron.job_run_details order by start_time desc limit 5;`

If the project stops before then, delete everything at once:

```sql
delete from public.waitlist_signups;
```

## Exporting for early-access emails

Export only what the email needs (`email`, and `research_ok` for interview requests) from
the table editor. Delete the export file once the email is sent. Only email people with
`research_ok = true` about interviews.
