import { useContext } from 'react';
import { useSyncExternalStore } from 'react';
import type { PluginSlotContribution } from '../../types/manifest';
import { TenantContextReactContext } from '../session/useTenantContext';
import { slotRegistry } from './SlotRegistry';

const EMPTY_PERMISSIONS: ReadonlySet<string> = new Set();
const EMPTY_CONTRIBUTIONS: PluginSlotContribution[] = [];

/**
 * Returns the permission-filtered, order-sorted contributions currently
 * registered for `slotName`, re-rendering whenever the active plugin set
 * changes (e.g. a plugin registers/unregisters a contribution after a
 * tenant switch). Returns an empty array when no tenant session is active
 * (Loading or Unauthenticated state) so the shell renders safely.
 */
export function useSlotContributions(slotName: string): PluginSlotContribution[] {
  // Use the raw context (not the throwing hook) so this is safe to call
  // from AppShellLayout even when the orchestrator is still in Loading or
  // Unauthenticated state. Plugins will always be inside OrchestratorProvider
  // where a tenant context exists, so they still get permission-filtered results.
  const tenant = useContext(TenantContextReactContext);
  const permissions = tenant?.permissions ?? EMPTY_PERMISSIONS;

  return useSyncExternalStore(
    (onStoreChange) => slotRegistry.subscribe(onStoreChange),
    () => (tenant ? slotRegistry.getContributions(slotName, permissions) : EMPTY_CONTRIBUTIONS),
    () => (tenant ? slotRegistry.getContributions(slotName, permissions) : EMPTY_CONTRIBUTIONS),
  );
}
