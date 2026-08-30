"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AppShellLayout: () => AppShellLayout,
  BackendTriggerBridge: () => BackendTriggerBridge,
  DynamicRouter: () => DynamicRouter,
  EventBus: () => EventBus,
  FallbackUI: () => FallbackUI,
  LazyLoader: () => LazyLoader,
  NoAccessBanner: () => NoAccessBanner,
  OrchestratorProvider: () => OrchestratorProvider,
  OrchestratorState: () => OrchestratorState,
  PermissionGate: () => PermissionGate,
  PluginErrorBoundary: () => PluginErrorBoundary,
  PluginRegistry: () => PluginRegistry,
  PluginSlot: () => PluginSlot,
  RealtimeSync: () => RealtimeSync,
  SessionEngine: () => SessionEngine,
  SlotRegistry: () => SlotRegistry,
  SwitcherState: () => SwitcherState,
  TenantSelector: () => TenantSelector,
  TenantSwitcher: () => TenantSwitcher,
  buildNavigationTree: () => buildNavigationTree,
  eventBus: () => eventBus,
  pluginRegistry: () => pluginRegistry,
  slotRegistry: () => slotRegistry,
  topologicalSort: () => topologicalSort,
  useEventBus: () => useEventBus,
  useNavigationTree: () => useNavigationTree,
  useOrchestratorState: () => useOrchestratorState,
  useSlotContributions: () => useSlotContributions,
  useTenantContext: () => useTenantContext,
  useTenantSwitcher: () => useTenantSwitcher
});
module.exports = __toCommonJS(index_exports);

// src/types/context.ts
var SwitcherState = /* @__PURE__ */ ((SwitcherState2) => {
  SwitcherState2["Idle"] = "IDLE";
  SwitcherState2["Switching"] = "SWITCHING";
  SwitcherState2["Error"] = "ERROR";
  return SwitcherState2;
})(SwitcherState || {});
var OrchestratorState = /* @__PURE__ */ ((OrchestratorState2) => {
  OrchestratorState2["Loading"] = "LOADING";
  OrchestratorState2["Unauthenticated"] = "UNAUTHENTICATED";
  OrchestratorState2["Ready"] = "READY";
  return OrchestratorState2;
})(OrchestratorState || {});

// src/core/session/SessionEngine.ts
var LAST_TENANT_STORAGE_KEY = "lastTenantId";
var SessionEngine = class {
  constructor(config) {
    this.config = config;
  }
  /**
   * Resolves the active tenant id using, in order: URL subdomain, route
   * path param (`/t/:tenantSlug`), `localStorage.lastTenantId`, then the
   * user's first membership as a final fallback.
   */
  resolveTenantId(memberships) {
    const location = this.config.location ?? window.location;
    const hostname = location.hostname;
    const subdomain = hostname.split(".")[0];
    const bySubdomain = this.config.knownTenantSlugs.find((t) => t.slug === subdomain);
    if (bySubdomain) return bySubdomain.tenantId;
    const pathMatch = /^\/t\/([^/]+)/.exec(location.pathname);
    if (pathMatch) {
      const slug = pathMatch[1];
      const byPath = this.config.knownTenantSlugs.find((t) => t.slug === slug);
      if (byPath) return byPath.tenantId;
    }
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(LAST_TENANT_STORAGE_KEY);
      if (stored && memberships.some((m) => m.tenantId === stored)) return stored;
    }
    return memberships[0]?.tenantId ?? null;
  }
  /** Persists the resolved tenant id so the next session bootstrap can
   * fall back to it if no subdomain/path param is present. */
  persistTenantId(tenantId) {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LAST_TENANT_STORAGE_KEY, tenantId);
    }
  }
  /**
   * Confirms the authenticated user's identity via Supabase. Returns
   * `null` if there is no valid session (caller should render
   * `OrchestratorState.Unauthenticated`).
   */
  async getUserId() {
    try {
      const userPromise = this.config.supabase.auth.getUser();
      const timeoutPromise = new Promise(
        (resolve) => setTimeout(() => resolve({ data: { user: null }, error: new Error("Auth timeout") }), 800)
      );
      const { data, error } = await Promise.race([userPromise, timeoutPromise]);
      if (error || !data?.user) return null;
      return data.user.id;
    } catch {
      return null;
    }
  }
  /**
   * Fetches every tenant the user belongs to, by querying `00_auth.members`
   * directly. Used both for initial tenant resolution and for populating
   * the Tenant Switcher's `allTenants` list.
   */
  async getMemberships(userId) {
    const { data, error } = await this.config.supabase.schema("00_auth").from("members").select("tenant_id, role_id, tenants(name, slug), roles(name)").eq("user_id", userId);
    if (error || !data) return [];
    return data.map((row) => {
      const tenant = row.tenants;
      const role = row.roles;
      return {
        tenantId: String(row.tenant_id),
        tenantName: tenant?.name ?? "",
        tenantSlug: tenant?.slug ?? "",
        roleId: String(row.role_id),
        roleName: role?.name ?? ""
      };
    });
  }
  /**
   * Calls `00_auth.main_auth_get_my_permissions(tenant_id)` and builds a
   * frozen `TenantContext`. The RPC returns rows of `{ permission_id }`;
   * they are collapsed into a `Set<string>` for O(1) `hasPermission`
   * lookups rather than an array requiring `.includes()`.
   */
  async buildTenantContext(userId, userEmail, membership) {
    const { data, error } = await this.config.supabase.schema("00_auth").rpc("main_auth_get_my_permissions", { target_tenant_id: membership.tenantId });
    if (error) {
      throw new Error(`[SessionEngine] main_auth_get_my_permissions failed: ${error.message}`);
    }
    const rows = data ?? [];
    const permissions = new Set(rows.map((row) => row.permission_id));
    const context = {
      user: Object.freeze({ userId, email: userEmail }),
      tenantId: membership.tenantId,
      tenantName: membership.tenantName,
      tenantSlug: membership.tenantSlug,
      roleId: membership.roleId,
      roleName: membership.roleName,
      permissions,
      hasPermission: (permission) => permissions.has(permission)
    };
    return deepFreeze(context);
  }
};
function deepFreeze(obj) {
  Object.getOwnPropertyNames(obj).forEach((key) => {
    const value = obj[key];
    if (value && typeof value === "object" && !Object.isFrozen(value) && !(value instanceof Set)) {
      deepFreeze(value);
    }
  });
  return Object.freeze(obj);
}

