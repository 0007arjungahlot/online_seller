import type { NavigationItem, NavigationSection, PluginManifest } from '../../types/manifest';

export type NavigationTree = Record<NavigationSection, NavigationItem[]>;

const SECTIONS: NavigationSection[] = ['main', 'sales', 'integrations', 'settings'];

/**
 * Pure function: takes the currently active plugin manifests and returns
 * a `NavigationTree` grouped by `navItem.section` and sorted by
 * `navItem.order` ascending within each section. Plugins with no
 * `navItem` are skipped gracefully — they simply contribute no sidebar
 * entry. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 4.
 */
export function buildNavigationTree(activePlugins: PluginManifest[]): NavigationTree {
  const tree: NavigationTree = { main: [], sales: [], integrations: [], settings: [] };
  const knownSections = new Set<string>(SECTIONS);

  for (const plugin of activePlugins) {
    const navItem = plugin.navItem;
    if (!navItem) continue;
    // Plugins are lazy-loaded dynamically (LazyLoader), so their manifests
    // are not guaranteed to be checked against this exact NavigationSection
    // union at compile time — a third-party or hand-authored plugin could
    // supply an arbitrary string. Per the contract documented on
    // PluginManifest.navItem, an unknown section must be dropped silently
    // rather than crashing the shell by indexing `tree` with a bad key.
    if (!knownSections.has(navItem.section)) {
      // eslint-disable-next-line no-console
      console.error(
        `[NavigationBuilder] plugin "${plugin.id}" declared navItem.section ` +
          `"${navItem.section}", which is not a recognized NavigationSection. ` +
          'This nav item was dropped.',
      );
      continue;
    }
    tree[navItem.section].push(navItem);
  }

  for (const section of SECTIONS) {
    tree[section].sort((a, b) => a.order - b.order);
  }

  return tree;
}
