import React, { ComponentType, ReactNode } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * NOTE ON SOURCE-OF-TRUTH SHAPES:
 * `setup/plugins/auth/supabase/migrations/0001_auth_schema.sql` and
 * `0003_auth_main_functions.sql` were not available at implementation time.
 * The shapes below follow the architecture spec's stated contract
 * (`main_auth_get_my_permissions` returns rows of `{ permission_id: string }`,
 * consumed here as an O(1) `Set<string>`) and standard multi-tenant naming
 * (`tenant_id`, `role_id`, `user_id`). If the actual migration files use
 * different column names, update `SessionEngine.ts`'s RPC mapping and these
 * two interfaces together — they are the only two places tenant/permission
 * shape is assumed.
 */
/** A single tenant membership the current user belongs to. */
interface TenantMembership {
    tenantId: string;
    tenantName: string;
    tenantSlug: string;
    roleId: string;
    roleName: string;
}
/** Identity of the authenticated user, independent of active tenant. */
interface UserContext {
    userId: string;
    email: string | null;
}
/**
 * O(1) permission lookup for the active tenant. Always a Set — never an
 * array requiring `.includes()`, per the architecture's performance rule.
 */
interface PermissionContext {
    permissions: ReadonlySet<string>;
    hasPermission: (permission: string) => boolean;
}
/**
 * Immutable, read-only context exposed to every plugin. Produced by
 * SessionEngine, deep-frozen before being handed to any plugin code.
 * Plugins may read every field but cannot mutate this object — attempting
 * to assign a property throws in strict mode because it is `Object.freeze`d.
 */
interface TenantContext {
    readonly user: Readonly<UserContext>;
    readonly tenantId: string;
    readonly tenantName: string;
    readonly tenantSlug: string;
    readonly roleId: string;
    readonly roleName: string;
    readonly permissions: ReadonlySet<string>;
    readonly hasPermission: (permission: string) => boolean;
}
/** Lifecycle state of the Tenant Switcher State Machine. */
declare enum SwitcherState {
    Idle = "IDLE",
    Switching = "SWITCHING",
    Error = "ERROR"
}
/** Top-level readiness state surfaced to AppShellLayout. */
declare enum OrchestratorState {
    Loading = "LOADING",
    Unauthenticated = "UNAUTHENTICATED",
    Ready = "READY"
}

/**
 * Typed registry of every UI Event Bus event name to its payload shape.
 * Extend this map when a new plugin needs to emit/listen to a new event —
 * never emit an ad-hoc string not present here, since `EventBus.on/emit`
 * are generic over `keyof UIEventMap` and will fail to compile otherwise.
 */
interface UIEventMap {
    /** Fired by TenantSwitcher after a tenant switch completes successfully. */
    'tenant.switched': {
        fromTenantId: string | null;
        toTenantId: string;
    };
    /** Fired by the Razorpay plugin when its payment modal opens. */
    'payment.modal.opened': {
        orderId: string;
        amount: number;
        currency: string;
    };
    /** Fired by the Razorpay plugin when a payment capture succeeds. */
    'payment.captured': {
        orderId: string;
        paymentId: string;
        amount: number;
    };
    /** Fired by DynamicRouter/Sidebar when a nav item is clicked. */
    'navigation.item.clicked': {
        pluginId: string;
        path: string;
    };
    /** Fired by the Theme plugin when the active theme changes. */
    'theme.changed': {
        themeId: string;
    };
    /** Fired when a new order is created (client-side notice; durable side
     * effects go through BackendTriggerBridge, not this event). */
    'order.created': {
        orderId: string;
        tenantId: string;
    };
    /** Fired when a plugin's route or slot contribution throws and is caught
     * by a PluginErrorBoundary, so other UI (e.g. a notifications widget)
     * can react without importing the failing plugin. */
    'plugin.error': {
        pluginId: string;
        message: string;
    };
}
/** Generic response shape returned by BackendTriggerBridge.trigger(). */
interface BackendTriggerPayload<T = unknown> {
    data: T | null;
    error: Error | null;
}

