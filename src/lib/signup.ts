import { RateLimiter } from './rate-limit';
import { readConfig, type SiteConfig } from './site';
import { joinWaitlist } from './store';
import { verifyTurnstile } from './turnstile';
import { MAX_BODY_BYTES, parseSignup } from './validate';

type Env = Record<string, string | undefined>;

export type Deps = {
  verify: (secret: string, token: string, ip: string | null) => Promise<boolean>;
  store: (config: SiteConfig, email: string, researchOk: boolean) => Promise<void>;
  perIp: RateLimiter;
  global: RateLimiter;
};

export const defaultDeps = (): Deps => ({
  verify: verifyTurnstile,
  store: joinWaitlist,
  perIp: new RateLimiter(5, 10 * 60 * 1000), // 5 attempts per IP per 10 minutes
  global: new RateLimiter(300, 60 * 60 * 1000), // 300 attempts per instance per hour
});

const json = (status: number, body: object) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

// Vercel sets these headers itself; a client cannot spoof them there.
function clientIp(req: Request): string | null {
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  const fwd = req.headers.get('x-forwarded-for');
  return fwd ? fwd.split(',')[0].trim() : null;
}

// The same answer whether the address is new or already on the list, so the form cannot
// be used to find out who has signed up.
const DONE = { ok: true, message: 'Thanks. You are on the list. Check the privacy notice for how to be removed.' };

export async function handleSignup(req: Request, env: Env, deps: Deps): Promise<Response> {
  const cfg = readConfig(env);
  if (!cfg.open) return json(503, { ok: false, error: 'The waitlist is not open yet.' });

  const ip = clientIp(req);
  if (!deps.global.allow('all') || !deps.perIp.allow(ip ?? 'unknown')) {
    return json(429, { ok: false, error: 'Too many attempts. Try again later.' });
  }

  if (!(req.headers.get('content-type') || '').startsWith('application/json')) {
    return json(415, { ok: false, error: 'Invalid request.' });
  }
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) return json(413, { ok: false, error: 'Request too large.' });
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { ok: false, error: 'Request too large.' });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: 'Invalid request.' });
  }
  const parsed = parseSignup(body);
  if (!parsed.ok) return json(400, { ok: false, error: parsed.error });

  // A filled hidden field means a bot. Answer as if it worked and store nothing.
  if (parsed.value.honeypot) return json(200, DONE);

  if (!(await deps.verify(cfg.config.turnstileSecret, parsed.value.turnstileToken, ip))) {
    return json(400, { ok: false, error: 'The bot check failed. Reload the page and try again.' });
  }

  try {
    await deps.store(cfg.config, parsed.value.email, parsed.value.researchOk);
  } catch {
    return json(502, { ok: false, error: 'Something went wrong on our side. Nothing was saved. Try again later.' });
  }
  return json(200, DONE);
}
