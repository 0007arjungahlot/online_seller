import React, { useRef, useEffect } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helpText?: string;
  error?: string;
  autoExpand?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helpText, error, autoExpand = false, id, style, disabled, onChange, ...rest }, ref) => {
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const resolvedRef = (ref as React.RefObject<HTMLTextAreaElement>) ?? internalRef;
    const inputId = id ?? rest.name ?? undefined;

    function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
      if (autoExpand && resolvedRef.current) {
        resolvedRef.current.style.height = 'auto';
        resolvedRef.current.style.height = `${resolvedRef.current.scrollHeight}px`;
      }
      onChange?.(e);
    }

    useEffect(() => {
      if (autoExpand && resolvedRef.current) {
        resolvedRef.current.style.height = 'auto';
        resolvedRef.current.style.height = `${resolvedRef.current.scrollHeight}px`;
      }
    }, [autoExpand, resolvedRef]);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--font-medium)',
              color: 'var(--foreground)',
              cursor: 'pointer',
            }}
          >
            {label}
          </label>
        )}
        <textarea
          ref={resolvedRef}
          id={inputId}
          disabled={disabled}
          onChange={handleChange}
          style={{
            width: '100%',
            minHeight: '5rem',
            padding: 'var(--space-2) var(--space-3)',
            fontSize: 'var(--text-sm)',
            fontFamily: 'var(--font-sans)',
            color: 'var(--foreground)',
            background: 'var(--input)',
            border: `1px solid ${error ? 'var(--destructive)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            outline: 'none',
            resize: autoExpand ? 'none' : 'vertical',
            transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
            opacity: disabled ? 0.55 : 1,
            cursor: disabled ? 'not-allowed' : 'text',
            boxSizing: 'border-box',
            lineHeight: 1.5,
            ...style,
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = error ? 'var(--destructive)' : 'var(--ring)';
            e.currentTarget.style.boxShadow = `0 0 0 2px color-mix(in oklab, var(--ring) 20%, transparent)`;
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = error ? 'var(--destructive)' : 'var(--border)';
            e.currentTarget.style.boxShadow = 'none';
            rest.onBlur?.(e);
          }}
          {...rest}
        />
        {error && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>
        )}
        {!error && helpText && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>{helpText}</p>
        )}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
