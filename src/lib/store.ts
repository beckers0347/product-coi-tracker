import type { SiteConfig } from './site';

// Supabase issues two kinds of public key: the newer publishable key (sb_publishable_...)
// and the legacy anon key (a JWT starting with eyJ). Both go in the apikey header. Only the
// legacy JWT may also go in Authorization; a publishable key there is not a valid JWT.
export function supabaseHeaders(key: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: key, 'content-type': 'application/json' };
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`;
  return headers;
}

// Calls the join_waitlist database function. The key used here can run that one function
// and nothing else: it cannot read, change or delete any row (see supabase/migrations).
// It is read on the server only and never sent to the browser.
export async function joinWaitlist(config: SiteConfig, email: string, researchOk: boolean): Promise<void> {
  const res = await fetch(`${config.supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/join_waitlist`, {
    method: 'POST',
    headers: supabaseHeaders(config.supabaseAnonKey),
    body: JSON.stringify({ p_email: email, p_consent: true, p_research_ok: researchOk }),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`join_waitlist returned HTTP ${res.status}`);
}
