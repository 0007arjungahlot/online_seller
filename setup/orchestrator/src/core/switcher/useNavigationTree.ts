import { useContext, useSyncExternalStore } from 'react';
import type { NavigationTree } from '../router/NavigationBuilder';
import { TenantSwitcherReactContext } from './useTenantSwitcher';

const EMPTY_NAV_TREE: NavigationTree = {
  main: [],
  sales: [],
  integrations: [],
  settings: [],
};

/**
 * Returns the live navigation tree built from all active plugin manifests.
 * Re-renders whenever plugins activate/deactivate (e.g. after a tenant switch).
 *
 * Use this in your portal's shell to feed navSections to the theme's AppShellLayout:
 *
 * @example
 * ```tsx
 * import { useNavigationTree } from '@platform/orchestrator';
 * import { AppShellLayout } from '@platform/theme';
 *
 * function Shell({ children }) {
 *   const { main, sales, integrations, settings } = useNavigationTree();
 *   const navSections = [
 *     { label: 'Main',         items: main },
 *     { label: 'Sales',        items: sales },
 *     { label: 'Integrations', items: integrations },
 *     { label: 'Settings',     items: settings },
 *   ].filter(s => s.items.length > 0);
 *
 *   return (
 *     <AppShellLayout navSections={navSections} LinkComponent={Link} portalName="My Portal">
 *       {children}
 *     </AppShellLayout>
 *   );
 * }
 * ```
 */
export function useNavigationTree(): NavigationTree {
  const switcher = useContext(TenantSwitcherReactContext);
  return useSyncExternalStore(
    (cb) => (switcher ? switcher.subscribe(cb) : () => {}),
    () => switcher?.getSnapshot().navigationTree ?? EMPTY_NAV_TREE,
    () => EMPTY_NAV_TREE,
  );
}
