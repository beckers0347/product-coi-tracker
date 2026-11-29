import WaitlistForm from '../components/WaitlistForm';
import { publicConfig } from '../lib/site';

export const dynamic = 'force-dynamic';

const PLANNED = [
  ['Upload or forward a certificate', 'Drop in the PDF your subcontractor or vendor sends you.'],
  ['See every vendor in one list', 'Insurer, coverage amounts and expiry date, side by side. You confirm each date it reads before it counts.'],
  ['Hear about it 30 days early', 'An email before any certificate expires, with a renewal request ready for you to send.'],
] as const;

export default function Home() {
  const site = publicConfig();
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight leading-tight">
        Know before a subcontractor&apos;s insurance lapses.
      </h1>
      <p className="mt-5 text-lg text-stone-700 max-w-2xl">
        Certificates of insurance arrive as PDFs, expire on different dates and end up in a
        spreadsheet. We are building a simple tracker for small contractors and property managers
        that keeps them in one list and warns you before one runs out.
      </p>

      <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
        <strong>This product is in development.</strong> It does not exist yet and nothing is for
        sale. Join the list and we will email you when early access opens.
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-wide text-stone-500">What we plan to build</h2>
      <ol className="mt-4 grid gap-4 sm:grid-cols-3">
        {PLANNED.map(([title, text], i) => (
          <li key={title} className="rounded-lg border border-stone-200 bg-white p-4">
            <div className="text-sm text-stone-400">Step {i + 1}</div>
            <div className="mt-1 font-medium">{title}</div>
            <p className="mt-2 text-sm text-stone-600">{text}</p>
          </li>
        ))}
      </ol>

      <section id="join" className="mt-12 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Join the list for early access</h2>
        <WaitlistForm open={site.open} turnstileSiteKey={site.turnstileSiteKey} />
      </section>
    </div>
  );
}
