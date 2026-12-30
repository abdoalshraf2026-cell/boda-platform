/**
 * A small in-memory counter for the public forms. Serverless instances each
 * keep their own copy, so this is a speed bump, not a wall: it stops one
 * script hammering a single instance, and the database-backed limits (posts,
 * contact) still apply across instances.
 */
type Entry = { count: number; first: number };

const buckets = new Map<string, Entry>();
const MAX_KEYS = 5000;

function prune(now: number, windowMs: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, entry] of buckets) {
    if (now - entry.first > windowMs) buckets.delete(key);
  }
  if (buckets.size >= MAX_KEYS) buckets.clear();
}

export function hit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  prune(now, windowMs);
  const entry = buckets.get(key);
  if (!entry || now - entry.first > windowMs) {
    buckets.set(key, { count: 1, first: now });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
