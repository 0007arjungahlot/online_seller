import React from 'react';

export interface StepIndicatorProps {
  steps: Array<{ id: string; title: string; icon?: string }>;
  currentStepIndex: number;
  showNumbers?: boolean;
  showProgressBar?: boolean;
}

export function StepIndicator({
  steps,
  currentStepIndex,
  showNumbers = true,
  showProgressBar = false,
}: StepIndicatorProps): React.JSX.Element {
  const pct = ((currentStepIndex) / (steps.length - 1)) * 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
      {/* Step list */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 0,
          overflowX: 'auto',
        }}
      >
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;

          return (
            <React.Fragment key={step.id}>
              {/* Step node */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  minWidth: '5rem',
                  flexShrink: 0,
                }}
              >
                {/* Circle */}
                <div
                  style={{
                    width: '2rem',
                    height: '2rem',
                    borderRadius: '9999px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-semibold)',
                    transition: 'background var(--transition-base), border-color var(--transition-base)',
                    background: isCompleted
                      ? 'var(--success)'
                      : isCurrent
                      ? 'var(--primary)'
                      : 'var(--muted)',
                    color: isCompleted || isCurrent ? 'white' : 'var(--muted-foreground)',
                    border: `2px solid ${isCurrent ? 'var(--primary)' : isCompleted ? 'var(--success)' : 'var(--border)'}`,
                  }}
                >
                  {isCompleted ? (
                    // Checkmark
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  ) : showNumbers ? (
                    idx + 1
                  ) : step.icon ? (
                    <span style={{ fontSize: '1rem' }}>{step.icon}</span>
                  ) : (
                    idx + 1
                  )}
                </div>
                {/* Label */}
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: isCurrent ? 'var(--font-semibold)' : 'var(--font-normal)',
                    color: isCurrent
                      ? 'var(--foreground)'
                      : isCompleted
                      ? 'var(--success)'
                      : 'var(--muted-foreground)',
                    textAlign: 'center',
                    lineHeight: 1.3,
                    maxWidth: '5rem',
                  }}
                >
                  {step.title}
                </span>
              </div>

              {/* Connector line between steps */}
              {idx < steps.length - 1 && (
                <div
                  style={{
                    flex: 1,
                    height: '2px',
                    marginTop: '1rem',
                    background: idx < currentStepIndex ? 'var(--success)' : 'var(--border)',
                    transition: 'background var(--transition-slow)',
                    minWidth: '1.5rem',
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Progress bar */}
      {showProgressBar && (
        <div
          style={{
            height: '4px',
            background: 'var(--border)',
            borderRadius: '9999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${pct}%`,
              background: 'var(--primary)',
              borderRadius: '9999px',
              transition: 'width var(--transition-slow)',
            }}
          />
        </div>
      )}

      {/* Step counter text */}
      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>
        Step {currentStepIndex + 1} of {steps.length}
      </p>
    </div>
  );
}
