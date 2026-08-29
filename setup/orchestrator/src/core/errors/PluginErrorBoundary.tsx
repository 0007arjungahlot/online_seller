import React from 'react';
import { FallbackUI } from './FallbackUI';

export interface PluginErrorBoundaryProps {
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
export class PluginErrorBoundary extends React.Component<
  PluginErrorBoundaryProps,
  PluginErrorBoundaryState
> {
  override state: PluginErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): PluginErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error(
      `[PluginErrorBoundary] plugin "${this.props.pluginId}" crashed`,
      error,
      info.componentStack,
    );
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <FallbackUI
          pluginName={this.props.pluginName ?? this.props.pluginId}
          error={this.state.error}
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}