// src/core/session/RealtimeSync.ts
var RealtimeSync = class {
  constructor(config) {
    this.config = config;
    this.membersChannel = null;
    this.rolePermissionsChannel = null;
  }
  subscribe() {
    const { supabase, userId, onPermissionsChanged } = this.config;
    this.membersChannel = supabase.channel(`00_auth:members:${userId}`).on(
      "postgres_changes",
      {
        event: "*",
        schema: "00_auth",
        table: "members",
        filter: `user_id=eq.${userId}`
      },
      () => onPermissionsChanged()
    ).subscribe();
    this.rolePermissionsChannel = supabase.channel("00_auth:role_permissions").on(
      "postgres_changes",
      { event: "*", schema: "00_auth", table: "role_permissions" },
      () => onPermissionsChanged()
    ).subscribe();
  }
  /** Removes both channels cleanly. Must be called on session teardown
   * (component unmount, sign-out, or before re-subscribing) to prevent
   * duplicate subscriptions and memory leaks. */
  unsubscribe() {
    this.membersChannel?.unsubscribe();
    this.rolePermissionsChannel?.unsubscribe();
    this.membersChannel = null;
    this.rolePermissionsChannel = null;
  }
};

// src/core/session/useTenantContext.ts
var import_react = require("react");
var TenantContextReactContext = (0, import_react.createContext)(null);
function useTenantContext() {
  const context = (0, import_react.useContext)(TenantContextReactContext);
  if (!context) {
    throw new Error(
      "[useTenantContext] must be used within an <OrchestratorProvider>. Wrap your app root with <OrchestratorProvider> from @platform/orchestrator."
    );
  }
  return context;
}

