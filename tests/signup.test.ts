import { describe, expect, it, vi } from 'vitest';
import { RateLimiter } from '../src/lib/rate-limit';
import { handleSignup, type Deps } from '../src/lib/signup';
import { publicConfig, readConfig } from '../src/lib/site';
import { parseSignup } from '../src/lib/validate';

const ENV = {
  OPERATOR_NAME: 'Test Operator',
  CONTACT_EMAIL: 'privacy@example.com',
  TURNSTILE_SITE_KEY: 'site-key',
  TURNSTILE_SECRET_KEY: 'turnstile-secret',
  SUPABASE_URL: 'https://db.example.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
};

const good = { email: ' Pat@Example.com ', consent: true, researchOk: true, website: '', turnstileToken: 'tok' };

function deps(over: Partial<Deps> = {}): Deps & { store: ReturnType<typeof vi.fn>; verify: ReturnType<typeof vi.fn> } {
  return {
    verify: vi.fn(async () => true),
    store: vi.fn(async () => {}),
    perIp: new RateLimiter(5, 60_000),
    global: new RateLimiter(1000, 60_000),
    ...over,
  } as never;
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://site.test/api/waitlist', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.9', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('configuration', () => {
  it('stays closed until every required value is set', () => {
    const r = readConfig({ ...ENV, CONTACT_EMAIL: ' ' });
    expect(r.open).toBe(false);
    expect(r.open === false && r.missing).toEqual(['CONTACT_EMAIL']);
    expect(readConfig({}).open).toBe(false);
    expect(readConfig(ENV).open).toBe(true);
  });

  it('refuses a database URL that is not https', () => {
    expect(readConfig({ ...ENV, SUPABASE_URL: 'http://db.example.com' }).open).toBe(false);
  });

  it('never exposes the bot-check secret or the database key to the browser', () => {
    const shown = JSON.stringify(publicConfig(ENV));
    expect(shown).not.toContain('turnstile-secret');
    expect(shown).not.toContain('anon-key');
    expect(shown).not.toContain('supabase.co');
  });
});

describe('parseSignup', () => {
  it('normalises the email and keeps the optional research flag', () => {
    const r = parseSignup(good);
    expect(r).toEqual({ ok: true, value: { email: 'pat@example.com', researchOk: true, turnstileToken: 'tok', honeypot: false } });
  });

  it('requires consent to be exactly true', () => {
    for (const consent of [false, 'true', 'on', 1, undefined]) {
      expect(parseSignup({ ...good, consent }).ok).toBe(false);
    }
  });

  it('rejects bad or oversized emails and missing bot-check tokens', () => {
    for (const email of ['', 'no-at-sign', 'a@b', 'a b@example.com', `${'a'.repeat(250)}@example.com`, 42]) {
      expect(parseSignup({ ...good, email }).ok).toBe(false);
    }
    expect(parseSignup({ ...good, turnstileToken: '' }).ok).toBe(false);
    expect(parseSignup({ ...good, turnstileToken: 'x'.repeat(2049) }).ok).toBe(false);
    expect(parseSignup(null).ok).toBe(false);
    expect(parseSignup([good]).ok).toBe(false);
  });

  it('treats research consent as off unless it is exactly true', () => {
    const r = parseSignup({ ...good, researchOk: 'yes' });
    expect(r.ok && r.value.researchOk).toBe(false);
  });
});

describe('RateLimiter', () => {
  it('allows the limit per window, then refuses until the window passes', () => {
    let t = 0;
    const rl = new RateLimiter(2, 1000, () => t);
    expect([rl.allow('a'), rl.allow('a'), rl.allow('a')]).toEqual([true, true, false]);
    expect(rl.allow('b')).toBe(true);
    t = 1000;
    expect(rl.allow('a')).toBe(true);
  });
});

describe('handleSignup', () => {
  it('stores a valid signup once the bot check passes', async () => {
    const d = deps();
    const res = await handleSignup(post(good), ENV, d);
    expect(res.status).toBe(200);
    expect(d.verify).toHaveBeenCalledWith('turnstile-secret', 'tok', '203.0.113.9');
    expect(d.store).toHaveBeenCalledTimes(1);
    expect(d.store.mock.calls[0].slice(1)).toEqual(['pat@example.com', true]);
  });

  it('refuses everything while closed, before looking at the body', async () => {
    const d = deps();
    const res = await handleSignup(post(good), { ...ENV, TURNSTILE_SECRET_KEY: '' }, d);
    expect(res.status).toBe(503);
    expect(d.verify).not.toHaveBeenCalled();
    expect(d.store).not.toHaveBeenCalled();
  });

  it('stores nothing without consent', async () => {
    const d = deps();
    const res = await handleSignup(post({ ...good, consent: false }), ENV, d);
    expect(res.status).toBe(400);
    expect(d.store).not.toHaveBeenCalled();
  });

  it('stores nothing when the bot check fails', async () => {
    const d = deps({ verify: vi.fn(async () => false) });
    const res = await handleSignup(post(good), ENV, d);
    expect(res.status).toBe(400);
    expect(d.store).not.toHaveBeenCalled();
  });

  it('answers a filled honeypot like a success but stores nothing and skips the bot check', async () => {
    const d = deps();
    const ok = await handleSignup(post(good), ENV, deps());
    const res = await handleSignup(post({ ...good, website: 'http://spam.example' }), ENV, d);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(await ok.json());
    expect(d.store).not.toHaveBeenCalled();
    expect(d.verify).not.toHaveBeenCalled();
  });

  it('rejects oversized, non-JSON and malformed bodies', async () => {
    const d = deps();
    expect((await handleSignup(post({ ...good, pad: 'x'.repeat(5000) }), ENV, d)).status).toBe(413);
    expect((await handleSignup(post('not json'), ENV, d)).status).toBe(400);
    expect((await handleSignup(post(good, { 'content-type': 'text/plain' }), ENV, d)).status).toBe(415);
    expect(d.store).not.toHaveBeenCalled();
  });

  it('limits attempts per IP', async () => {
    const d = deps({ perIp: new RateLimiter(2, 60_000) });
    const statuses = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await handleSignup(post(good), ENV, d)).status);
    expect(statuses).toEqual([200, 200, 429]);
    expect((await handleSignup(post(good, { 'x-real-ip': '198.51.100.1' }), ENV, d)).status).toBe(200);
  });

  it('reports a storage failure without claiming success', async () => {
    const d = deps({ store: vi.fn(async () => { throw new Error('down'); }) });
    const res = await handleSignup(post(good), ENV, d);
    expect(res.status).toBe(502);
    expect((await res.json()).ok).toBe(false);
  });
});
