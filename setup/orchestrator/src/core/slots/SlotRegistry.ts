import type { PluginSlotContribution } from '../../types/manifest';

type Listener = () => void;

/**
 * Singleton map of `slotName -> PluginSlotContribution[]`. Plugins
 * register their contributions during `onInit`/manifest resolution;
 * `getContributions` filters by each contribution's own
 * `requiredPermission` (independent of the owning plugin's activation
 * permission) and sorts by `order` ascending. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 5.
 */
interface CacheEntry {
  permissions: ReadonlySet<string>;
  result: PluginSlotContribution[];
}

export class SlotRegistry {
  private slots = new Map<string, PluginSlotContribution[]>();
  private listeners = new Set<Listener>();
  private cache = new Map<string, CacheEntry>();

  /** Adds a contribution to its declared slot. */
  register(contribution: PluginSlotContribution): void {
    const existing = this.slots.get(contribution.slotName) ?? [];
    this.slots.set(contribution.slotName, [...existing, contribution]);
    this.cache.delete(contribution.slotName);
    this.notify();
  }

  /** Removes every contribution a given plugin made to `slotName`. */
  unregister(pluginId: string, slotName: string): void {
    const existing = this.slots.get(slotName);
    if (!existing) return;
    this.slots.set(
      slotName,
      existing.filter((c) => c.pluginId !== pluginId),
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
  getContributions(slotName: string, permissions: ReadonlySet<string>): PluginSlotContribution[] {
    const cached = this.cache.get(slotName);
    if (cached && cached.permissions === permissions) return cached.result;

    const contributions = this.slots.get(slotName) ?? [];
    const result = contributions
      .filter((c) => !c.requiredPermission || permissions.has(c.requiredPermission))
      .slice()
      .sort((a, b) => a.order - b.order);

    this.cache.set(slotName, { permissions, result });
    return result;
  }

  /** Subscribes to any registration/unregistration across all slots. */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

/** Singleton shared across the shell — plugins register slot
 * contributions here during activation; components read them via
 * `<PluginSlot />` or `useSlotContributions()`. */
export const slotRegistry = new SlotRegistry();