// src/core/router/NavigationBuilder.ts
var SECTIONS = ["main", "sales", "integrations", "settings"];
function buildNavigationTree(activePlugins) {
  const tree = { main: [], sales: [], integrations: [], settings: [] };
  const knownSections = new Set(SECTIONS);
  for (const plugin of activePlugins) {
    const navItem = plugin.navItem;
    if (!navItem) continue;
    if (!knownSections.has(navItem.section)) {
      console.error(
        `[NavigationBuilder] plugin "${plugin.id}" declared navItem.section "${navItem.section}", which is not a recognized NavigationSection. This nav item was dropped.`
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

// src/core/switcher/TenantSwitcher.ts
var EMPTY_NAV_TREE = { main: [], sales: [], integrations: [], settings: [] };
var TenantSwitcher = class {
  constructor(sessionEngine, pluginRegistry2, eventBus2, supabase, onClearRouterHistory) {
    this.sessionEngine = sessionEngine;
    this.pluginRegistry = pluginRegistry2;
    this.eventBus = eventBus2;
    this.supabase = supabase;
    this.onClearRouterHistory = onClearRouterHistory;
    this.snapshot = {
      switcherState: "IDLE" /* Idle */,
      activeTenant: null,
      allTenants: [],
      navigationTree: EMPTY_NAV_TREE,
      error: null
    };
    this.listeners = /* @__PURE__ */ new Set();
  }
  getSnapshot() {
    return this.snapshot;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  setSnapshot(partial) {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of this.listeners) listener(this.snapshot);
  }
  /**
   * Initial (non-switch) bootstrap: resolves the user's memberships and
   * activates the initially-resolved tenant. Does not go through the
   * `SWITCHING` state — that's reserved for user-initiated switches on
   * an already-running session.
   */
  async bootstrap(userId, userEmail) {
    const allTenants = await this.sessionEngine.getMemberships(userId);
    const tenantId = this.sessionEngine.resolveTenantId(allTenants);
    const membership = allTenants.find((m) => m.tenantId === tenantId) ?? allTenants[0];
    if (!membership) {
      this.setSnapshot({ allTenants, activeTenant: null, navigationTree: EMPTY_NAV_TREE });
      return;
    }
    const activeTenant = await this.sessionEngine.buildTenantContext(userId, userEmail, membership);
    this.sessionEngine.persistTenantId(activeTenant.tenantId);
    const lifecycleContext = {
      tenant: activeTenant,
      emit: (event, payload) => this.eventBus.emit(event, payload)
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
  async switchTo(tenantId) {
    if (this.snapshot.switcherState === "SWITCHING" /* Switching */) return;
    const previousTenant = this.snapshot.activeTenant;
    this.setSnapshot({ switcherState: "SWITCHING" /* Switching */, error: null });
    try {
      const membership = this.snapshot.allTenants.find((m) => m.tenantId === tenantId);
      if (!membership) {
        throw new Error(`[TenantSwitcher] unknown tenantId "${tenantId}" \u2014 not in allTenants.`);
      }
      if (previousTenant) {
        const outgoingContext = {
          tenant: previousTenant,
          emit: (event, payload) => this.eventBus.emit(event, payload)
        };
        await Promise.all(
          this.pluginRegistry.getActivePlugins().map((plugin) => plugin.onTenantSwitch?.(outgoingContext))
        );
      }
      this.eventBus.flush();
      const { data: userData, error: userError } = await this.supabase.auth.getUser();
      if (userError || !userData.user) {
        throw new Error("[TenantSwitcher] no authenticated user during switch.");
      }
      const nextTenant = await this.sessionEngine.buildTenantContext(
        userData.user.id,
        userData.user.email ?? null,
        membership
      );
      this.sessionEngine.persistTenantId(nextTenant.tenantId);
      const lifecycleContext = {
        tenant: nextTenant,
        emit: (event, payload) => this.eventBus.emit(event, payload)
      };
      const activePlugins = await this.pluginRegistry.activate(nextTenant.permissions, lifecycleContext);
      const navigationTree = buildNavigationTree(activePlugins);
      this.onClearRouterHistory?.();
      this.eventBus.emit("tenant.switched", {
        fromTenantId: previousTenant?.tenantId ?? null,
        toTenantId: nextTenant.tenantId
      });
      this.setSnapshot({
        switcherState: "IDLE" /* Idle */,
        activeTenant: nextTenant,
        navigationTree,
        error: null
      });
    } catch (err) {
      this.setSnapshot({
        switcherState: "ERROR" /* Error */,
        error: err instanceof Error ? err : new Error(String(err))
      });
    }
  }
};

// src/core/switcher/useTenantSwitcher.ts
var import_react2 = require("react");
var import_react3 = require("react");
var import_react4 = require("react");
var TenantSwitcherReactContext = (0, import_react4.createContext)(null);
function useTenantSwitcher() {
  const switcher = (0, import_react3.useContext)(TenantSwitcherReactContext);
  if (!switcher) {
    throw new Error(
      "[useTenantSwitcher] must be used within an <OrchestratorProvider>. Wrap your app root with <OrchestratorProvider> from @platform/orchestrator."
    );
  }
  const snapshot = (0, import_react2.useSyncExternalStore)(
    (onStoreChange) => switcher.subscribe(onStoreChange),
    () => switcher.getSnapshot(),
    () => switcher.getSnapshot()
  );
  return {
    activeTenant: snapshot.activeTenant,
    allTenants: snapshot.allTenants,
    navigationTree: snapshot.navigationTree,
    switcherState: snapshot.switcherState,
    error: snapshot.error,
    switchTo: (tenantId) => switcher.switchTo(tenantId)
  };
}

// src/core/switcher/useNavigationTree.ts
var import_react5 = require("react");
var EMPTY_NAV_TREE2 = {
  main: [],
  sales: [],
  integrations: [],
  settings: []
};
function useNavigationTree() {
  const switcher = (0, import_react5.useContext)(TenantSwitcherReactContext);
  return (0, import_react5.useSyncExternalStore)(
    (cb) => switcher ? switcher.subscribe(cb) : () => {
    },
    () => switcher?.getSnapshot().navigationTree ?? EMPTY_NAV_TREE2,
    () => EMPTY_NAV_TREE2
  );
}

// src/core/registry/DependencyGraph.ts
function topologicalSort(manifests) {
  const byId = /* @__PURE__ */ new Map();
  for (const manifest of manifests) byId.set(manifest.id, manifest);
  const missingDependency = [];
  const excluded = /* @__PURE__ */ new Set();
  for (const manifest of manifests) {
    for (const depId of manifest.dependsOn ?? []) {
      if (!byId.has(depId)) {
        missingDependency.push(
          `Plugin "${manifest.id}" depends on "${depId}", which is not installed or not permitted for this tenant.`
        );
        excluded.add(manifest.id);
      }
    }
  }
  let cascaded = true;
  while (cascaded) {
    cascaded = false;
    for (const manifest of manifests) {
      if (excluded.has(manifest.id)) continue;
      for (const depId of manifest.dependsOn ?? []) {
        if (excluded.has(depId)) {
          missingDependency.push(
            `Plugin "${manifest.id}" depends on "${depId}", which was deactivated due to an unresolved dependency.`
          );
          excluded.add(manifest.id);
          cascaded = true;
          break;
        }
      }
    }
  }
  if (missingDependency.length > 0) {
    console.error(
      `[PluginRegistry] deactivating plugin(s) with unresolved dependencies:
${missingDependency.join("\n")}`
    );
  }
  const active = manifests.filter((m) => !excluded.has(m.id));
  const activeIds = new Set(active.map((m) => m.id));
  const inDegree = /* @__PURE__ */ new Map();
  const dependents = /* @__PURE__ */ new Map();
  for (const manifest of active) {
    inDegree.set(manifest.id, 0);
    dependents.set(manifest.id, []);
  }
  for (const manifest of active) {
    const deps = (manifest.dependsOn ?? []).filter((id) => activeIds.has(id));
    inDegree.set(manifest.id, deps.length);
    for (const depId of deps) {
      dependents.get(depId).push(manifest.id);
    }
  }
  const queue = [];
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id);
  }
  queue.sort();
  const sorted = [];
  const visited = /* @__PURE__ */ new Set();
  while (queue.length > 0) {
    const id = queue.shift();
    visited.add(id);
    sorted.push(byId.get(id));
    const nextIds = (dependents.get(id) ?? []).slice().sort();
    for (const nextId of nextIds) {
      const remaining = (inDegree.get(nextId) ?? 0) - 1;
      inDegree.set(nextId, remaining);
      if (remaining === 0) queue.push(nextId);
    }
  }
  if (sorted.length !== active.length) {
    const cycleMembers = active.filter((m) => !visited.has(m.id)).map((m) => m.id);
    throw new Error(
      `[PluginRegistry] circular dependency detected among plugin(s): ${cycleMembers.join(", ")}. Check dependsOn[] on each manifest for a cycle.`
    );
  }
  return sorted;
}

// src/core/registry/LazyLoader.ts
var LazyLoader = class {
  constructor() {
    this.cache = /* @__PURE__ */ new Map();
    this.pending = /* @__PURE__ */ new Map();
  }
  /**
   * Resolves the manifest for `id` using `factory`, caching the result.
   * Concurrent calls for the same `id` while a load is in flight share the
   * same in-flight promise instead of triggering duplicate chunk loads.
   */
  async load(id, factory) {
    const cached = this.cache.get(id);
    if (cached) return cached;
    const inFlight = this.pending.get(id);
    if (inFlight) return inFlight;
    const promise = factory().then(({ manifest }) => {
      this.cache.set(id, manifest);
      this.pending.delete(id);
      return manifest;
    }).catch((err) => {
      this.pending.delete(id);
      throw err;
    });
    this.pending.set(id, promise);
    return promise;
  }
  /** Returns the cached manifest for `id`, if already resolved. */
  get(id) {
    return this.cache.get(id);
  }
  /** Number of manifests currently cached — bounded by registered plugins. */
  get size() {
    return this.cache.size;
  }
};

// src/core/slots/SlotRegistry.ts
var SlotRegistry = class {
  constructor() {
    this.slots = /* @__PURE__ */ new Map();
    this.listeners = /* @__PURE__ */ new Set();
    this.cache = /* @__PURE__ */ new Map();
  }
  /** Adds a contribution to its declared slot. */
  register(contribution) {
    const existing = this.slots.get(contribution.slotName) ?? [];
    this.slots.set(contribution.slotName, [...existing, contribution]);
    this.cache.delete(contribution.slotName);
    this.notify();
  }
  /** Removes every contribution a given plugin made to `slotName`. */
  unregister(pluginId, slotName) {
    const existing = this.slots.get(slotName);
    if (!existing) return;
    this.slots.set(
      slotName,
      existing.filter((c) => c.pluginId !== pluginId)
    );
    this.cache.delete(slotName);
    this.notify();
  }
  /**
   * Returns the contributions to `slotName` that pass `permissions`'
   * check (contributions with no `requiredPermission` always pass),
   * sorted by `order` ascending. Result is cached per `(slotName,
   * permissions reference)` pair and only recomputed when contributions
   * change or a different `permissions` set is passed — this keeps the
   * array reference stable across re-renders so `useSyncExternalStore`
   * consumers don't re-render on every read.
   */
  getContributions(slotName, permissions) {
    const cached = this.cache.get(slotName);
    if (cached && cached.permissions === permissions) return cached.result;
    const contributions = this.slots.get(slotName) ?? [];
    const result = contributions.filter((c) => !c.requiredPermission || permissions.has(c.requiredPermission)).slice().sort((a, b) => a.order - b.order);
    this.cache.set(slotName, { permissions, result });
    return result;
  }
  /** Subscribes to any registration/unregistration across all slots. */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify() {
    for (const listener of this.listeners) listener();
  }
};
var slotRegistry = new SlotRegistry();

// src/core/events/EventBus.ts
var EventBus = class {
  constructor() {
    this.listeners = /* @__PURE__ */ new Map();
  }
  /**
   * Registers a handler for `event`. Returns an unsubscribe function.
   * Prefer `useEventBus()` inside React components — it auto-unsubscribes
   * on unmount. Call this directly only from non-component code (e.g. a
   * plugin's `onInit` hook), and remember to call the returned unsubscribe
   * from `onDeactivate`.
   */
  on(event, handler) {
    let set = this.listeners.get(event);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }
  /** Removes a specific handler for `event`, if registered. */
  off(event, handler) {
    this.listeners.get(event)?.delete(handler);
  }
  /**
   * Synchronously invokes every registered handler for `event`. Handlers
   * may themselves be async; their returned promise (if any) is awaited
   * and any rejection is caught and logged so one bad plugin listener
   * cannot break other listeners or the emitter.
   */
  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    for (const handler of Array.from(set)) {
      try {
        const result = handler(payload);
        if (result && typeof result.then === "function") {
          result.catch((err) => {
            console.error(`[EventBus] async handler for "${String(event)}" threw`, err);
          });
        }
      } catch (err) {
        console.error(`[EventBus] handler for "${String(event)}" threw`, err);
      }
    }
  }
  /**
   * Removes every listener for every event. Called by TenantSwitcher on
   * every tenant switch (Subsystem 2: full state flush) so Tenant A's
   * plugin listeners can never fire on Tenant B's data.
   */
  flush() {
    this.listeners.clear();
  }
};
var eventBus = new EventBus();

// src/core/registry/PluginRegistry.ts
var PluginRegistry = class {
  constructor() {
    this.catalog = [];
    this.lazyLoader = new LazyLoader();
    this.activePlugins = [];
    this.activeIds = /* @__PURE__ */ new Set();
    this.listeners = /* @__PURE__ */ new Set();
    this.eventUnsubscribesByPluginId = /* @__PURE__ */ new Map();
  }
  /** Subscribes to changes in the active plugin set (activate/deactivate).
   * Backs `useActivePlugins()` so DynamicRouter and PluginSlot re-render
   * whenever the permitted plugin set changes (e.g. after a tenant switch). */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify() {
    for (const listener of this.listeners) listener(this.activePlugins);
  }
  /** Adds entries to the global catalog. Safe to call multiple times. */
  register(entries) {
    const knownIds = new Set(this.catalog.map((e) => e.id));
    for (const entry of entries) {
      if (knownIds.has(entry.id)) continue;
      this.catalog.push(entry);
      knownIds.add(entry.id);
    }
  }
  /**
   * Filters the catalog by `permissions`, resolves dependency order,
   * lazy-loads each activated plugin's real manifest, and calls `onInit`
   * on each in topological (dependency-first) order. Deactivates any
   * previously active plugin no longer in the newly activated set,
   * calling `onDeactivate` on it first.
   */
  async activate(permissions, lifecycleContext) {
    const eligible = this.catalog.filter(
      (entry) => !entry.requiredPermission || permissions.has(entry.requiredPermission)
    );
    const sortedEntries = topologicalSort(eligible);
    const newlyActive = [];
    for (const entry of sortedEntries) {
      const manifest = await this.lazyLoader.load(entry.id, entry.loader);
      newlyActive.push(manifest);
    }
    const newlyActiveIds = new Set(newlyActive.map((m) => m.id));
    for (const previous of [...this.activePlugins].reverse()) {
      if (!newlyActiveIds.has(previous.id)) {
        previous.onDeactivate?.();
        for (const slot of previous.slots ?? []) {
          slotRegistry.unregister(previous.id, slot.slotName);
        }
        this.eventUnsubscribesByPluginId.get(previous.id)?.forEach((unsub) => unsub());
        this.eventUnsubscribesByPluginId.delete(previous.id);
      }
    }
    for (const manifest of newlyActive) {
      const isNewlyActivated = !this.activeIds.has(manifest.id);
      if (isNewlyActivated) {
        for (const slot of manifest.slots ?? []) {
          slotRegistry.register(slot);
        }
      }
      this.eventUnsubscribesByPluginId.get(manifest.id)?.forEach((unsub) => unsub());
      const unsubscribes = (manifest.events?.listens ?? []).map(
        (registration) => eventBus.on(registration.event, registration.handler)
      );
      this.eventUnsubscribesByPluginId.set(manifest.id, unsubscribes);
      if (isNewlyActivated) {
        await manifest.onInit?.(lifecycleContext);
      }
    }
    this.activePlugins = newlyActive;
    this.activeIds = newlyActiveIds;
    this.notify();
    return newlyActive;
  }
  /** Calls `onDeactivate()` on every active plugin, in reverse topo order,
   * and tears down every slot contribution and event listener it registered. */
  deactivate() {
    for (const manifest of [...this.activePlugins].reverse()) {
      manifest.onDeactivate?.();
      for (const slot of manifest.slots ?? []) {
        slotRegistry.unregister(manifest.id, slot.slotName);
      }
      this.eventUnsubscribesByPluginId.get(manifest.id)?.forEach((unsub) => unsub());
      this.eventUnsubscribesByPluginId.delete(manifest.id);
    }
    this.activePlugins = [];
    this.activeIds = /* @__PURE__ */ new Set();
    this.notify();
  }
  /** Returns the currently active, initialized plugin manifests. */
  getActivePlugins() {
    return this.activePlugins;
  }
};
var pluginRegistry = new PluginRegistry();

// src/core/router/DynamicRouter.tsx
var import_react_router_dom = require("react-router-dom");

// src/core/registry/useActivePlugins.ts
var import_react6 = require("react");
function useActivePlugins() {
  return (0, import_react6.useSyncExternalStore)(
    (onStoreChange) => pluginRegistry.subscribe(onStoreChange),
    () => pluginRegistry.getActivePlugins(),
    () => pluginRegistry.getActivePlugins()
  );
}

// src/core/errors/PluginErrorBoundary.tsx
var import_react7 = __toESM(require("react"), 1);

// src/core/errors/FallbackUI.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function FallbackUI({ pluginName, error, onRetry }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      role: "alert",
      style: {
        border: "1px solid #e2b8b8",
        background: "#fdf2f2",
        color: "#7a2e2e",
        borderRadius: 8,
        padding: "12px 16px",
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
        lineHeight: 1.4
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontWeight: 600, marginBottom: 4 }, children: [
          pluginName,
          " isn\u2019t available right now"
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { opacity: 0.8, marginBottom: 8, wordBreak: "break-word" }, children: error.message }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            onClick: onRetry,
            style: {
              border: "1px solid #7a2e2e",
              background: "transparent",
              color: "#7a2e2e",
              borderRadius: 6,
              padding: "4px 10px",
              cursor: "pointer",
              fontSize: 13
            },
            children: "Retry"
          }
        )
      ]
    }
  );
}

