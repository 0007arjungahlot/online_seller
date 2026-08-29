import React from 'react';
import { PluginErrorBoundary } from '../errors/PluginErrorBoundary';
import { useSlotContributions } from './useSlotContributions';

export interface PluginSlotProps {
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
export function PluginSlot({ name }: PluginSlotProps): React.JSX.Element | null {
  const contributions = useSlotContributions(name);

  if (contributions.length === 0) return null;

  return (
    <>
      {contributions.map((contribution) => {
        const Contribution = contribution.component;
        return (
          <PluginErrorBoundary key={`${contribution.pluginId}:${name}`} pluginId={contribution.pluginId}>
            <Contribution />
          </PluginErrorBoundary>
        );
      })}
    </>
  );
}
