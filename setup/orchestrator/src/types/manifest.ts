import type { ComponentType, ReactNode } from 'react';
import type { TenantContext } from './context';
import type { UIEventMap } from './events';

/**
 * Which top-level section of the sidebar a nav item belongs to.
 * Extend this union as new sections are introduced; the Router groups
 * strictly by these values, so an unknown section is dropped silently
 * by NavigationBuilder rather than crashing the shell.
 */
export type NavigationSection = 'main' | 'sales' | 'integrations' | 'settings';

/**
 * A single sidebar entry contributed by a plugin manifest.
 */
export interface NavigationItem {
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
export interface PluginRoute {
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
export interface PluginSlotContribution {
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
export interface EventListenerRegistration<K extends keyof UIEventMap = keyof UIEventMap> {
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
export interface BackendTriggerDeclaration {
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
export interface PluginLifecycleContext {
  tenant: TenantContext;
  emit: <K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]) => void;
}

/**
 * The single contract every plugin exports. Everything except `id`, `name`,
 * and `version` is optional — a plugin may contribute only types, only
 * routes, only slots, or any combination.
 */
export interface PluginManifest {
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
export type PluginChildren = ReactNode;
