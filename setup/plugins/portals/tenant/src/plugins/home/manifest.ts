import type { PluginManifest } from '@platform/orchestrator';
import { HomeScreen } from './HomeScreen';

/**
 * Tenant Portal — Home Plugin Manifest
 *
 * Declares to the orchestrator:
 *   navItem  → sidebar entry "Home" under Main section at path "/"
 *   routes   → mounts HomeScreen at "/"
 *
 * To change the home screen layout: edit HomeScreen.tsx.
 * To change sidebar position: edit navItem.section / navItem.order.
 * The orchestrator is never touched.
 */
export const manifest: PluginManifest = {
  id: 'tenant-portal-home',
  name: 'Merchant Home',
  version: '0.1.0',

  navItem: {
    pluginId: 'tenant-portal-home',
    label: 'Home',
    icon: 'home',
    path: '/',
    section: 'main',
    order: 0,
  },

  routes: [
    {
      path: '/',
      component: HomeScreen,
    },
  ],
};
