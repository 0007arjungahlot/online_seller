'use client';
import { type NodeProps } from '@xyflow/react';
import { FileInput } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle } from './BaseNode';

export function FormNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const fields = (d.fields as Array<{ id: string; label: string; type: string; required?: boolean }>) || [];
  return (
    <BaseNode
      id={id}
      accentColor="#06b6d4"
      icon={<FileInput size={13} />}
      typeLabel="Multi-Step Form"
      selected={selected}
    >
      <InputHandle />
      <div className="px-3 py-2 space-y-1.5 text-xs">
        <div className="text-[11px] font-medium text-foreground truncate">
          {(d.body as string) || 'Fill out the form:'}
        </div>
        <div className="space-y-1 mt-1">
          {fields.slice(0, 3).map((f) => (
            <div
              key={f.id}
              className="flex items-center gap-2 px-2 py-1 rounded-lg text-[10px] bg-muted/40 border border-border"
            >
              <span className="text-cyan-500 font-bold">{fieldTypeIcon(f.type)}</span>
              <span className="truncate flex-1 text-foreground">{f.label}</span>
              {f.required && <span className="text-destructive font-bold text-[9px]">*</span>}
            </div>
          ))}
          {fields.length > 3 && (
            <div className="text-[10px] text-muted-foreground font-medium">
              +{fields.length - 3} more questions
            </div>
          )}
        </div>
      </div>
      <OutputHandle color="#06b6d4" />
    </BaseNode>
  );
}

function fieldTypeIcon(type: string) {
  return { short_text: 'T', long_text: '¶', single_choice: '◉', multiple_choice: '☑', date_picker: '📅' }[type] || 'T';
}
