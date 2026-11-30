import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinWaitlist, supabaseHeaders } from '../src/lib/store';

const config = {
  operatorName: 'o', contactEmail: 'c@example.com', turnstileSiteKey: 's', turnstileSecret: 't',
  supabaseUrl: 'https://ref.supabase.co/', supabaseAnonKey: 'sb_publishable_abc',
};

afterEach(() => vi.unstubAllGlobals());

describe('supabaseHeaders', () => {
  it('sends a publishable key only as apikey', () => {
    expect(supabaseHeaders('sb_publishable_abc')).toEqual({ apikey: 'sb_publishable_abc', 'content-type': 'application/json' });
  });

  it('also sends a legacy anon JWT as a bearer token', () => {
    expect(supabaseHeaders('eyJhbGciOi.x.y').authorization).toBe('Bearer eyJhbGciOi.x.y');
  });
});

describe('joinWaitlist', () => {
  it('posts to the join_waitlist function with consent set', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    await joinWaitlist(config, 'pat@example.com', false);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://ref.supabase.co/rest/v1/rpc/join_waitlist');
    expect(JSON.parse(String(init.body))).toEqual({ p_email: 'pat@example.com', p_consent: true, p_research_ok: false });
    expect(init.redirect).toBe('error');
  });

  it('throws when the database refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    await expect(joinWaitlist(config, 'pat@example.com', false)).rejects.toThrow('HTTP 401');
  });
});
