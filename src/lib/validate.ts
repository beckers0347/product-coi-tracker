export const MAX_BODY_BYTES = 4096;
const EMAIL = /^[^\s@<>"']{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

export type Signup = { email: string; researchOk: boolean; turnstileToken: string; honeypot: boolean };

export function parseSignup(body: unknown): { ok: true; value: Signup } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Invalid request.' };
  const b = body as Record<string, unknown>;
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (b.consent !== true) return { ok: false, error: 'Tick the box to agree to the privacy notice.' };
  const token = typeof b.turnstileToken === 'string' ? b.turnstileToken : '';
  if (!token || token.length > 2048) return { ok: false, error: 'The bot check did not finish. Reload the page and try again.' };
  return {
    ok: true,
    value: {
      email,
      researchOk: b.researchOk === true,
      turnstileToken: token,
      honeypot: typeof b.website === 'string' && b.website.length > 0,
    },
  };
}