/**
 * Which top-level section of the sidebar a nav item belongs to.
 * Extend this union as new sections are introduced; the Router groups
 * strictly by these values, so an unknown section is dropped silently
 * by NavigationBuilder rather than crashing the shell.
 */
type NavigationSection = 'main' | 'sales' | 'integrations' | 'settings';
/**
 * A single sidebar entry contributed by a plugin manifest.
 */
interface NavigationItem {
    /** Owning plugin id, used for de-duplication and error attribution. */
    pluginId: string;
    /** Display label shown in the sidebar. */
    label: string;
    /** Icon name/key resolved by the host app's icon registry. */
    icon: string;
    /** Route path this nav item links to (must match a `routes[]` entry). */
    path: string;
    /** Which sidebar section this item is grouped under. */
    section: NavigationSection;
    /** Ascending sort priority within its section. Lower renders first. */
    order: number;
}
/**
 * A single route entry contributed by a plugin. Mounted by DynamicRouter,
 * always wrapped in PluginErrorBoundary + PermissionGate.
 */
interface PluginRoute {
    /** Path pattern, e.g. '/orders/:orderId'. Matches host router conventions. */
    path: string;
    /** Component rendered for this route. */
    component: ComponentType;
    /** Permission required to view this route. Re-checked at render time. */
    requiredPermission?: string;
    /** Optional exact-match flag for routers that distinguish exact vs prefix. */
    exact?: boolean;
}
/**
 * A component a plugin injects into a named UI extension socket
 * (see PluginSlot / SlotRegistry).
 */
interface PluginSlotContribution {
    /** Owning plugin id. */
    pluginId: string;
    /** Name of the socket to render into, e.g. 'dashboard.metric_cards'. */
    slotName: string;
    /** Component rendered inside the socket. Receives no required props. */
    component: ComponentType<Record<string, never>>;
    /** Ascending sort priority among contributors to the same slot. */
    order: number;
    /** Optional fine-grained permission gate for this specific contribution. */
    requiredPermission?: string;
}
/**
 * Declares that a plugin listens to a UI Bus event.
 */
interface EventListenerRegistration<K extends keyof UIEventMap = keyof UIEventMap> {
    /** Event name from the typed UIEventMap registry. */
    event: K;
    /** Handler invoked with the event's typed payload. */
    handler: (payload: UIEventMap[K]) => void | Promise<void>;
}
/**
 * Declares a backend workflow (Supabase Edge Function) a plugin may invoke
 * via the BackendTriggerBridge. Purely documentation/introspection metadata;
 * the actual call is made through `BackendTriggerBridge.trigger()`.
 */
interface BackendTriggerDeclaration {
    /** Name of the Supabase Edge Function this plugin calls. */
    functionName: string;
    /** Short human-readable description of what the trigger does. */
    description: string;
}
/**
 * Context object passed into plugin lifecycle hooks (onInit, onTenantSwitch).
 * Deliberately narrow: plugins get read access to tenant state and the
 * event bus, nothing else.
 */
interface PluginLifecycleContext {
    tenant: TenantContext;
    emit: <K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]) => void;
}
/**
 * The single contract every plugin exports. Everything except `id`, `name`,
 * and `version` is optional — a plugin may contribute only types, only
 * routes, only slots, or any combination.
 */
