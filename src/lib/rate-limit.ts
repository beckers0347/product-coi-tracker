// Fixed-window counters held in memory. Best effort only: each server instance keeps its
// own counts. The bot check is the real gate; this stops one client hammering an instance.
export class RateLimiter {
  private hits = new Map<string, { start: number; count: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  allow(key: string): boolean {
    const t = this.now();
    const entry = this.hits.get(key);
    if (!entry || t - entry.start >= this.windowMs) {
      if (this.hits.size > 10000) this.hits.clear();
      this.hits.set(key, { start: t, count: 1 });
      return true;
    }
    if (entry.count >= this.limit) return false;
    entry.count += 1;
    return true;
  }
}