// src/core/errors/PluginErrorBoundary.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var PluginErrorBoundary = class extends import_react7.default.Component {
  constructor() {
    super(...arguments);
    this.state = { hasError: false, error: null };
    this.handleRetry = () => {
      this.setState({ hasError: false, error: null });
    };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error(
      `[PluginErrorBoundary] plugin "${this.props.pluginId}" crashed`,
      error,
      info.componentStack
    );
  }
  render() {
    if (this.state.hasError) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        FallbackUI,
        {
          pluginName: this.props.pluginName ?? this.props.pluginId,
          error: this.state.error,
          onRetry: this.handleRetry
        }
      );
    }
    return this.props.children;
  }
};

// src/core/router/PermissionGate.tsx
var import_react8 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
function NoAccessBanner() {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "div",
    {
      role: "status",
      style: {
        border: "1px solid #ddd",
        borderRadius: 8,
        padding: "16px 20px",
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
        color: "#555"
      },
      children: "You don\u2019t have permission to view this."
    }
  );
}
function PermissionGate({
  permission,
  fallback,
  children
}) {
  const tenant = (0, import_react8.useContext)(TenantContextReactContext);
  if (!permission) return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children });
  if (!tenant) return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children: fallback ?? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(NoAccessBanner, {}) });
  if (!tenant.hasPermission(permission)) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children: fallback ?? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(NoAccessBanner, {}) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children });
}

