import type { SupabaseClient } from '@supabase/supabase-js';
import type { PluginLifecycleContext, PluginManifest } from '../../types/manifest';
import { SwitcherState, type TenantContext, type TenantMembership } from '../../types/context';
import type { EventBus } from '../events/EventBus';
import type { PluginRegistry } from '../registry/PluginRegistry';
import type { SessionEngine } from '../session/SessionEngine';
import { buildNavigationTree, type NavigationTree } from '../router/NavigationBuilder';

export interface TenantSwitcherSnapshot {
  switcherState: SwitcherState;
  activeTenant: TenantContext | null;
  allTenants: TenantMembership[];
  navigationTree: NavigationTree;
  error: Error | null;
}

type Listener = (snapshot: TenantSwitcherSnapshot) => void;

const EMPTY_NAV_TREE: NavigationTree = { main: [], sales: [], integrations: [], settings: [] };

/**
 * Implements the Tenant Switcher State Machine (Subsystem 2). Owns the
 * `IDLE -> SWITCHING -> IDLE | ERROR` lifecycle and guarantees that every
 * step of a full state flush runs, in order, before the new tenant's
 * plugins are activated. This is what prevents Tenant A's cached data
 * from leaking into Tenant B's session.
 */
export class TenantSwitcher {
  private snapshot: TenantSwitcherSnapshot = {
    switcherState: SwitcherState.Idle,
    activeTenant: null,
    allTenants: [],
    navigationTree: EMPTY_NAV_TREE,
    error: null,
  };
  private listeners = new Set<Listener>();

  constructor(
    private readonly sessionEngine: SessionEngine,
    private readonly pluginRegistry: PluginRegistry,
    private readonly eventBus: EventBus,
    private readonly supabase: SupabaseClient,
    /**
     * Router history is host-app-specific (React Router vs Next.js App
     * Router), so TenantSwitcher never imports a router directly. Pass a
     * callback here (e.g. `() => navigate('/', { replace: true })`) to
     * satisfy the "router history cleared" step of a full state flush;
     * omit it if the host handles post-switch navigation itself.
     */
    private readonly onClearRouterHistory?: () => void,
  ) {}

  getSnapshot(): TenantSwitcherSnapshot {
    return this.snapshot;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setSnapshot(partial: Partial<TenantSwitcherSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of this.listeners) listener(this.snapshot);
  }

  /**
   * Initial (non-switch) bootstrap: resolves the user's memberships and
   * activates the initially-resolved tenant. Does not go through the
   * `SWITCHING` state — that's reserved for user-initiated switches on
   * an already-running session.
   */
  async bootstrap(userId: string, userEmail: string | null): Promise<void> {
    const allTenants = await this.sessionEngine.getMemberships(userId);
    const tenantId = this.sessionEngine.resolveTenantId(allTenants);
    const membership = allTenants.find((m) => m.tenantId === tenantId) ?? allTenants[0];

    if (!membership) {
      this.setSnapshot({ allTenants, activeTenant: null, navigationTree: EMPTY_NAV_TREE });
      return;
    }

    const activeTenant = await this.sessionEngine.buildTenantContext(userId, userEmail, membership);
    this.sessionEngine.persistTenantId(activeTenant.tenantId);

    const lifecycleContext: PluginLifecycleContext = {
      tenant: activeTenant,
      emit: (event, payload) => this.eventBus.emit(event, payload),
    };
    const activePlugins = await this.pluginRegistry.activate(activeTenant.permissions, lifecycleContext);
    const navigationTree = buildNavigationTree(activePlugins);

    this.setSnapshot({ allTenants, activeTenant, navigationTree, error: null });
  }

  /**
   * Full switch flow per ARCHITECTURE_ORCHESTRATOR.md Subsystem 2:
   * blocks interaction (`SWITCHING`), flushes every piece of cross-tenant
   * state, re-resolves permissions for the new tenant, re-activates
   * plugins, rebuilds navigation, then returns to `IDLE`. On any failure
   * the state machine lands in `ERROR`, never left stuck in `SWITCHING`.
   */
  async switchTo(tenantId: string): Promise<void> {
    // Re-entrancy guard: TenantSelector only disables its own dropdown
    // while SWITCHING, but switchTo() is also invoked independently by
    // RealtimeSync.onPermissionsChanged. Without this guard, a
    // user-initiated switch and a realtime-triggered refresh could
    // interleave — both would flush the shared EventBus and mutate this
    // snapshot concurrently, and the second call's `previousTenant` could
    // be captured mid-flight from the first, unfinished switch. The
    // architecture's "SWITCHING blocks all user interactions" guarantee
    // needs to be enforced here, not just by whichever UI happens to call
    // switchTo() first.
    if (this.snapshot.switcherState === SwitcherState.Switching) return;

    const previousTenant = this.snapshot.activeTenant;
    this.setSnapshot({ switcherState: SwitcherState.Switching, error: null });

    try {
      const membership = this.snapshot.allTenants.find((m) => m.tenantId === tenantId);
      if (!membership) {
        throw new Error(`[TenantSwitcher] unknown tenantId "${tenantId}" — not in allTenants.`);
      }

      // Step 2: notify every active plugin so it can flush plugin-local state.
      if (previousTenant) {
        const outgoingContext: PluginLifecycleContext = {
          tenant: previousTenant,
          emit: (event, payload) => this.eventBus.emit(event, payload),
        };
        await Promise.all(
          this.pluginRegistry
            .getActivePlugins()
            .map((plugin: PluginManifest) => plugin.onTenantSwitch?.(outgoingContext)),
        );
      }

      // Step 3: flush the UI Event Bus entirely.
      this.eventBus.flush();

      // Step 4 + 5: clear permission cache (implicit — we discard the old
      // TenantContext object entirely) and re-run the Session Engine.
      const { data: userData, error: userError } = await this.supabase.auth.getUser();
      if (userError || !userData.user) {
        throw new Error('[TenantSwitcher] no authenticated user during switch.');
      }
      const nextTenant = await this.sessionEngine.buildTenantContext(
        userData.user.id,
        userData.user.email ?? null,
        membership,
      );
      this.sessionEngine.persistTenantId(nextTenant.tenantId);

      // Step 6: re-run Plugin Registry activation against new permissions.
      const lifecycleContext: PluginLifecycleContext = {
        tenant: nextTenant,
        emit: (event, payload) => this.eventBus.emit(event, payload),
      };
      const activePlugins = await this.pluginRegistry.activate(nextTenant.permissions, lifecycleContext);

      // Step 7: rebuild the navigation tree from the newly active plugins,
      // and let the host app clear its router history / navigate home.
      const navigationTree = buildNavigationTree(activePlugins);
      this.onClearRouterHistory?.();

      this.eventBus.emit('tenant.switched', {
        fromTenantId: previousTenant?.tenantId ?? null,
        toTenantId: nextTenant.tenantId,
      });

      // Step 8: return to IDLE.
      this.setSnapshot({
        switcherState: SwitcherState.Idle,
        activeTenant: nextTenant,
        navigationTree,
        error: null,
      });
    } catch (err) {
      this.setSnapshot({
        switcherState: SwitcherState.Error,
        error: err instanceof Error ? err : new Error(String(err)),
      });
    }
  }
}
