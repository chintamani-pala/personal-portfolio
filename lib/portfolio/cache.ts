/**
 * Portfolio cache file management.
 *
 * Handles reading and writing the portfolio JSON cache atomically. The cache
 * lives outside of `public/` (under `.cache/`) so it is never served directly
 * to the browser. Writes use a temporary file + rename to avoid partially
 * written JSON files being consumed by readers.
 */

import * as fs from 'fs/promises';
import path from 'path';
import { randomBytes } from 'crypto';
import type { PortfolioCache } from './types';

const CACHE_DIR = path.join(process.cwd(), '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'portfolio-cache.json');
const TMP_SUFFIX = `.tmp.${process.pid}.${randomBytes(8).toString('hex')}`;

/** Ensure the cache directory exists. */
export async function ensureCacheDir(): Promise<void> {
  await fs.mkdir(CACHE_DIR, { recursive: true });
}

/**
 * Read the cached portfolio from disk.
 *
 * Returns null when the cache is missing or corrupted so callers can decide
 * whether to fall back to stale data or trigger a sync. Never throws to the
 * caller.
 */
export async function readCache(): Promise<PortfolioCache | null> {
  try {
    await ensureCacheDir();
    const content = await fs.readFile(CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(content) as Partial<PortfolioCache>;
    return {
      version: parsed.version ?? null,
      data: parsed.data ?? null,
      updated_at: parsed.updated_at ?? null,
    };
  } catch {
    // Missing file, unreadable directory, or corrupt JSON -> treat as no cache.
    return null;
  }
}

/**
 * Write the cache atomically.
 *
 * Writes to a temporary file in the same directory then renames it over the
 * final path. Because the temp file and the final file are on the same
 * filesystem, `rename` is atomic and readers never observe a half-written file.
 */
export async function writeCache(cache: PortfolioCache): Promise<void> {
  await ensureCacheDir();
  const tmpFile = `${CACHE_FILE}${TMP_SUFFIX}`;
  try {
    await fs.writeFile(tmpFile, JSON.stringify(cache, null, 2), 'utf-8');
    await fs.rename(tmpFile, CACHE_FILE);
  } finally {
    // Best-effort cleanup of the temp file if rename already moved it.
    try {
      await fs.unlink(tmpFile);
    } catch {
      // Ignore: file may have already been renamed away.
    }
  }
}

/** Best-effort removal of the cache file. Ignores missing-file errors. */
export async function removeCache(): Promise<void> {
  try {
    await fs.unlink(CACHE_FILE);
  } catch {
    // Ignore ENOENT and other removal errors.
  }
}