// src/core/router/DynamicRouter.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function DynamicRouter() {
  const activePlugins = useActivePlugins();
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_react_router_dom.Routes, { children: activePlugins.flatMap(
    (plugin) => (plugin.routes ?? []).map((route) => {
      const RouteComponent = route.component;
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        import_react_router_dom.Route,
        {
          path: route.path,
          element: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(PluginErrorBoundary, { pluginId: plugin.id, pluginName: plugin.name, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(PermissionGate, { permission: route.requiredPermission, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(RouteComponent, {}) }) })
        },
        `${plugin.id}:${route.path}`
      );
    })
  ) });
}

// src/core/slots/useSlotContributions.ts
var import_react9 = require("react");
var import_react10 = require("react");
var EMPTY_PERMISSIONS = /* @__PURE__ */ new Set();
var EMPTY_CONTRIBUTIONS = [];
function useSlotContributions(slotName) {
  const tenant = (0, import_react9.useContext)(TenantContextReactContext);
  const permissions = tenant?.permissions ?? EMPTY_PERMISSIONS;
  return (0, import_react10.useSyncExternalStore)(
    (onStoreChange) => slotRegistry.subscribe(onStoreChange),
    () => tenant ? slotRegistry.getContributions(slotName, permissions) : EMPTY_CONTRIBUTIONS,
    () => tenant ? slotRegistry.getContributions(slotName, permissions) : EMPTY_CONTRIBUTIONS
  );
}

