import React, { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { OrchestratorState } from '../types/context';
import { SessionEngine, type KnownTenantSlug } from '../core/session/SessionEngine';
import { RealtimeSync } from '../core/session/RealtimeSync';
import { TenantContextReactContext } from '../core/session/useTenantContext';
import { TenantSwitcher } from '../core/switcher/TenantSwitcher';
import { TenantSwitcherReactContext } from '../core/switcher/useTenantSwitcher';
import { pluginRegistry, type PluginCatalogEntry } from '../core/registry/PluginRegistry';
import { eventBus } from '../core/events/EventBus';

export interface OrchestratorProviderProps {
  supabase: SupabaseClient;
  /** Static catalog of every installable plugin — declared once, loaded
   * lazily only once permitted. See PluginRegistry.register(). */
  pluginCatalog: PluginCatalogEntry[];
  /** Tenant slugs known to this deployment, for subdomain/path resolution. */
  knownTenantSlugs: KnownTenantSlug[];
  /** Host-app callback to clear router history / navigate home after a
   * tenant switch (router-agnostic — see TenantSwitcher). */
  onClearRouterHistory?: () => void;
  /** Signals platform-global scope for Platform Admin portals. */
  isPlatformAdmin?: boolean;
  children: React.ReactNode;
}

/**
 * Root provider for the entire Orchestrator. Composes the Session
 * Engine, Tenant Switcher, Plugin Registry, Slot Registry, and Event Bus
 * into the React tree as independent contexts (per
 * ARCHITECTURE_ORCHESTRATOR.md §"OrchestratorProvider"). PluginRegistry,
 * SlotRegistry, and EventBus are process-wide singletons (imported
 * directly by their respective hooks) rather than instantiated per
 * provider, so this component's job is specifically to compose the two
 * *session-scoped* engines — SessionEngine (via TenantContextReactContext)
 * and TenantSwitcher (via TenantSwitcherReactContext) — kept as two
 * separate contexts rather than one combined object, so a component that
 * only reads tenant data doesn't re-render on switcher-state churn and
 * vice versa.
 */
export function OrchestratorProvider({
  supabase,
  pluginCatalog,
  knownTenantSlugs,
  onClearRouterHistory,
  children,
}: OrchestratorProviderProps): React.JSX.Element {
  const [orchestratorState, setOrchestratorState] = useState<OrchestratorState>(
    OrchestratorState.Loading,
  );

  const sessionEngine = useMemo(
    () => new SessionEngine({ supabase, knownTenantSlugs }),
    [supabase, knownTenantSlugs],
  );

  const tenantSwitcher = useMemo(
    () => new TenantSwitcher(sessionEngine, pluginRegistry, eventBus, supabase, onClearRouterHistory),
    [sessionEngine, supabase, onClearRouterHistory],
  );

  const [activeTenant, setActiveTenant] = useState(tenantSwitcher.getSnapshot().activeTenant);

  useEffect(() => pluginRegistry.register(pluginCatalog), [pluginCatalog]);

  useEffect(() => {
    return tenantSwitcher.subscribe((snapshot) => setActiveTenant(snapshot.activeTenant));
  }, [tenantSwitcher]);

  useEffect(() => {
    let realtimeSync: RealtimeSync | null = null;
    let cancelled = false;

    void (async () => {
      try {
        const userId = await sessionEngine.getUserId();
        if (cancelled) return;

        if (!userId) {
          // No session — still activate plugins that don't need a permission
          // (e.g. the home / login screen) so DynamicRouter has routes to
          // render. Plugins with requiredPermission are filtered out automatically.
          const emptyPermissions = new Set<string>();
          await pluginRegistry.activate(emptyPermissions, {
            tenant: {
              user: { userId: '', email: null },
              tenantId: '',
              tenantName: '',
              tenantSlug: '',
              roleId: '',
              roleName: '',
              permissions: emptyPermissions,
              hasPermission: () => false,
            },
            emit: () => {},
          });
          setOrchestratorState(OrchestratorState.Unauthenticated);
          return;
        }

        const { data: userData } = await supabase.auth.getUser();
        await tenantSwitcher.bootstrap(userId, userData.user?.email ?? null);
        if (cancelled) return;

        realtimeSync = new RealtimeSync({
          supabase,
          userId,
          onPermissionsChanged: () => {
            const current = tenantSwitcher.getSnapshot().activeTenant;
            if (current) void tenantSwitcher.switchTo(current.tenantId);
          },
        });
        realtimeSync.subscribe();

        setOrchestratorState(OrchestratorState.Ready);
      } catch (err) {
        // Without this, a failure anywhere in bootstrap (e.g. the
        // permissions RPC erroring) would reject silently — the shell
        // would stay on the loading skeleton forever instead of ever
        // reaching a state the host app can react to, unlike
        // TenantSwitcher.switchTo(), which lands in an ERROR state.
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error('[OrchestratorProvider] bootstrap failed', err);
        setOrchestratorState(OrchestratorState.Unauthenticated);
      }
    })();

    return () => {
      cancelled = true;
      realtimeSync?.unsubscribe();
      pluginRegistry.deactivate();
      eventBus.flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionEngine, tenantSwitcher, supabase]);

  return (
    <OrchestratorStateContext.Provider value={orchestratorState}>
      <TenantSwitcherReactContext.Provider value={tenantSwitcher}>
        <TenantContextReactContext.Provider value={activeTenant}>
          {children}
        </TenantContextReactContext.Provider>
      </TenantSwitcherReactContext.Provider>
    </OrchestratorStateContext.Provider>
  );
}

/**
 * Exposes the top-level `LOADING | UNAUTHENTICATED | READY` state to
 * `AppShellLayout`. Kept as its own context (rather than folded into
 * TenantContext, which is `null` in both LOADING and UNAUTHENTICATED)
 * so the shell can distinguish "still bootstrapping" from "no session".
 */
export const OrchestratorStateContext = React.createContext<OrchestratorState>(
  OrchestratorState.Loading,
);

/**
 * Returns the current top-level Orchestrator readiness state (Loading, Unauthenticated, Ready).
 */
export function useOrchestratorState(): OrchestratorState {
  return React.useContext(OrchestratorStateContext);
}