interface PluginManifest {
    /** Unique slug, e.g. 'razorpay', 'whatsapp', 'theme'. */
    id: string;
    /** Human-readable display name. */
    name: string;
    /** Semantic version string, e.g. '1.4.0'. */
    version: string;
    /** IDs of other plugins that must be activated (and initialized) first. */
    dependsOn?: string[];
    /** Permission key required to activate this plugin. Omit to always activate. */
    requiredPermission?: string;
    /** Sidebar navigation entry contributed by this plugin. */
    navItem?: NavigationItem;
    /** Route entries this plugin mounts. */
    routes?: PluginRoute[];
    /** UI slot contributions this plugin makes. */
    slots?: PluginSlotContribution[];
    events?: {
        /** Event names this plugin publishes on the UI Bus. */
        emits?: Array<keyof UIEventMap>;
        /** UI Bus event subscriptions this plugin registers on init. */
        listens?: EventListenerRegistration[];
    };
    /** Backend Edge Function calls this plugin may initiate. */
    backendTriggers?: BackendTriggerDeclaration[];
    /** Async setup hook run after dependency resolution, in topo order. */
    onInit?: (ctx: PluginLifecycleContext) => Promise<void>;
    /** Hook called when the user switches tenant; flush plugin-local state here. */
    onTenantSwitch?: (ctx: PluginLifecycleContext) => Promise<void>;
    /** Cleanup hook called on deactivation, in reverse topo order. */
    onDeactivate?: () => void;
}
/** Convenience alias used by components that just need "some children". */
type PluginChildren = ReactNode;

interface KnownTenantSlug {
    tenantId: string;
    slug: string;
}
interface SessionEngineConfig {
    supabase: SupabaseClient;
    /** Full list of tenant slugs known to this deployment, used to resolve
     * the active tenant from a URL subdomain (Subsystem 1, priority 1). */
    knownTenantSlugs: KnownTenantSlug[];
    /** Current location, injected so this class stays testable outside a
     * browser (falls back to `window.location` when omitted). */
    location?: {
        hostname: string;
        pathname: string;
    };
}
/**
 * Bootstraps identity + tenant + permissions for the active session.
 * Implements Subsystem 1 of ARCHITECTURE_ORCHESTRATOR.md: resolves the
 * active tenant in strict priority order, fetches permissions via the
 * `00_auth` RPC, and exposes an immutable TenantContext.
 */
declare class SessionEngine {
    private readonly config;
    constructor(config: SessionEngineConfig);
    /**
     * Resolves the active tenant id using, in order: URL subdomain, route
     * path param (`/t/:tenantSlug`), `localStorage.lastTenantId`, then the
     * user's first membership as a final fallback.
     */
    resolveTenantId(memberships: TenantMembership[]): string | null;
    /** Persists the resolved tenant id so the next session bootstrap can
     * fall back to it if no subdomain/path param is present. */
    persistTenantId(tenantId: string): void;
    /**
     * Confirms the authenticated user's identity via Supabase. Returns
     * `null` if there is no valid session (caller should render
     * `OrchestratorState.Unauthenticated`).
     */
    getUserId(): Promise<string | null>;
    /**
     * Fetches every tenant the user belongs to, by querying `00_auth.members`
     * directly. Used both for initial tenant resolution and for populating
     * the Tenant Switcher's `allTenants` list.
     */
    getMemberships(userId: string): Promise<TenantMembership[]>;
    /**
     * Calls `00_auth.main_auth_get_my_permissions(tenant_id)` and builds a
     * frozen `TenantContext`. The RPC returns rows of `{ permission_id }`;
     * they are collapsed into a `Set<string>` for O(1) `hasPermission`
     * lookups rather than an array requiring `.includes()`.
     */
    buildTenantContext(userId: string, userEmail: string | null, membership: TenantMembership): Promise<TenantContext>;
}

interface RealtimeSyncConfig {
    supabase: SupabaseClient;
    userId: string;
    onPermissionsChanged: () => void;
}
/**
 * Subscribes to real-time changes on `00_auth.members` (filtered to the
 * current user) and `00_auth.role_permissions`. Any insert/update/delete
 * on either invokes `onPermissionsChanged`, which the Session Engine uses
 * to refetch permissions and trigger a Plugin Registry re-evaluation —
 * this is what makes permission revocation propagate within seconds
 * instead of waiting for the user's next page refresh. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 1.
 */
