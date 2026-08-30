import { useSyncExternalStore } from 'react';
import type { PluginManifest } from '../../types/manifest';
import { pluginRegistry } from './PluginRegistry';

/**
 * Internal hook returning the live, currently-active plugin manifest
 * list, re-rendering whenever `PluginRegistry.activate/deactivate` runs
 * (e.g. after a tenant switch). Backs `DynamicRouter` and
 * `useSlotContributions` — not part of the public `index.ts` surface
 * since consumers should read routes/slots, not the raw manifest list.
 */
export function useActivePlugins(): PluginManifest[] {
  return useSyncExternalStore(
    (onStoreChange) => pluginRegistry.subscribe(onStoreChange),
    () => pluginRegistry.getActivePlugins(),
    () => pluginRegistry.getActivePlugins(),
  );
}