// src/core/slots/PluginSlot.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function PluginSlot({ name }) {
  const contributions = useSlotContributions(name);
  if (contributions.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_jsx_runtime5.Fragment, { children: contributions.map((contribution) => {
    const Contribution = contribution.component;
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PluginErrorBoundary, { pluginId: contribution.pluginId, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Contribution, {}) }, `${contribution.pluginId}:${name}`);
  }) });
}

// src/core/events/BackendTriggerBridge.ts
var BackendTriggerBridge = class {
  constructor(supabase) {
    this.supabase = supabase;
  }
  /**
   * Invokes a Supabase Edge Function by name with `payload` as its body.
   * Never throws — network and function errors alike are captured into
   * the returned `{ data, error }` shape so callers don't need try/catch
   * at every call site.
   */
  async trigger(fnName, payload) {
    try {
      const { data, error } = await this.supabase.functions.invoke(fnName, {
        body: payload
      });
      if (error) {
        return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
      }
      return { data: data ?? null, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err : new Error(String(err)) };
    }
  }
};

// src/core/events/useEventBus.ts
var import_react11 = require("react");
function useEventBus() {
  const unsubscribesRef = (0, import_react11.useRef)([]);
  (0, import_react11.useEffect)(() => {
    return () => {
      for (const unsubscribe of unsubscribesRef.current) unsubscribe();
      unsubscribesRef.current = [];
    };
  }, []);
  const emit = (0, import_react11.useCallback)((event, payload) => {
    eventBus.emit(event, payload);
  }, []);
  const on = (0, import_react11.useCallback)(
    (event, handler) => {
      const unsubscribe = eventBus.on(event, handler);
      unsubscribesRef.current.push(unsubscribe);
    },
    []
  );
  return { emit, on };
}

