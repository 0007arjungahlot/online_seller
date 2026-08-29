import type { PluginLifecycleContext, PluginManifest } from '../../types/manifest';
import { topologicalSort } from './DependencyGraph';
import { LazyLoader, type PluginManifestFactory } from './LazyLoader';
import { slotRegistry } from '../slots/SlotRegistry';
import { eventBus } from '../events/EventBus';

/**
 * Statically declared, always-in-the-main-bundle descriptor for a plugin.
 * This is what gets registered at build time — it carries just enough
 * metadata (id, requiredPermission, dependsOn) to decide whether the
 * plugin should activate for a tenant, WITHOUT importing the plugin's
 * actual code. The real `PluginManifest` (routes, slots, components) is
 * only loaded via `loader` once the plugin is confirmed active, keeping
 * unpermitted plugins out of the loaded JS entirely.
 */
export interface PluginCatalogEntry {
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
export class PluginRegistry {
  private catalog: PluginCatalogEntry[] = [];
  private lazyLoader = new LazyLoader();
  private activePlugins: PluginManifest[] = [];
  private activeIds = new Set<string>();
  private listeners = new Set<(plugins: PluginManifest[]) => void>();
  private eventUnsubscribesByPluginId = new Map<string, Array<() => void>>();

  /** Subscribes to changes in the active plugin set (activate/deactivate).
   * Backs `useActivePlugins()` so DynamicRouter and PluginSlot re-render
   * whenever the permitted plugin set changes (e.g. after a tenant switch). */
  subscribe(listener: (plugins: PluginManifest[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.activePlugins);
  }

  /** Adds entries to the global catalog. Safe to call multiple times. */
  register(entries: PluginCatalogEntry[]): void {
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
  async activate(
    permissions: ReadonlySet<string>,
    lifecycleContext: PluginLifecycleContext,
  ): Promise<PluginManifest[]> {
    const eligible = this.catalog.filter(
      (entry) => !entry.requiredPermission || permissions.has(entry.requiredPermission),
    );
    const sortedEntries = topologicalSort(eligible);

    const newlyActive: PluginManifest[] = [];
    for (const entry of sortedEntries) {
      const manifest = await this.lazyLoader.load(entry.id, entry.loader);
      newlyActive.push(manifest);
    }

    const newlyActiveIds = new Set(newlyActive.map((m) => m.id));
    // Deactivate plugins that were active but are not in the new set,
    // in reverse order relative to how they were previously activated.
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

      // Event listeners are (re-)registered unconditionally, even for
      // plugins that were already active. TenantSwitcher.switchTo() calls
      // `eventBus.flush()` (full state flush, Subsystem 2 Step 3) *before*
      // invoking activate() on every tenant switch, which wipes every
      // listener on the shared EventBus singleton — including those
      // belonging to plugins that remain active across the switch (e.g.
      // Theme). If we only re-subscribed newly-activated plugins here,
      // persisting plugins would silently go deaf after the first switch.
      this.eventUnsubscribesByPluginId.get(manifest.id)?.forEach((unsub) => unsub());
      const unsubscribes = (manifest.events?.listens ?? []).map((registration) =>
        eventBus.on(registration.event, registration.handler),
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
  deactivate(): void {
    for (const manifest of [...this.activePlugins].reverse()) {
      manifest.onDeactivate?.();
      for (const slot of manifest.slots ?? []) {
        slotRegistry.unregister(manifest.id, slot.slotName);
      }
      this.eventUnsubscribesByPluginId.get(manifest.id)?.forEach((unsub) => unsub());
      this.eventUnsubscribesByPluginId.delete(manifest.id);
    }
    this.activePlugins = [];
    this.activeIds = new Set();
    this.notify();
  }

  /** Returns the currently active, initialized plugin manifests. */
  getActivePlugins(): PluginManifest[] {
    return this.activePlugins;
  }
}

/** Singleton shared across the whole shell — plugins are registered once
 * at app startup and activated/re-activated on every session or tenant
 * change through this one instance. */
export const pluginRegistry = new PluginRegistry();
