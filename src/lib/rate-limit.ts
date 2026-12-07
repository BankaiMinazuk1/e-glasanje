import { HttpError, getClientIp } from "./http";

/**
 * Jednostavan "fixed window" rate limiter u memoriji servera.
 * Za svaki ključ (npr. "login:127.0.0.1") broji zahteve u prozoru od `windowMs`.
 * Dovoljan je za jednu instancu servera; za više instanci bi se koristio Redis.
 */
type Bucket = { count: number; resetAt: number };
const globalForRl = globalThis as unknown as { rlBuckets?: Map<string, Bucket> };
const buckets = (globalForRl.rlBuckets ??= new Map<string, Bucket>());

export function rateLimit(req: Request, name: string, limit: number, windowMs: number) {
  const key = `${name}:${getClientIp(req)}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count++;
  if (bucket.count > limit) {
    const seconds = Math.ceil((bucket.resetAt - now) / 1000);
    throw new HttpError(
      429,
      "TOO_MANY_REQUESTS",
      `Previše zahteva. Pokušajte ponovo za ${seconds} s.`,
    );
  }
}