// src/shell/OrchestratorProvider.tsx
var import_react12 = __toESM(require("react"), 1);
var import_jsx_runtime6 = require("react/jsx-runtime");
function OrchestratorProvider({
  supabase,
  pluginCatalog,
  knownTenantSlugs,
  onClearRouterHistory,
  children
}) {
  const [orchestratorState, setOrchestratorState] = (0, import_react12.useState)(
    "LOADING" /* Loading */
  );
  const sessionEngine = (0, import_react12.useMemo)(
    () => new SessionEngine({ supabase, knownTenantSlugs }),
    [supabase, knownTenantSlugs]
  );
  const tenantSwitcher = (0, import_react12.useMemo)(
    () => new TenantSwitcher(sessionEngine, pluginRegistry, eventBus, supabase, onClearRouterHistory),
    [sessionEngine, supabase, onClearRouterHistory]
  );
  const [activeTenant, setActiveTenant] = (0, import_react12.useState)(tenantSwitcher.getSnapshot().activeTenant);
  (0, import_react12.useEffect)(() => pluginRegistry.register(pluginCatalog), [pluginCatalog]);
  (0, import_react12.useEffect)(() => {
    return tenantSwitcher.subscribe((snapshot) => setActiveTenant(snapshot.activeTenant));
  }, [tenantSwitcher]);
  (0, import_react12.useEffect)(() => {
    let realtimeSync = null;
    let cancelled = false;
    void (async () => {
      try {
        const userId = await sessionEngine.getUserId();
        if (cancelled) return;
        if (!userId) {
          const emptyPermissions = /* @__PURE__ */ new Set();
          await pluginRegistry.activate(emptyPermissions, {
            tenant: {
              user: { userId: "", email: null },
              tenantId: "",
              tenantName: "",
              tenantSlug: "",
              roleId: "",
              roleName: "",
              permissions: emptyPermissions,
              hasPermission: () => false
            },
            emit: () => {
            }
          });
          setOrchestratorState("UNAUTHENTICATED" /* Unauthenticated */);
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
          }
        });
        realtimeSync.subscribe();
        setOrchestratorState("READY" /* Ready */);
      } catch (err) {
        if (cancelled) return;
        console.error("[OrchestratorProvider] bootstrap failed", err);
        setOrchestratorState("UNAUTHENTICATED" /* Unauthenticated */);
      }
    })();
    return () => {
      cancelled = true;
      realtimeSync?.unsubscribe();
      pluginRegistry.deactivate();
      eventBus.flush();
    };
  }, [sessionEngine, tenantSwitcher, supabase]);
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(OrchestratorStateContext.Provider, { value: orchestratorState, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(TenantSwitcherReactContext.Provider, { value: tenantSwitcher, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(TenantContextReactContext.Provider, { value: activeTenant, children }) }) });
}
var OrchestratorStateContext = import_react12.default.createContext(
  "LOADING" /* Loading */
);
function useOrchestratorState() {
  return import_react12.default.useContext(OrchestratorStateContext);
}

