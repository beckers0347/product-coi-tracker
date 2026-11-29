// Runs after `next build`. Fails if anything secret reached the files sent to browsers.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), '.next', 'static');
if (!fs.existsSync(dir)) {
  console.error('check-bundle: .next/static not found; run next build first');
  process.exit(1);
}

const needles = ['service_role', 'SUPABASE_ANON_KEY', 'TURNSTILE_SECRET_KEY'];
for (const name of ['SUPABASE_ANON_KEY', 'TURNSTILE_SECRET_KEY']) {
  const value = process.env[name];
  if (value && value.length >= 8) needles.push(value);
}

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const hits = [];
let scanned = 0;
for (const file of walk(dir)) {
  const text = fs.readFileSync(file, 'utf8');
  scanned += 1;
  needles.forEach((n, i) => {
    if (text.includes(n)) hits.push(`${path.relative(process.cwd(), file)}: ${i < 3 ? n : 'value of a secret variable'}`);
  });
}

if (hits.length) {
  console.error('check-bundle: secret material found in the browser bundle:\n' + hits.join('\n'));
  process.exit(1);
}
console.log(`check-bundle: ${scanned} browser files scanned, nothing secret found`);
