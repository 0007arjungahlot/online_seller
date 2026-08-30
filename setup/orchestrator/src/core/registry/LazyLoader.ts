import type { PluginManifest } from '../../types/manifest';

export type PluginManifestFactory = () => Promise<{ manifest: PluginManifest }>;

/**
 * Resolves plugin manifest factories (typically `() => import('./plugin')`)
 * and caches the resolved manifest per plugin `id`, so re-activating a
 * plugin (e.g. after a tenant switch grants the same permission again)
 * never re-triggers the async chunk load. The cache is bounded by the
 * number of registered plugin factories — it cannot grow unboundedly.
 */
export class LazyLoader {
  private cache = new Map<string, PluginManifest>();
  private pending = new Map<string, Promise<PluginManifest>>();

  /**
   * Resolves the manifest for `id` using `factory`, caching the result.
   * Concurrent calls for the same `id` while a load is in flight share the
   * same in-flight promise instead of triggering duplicate chunk loads.
   */
  async load(id: string, factory: PluginManifestFactory): Promise<PluginManifest> {
    const cached = this.cache.get(id);
    if (cached) return cached;

    const inFlight = this.pending.get(id);
    if (inFlight) return inFlight;

    const promise = factory()
      .then(({ manifest }) => {
        this.cache.set(id, manifest);
        this.pending.delete(id);
        return manifest;
      })
      .catch((err) => {
        // Without this, a rejected load (e.g. a transient chunk-load or
        // network failure) would leave `id` stuck in `pending` pointing at
        // an already-rejected promise forever — every future activation
        // attempt for this plugin would immediately re-reject with the
        // stale error instead of ever retrying the factory.
        this.pending.delete(id);
        throw err;
      });
    this.pending.set(id, promise);
    return promise;
  }

  /** Returns the cached manifest for `id`, if already resolved. */
  get(id: string): PluginManifest | undefined {
    return this.cache.get(id);
  }

  /** Number of manifests currently cached — bounded by registered plugins. */
  get size(): number {
    return this.cache.size;
  }
}
