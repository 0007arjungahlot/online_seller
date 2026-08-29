import { useSyncExternalStore } from 'react';
import { useContext } from 'react';
import { createContext } from 'react';
import type { SwitcherState, TenantContext, TenantMembership } from '../../types/context';
import type { NavigationTree } from '../router/NavigationBuilder';
import type { TenantSwitcher } from './TenantSwitcher';

/** Provided by OrchestratorProvider; not exported directly — go through
 * `useTenantSwitcher()`, which enforces the "inside the provider" check. */
export const TenantSwitcherReactContext = createContext<TenantSwitcher | null>(null);

export interface UseTenantSwitcherResult {
  activeTenant: TenantContext | null;
  allTenants: TenantMembership[];
  navigationTree: NavigationTree;
  switcherState: SwitcherState;
  error: Error | null;
  switchTo: (tenantId: string) => Promise<void>;
}

/**
 * Returns the live tenant-switching state plus a `switchTo` action.
 * Re-renders whenever the underlying `TenantSwitcher` state machine
 * transitions (e.g. IDLE -> SWITCHING -> IDLE), via `useSyncExternalStore`
 * so updates are safe under concurrent rendering.
 */
export function useTenantSwitcher(): UseTenantSwitcherResult {
  const switcher = useContext(TenantSwitcherReactContext);
  if (!switcher) {
    throw new Error(
      '[useTenantSwitcher] must be used within an <OrchestratorProvider>. ' +
        'Wrap your app root with <OrchestratorProvider> from @platform/orchestrator.',
    );
  }

  const snapshot = useSyncExternalStore(
    (onStoreChange) => switcher.subscribe(onStoreChange),
    () => switcher.getSnapshot(),
    () => switcher.getSnapshot(),
  );

  return {
    activeTenant: snapshot.activeTenant,
    allTenants: snapshot.allTenants,
    navigationTree: snapshot.navigationTree,
    switcherState: snapshot.switcherState,
    error: snapshot.error,
    switchTo: (tenantId: string) => switcher.switchTo(tenantId),
  };
}
