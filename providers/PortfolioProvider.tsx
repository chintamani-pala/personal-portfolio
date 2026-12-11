'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import type { PortfolioContextType } from '@/lib/portfolio/types';

const PortfolioContext = createContext<PortfolioContextType | undefined>(
  undefined,
);

/**
 * PortfolioProvider fetches the cached portfolio data when it mounts and
 * shares it across all child components via React Context.
 *
 * It exposes a `refresh()` function so consumers can trigger a re-fetch
 * (e.g. after an admin persist updates Redis) without reloading the page.
 *
 * This eliminates duplicate `/api/portfolio/cached` requests from individual
 * page components.
 */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [portfolio, setPortfolio] = useState<Record<string, unknown> | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/portfolio/cached', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.cached !== false) {
          setPortfolio(data as Record<string, unknown>);
        } else {
          setPortfolio(null);
        }
      } else {
        setPortfolio(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load portfolio data',
      );
      setPortfolio(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const pathname = usePathname();

  useEffect(() => {
    loadPortfolio();

    // Re-fetch when the tab becomes visible so the UI picks up any cache
    // updates that happened while the page was in the background.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadPortfolio();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadPortfolio, pathname]);

  const value: PortfolioContextType & { refresh: () => Promise<void> } = {
    portfolio,
    loading,
    error,
    refresh: loadPortfolio,
  };

  return (
    <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextType & { refresh: () => Promise<void> } {
  const context = useContext(PortfolioContext);
  if (context === undefined) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
}

export { PortfolioContext };