declare class RealtimeSync {
    private readonly config;
    private membersChannel;
    private rolePermissionsChannel;
    constructor(config: RealtimeSyncConfig);
    subscribe(): void;
    /** Removes both channels cleanly. Must be called on session teardown
     * (component unmount, sign-out, or before re-subscribing) to prevent
     * duplicate subscriptions and memory leaks. */
    unsubscribe(): void;
}

/**
 * Returns the active, read-only `TenantContext` for the current tenant.
 * Throws if called outside an `OrchestratorProvider` tree, since a
 * plugin operating without a resolved tenant context would otherwise
 * silently read `undefined` permissions and behave as if unauthorized.
 */
declare function useTenantContext(): Readonly<TenantContext>;

type UnsubscribeFn = () => void;
type Handler<K extends keyof UIEventMap> = (payload: UIEventMap[K]) => void | Promise<void>;
/**
 * In-memory, synchronous/reactive typed pub/sub for same-browser-session
 * cross-plugin UI coordination. This is NOT durable and does not survive
 * a page reload or browser close — durable workflows go through
 * BackendTriggerBridge instead. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 6.
 */
declare class EventBus {
    private listeners;
    /**
     * Registers a handler for `event`. Returns an unsubscribe function.
     * Prefer `useEventBus()` inside React components — it auto-unsubscribes
     * on unmount. Call this directly only from non-component code (e.g. a
     * plugin's `onInit` hook), and remember to call the returned unsubscribe
     * from `onDeactivate`.
     */
    on<K extends keyof UIEventMap>(event: K, handler: Handler<K>): UnsubscribeFn;
    /** Removes a specific handler for `event`, if registered. */
    off<K extends keyof UIEventMap>(event: K, handler: Handler<K>): void;
    /**
     * Synchronously invokes every registered handler for `event`. Handlers
     * may themselves be async; their returned promise (if any) is awaited
     * and any rejection is caught and logged so one bad plugin listener
     * cannot break other listeners or the emitter.
     */
    emit<K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]): void;
    /**
     * Removes every listener for every event. Called by TenantSwitcher on
     * every tenant switch (Subsystem 2: full state flush) so Tenant A's
     * plugin listeners can never fire on Tenant B's data.
     */
    flush(): void;
}
/**
 * Singleton instance shared across the whole shell. Plugins never
 * construct their own EventBus — they receive `emit`/`on` via
 * `useEventBus()` or `PluginLifecycleContext.emit`, both backed by this
 * one instance, so cross-plugin coordination actually works.
 */
declare const eventBus: EventBus;

type PluginManifestFactory = () => Promise<{
    manifest: PluginManifest;
}>;
/**
 * Resolves plugin manifest factories (typically `() => import('./plugin')`)
 * and caches the resolved manifest per plugin `id`, so re-activating a
 * plugin (e.g. after a tenant switch grants the same permission again)
 * never re-triggers the async chunk load. The cache is bounded by the
 * number of registered plugin factories — it cannot grow unboundedly.
 */
declare class LazyLoader {
    private cache;
    private pending;
    /**
     * Resolves the manifest for `id` using `factory`, caching the result.
     * Concurrent calls for the same `id` while a load is in flight share the
     * same in-flight promise instead of triggering duplicate chunk loads.
     */
    load(id: string, factory: PluginManifestFactory): Promise<PluginManifest>;
    /** Returns the cached manifest for `id`, if already resolved. */
    get(id: string): PluginManifest | undefined;
    /** Number of manifests currently cached — bounded by registered plugins. */
    get size(): number;
}

/**
 * Statically declared, always-in-the-main-bundle descriptor for a plugin.
 * This is what gets registered at build time — it carries just enough
 * metadata (id, requiredPermission, dependsOn) to decide whether the
 * plugin should activate for a tenant, WITHOUT importing the plugin's
 * actual code. The real `PluginManifest` (routes, slots, components) is
 * only loaded via `loader` once the plugin is confirmed active, keeping
 * unpermitted plugins out of the loaded JS entirely.
 */
