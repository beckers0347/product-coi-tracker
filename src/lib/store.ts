import type { SiteConfig } from './site';

// Calls the join_waitlist database function. The anon key used here can run that one
// function and nothing else: it cannot read, change or delete any row (see
// supabase/migrations). It is read on the server only and never sent to the browser.
export async function joinWaitlist(config: SiteConfig, email: string, researchOk: boolean): Promise<void> {
  const res = await fetch(`${config.supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/join_waitlist`, {
    method: 'POST',
    headers: {
      apikey: config.supabaseAnonKey,
      authorization: `Bearer ${config.supabaseAnonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ p_email: email, p_consent: true, p_research_ok: researchOk }),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`join_waitlist returned HTTP ${res.status}`);
}
