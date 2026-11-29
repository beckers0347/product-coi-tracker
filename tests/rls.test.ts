// Static checks on the database migrations and source. They cannot replace a test against a
// live database (see docs/environment.md), but they fail the build on the mistakes that
// would expose the list.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '..');
const migDir = path.join(root, 'supabase', 'migrations');
const sql = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => fs.readFileSync(path.join(migDir, f), 'utf8').replace(/--.*$/gm, '').toLowerCase())
  .join('\n');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

describe('migrations', () => {
  const tables = [...sql.matchAll(/create table (?:if not exists )?([a-z_.]+)/g)].map((m) => m[1]);

  it('create at least one table', () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  it('enable and force row-level security on every table', () => {
    for (const t of tables) {
      expect(sql, t).toContain(`alter table ${t} enable row level security`);
      expect(sql, t).toContain(`alter table ${t} force row level security`);
    }
  });

  it('revoke table access from anon and authenticated, and grant it back nowhere', () => {
    for (const t of tables) expect(sql, t).toMatch(new RegExp(`revoke all on table ${t.replace('.', '\\.')} from public, anon, authenticated`));
    expect(sql).not.toMatch(/grant [^;]* on (table )?[a-z_.]+ to [^;]*(anon|authenticated)/);
    expect(sql).not.toMatch(/create policy/);
  });

  it('let anon run join_waitlist and no other function', () => {
    const grants = [...sql.matchAll(/grant execute on function ([a-z_.]+)\([^)]*\) to ([a-z_, ]+);/g)];
    expect(grants.map((g) => [g[1], g[2].trim()])).toEqual([['public.join_waitlist', 'anon']]);
    const fns = [...sql.matchAll(/create (?:or replace )?function ([a-z_.]+)\(/g)].map((m) => m[1]);
    for (const f of fns) expect(sql, f).toMatch(new RegExp(`revoke all on function ${f.replace('.', '\\.')}\\([^)]*\\) from public, anon, authenticated`));
  });

  it('pin search_path on every security definer function', () => {
    const definers = sql.split(/create (?:or replace )?function/).slice(1).filter((b) => b.includes('security definer'));
    expect(definers.length).toBeGreaterThan(0);
    for (const b of definers) expect(b).toContain("set search_path = ''");
  });
});

describe('source', () => {
  it('never references the service-role key', () => {
    const files = walk(path.join(root, 'src'));
    for (const f of files) expect(fs.readFileSync(f, 'utf8').toLowerCase(), f).not.toMatch(/service[_-]?role/);
  });

  it('keeps server-only values out of NEXT_PUBLIC_ variables', () => {
    for (const f of walk(path.join(root, 'src'))) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/NEXT_PUBLIC_/);
  });

  it('reads the database key only in server code', () => {
    for (const f of walk(path.join(root, 'src'))) {
      const text = fs.readFileSync(f, 'utf8');
      if (text.includes("'use client'")) expect(text, f).not.toMatch(/supabaseAnonKey|SUPABASE_|TURNSTILE_SECRET/);
    }
  });
});
