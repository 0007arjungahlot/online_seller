/** Minimal shape DependencyGraph needs — satisfied by both the lightweight
 * catalog descriptor (pre-load) and the full PluginManifest (post-load). */
export interface DependencyNode {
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
export function topologicalSort<T extends DependencyNode>(manifests: T[]): T[] {
  const byId = new Map<string, T>();
  for (const manifest of manifests) byId.set(manifest.id, manifest);

  const missingDependency: string[] = [];
  const excluded = new Set<string>();
  for (const manifest of manifests) {
    for (const depId of manifest.dependsOn ?? []) {
      if (!byId.has(depId)) {
        missingDependency.push(
          `Plugin "${manifest.id}" depends on "${depId}", which is not installed or not permitted for this tenant.`,
        );
        excluded.add(manifest.id);
      }
    }
  }

  // Cascade the exclusion transitively: a plugin that depends (directly or
  // through a chain) on an already-excluded plugin must also be excluded.
  // Without this, filtering `dependsOn` by `activeIds` below would simply
  // drop the broken reference and let the dependent activate as if its
  // dependency were satisfied, silently defeating the dependency guarantee.
  let cascaded = true;
  while (cascaded) {
    cascaded = false;
    for (const manifest of manifests) {
      if (excluded.has(manifest.id)) continue;
      for (const depId of manifest.dependsOn ?? []) {
        if (excluded.has(depId)) {
          missingDependency.push(
            `Plugin "${manifest.id}" depends on "${depId}", which was deactivated due to an unresolved dependency.`,
          );
          excluded.add(manifest.id);
          cascaded = true;
          break;
        }
      }
    }
  }

  if (missingDependency.length > 0) {
    // eslint-disable-next-line no-console
    console.error(
      `[PluginRegistry] deactivating plugin(s) with unresolved dependencies:\n${missingDependency.join('\n')}`,
    );
  }

  const active = manifests.filter((m) => !excluded.has(m.id));
  const activeIds = new Set(active.map((m) => m.id));

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const manifest of active) {
    inDegree.set(manifest.id, 0);
    dependents.set(manifest.id, []);
  }
  for (const manifest of active) {
    const deps = (manifest.dependsOn ?? []).filter((id) => activeIds.has(id));
    inDegree.set(manifest.id, deps.length);
    for (const depId of deps) {
      dependents.get(depId)!.push(manifest.id);
    }
  }

  const queue: string[] = [];
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id);
  }
  queue.sort();

  const sorted: T[] = [];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift() as string;
    visited.add(id);
    sorted.push(byId.get(id) as T);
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
      `[PluginRegistry] circular dependency detected among plugin(s): ${cycleMembers.join(', ')}. ` +
        'Check dependsOn[] on each manifest for a cycle.',
    );
  }

  return sorted;
}
