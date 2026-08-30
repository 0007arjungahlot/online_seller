import type { PluginManifest } from '@platform/orchestrator';
import { HomeScreen } from './HomeScreen';

/**
 * Developer Portal — Home Plugin Manifest
 *
 * This is the ONLY thing that declares what the Home screen looks like
 * to the orchestrator. The orchestrator reads this manifest and:
 *   1. Registers the navItem → shows "Home" in sidebar under Main
 *   2. Mounts the route → renders HomeScreen at "/"
 *
 * To change the home screen: edit HomeScreen.tsx (components from @platform/theme).
 * To move it to a different section: change navItem.section.
 * The orchestrator and theme are never touched.
 */
export const manifest: PluginManifest = {
  id: 'dev-portal-home',
  name: 'Developer Home',
  version: '0.1.0',

  navItem: {
    pluginId: 'dev-portal-home',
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
