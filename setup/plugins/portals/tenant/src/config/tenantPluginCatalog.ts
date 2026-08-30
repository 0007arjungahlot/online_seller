import type { PluginCatalogEntry } from '@platform/orchestrator';

// ---------------------------------------------------------------------------
// Tenant Plugin Catalog
// ---------------------------------------------------------------------------
// The ONLY file in the Tenant Portal that changes when a new screen is added.
//
// Each entry's load() must return { manifest: PluginManifest }.
// The orchestrator automatically builds the sidebar and mounts routes
// from each activated manifest — zero orchestrator code changes needed.
//
// Tenant Portal active plugins:
// ---------------------------------------------------------------------------
export const tenantPluginCatalog: PluginCatalogEntry[] = [
  {
    // Home screen: sidebar entry "Home" under Main, renders HomeScreen
    // Screen config: src/plugins/home/manifest.ts
    // Screen content: @platform/theme (MetricCard, RevenueChart, SalesChart)
    id: 'tenant-portal-home',
    loader: () => import('../plugins/home/manifest'),
  },

  // Future tenant plugins — add here, nothing else changes:
  // {
  //   id: 'razorpay',
  //   requiredPermission: 'razorpay.manage',
  //   load: () => import('../plugins/razorpay/manifest'),
  // },
  // {
  //   id: 'whatsapp',
  //   requiredPermission: 'whatsapp.manage',
  //   load: () => import('../plugins/whatsapp/manifest'),
  // },
  // {
  //   id: 'orders',
  //   load: () => import('../plugins/orders/manifest'),
  // },
];
