/**
 * usePortfolio hook.
 *
 * Re-exports the context hook from providers/PortfolioProvider so components
 * can import a single stable hook from `hooks/`.
 *
 * Example:
 *   const { portfolio, loading, error, refresh } = usePortfolio();
 *   const projects = portfolio?.projects || [];
 */

import { usePortfolio as usePortfolioContext } from '@/providers/PortfolioProvider';
import type { PortfolioContextType } from '@/lib/portfolio/types';

export function usePortfolio(): PortfolioContextType {
  return usePortfolioContext();
}

export default usePortfolio;
