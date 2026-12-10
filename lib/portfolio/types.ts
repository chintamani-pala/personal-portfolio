/**
 * Portfolio cache types.
 *
 * Central type definitions for the portfolio cache layer shared by the
 * cached-read API route.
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
  refresh: () => Promise<void>;
}
