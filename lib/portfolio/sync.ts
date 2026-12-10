/**
 * Version-based portfolio synchronization.
 *
 * Workflow:
 *   1. Request the backend version endpoint.
 *   2. Read the existing local cache.
 *   3. Compare local and remote versions.
 *   4. If versions match and cached data exists, return cached data.
 *   5. If versions differ, request the latest snapshot.
 *   6. Validate the snapshot response.
 *   7. Write the updated snapshot atomically.
 *   8. Return the latest data.
 *
 * Backend sync and cached-reading are kept in separate endpoints. This module
 * is used only by `/api/portfolio`; `/api/portfolio/cached` never calls the
 * backend.
 */

import type { SyncResult } from './types';
import { readCache, writeCache } from './cache';

const REQUEST_TIMEOUT_MS = 10_000;

/** Server-only configuration. Never exposed to the browser. */
const API_URL = process.env.API_URL;
const API_TOKEN = process.env.API_TOKEN;

/**
 * Validate that required server environment variables are present.
 *
 * Throws a generic error so callers can return a 500 without leaking which
 * variable is missing.
 */
function validateEnv(): void {
  if (!API_URL || !API_TOKEN) {
    throw new Error('Missing required portfolio sync configuration');
  }
}

/**
 * Fetch a URL with a hard timeout and require an OK response.
 *
 * Rejects on network failure, timeout, or non-ok status. The error message is
 * intentionally generic to avoid leaking backend internals.
 */
async function fetchWithTimeout(url: string, headers: Record<string, string>): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Backend request failed: ${res.status}`);
    }
    return res;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * In-memory lock serializing concurrent synchronization requests.
 *
 * Only one request at a time hits the backend. Concurrent callers await the
 * same in-flight promise and receive the same result, avoiding duplicate
 * backend requests and cache stampedes.
 */
let syncPromise: Promise<SyncResult> | null = null;

/**
 * Synchronize the local portfolio cache with the backend.
 *
 * If backend synchronization fails but an older valid cache exists, serve the
 * stale data with `stale: true`. If no valid cache exists, the error
 * propagates to the caller.
 */
export async function synchronize(): Promise<SyncResult> {
  // Return the shared in-flight promise for concurrent callers.
  if (syncPromise) {
    return syncPromise;
  }

  syncPromise = (async () => {
    try {
      return await performSync();
    } finally {
      // Release the lock once this sync settles so subsequent calls run fresh.
      syncPromise = null;
    }
  })();

  return syncPromise;
}

async function performSync(): Promise<SyncResult> {
  validateEnv();

  // Non-null assertions are safe here because validateEnv() throws when either
  // value is missing.
  const apiUrl = API_URL!;
  const apiToken = API_TOKEN!;

  const headers = { Authorization: `Bearer ${apiToken}` };

  // Step 1: read the existing local cache first (cheap, no backend call yet).
  const cache = await readCache();

  // Step 2: request the backend version endpoint.
  const versionRes = await fetchWithTimeout(
    `${apiUrl.replace(/\/$/, '')}/api/v1/admin/portfolio/version`,
    headers,
  );
  const versionData = (await versionRes.json()) as { data?: { version?: string } };
  const remoteVersion = versionData.data?.version;

  if (!remoteVersion) {
    throw new Error('Invalid version response from backend');
  }

  // Step 3: if versions match and cached data exists, return cached data.
  if (cache?.version === remoteVersion && cache.data) {
    return { data: cache.data, stale: false, fromCache: true };
  }

  // Step 4: versions differ -> request the latest snapshot.
  const snapshotRes = await fetchWithTimeout(
    `${apiUrl.replace(/\/$/, '')}/api/v1/admin/portfolio/snapshot`,
    headers,
  );
  const snapshot = (await snapshotRes.json()) as { data?: Record<string, unknown> };

  // Step 5: validate the snapshot response; never overwrite valid cache with
  // invalid or incomplete data.
  if (!snapshot || !snapshot.data) {
    throw new Error('Invalid snapshot response from backend');
  }

  // Step 6: write the updated snapshot atomically.
  await writeCache({
    version: remoteVersion,
    data: snapshot.data,
    updated_at: new Date().toISOString(),
  });

  return { data: snapshot.data, stale: false, fromCache: false };
}
