/**
 * Portfolio synchronization API route (GET /api/portfolio).
 *
 * Server-side only. Checks the backend version against the local cache and
 * downloads the latest snapshot only when the version changed. Never exposes
 * the API token or backend internals to the browser.
 *
 * Concurrency: multiple simultaneous requests share a single in-flight sync,
 * so only one request hits the backend.
 *
 * Stale data: if backend sync fails but an older valid cache exists, the
 * cached data is served with the `x-stale-cache` response header.
 */

import { NextResponse } from 'next/server';
import { synchronize } from '@/lib/portfolio/sync';

export async function GET() {
  try {
    const result = await synchronize();

    const response = NextResponse.json(result.data);
    if (result.stale) {
      response.headers.set('x-stale-cache', 'true');
    }
    return response;
  } catch {
    // Do not leak backend errors, tokens, or internal details to the client.
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
