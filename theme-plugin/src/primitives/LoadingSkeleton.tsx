import React from 'react';

export interface LoadingSkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
}

export function LoadingSkeleton({
  className,
  width = '100%',
  height = '100vh',
}: LoadingSkeletonProps): React.JSX.Element {
  return (
    <div
      className={className}
      style={{
        width,
        height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--color-bg-subtle, #f9fafb)',
        color: 'var(--color-text-muted, #6b7280)',
        fontFamily: 'var(--font-sans, system-ui, sans-serif)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 32,
            height: 32,
            border: '3px solid #e5e7eb',
            borderTopColor: '#3b82f6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <span>Loading portal...</span>
      </div>
    </div>
  );
}
