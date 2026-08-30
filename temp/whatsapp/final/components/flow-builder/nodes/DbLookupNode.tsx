'use client';
import { type NodeProps } from '@xyflow/react';
import { Database } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle } from './BaseNode';

export function DbLookupNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  return (
    <BaseNode
      id={id}
      accentColor="#14b8a6"
      icon={<Database size={13} />}
      typeLabel="Database Lookup"
      selected={selected}
    >
      <InputHandle />
      <div className="px-3 py-2 space-y-1 text-[10px] font-mono bg-muted/20 border-t border-border/50">
        <div className="text-muted-foreground">
          <span className="text-teal-500 font-semibold">{d.schema as string || 'public'}</span>.
          <span className="text-foreground font-bold">{d.table as string || 'table'}</span>
        </div>
        <div className="text-muted-foreground">
          WHERE <span className="text-teal-500">{d.filterColumn as string}</span> ={' '}
          <span className="text-foreground">"{d.filterValue as string}"</span>
        </div>
        <div className="text-muted-foreground">
          → <span className="text-teal-500 font-bold">{'{'}{d.saveAsVariable as string}{'}'}</span> ={' '}
          <span className="text-foreground">{d.selectColumn as string}</span>
        </div>
      </div>
      <OutputHandle color="#14b8a6" />
    </BaseNode>
  );
}
