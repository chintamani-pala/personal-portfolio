/**
 * Portfolio cache management.
 *
 * When `REDIS_URL` is configured, Redis (key `portfolio:cache`) is the
 * exclusive source for the portfolio cache. There is no local file fallback:
 * if Redis is unavailable, reads return `null` and writes are best-effort.
 *
 * When `REDIS_URL` is NOT configured, reads fetch the snapshot directly from
 * the backend (`/api/v1/admin/portfolio/snapshot`) so the backend remains the
 * source of truth. Writes are a no-op in this mode since there is no local
 * cache to persist to.
 *
 * The `ioredis` package is optional (dynamic import).
 */

import type { PortfolioCache } from './types';

const REDIS_KEY = 'portfolio:cache';

/**
 * Redis connection state.
 * - `null` = not yet attempted
 * - `false` = unavailable (REDIS_URL unset, package missing, or connection failed)
 * - connected ioredis client = ready to use
 */
let redisClient: any = null;

/** In-flight connection promise so concurrent callers share one connection. */
let redisConnectPromise: Promise<any> | null = null;

/** Connect to Redis when REDIS_URL is configured; returns null when unavailable. */
async function getRedisClient(): Promise<any | null> {
  // Already connected or already determined unavailable.
  if (redisClient !== null) {
    return redisClient === false ? null : redisClient;
  }

  // A connection is already in flight; await the same result.
  if (redisConnectPromise) {
    return redisConnectPromise;
  }

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    redisClient = false;
    return null;
  }

  redisConnectPromise = (async () => {
    try {
      // Dynamic import keeps `ioredis` optional.
      const Redis = (await import('ioredis')).default;
      const client = new Redis(redisUrl);
      client.on('error', (err: Error) => {
        console.error('[portfolio-cache] Redis error:', err.message);
      });
      console.log('[portfolio-cache] Redis client created');
      redisClient = client;
      redisConnectPromise = null;
      return client;
    } catch (err: any) {
      console.error('[portfolio-cache] Redis connection failed:', err?.message ?? err);
      redisClient = false;
      redisConnectPromise = null;
      return null;
    }
  })();

  return redisConnectPromise;
}

/** Normalize a parsed Redis payload into a PortfolioCache. */
function normalizeCache(parsed: Partial<PortfolioCache>): PortfolioCache {
  return {
    version: parsed.version ?? null,
    data: parsed.data ?? null,
    updated_at: parsed.updated_at ?? null,
  };
}

/**
 * Read the cached portfolio.
 *
 * - When `REDIS_URL` is configured: reads from Redis key `portfolio:cache`.
 * - When `REDIS_URL` is not configured: fetches the snapshot directly from the
 *   backend `/api/v1/admin/portfolio/snapshot` endpoint.
 *
 * Returns null when no cache is available. Never throws to the caller.
 */
export async function readCache(): Promise<PortfolioCache | null> {
  const client = await getRedisClient();
  if (client) {
    try {
      const raw = await client.get(REDIS_KEY);
      console.log('[portfolio-cache] Redis GET result:', raw ? `present (${raw.length} chars)` : 'null');
      if (raw) {
        console.log('[portfolio-cache] Redis cache hit');
        return normalizeCache(JSON.parse(raw) as Partial<PortfolioCache>);
      }
      console.log('[portfolio-cache] Redis cache miss');
      return null;
    } catch {
      console.log('[portfolio-cache] Redis read failed');
      return null;
    }
  }

  // No Redis configured: fetch from backend directly (backend is source of truth).
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    console.log('[portfolio-cache] No Redis or API_URL configured');
    return null;
  }
  try {
    const res = await fetch(`${apiUrl.replace(/\/$/, '')}/api/v1/admin/portfolio/snapshot`, {
      cache: 'no-store',
    });
    console.log('[portfolio-cache] Backend snapshot status:', res.status);
    if (!res.ok) {
      console.log('[portfolio-cache] Backend snapshot fetch failed');
      return null;
    }
    const data = (await res.json()) as { data?: Record<string, unknown> };
    const snapshot = data?.data;
    if (!snapshot) {
      console.log('[portfolio-cache] Backend returned no snapshot data');
      return null;
    }
    return {
      version: (snapshot.version as string) ?? null,
      data: snapshot,
      updated_at: new Date().toISOString(),
    };
  } catch {
    console.log('[portfolio-cache] Backend fetch failed');
    return null;
  }
}

/**
 * Write the cache.
 *
 * - When `REDIS_URL` is configured: writes to Redis key `portfolio:cache`.
 * - When `REDIS_URL` is not configured: no-op (backend is source of truth).
 *
 * Never throws to the caller.
 */
export async function writeCache(cache: PortfolioCache): Promise<void> {
  const client = await getRedisClient();
  if (!client) {
    console.log('[portfolio-cache] No Redis configured, skipping write (backend is source of truth)');
    return;
  }
  try {
    await client.set(REDIS_KEY, JSON.stringify(cache));
    console.log('[portfolio-cache] Wrote to Redis');
  } catch {
    console.log('[portfolio-cache] Redis write failed');
  }
}

/** Remove the cache from Redis (best-effort). No-op when Redis is not configured. */
export async function removeCache(): Promise<void> {
  const client = await getRedisClient();
  if (!client) {
    return;
  }
  try {
    await client.del(REDIS_KEY);
  } catch {
    // Ignore Redis removal errors.
  }
}
