// ---------------------------------------------------------------------------
// @platform/orchestrator — public SDK surface.
// Every public type, hook, component, and singleton is exported here.
// Nothing is left as a stub — see ARCHITECTURE_ORCHESTRATOR.md §4 and
// PROMPT_BUILD_ORCHESTRATOR.md Milestone 8, item 6.
// ---------------------------------------------------------------------------

// Types
export type {
  PluginManifest,
  PluginRoute,
  NavigationItem,
  NavigationSection,
  PluginSlotContribution,
  EventListenerRegistration,
  BackendTriggerDeclaration,
  PluginLifecycleContext,
  PluginChildren,
} from './types/manifest';

export type {
  TenantContext,
  TenantMembership,
  UserContext,
  PermissionContext,
} from './types/context';
export { SwitcherState, OrchestratorState } from './types/context';

export type { UIEventMap, BackendTriggerPayload } from './types/events';

// Session Engine
export { SessionEngine, type SessionEngineConfig, type KnownTenantSlug } from './core/session/SessionEngine';
export { RealtimeSync, type RealtimeSyncConfig } from './core/session/RealtimeSync';
export { useTenantContext } from './core/session/useTenantContext';

// Tenant Switcher
export { TenantSwitcher, type TenantSwitcherSnapshot } from './core/switcher/TenantSwitcher';
export { useTenantSwitcher, type UseTenantSwitcherResult } from './core/switcher/useTenantSwitcher';
export { useNavigationTree } from './core/switcher/useNavigationTree';

// Plugin Registry
export { PluginRegistry, pluginRegistry, type PluginCatalogEntry } from './core/registry/PluginRegistry';
export { topologicalSort, type DependencyNode } from './core/registry/DependencyGraph';
export { LazyLoader, type PluginManifestFactory } from './core/registry/LazyLoader';

// Router
export { buildNavigationTree, type NavigationTree } from './core/router/NavigationBuilder';
export { DynamicRouter } from './core/router/DynamicRouter';
export { PermissionGate, NoAccessBanner, type PermissionGateProps } from './core/router/PermissionGate';

// UI Slot Engine
export { SlotRegistry, slotRegistry } from './core/slots/SlotRegistry';
export { PluginSlot, type PluginSlotProps } from './core/slots/PluginSlot';
export { useSlotContributions } from './core/slots/useSlotContributions';

// Dual Event Channel System
export { EventBus, eventBus, type UnsubscribeFn } from './core/events/EventBus';
export { BackendTriggerBridge } from './core/events/BackendTriggerBridge';
export { useEventBus, type UseEventBusResult } from './core/events/useEventBus';

// Error Containment
export { PluginErrorBoundary, type PluginErrorBoundaryProps } from './core/errors/PluginErrorBoundary';
export { FallbackUI, type FallbackUIProps } from './core/errors/FallbackUI';

// Shell
export { OrchestratorProvider, useOrchestratorState, type OrchestratorProviderProps } from './shell/OrchestratorProvider';
export { AppShellLayout, type AppShellLayoutProps, type LinkComponent } from './shell/AppShellLayout';
export { TenantSelector } from './shell/TenantSelector';
