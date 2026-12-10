/**
 * Cached portfolio API route (GET /api/portfolio/cached).
 *
 * Read-only. Never communicates with the backend. Returns the locally stored
 * JSON cache, or `{ cached: false }` when no valid cache exists.
 */

import { NextResponse } from 'next/server';
import { readCache } from '@/lib/portfolio/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cache = await readCache();
    console.log('[portfolio-cached] readCache result:', cache ? `version=${cache.version}, hasData=${!!cache.data}` : 'null');
    if (cache?.data) {
      return NextResponse.json(cache.data);
    }
    return NextResponse.json({ cached: false }, { status: 404 });
  } catch {
    // Never throw to the client; a missing/corrupt cache means "no cache".
    return NextResponse.json({ cached: false }, { status: 404 });
  }
}
