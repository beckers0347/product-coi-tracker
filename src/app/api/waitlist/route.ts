import { defaultDeps, handleSignup } from '../../../lib/signup';

export const dynamic = 'force-dynamic';

const deps = defaultDeps();

export async function POST(req: Request) {
  return handleSignup(req, process.env, deps);
}
