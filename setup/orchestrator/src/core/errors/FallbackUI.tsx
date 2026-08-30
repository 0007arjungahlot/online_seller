import React from 'react';

export interface FallbackUIProps {
  pluginName: string;
  error: Error | null;
  onRetry: () => void;
}

/**
 * Degraded-state card shown inside a PluginErrorBoundary when a plugin
 * throws. Deliberately uses inline styles only — never imports from the
 * Theme plugin or any other plugin, so it can render even if Theme
 * itself is the plugin that crashed.
 */
export function FallbackUI({ pluginName, error, onRetry }: FallbackUIProps): React.JSX.Element {
  return (
    <div
      role="alert"
      style={{
        border: '1px solid #e2b8b8',
        background: '#fdf2f2',
        color: '#7a2e2e',
        borderRadius: 8,
        padding: '12px 16px',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
        lineHeight: 1.4,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 4 }}>
        {pluginName} isn&rsquo;t available right now
      </div>
      {error ? (
        <div style={{ opacity: 0.8, marginBottom: 8, wordBreak: 'break-word' }}>
          {error.message}
        </div>
      ) : null}
      <button
        type="button"
        onClick={onRetry}
        style={{
          border: '1px solid #7a2e2e',
          background: 'transparent',
          color: '#7a2e2e',
          borderRadius: 6,
          padding: '4px 10px',
          cursor: 'pointer',
          fontSize: 13,
        }}
      >
        Retry
      </button>
    </div>
  );
}
