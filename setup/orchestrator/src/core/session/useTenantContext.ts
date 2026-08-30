import { createContext, useContext } from 'react';
import type { TenantContext } from '../../types/context';

/**
 * Backing React context for the active TenantContext. Provided by
 * OrchestratorProvider (via SessionEngine's output), consumed read-only
 * by `useTenantContext()`. Not exported directly — plugins should always
 * go through the hook so the "must be inside OrchestratorProvider" check
 * is enforced.
 */
export const TenantContextReactContext = createContext<TenantContext | null>(null);

/**
 * Returns the active, read-only `TenantContext` for the current tenant.
 * Throws if called outside an `OrchestratorProvider` tree, since a
 * plugin operating without a resolved tenant context would otherwise
 * silently read `undefined` permissions and behave as if unauthorized.
 */
export function useTenantContext(): Readonly<TenantContext> {
  const context = useContext(TenantContextReactContext);
  if (!context) {
    throw new Error(
      '[useTenantContext] must be used within an <OrchestratorProvider>. ' +
        'Wrap your app root with <OrchestratorProvider> from @platform/orchestrator.',
    );
  }
  return context;
}