interface PluginCatalogEntry {
    id: string;
    requiredPermission?: string;
    dependsOn?: string[];
    loader: PluginManifestFactory;
}
/**
 * Holds the global plugin catalog and the currently active, initialized
 * set of plugin manifests. Filters by permission, resolves dependency
 * order, lazy-loads, and runs lifecycle hooks. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 3.
 */
declare class PluginRegistry {
    private catalog;
    private lazyLoader;
    private activePlugins;
    private activeIds;
    private listeners;
    private eventUnsubscribesByPluginId;
    /** Subscribes to changes in the active plugin set (activate/deactivate).
     * Backs `useActivePlugins()` so DynamicRouter and PluginSlot re-render
     * whenever the permitted plugin set changes (e.g. after a tenant switch). */
    subscribe(listener: (plugins: PluginManifest[]) => void): () => void;
    private notify;
    /** Adds entries to the global catalog. Safe to call multiple times. */
    register(entries: PluginCatalogEntry[]): void;
    /**
     * Filters the catalog by `permissions`, resolves dependency order,
     * lazy-loads each activated plugin's real manifest, and calls `onInit`
     * on each in topological (dependency-first) order. Deactivates any
     * previously active plugin no longer in the newly activated set,
     * calling `onDeactivate` on it first.
     */
    activate(permissions: ReadonlySet<string>, lifecycleContext: PluginLifecycleContext): Promise<PluginManifest[]>;
    /** Calls `onDeactivate()` on every active plugin, in reverse topo order,
     * and tears down every slot contribution and event listener it registered. */
    deactivate(): void;
    /** Returns the currently active, initialized plugin manifests. */
    getActivePlugins(): PluginManifest[];
}
/** Singleton shared across the whole shell — plugins are registered once
 * at app startup and activated/re-activated on every session or tenant
 * change through this one instance. */
declare const pluginRegistry: PluginRegistry;

type NavigationTree = Record<NavigationSection, NavigationItem[]>;
/**
 * Pure function: takes the currently active plugin manifests and returns
 * a `NavigationTree` grouped by `navItem.section` and sorted by
 * `navItem.order` ascending within each section. Plugins with no
 * `navItem` are skipped gracefully — they simply contribute no sidebar
 * entry. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 4.
 */
declare function buildNavigationTree(activePlugins: PluginManifest[]): NavigationTree;

interface TenantSwitcherSnapshot {
    switcherState: SwitcherState;
    activeTenant: TenantContext | null;
    allTenants: TenantMembership[];
    navigationTree: NavigationTree;
    error: Error | null;
}
type Listener$1 = (snapshot: TenantSwitcherSnapshot) => void;
/**
 * Implements the Tenant Switcher State Machine (Subsystem 2). Owns the
 * `IDLE -> SWITCHING -> IDLE | ERROR` lifecycle and guarantees that every
 * step of a full state flush runs, in order, before the new tenant's
 * plugins are activated. This is what prevents Tenant A's cached data
 * from leaking into Tenant B's session.
 */
