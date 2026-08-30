import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { useActivePlugins } from '../registry/useActivePlugins';
import { PluginErrorBoundary } from '../errors/PluginErrorBoundary';
import { PermissionGate } from './PermissionGate';

/**
 * Assembles React Router `<Routes>` purely from active plugin manifests'
 * `routes[]` entries — nothing is hardcoded. Each mounted route is
 * wrapped in `<PluginErrorBoundary><PermissionGate>` so an unauthorized
 * or crashing route degrades to a fallback without affecting navigation
 * or sibling routes. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 4.
 */
export function DynamicRouter(): React.JSX.Element {
  const activePlugins = useActivePlugins();

  return (
    <Routes>
      {activePlugins.flatMap((plugin) =>
        (plugin.routes ?? []).map((route) => {
          const RouteComponent = route.component;
          return (
            <Route
              key={`${plugin.id}:${route.path}`}
              path={route.path}
              element={
                <PluginErrorBoundary pluginId={plugin.id} pluginName={plugin.name}>
                  <PermissionGate permission={route.requiredPermission}>
                    <RouteComponent />
                  </PermissionGate>
                </PluginErrorBoundary>
              }
            />
          );
        }),
      )}
    </Routes>
  );
}
