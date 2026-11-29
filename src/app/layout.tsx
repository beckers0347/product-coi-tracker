import type { Metadata } from 'next';
import Link from 'next/link';
import { PRODUCT_NAME } from '../lib/site';
import './globals.css';

export const metadata: Metadata = {
  title: `${PRODUCT_NAME}: know before a subcontractor's insurance lapses`,
  description: 'A simple tracker for certificates of insurance. In development. Join the list for early access.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight">{PRODUCT_NAME}</Link>
            <span className="text-xs uppercase tracking-wide text-amber-800 bg-amber-100 rounded px-2 py-1">In development</span>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-stone-200 text-sm text-stone-500">
          <div className="mx-auto max-w-3xl px-6 py-6 flex gap-6">
            <Link href="/privacy" className="hover:text-stone-800 underline underline-offset-2">Privacy notice</Link>
            <span>Nothing is for sale yet.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