declare class TenantSwitcher {
    private readonly sessionEngine;
    private readonly pluginRegistry;
    private readonly eventBus;
    private readonly supabase;
    /**
     * Router history is host-app-specific (React Router vs Next.js App
     * Router), so TenantSwitcher never imports a router directly. Pass a
     * callback here (e.g. `() => navigate('/', { replace: true })`) to
     * satisfy the "router history cleared" step of a full state flush;
     * omit it if the host handles post-switch navigation itself.
     */
    private readonly onClearRouterHistory?;
    private snapshot;
    private listeners;
    constructor(sessionEngine: SessionEngine, pluginRegistry: PluginRegistry, eventBus: EventBus, supabase: SupabaseClient, 
    /**
     * Router history is host-app-specific (React Router vs Next.js App
     * Router), so TenantSwitcher never imports a router directly. Pass a
     * callback here (e.g. `() => navigate('/', { replace: true })`) to
     * satisfy the "router history cleared" step of a full state flush;
     * omit it if the host handles post-switch navigation itself.
     */
    onClearRouterHistory?: (() => void) | undefined);
    getSnapshot(): TenantSwitcherSnapshot;
    subscribe(listener: Listener$1): () => void;
    private setSnapshot;
    /**
     * Initial (non-switch) bootstrap: resolves the user's memberships and
     * activates the initially-resolved tenant. Does not go through the
     * `SWITCHING` state — that's reserved for user-initiated switches on
     * an already-running session.
     */
    bootstrap(userId: string, userEmail: string | null): Promise<void>;
    /**
     * Full switch flow per ARCHITECTURE_ORCHESTRATOR.md Subsystem 2:
     * blocks interaction (`SWITCHING`), flushes every piece of cross-tenant
     * state, re-resolves permissions for the new tenant, re-activates
     * plugins, rebuilds navigation, then returns to `IDLE`. On any failure
     * the state machine lands in `ERROR`, never left stuck in `SWITCHING`.
     */
    switchTo(tenantId: string): Promise<void>;
}

interface UseTenantSwitcherResult {
    activeTenant: TenantContext | null;
    allTenants: TenantMembership[];
    navigationTree: NavigationTree;
    switcherState: SwitcherState;
    error: Error | null;
    switchTo: (tenantId: string) => Promise<void>;
}
/**
 * Returns the live tenant-switching state plus a `switchTo` action.
 * Re-renders whenever the underlying `TenantSwitcher` state machine
 * transitions (e.g. IDLE -> SWITCHING -> IDLE), via `useSyncExternalStore`
 * so updates are safe under concurrent rendering.
 */
declare function useTenantSwitcher(): UseTenantSwitcherResult;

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
declare function useNavigationTree(): NavigationTree;

/** Minimal shape DependencyGraph needs — satisfied by both the lightweight
 * catalog descriptor (pre-load) and the full PluginManifest (post-load). */
interface DependencyNode {
    id: string;
    dependsOn?: string[];
}
/**
 * Topologically sorts an already permission-filtered set of plugin
 * descriptors by their `dependsOn` relationships, using Kahn's BFS
 * algorithm. Throws a descriptive error naming the offending plugins if
 * a circular dependency is detected, rather than silently dropping
 * plugins or infinite-looping.
 *
 * A `dependsOn` reference to a plugin ID that is not present in `manifests`
 * (not installed, or not permitted for this tenant) is treated as an
 * unresolved dependency: the dependent plugin is excluded from the sorted
 * output, matching "dependent plugin is deactivated with a clear
 * developer error" from ARCHITECTURE_ORCHESTRATOR.md Subsystem 3.
 */
declare function topologicalSort<T extends DependencyNode>(manifests: T[]): T[];

/**
 * Assembles React Router `<Routes>` purely from active plugin manifests'
 * `routes[]` entries — nothing is hardcoded. Each mounted route is
 * wrapped in `<PluginErrorBoundary><PermissionGate>` so an unauthorized
 * or crashing route degrades to a fallback without affecting navigation
 * or sibling routes. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 4.
 */
declare function DynamicRouter(): React.JSX.Element;

interface PermissionGateProps {
    /** Permission key to re-check at render time. Omit to always allow. */
    permission?: string;
    /** Rendered when the permission check fails. Defaults to NoAccessBanner. */
    fallback?: React.ReactNode;
    children: React.ReactNode;
}
/**
 * Default fallback shown when a permission check fails and no custom
 * `fallback` was supplied. Deliberately plain/unstyled by any plugin so
 * it renders correctly even if Theme itself is unavailable.
 */
declare function NoAccessBanner(): React.JSX.Element;
/**
 * Re-checks `permission` against the live `TenantContext` at render time
 * — not just at Plugin Registry activation time — so a mid-session
 * permission revocation (propagated via RealtimeSync) hides the content
 * immediately without waiting for a route change. Never throws; always
 * renders either `children` or a fallback.
 */
