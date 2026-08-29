import type { UIEventMap } from '../../types/events';

export type UnsubscribeFn = () => void;

type Handler<K extends keyof UIEventMap> = (payload: UIEventMap[K]) => void | Promise<void>;

/**
 * In-memory, synchronous/reactive typed pub/sub for same-browser-session
 * cross-plugin UI coordination. This is NOT durable and does not survive
 * a page reload or browser close — durable workflows go through
 * BackendTriggerBridge instead. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 6.
 */
export class EventBus {
  private listeners: Map<keyof UIEventMap, Set<Handler<keyof UIEventMap>>> = new Map();

  /**
   * Registers a handler for `event`. Returns an unsubscribe function.
   * Prefer `useEventBus()` inside React components — it auto-unsubscribes
   * on unmount. Call this directly only from non-component code (e.g. a
   * plugin's `onInit` hook), and remember to call the returned unsubscribe
   * from `onDeactivate`.
   */
  on<K extends keyof UIEventMap>(event: K, handler: Handler<K>): UnsubscribeFn {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<keyof UIEventMap>);
    return () => this.off(event, handler);
  }

  /** Removes a specific handler for `event`, if registered. */
  off<K extends keyof UIEventMap>(event: K, handler: Handler<K>): void {
    this.listeners.get(event)?.delete(handler as Handler<keyof UIEventMap>);
  }

  /**
   * Synchronously invokes every registered handler for `event`. Handlers
   * may themselves be async; their returned promise (if any) is awaited
   * and any rejection is caught and logged so one bad plugin listener
   * cannot break other listeners or the emitter.
   */
  emit<K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    for (const handler of Array.from(set)) {
      try {
        const result = (handler as Handler<K>)(payload);
        if (result && typeof (result as Promise<void>).then === 'function') {
          (result as Promise<void>).catch((err: unknown) => {
            // eslint-disable-next-line no-console
            console.error(`[EventBus] async handler for "${String(event)}" threw`, err);
          });
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`[EventBus] handler for "${String(event)}" threw`, err);
      }
    }
  }

  /**
   * Removes every listener for every event. Called by TenantSwitcher on
   * every tenant switch (Subsystem 2: full state flush) so Tenant A's
   * plugin listeners can never fire on Tenant B's data.
   */
  flush(): void {
    this.listeners.clear();
  }
}

/**
 * Singleton instance shared across the whole shell. Plugins never
 * construct their own EventBus — they receive `emit`/`on` via
 * `useEventBus()` or `PluginLifecycleContext.emit`, both backed by this
 * one instance, so cross-plugin coordination actually works.
 */
export const eventBus = new EventBus();