// src/shell/AppShellLayout.tsx
var import_react13 = require("react");
var import_react14 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
var DefaultLink = ({ to, children, className }) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("a", { href: to, className, style: { textDecoration: "none", color: "inherit" }, children });
var EMPTY_NAV_TREE3 = {
  main: [],
  sales: [],
  integrations: [],
  settings: []
};
function FullPageSkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    "div",
    {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        fontFamily: "var(--font-sans, system-ui, sans-serif)",
        backgroundColor: "var(--color-background, #f9fafb)",
        color: "var(--color-muted-foreground, #888)",
        flexDirection: "column",
        gap: 12
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "div",
          {
            style: {
              width: 32,
              height: 32,
              border: "3px solid #e5e7eb",
              borderTopColor: "var(--color-primary, #3b82f6)",
              borderRadius: "50%",
              animation: "spin 1s linear infinite"
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { fontSize: 14 }, children: "Loading portal..." })
      ]
    }
  );
}
function NavItemIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    "svg",
    {
      width: "16",
      height: "16",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("rect", { width: "7", height: "7", x: "3", y: "3", rx: "1" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("rect", { width: "7", height: "7", x: "14", y: "3", rx: "1" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("rect", { width: "7", height: "7", x: "14", y: "14", rx: "1" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("rect", { width: "7", height: "7", x: "3", y: "14", rx: "1" })
      ]
    }
  );
}
function NavSection({
  label,
  items,
  Link
}) {
  if (items.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { marginBottom: 20 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      "div",
      {
        style: {
          padding: "0 12px 6px",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "var(--color-muted-foreground, #71717a)"
        },
        children: label
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("ul", { style: { listStyle: "none", margin: 0, padding: 0 }, children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("li", { style: { marginBottom: 2 }, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Link, { to: item.path, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 12px",
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 500,
          color: "var(--color-foreground, #09090b)",
          cursor: "pointer",
          transition: "background 0.12s ease"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { color: "var(--color-muted-foreground, #71717a)", flexShrink: 0 }, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(NavItemIcon, {}) }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: item.label })
        ]
      }
    ) }) }, `${item.pluginId}:${item.path}`)) })
  ] });
}
function ReadyShell({
  LinkComponent,
  header,
  headerRight,
  children
}) {
  const switcher = (0, import_react13.useContext)(TenantSwitcherReactContext);
  const navigationTree = (0, import_react14.useSyncExternalStore)(
    (cb) => switcher ? switcher.subscribe(cb) : () => {
    },
    () => switcher?.getSnapshot().navigationTree ?? EMPTY_NAV_TREE3,
    () => EMPTY_NAV_TREE3
  );
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    "div",
    {
      style: {
        display: "flex",
        minHeight: "100vh",
        fontFamily: "var(--font-sans, system-ui, -apple-system, sans-serif)",
        backgroundColor: "var(--color-background, #ffffff)",
        color: "var(--color-foreground, #09090b)"
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
          "aside",
          {
            style: {
              width: 260,
              flexShrink: 0,
              borderRight: "1px solid var(--color-border, #e4e4e7)",
              padding: "20px 16px",
              display: "flex",
              flexDirection: "column",
              backgroundColor: "var(--color-card, #fafafa)"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
                "div",
                {
                  style: {
                    padding: "0 8px 16px",
                    fontWeight: 700,
                    fontSize: 16,
                    borderBottom: "1px solid var(--color-border, #e4e4e7)",
                    marginBottom: 20,
                    display: "flex",
                    alignItems: "center",
                    gap: 10
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                      "div",
                      {
                        style: {
                          width: 12,
                          height: 12,
                          borderRadius: 4,
                          backgroundColor: "var(--color-primary, #3b82f6)",
                          boxShadow: "0 0 8px var(--color-primary, #3b82f6)"
                        }
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { letterSpacing: "-0.01em" }, children: "Platform Portal" })
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("nav", { style: { flex: 1, overflowY: "auto" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(NavSection, { label: "Main", items: navigationTree.main, Link: LinkComponent }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(NavSection, { label: "Sales", items: navigationTree.sales, Link: LinkComponent }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(NavSection, { label: "Integrations", items: navigationTree.integrations, Link: LinkComponent }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(NavSection, { label: "Settings", items: navigationTree.settings, Link: LinkComponent })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "div",
                {
                  style: {
                    marginTop: "auto",
                    paddingTop: 16,
                    borderTop: "1px solid var(--color-border, #e4e4e7)"
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(PluginSlot, { name: "nav.footer_links" })
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "header",
            {
              style: {
                borderBottom: "1px solid var(--color-border, #e4e4e7)",
                padding: "12px 28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "var(--color-card, #fafafa)",
                minHeight: 56
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: header ?? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { fontWeight: 600, fontSize: 14 }, children: "Overview" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: headerRight })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "main",
            {
              style: {
                flex: 1,
                padding: "32px 28px",
                backgroundColor: "var(--color-background, #ffffff)",
                overflowY: "auto"
              },
              children
            }
          )
        ] })
      ]
    }
  );
}
function AppShellLayout({
  LinkComponent = DefaultLink,
  header,
  headerRight,
  children
}) {
  const orchestratorState = (0, import_react13.useContext)(OrchestratorStateContext);
  if (orchestratorState === "LOADING" /* Loading */) {
    return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(FullPageSkeleton, {});
  }
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
    ReadyShell,
    {
      LinkComponent,
      header,
      headerRight,
      children
    }
  );
}

// src/shell/TenantSelector.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function TenantSelector() {
  const { activeTenant, allTenants, switcherState, switchTo } = useTenantSwitcher();
  const isSwitching = switcherState === "SWITCHING" /* Switching */;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { position: "relative", fontFamily: "system-ui, sans-serif", fontSize: 14 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { style: { display: "block", marginBottom: 4, color: "#666" }, children: "Tenant" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "select",
      {
        value: activeTenant?.tenantId ?? "",
        disabled: isSwitching,
        onChange: (e) => {
          const tenantId = e.target.value;
          if (tenantId) void switchTo(tenantId);
        },
        style: {
          padding: "6px 10px",
          borderRadius: 6,
          border: "1px solid #ccc",
          minWidth: 180,
          opacity: isSwitching ? 0.6 : 1
        },
        children: allTenants.map((membership) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("option", { value: membership.tenantId, children: [
          membership.tenantName,
          membership.tenantId === activeTenant?.tenantId ? " (active)" : ""
        ] }, membership.tenantId))
      }
    ),
    isSwitching ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { role: "status", style: { marginLeft: 8, color: "#888" }, children: "Switching\u2026" }) : null
  ] });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppShellLayout,
  BackendTriggerBridge,
  DynamicRouter,
  EventBus,
  FallbackUI,
  LazyLoader,
  NoAccessBanner,
  OrchestratorProvider,
  OrchestratorState,
  PermissionGate,
  PluginErrorBoundary,
  PluginRegistry,
  PluginSlot,
  RealtimeSync,
  SessionEngine,
  SlotRegistry,
  SwitcherState,
  TenantSelector,
  TenantSwitcher,
  buildNavigationTree,
  eventBus,
  pluginRegistry,
  slotRegistry,
  topologicalSort,
  useEventBus,
  useNavigationTree,
  useOrchestratorState,
  useSlotContributions,
  useTenantContext,
  useTenantSwitcher
});
//# sourceMappingURL=index.cjs.map