declare function PermissionGate({ permission, fallback, children, }: PermissionGateProps): React.JSX.Element;

type Listener = () => void;
declare class SlotRegistry {
    private slots;
    private listeners;
    private cache;
    /** Adds a contribution to its declared slot. */
    register(contribution: PluginSlotContribution): void;
    /** Removes every contribution a given plugin made to `slotName`. */
    unregister(pluginId: string, slotName: string): void;
    /**
     * Returns the contributions to `slotName` that pass `permissions`'
     * check (contributions with no `requiredPermission` always pass),
     * sorted by `order` ascending. Result is cached per `(slotName,
     * permissions reference)` pair and only recomputed when contributions
     * change or a different `permissions` set is passed — this keeps the
     * array reference stable across re-renders so `useSyncExternalStore`
     * consumers don't re-render on every read.
     */
    getContributions(slotName: string, permissions: ReadonlySet<string>): PluginSlotContribution[];
    /** Subscribes to any registration/unregistration across all slots. */
    subscribe(listener: Listener): () => void;
    private notify;
}
/** Singleton shared across the shell — plugins register slot
 * contributions here during activation; components read them via
 * `<PluginSlot />` or `useSlotContributions()`. */
declare const slotRegistry: SlotRegistry;

interface PluginSlotProps {
    /** Socket name, e.g. 'dashboard.metric_cards'. See the standard slot
     * names table in ARCHITECTURE_ORCHESTRATOR.md Subsystem 5. */
    name: string;
}
/**
 * Renders every permitted, ordered contribution registered for `name`.
 * Each contribution is wrapped in its own `<PluginErrorBoundary />` so
 * one crashing widget cannot take down its neighbors in the same socket.
 * Renders nothing at all — not even a wrapper element — when there are
 * no contributions, so host layouts never see an empty `<div>`.
 */
declare function PluginSlot({ name }: PluginSlotProps): React.JSX.Element | null;

/**
 * Returns the permission-filtered, order-sorted contributions currently
 * registered for `slotName`, re-rendering whenever the active plugin set
 * changes (e.g. a plugin registers/unregisters a contribution after a
 * tenant switch). Returns an empty array when no tenant session is active
 * (Loading or Unauthenticated state) so the shell renders safely.
 */
declare function useSlotContributions(slotName: string): PluginSlotContribution[];

/**
 * The durable, server-side half of the Dual Event Channel System.
 * Any workflow that must survive a browser close (WhatsApp send, PDF
 * receipt generation, email) goes through here, never through the
 * in-memory EventBus. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 6.
 */
declare class BackendTriggerBridge {
    private readonly supabase;
    constructor(supabase: SupabaseClient);
    /**
     * Invokes a Supabase Edge Function by name with `payload` as its body.
     * Never throws — network and function errors alike are captured into
     * the returned `{ data, error }` shape so callers don't need try/catch
     * at every call site.
     */
    trigger<T = unknown>(fnName: string, payload: unknown): Promise<BackendTriggerPayload<T>>;
}

interface UseEventBusResult {
    emit: <K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]) => void;
    on: <K extends keyof UIEventMap>(event: K, handler: (payload: UIEventMap[K]) => void | Promise<void>) => void;
}
/**
 * React hook giving a component `emit`/`on` bound to the shared EventBus
 * singleton. Every subscription made through the `on()` returned here is
 * tracked and automatically unsubscribed when the component unmounts, so
 * plugin components never need to manage EventBus cleanup by hand.
 */
declare function useEventBus(): UseEventBusResult;

interface PluginErrorBoundaryProps {
    pluginId: string;
    /** Optional human-readable name for display; falls back to pluginId. */
    pluginName?: string;
    children: React.ReactNode;
}
interface PluginErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}
/**
 * Wraps a single plugin route, slot contribution, or widget so that an
 * unhandled render exception is contained to that boundary. The shell,
 * navigation, and every sibling plugin keep operating unaffected.
 * See ARCHITECTURE_ORCHESTRATOR.md Subsystem 7.
 */
