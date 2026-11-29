'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useState } from 'react';

type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; message: string } | { kind: 'error'; message: string };

export default function WaitlistForm({ open, turnstileSiteKey }: { open: boolean; turnstileSiteKey: string }) {
  const [state, setState] = useState<State>({ kind: 'idle' });

  if (!open) {
    return <p className="mt-3 text-stone-600">The list is not open yet. Please check back soon.</p>;
  }
  if (state.kind === 'done') {
    return <p role="status" className="mt-3 text-green-800">{state.message}</p>;
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState({ kind: 'sending' });
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: String(form.get('email') || ''),
          consent: form.get('consent') === 'on',
          researchOk: form.get('researchOk') === 'on',
          website: String(form.get('website') || ''),
          turnstileToken: String(form.get('cf-turnstile-response') || ''),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) setState({ kind: 'done', message: data.message || 'Thanks. You are on the list.' });
      else setState({ kind: 'error', message: data.error || 'Something went wrong. Nothing was saved.' });
    } catch {
      setState({ kind: 'error', message: 'Could not reach the server. Nothing was saved.' });
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 grid gap-4">
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <label className="grid gap-1">
        <span className="text-sm font-medium">Work email</span>
        <input name="email" type="email" required maxLength={254} autoComplete="email"
          className="rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-stone-400" />
      </label>

      {/* Hidden from people; bots tend to fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <label className="flex gap-3 items-start text-sm">
        <input name="consent" type="checkbox" required className="mt-1" />
        <span>
          I agree that my email address is stored so I can be told when early access opens, as
          described in the <Link href="/privacy" className="underline underline-offset-2">privacy notice</Link>.
        </span>
      </label>

      <label className="flex gap-3 items-start text-sm">
        <input name="researchOk" type="checkbox" className="mt-1" />
        <span>Optional: you may also email me a few questions about how I track certificates today.</span>
      </label>

      <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />

      {state.kind === 'error' && <p role="alert" className="text-sm text-red-700">{state.message}</p>}

      <button type="submit" disabled={state.kind === 'sending'}
        className="justify-self-start rounded-md bg-stone-900 px-5 py-2 text-white font-medium hover:bg-stone-700 disabled:opacity-50">
        {state.kind === 'sending' ? 'Joining…' : 'Join the list'}
      </button>
    </form>
  );
}
