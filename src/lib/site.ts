// Everything the waitlist needs before it may collect a single email. If any value is
// missing, the form shows "not open yet" and the API refuses: fail closed.
export const PRODUCT_NAME = 'COI Tracker';
export const RETENTION_DAYS = 90;

export type SiteConfig = {
  operatorName: string;
  contactEmail: string;
  turnstileSiteKey: string;
  turnstileSecret: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
};

type Env = Record<string, string | undefined>;

const REQUIRED: Record<keyof SiteConfig, string> = {
  operatorName: 'OPERATOR_NAME',
  contactEmail: 'CONTACT_EMAIL',
  turnstileSiteKey: 'TURNSTILE_SITE_KEY',
  turnstileSecret: 'TURNSTILE_SECRET_KEY',
  supabaseUrl: 'SUPABASE_URL',
  supabaseAnonKey: 'SUPABASE_ANON_KEY',
};

export function readConfig(env: Env = process.env): { open: true; config: SiteConfig } | { open: false; missing: string[] } {
  const missing = Object.values(REQUIRED).filter((name) => !env[name]?.trim());
  if (missing.length) return { open: false, missing };
  const config = Object.fromEntries(
    Object.entries(REQUIRED).map(([key, name]) => [key, env[name]!.trim()]),
  ) as SiteConfig;
  if (!config.supabaseUrl.startsWith('https://')) return { open: false, missing: ['SUPABASE_URL (must be https)'] };
  return { open: true, config };
}

// What the browser may see. Never the bot-check secret or the database key.
export function publicConfig(env: Env = process.env) {
  const r = readConfig(env);
  return {
    open: r.open,
    operatorName: env.OPERATOR_NAME?.trim() || '',
    contactEmail: env.CONTACT_EMAIL?.trim() || '',
    turnstileSiteKey: r.open ? r.config.turnstileSiteKey : '',
  };
}
