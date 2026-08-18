'use client';
import { GitBranch } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle } from './BaseNode';
import { type NodeProps } from '@xyflow/react';

export function ConditionNode({ id, selected, data, type }: NodeProps) {
  const d = data as Record<string, unknown>;
  const isSwitch = d.mode === 'multi' || type === 'condition_multi';
  const rules = (d.rules as Array<{ id: string; variable: string; operator: string; value: string }>) || [];
  const accent = isSwitch ? '#6366f1' : '#f97316';

  return (
    <BaseNode
      id={id}
      accentColor={accent}
      icon={<GitBranch size={13} />}
      typeLabel={isSwitch ? 'Switch Router' : 'If / Else Logic'}
      selected={selected}
    >
      <InputHandle />
      <div className="px-3 py-2 space-y-1.5 text-xs">
        {rules.map((r, i) => (
          <div
            key={r.id}
            className="rounded-lg px-2.5 py-1.5 text-[10px] font-mono relative bg-muted/40 border border-border"
          >
            <span style={{ color: accent }} className="font-bold">
              {'{'}{r.variable}{'}'}
            </span>
            <span className="mx-1 text-muted-foreground">{r.operator.replace(/_/g, ' ')}</span>
            {r.value && <span className="text-foreground font-semibold">"{r.value}"</span>}
            {!isSwitch && i === 0 && (
              <OutputHandle
                id="yes"
                color="#10b981"
                style={{ top: '50%', transform: 'translateY(-50%)' }}
              />
            )}
            {isSwitch && (
              <OutputHandle
                id={`case_${i}`}
                color={accent}
                style={{ top: '50%', transform: 'translateY(-50%)' }}
              />
            )}
          </div>
        ))}
        {/* Else / False branch */}
        <div className="rounded-lg px-2.5 py-1.5 text-[10px] italic relative border border-dashed border-border/80 text-muted-foreground bg-muted/20">
          {isSwitch ? 'Else fallback' : 'False / No'}
          <OutputHandle
            id={isSwitch ? 'else' : 'no'}
            color="var(--muted-foreground)"
            style={{ top: '50%', transform: 'translateY(-50%)' }}
          />
        </div>
      </div>
    </BaseNode>
  );
}
