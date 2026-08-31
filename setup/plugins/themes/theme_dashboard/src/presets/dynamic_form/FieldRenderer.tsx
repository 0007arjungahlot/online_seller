import React from 'react';
import type { FormField } from '../../schema/formTypes';
import { Input } from '../../primitives/Input';
import { Textarea } from '../../primitives/Textarea';
import { Select } from '../../primitives/Select';
import { Switch } from '../../primitives/Switch';
import { Checkbox } from '../../primitives/Checkbox';
import { RadioGroup } from '../../primitives/RadioGroup';
import { Slider } from '../../primitives/Slider';
import { DatePicker } from '../../primitives/DatePicker';
import { TimePicker } from '../../primitives/TimePicker';
import { Tooltip } from '../../primitives/Tooltip';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface FieldRendererProps {
  field: FormField;
  value: unknown;
  error?: string;
  onChange: (name: string, value: unknown) => void;
  onBlur?: (name: string) => void;
  /** When true, the field is rendered in a disabled state (from disabledWhen condition) */
  disabled?: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function InfoIcon(): React.JSX.Element {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ color: 'var(--muted-foreground)', flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function LabelWithHelp({ label, helpText, required }: { label: string; helpText?: string; required?: boolean }): React.JSX.Element {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', marginBottom: 'var(--space-1)' }}>
      <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)', color: 'var(--foreground)' }}>
        {label}
        {required && <span style={{ color: 'var(--destructive)', marginLeft: 2 }}>*</span>}
      </span>
      {helpText && (
        <Tooltip content={helpText} placement="top">
          <span style={{ cursor: 'help', display: 'flex', alignItems: 'center' }}>
            <InfoIcon />
          </span>
        </Tooltip>
      )}
    </div>
  );
}

// ── FieldRenderer ─────────────────────────────────────────────────────────────

/**
 * Renders any FormField based on its `type`.
 * All 16 field types from the schema spec are handled.
 */
export function FieldRenderer({ field, value, error, onChange, onBlur, disabled = false }: FieldRendererProps): React.JSX.Element {
  const strValue = value !== undefined && value !== null ? String(value) : '';

  const commonInputProps = {
    id: field.name,
    name: field.name,
    placeholder: field.placeholder,
    error,
    onBlur: onBlur ? () => onBlur(field.name) : undefined,
    required: field.required,
    disabled,
  };

  switch (field.type) {
    // ── Text-like inputs ──────────────────────────────────────────────────────
    case 'text':
    case 'email':
    case 'password':
    case 'tel':
    case 'url':
    case 'number':
      return (
        <Input
          {...commonInputProps}
          type={field.type}
          label={field.label}
          helpText={field.helpText}
          value={strValue}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
      );

    // ── Textarea ──────────────────────────────────────────────────────────────
    case 'textarea':
      return (
        <Textarea
          {...commonInputProps}
          label={field.label}
          helpText={field.helpText}
          value={strValue}
          rows={field.rows ?? 3}
          autoExpand={field.autoExpand}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
      );

    // ── Select ────────────────────────────────────────────────────────────────
    case 'select':
      return (
        <Select
          id={field.name}
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          placeholder={field.placeholder}
          options={field.options ?? []}
          value={
            field.multiple
              ? (Array.isArray(value) ? value as string[] : value ? [String(value)] : [])
              : strValue
          }
          multiple={field.multiple}
          searchable={field.searchable}
          onChange={(val) => onChange(field.name, val)}
        />
      );

    // ── Switch ────────────────────────────────────────────────────────────────
    case 'switch':
      return (
        <div>
          <Switch
            id={field.name}
            name={field.name}
            label={field.label}
            helpText={field.helpText}
            checked={Boolean(value)}
            onChange={(checked) => onChange(field.name, checked)}
          />
          {error && (
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: '4px 0 0' }}>{error}</p>
          )}
        </div>
      );

    // ── Checkbox ──────────────────────────────────────────────────────────────
    case 'checkbox':
      return (
        <Checkbox
          id={field.name}
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          checked={Boolean(value)}
          onChange={(checked) => onChange(field.name, checked)}
        />
      );

    // ── Radio Group ───────────────────────────────────────────────────────────
    case 'radio_group':
      return (
        <RadioGroup
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          options={field.options ?? []}
          value={strValue}
          onChange={(val) => onChange(field.name, val)}
        />
      );

    // ── Date Picker ───────────────────────────────────────────────────────────
    case 'date_picker':
      return (
        <DatePicker
          id={field.name}
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          placeholder={field.placeholder}
          value={strValue}
          onChange={(val) => onChange(field.name, val)}
        />
      );

    // ── Time Picker ───────────────────────────────────────────────────────────
    case 'time_picker':
      return (
        <TimePicker
          id={field.name}
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          placeholder={field.placeholder}
          value={strValue}
          onChange={(val) => onChange(field.name, val)}
        />
      );

    // ── Slider ────────────────────────────────────────────────────────────────
    case 'slider':
    case 'range':
      return (
        <Slider
          id={field.name}
          name={field.name}
          label={field.label}
          helpText={field.helpText}
          error={error}
          min={field.min}
          max={field.max}
          step={field.step}
          value={value !== undefined && value !== null ? Number(value) : undefined}
          onChange={(val) => onChange(field.name, val)}
        />
      );

    // ── File Upload ───────────────────────────────────────────────────────────
    case 'file_upload':
    case 'image_upload': {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          <LabelWithHelp label={field.label} helpText={field.helpText} required={field.required} />
          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-6)',
              border: `2px dashed ${error ? 'var(--destructive)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              background: 'var(--muted)',
              transition: 'border-color var(--transition-fast)',
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--muted-foreground)' }}>
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}>
              {field.placeholder ?? 'Click to upload or drag and drop'}
              {field.maxSizeMB && <span style={{ display: 'block', fontSize: 'var(--text-xs)' }}>Max {field.maxSizeMB}MB</span>}
            </span>
            <input
              type="file"
              accept={field.accept}
              style={{ display: 'none' }}
              onChange={(e) => onChange(field.name, e.target.files?.[0] ?? null)}
            />
          </label>
          {error && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>}
        </div>
      );
    }

    // ── Divider ───────────────────────────────────────────────────────────────
    case 'divider':
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', gridColumn: '1 / -1' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
          {field.label && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
              {field.label}
            </span>
          )}
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
        </div>
      );

    // ── Section Heading ───────────────────────────────────────────────────────
    case 'heading':
      return (
        <div style={{ gridColumn: '1 / -1', paddingTop: 'var(--space-2)' }}>
          <h3
            style={{
              fontSize: 'var(--text-base)',
              fontWeight: 'var(--font-semibold)',
              color: 'var(--foreground)',
              margin: 0,
            }}
          >
            {field.label}
          </h3>
          {field.helpText && (
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: 2 }}>{field.helpText}</p>
          )}
        </div>
      );

    default:
      return (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', padding: 'var(--space-2)' }}>
          Unknown field type: {(field as FormField).type}
        </div>
      );
  }
}
