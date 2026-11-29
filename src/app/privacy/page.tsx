import type { Metadata } from 'next';
import { PRODUCT_NAME, RETENTION_DAYS, publicConfig } from '../../lib/site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: `Privacy notice: ${PRODUCT_NAME}` };

export default function Privacy() {
  const site = publicConfig();
  const operator = site.operatorName || '[operator name not set]';
  const contact = site.contactEmail || '[contact address not set]';
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 space-y-6 leading-relaxed [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-8 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-3xl font-bold tracking-tight">Privacy notice</h1>
      <p>This notice covers the {PRODUCT_NAME} early-access waitlist, run by {operator}. The product is in development and nothing is for sale.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Your email address.</li>
        <li>The time you agreed to this notice.</li>
        <li>Whether you ticked the optional box allowing us to email you a few questions.</li>
      </ul>
      <p>We do not use tracking or advertising cookies. We do not store your IP address with your signup.</p>

      <h2>Why</h2>
      <ul>
        <li>To email you when early access opens.</li>
        <li>Only if you ticked the optional box: to email you a few questions about how you track certificates of insurance today.</li>
      </ul>
      <p>The legal basis is your consent. We will not sell your address, share it for marketing, or add you to any other list.</p>

      <h2>How long we keep it</h2>
      <p>Your signup is deleted {RETENTION_DAYS} days after you join, or sooner if the project stops. If you later create an account, that is covered by a separate notice.</p>

      <h2>Who else handles it</h2>
      <ul>
        <li>Supabase stores the list.</li>
        <li>Vercel hosts this website.</li>
        <li>Cloudflare Turnstile checks that the form is filled in by a person. It processes technical data about your browser for that check.</li>
      </ul>

      <h2>Your rights and how to be removed</h2>
      <p>Email <strong>{contact}</strong> from the address you signed up with and ask to be removed, or to see what we hold. We act within 30 days, and usually much sooner. You can withdraw consent at any time. If you are in the EU or UK, you may also complain to your data protection authority.</p>
    </article>
  );
}
