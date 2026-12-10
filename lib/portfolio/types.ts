/**
 * Portfolio cache types.
 *
 * Central type definitions for the version-based JSON caching layer shared by
 * the sync and cached-read API routes.
 */

export interface PortfolioCache {
  version: string | null;
  data: Record<string, unknown> | null;
  updated_at: string | null;
}

export interface SyncResult {
  data: Record<string, unknown>;
  stale: boolean;
  fromCache: boolean;
}

export interface PortfolioContextType {
  portfolio: Record<string, unknown> | null;
  loading: boolean;
  error: string | null;
}
