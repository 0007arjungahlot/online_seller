import type { PluginCatalogEntry } from '@platform/orchestrator';

// ---------------------------------------------------------------------------
// Platform Plugin Catalog
// ---------------------------------------------------------------------------
// This is the ONLY file in the Developer Portal that ever changes when
// a new screen or feature is added. Each entry is a lazy-loaded plugin:
//
//   id:                  unique slug matching the manifest id
//   requiredPermission:  gate checked by SessionEngine before activating
//   load:                factory → must return { manifest: PluginManifest }
//
// The orchestrator reads each activated manifest and automatically:
//   • Adds the plugin's navItem to the sidebar under its declared section
//   • Mounts its routes in DynamicRouter
//   • Registers any slot contributions
//
// Developer Portal active plugins:
// ---------------------------------------------------------------------------
export const platformPluginCatalog: PluginCatalogEntry[] = [
  {
    // Home screen: sidebar entry "Home" under Main, renders HomeScreen
    // Screen config is in: src/plugins/home/manifest.ts
    // Screen content uses: @platform/theme (MetricCard, RevenueChart, SalesChart)
    id: 'dev-portal-home',
    loader: () => import('../plugins/home/manifest'),
  },

  // Future platform plugins:
  // {
  //   id: 'tenant-provisioning',
  //   requiredPermission: 'platform_admin',
  //   load: () => import('../plugins/tenant-provisioning/manifest'),
  // },
  // {
  //   id: 'feature-catalog',
  //   requiredPermission: 'platform_admin',
  //   load: () => import('../plugins/feature-catalog/manifest'),
  // },
];