declare class PluginErrorBoundary extends React.Component<PluginErrorBoundaryProps, PluginErrorBoundaryState> {
    state: PluginErrorBoundaryState;
    static getDerivedStateFromError(error: Error): PluginErrorBoundaryState;
    componentDidCatch(error: Error, info: React.ErrorInfo): void;
    private handleRetry;
    render(): React.ReactNode;
}

interface FallbackUIProps {
    pluginName: string;
    error: Error | null;
    onRetry: () => void;
}
/**
 * Degraded-state card shown inside a PluginErrorBoundary when a plugin
 * throws. Deliberately uses inline styles only — never imports from the
 * Theme plugin or any other plugin, so it can render even if Theme
 * itself is the plugin that crashed.
 */
declare function FallbackUI({ pluginName, error, onRetry }: FallbackUIProps): React.JSX.Element;

interface OrchestratorProviderProps {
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
declare function OrchestratorProvider({ supabase, pluginCatalog, knownTenantSlugs, onClearRouterHistory, children, }: OrchestratorProviderProps): React.JSX.Element;
/**
 * Returns the current top-level Orchestrator readiness state (Loading, Unauthenticated, Ready).
 */
declare function useOrchestratorState(): OrchestratorState;

type LinkComponent = React.ComponentType<{
    to: string;
    children: React.ReactNode;
    className?: string;
}>;
interface AppShellLayoutProps {
    /** Router-agnostic link component — pass Next.js `<Link>` or React
     * Router's `<Link>`. Defaults to a plain `<a>`. */
    LinkComponent?: LinkComponent;
    header?: React.ReactNode;
    headerRight?: React.ReactNode;
    children: React.ReactNode;
}
/**
 * Root portal shell layout. Reads OrchestratorState only.
 * Never hardcodes nav items — those come exclusively from plugin manifests.
 */
declare function AppShellLayout({ LinkComponent, header, headerRight, children, }: AppShellLayoutProps): React.JSX.Element | null;

/**
 * Dropdown listing every tenant the current user belongs to. Selecting
 * one calls `useTenantSwitcher().switchTo(tenantId)`. All items disable
 * and a spinner shows while `switcherState === SWITCHING`, so the user
 * cannot start a second switch mid-flight. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 2.
 */
declare function TenantSelector(): React.JSX.Element;

export { AppShellLayout, type AppShellLayoutProps, BackendTriggerBridge, type BackendTriggerDeclaration, type BackendTriggerPayload, type DependencyNode, DynamicRouter, EventBus, type EventListenerRegistration, FallbackUI, type FallbackUIProps, type KnownTenantSlug, LazyLoader, type LinkComponent, type NavigationItem, type NavigationSection, type NavigationTree, NoAccessBanner, OrchestratorProvider, type OrchestratorProviderProps, OrchestratorState, type PermissionContext, PermissionGate, type PermissionGateProps, type PluginCatalogEntry, type PluginChildren, PluginErrorBoundary, type PluginErrorBoundaryProps, type PluginLifecycleContext, type PluginManifest, type PluginManifestFactory, PluginRegistry, type PluginRoute, PluginSlot, type PluginSlotContribution, type PluginSlotProps, RealtimeSync, type RealtimeSyncConfig, SessionEngine, type SessionEngineConfig, SlotRegistry, SwitcherState, type TenantContext, type TenantMembership, TenantSelector, TenantSwitcher, type TenantSwitcherSnapshot, type UIEventMap, type UnsubscribeFn, type UseEventBusResult, type UseTenantSwitcherResult, type UserContext, buildNavigationTree, eventBus, pluginRegistry, slotRegistry, topologicalSort, useEventBus, useNavigationTree, useOrchestratorState, useSlotContributions, useTenantContext, useTenantSwitcher };
