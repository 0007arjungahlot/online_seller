'use client';
import { type NodeProps } from '@xyflow/react';
import { Zap } from 'lucide-react';
import { BaseNode, OutputHandle } from './BaseNode';
import { Badge } from '@/components/ui/badge';

export function TriggerNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const keywords = (d.keywords as Array<{ id: string; text: string }>) || [];
  return (
    <BaseNode
      id={id}
      accentColor="#f59e0b"
      icon={<Zap size={13} />}
      typeLabel="Keyword Trigger"
      selected={selected}
      badge={
        <Badge variant="warning" className="text-[9px] font-bold px-1.5 py-0">
          ENTRY
        </Badge>
      }
    >
      <div className="px-3 py-2 space-y-1.5 text-xs">
        <div className="text-[10px] font-medium text-muted-foreground">
          {d.matchType === 'any' ? 'Matches any incoming message' : `Match: ${d.matchType || 'contains'}`}
        </div>
        <div className="flex flex-wrap gap-1">
          {keywords.length === 0 ? (
            <span className="text-[10px] italic text-muted-foreground">No keywords set</span>
          ) : (
            keywords.slice(0, 4).map((kw) => (
              <Badge
                key={kw.id}
                variant="outline"
                className="px-1.5 py-0 text-[10px] font-mono bg-muted/30"
              >
                {kw.text}
              </Badge>
            ))
          )}
          {keywords.length > 4 && (
            <span className="text-[10px] text-muted-foreground font-mono">
              +{keywords.length - 4}
            </span>
          )}
        </div>
      </div>
      <OutputHandle color="#f59e0b" />
    </BaseNode>
  );
}
