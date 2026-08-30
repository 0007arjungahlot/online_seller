'use client';
import { List, Globe, Phone, MessageCircle } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle, WaBubble } from './BaseNode';
import { type NodeProps } from '@xyflow/react';

export function ListNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const rows = (d.rows as Array<{
    id: string;
    title: string;
    description?: string;
    actionType?: 'reply' | 'url' | 'phone' | 'wa_message';
    url?: string;
    phone?: string;
  }>) || [];

  return (
    <BaseNode
      id={id}
      accentColor="#10b981"
      icon={<List size={13} />}
      typeLabel="Interactive List"
      selected={selected}
    >
      <InputHandle />
      <WaBubble header={d.header as string} body={d.body as string} empty="No message content" />
      <div className="border-t border-border/60 px-3 py-1.5 text-[11px] font-semibold text-primary">
        {(d.buttonText as string) || 'View options'}
      </div>
      {rows.map((row, i) => (
        <div
          key={row.id}
          className="relative border-t border-border/50 flex items-center gap-2 px-3 py-1.5 text-[10px] text-muted-foreground"
        >
          <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold bg-accent/15 text-accent border border-accent/25 shrink-0">
            {i + 1}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 truncate font-medium text-foreground">
              {row.actionType === 'url' && <Globe size={10} className="text-emerald-500 shrink-0" />}
              {row.actionType === 'phone' && <Phone size={10} className="text-indigo-500 shrink-0" />}
              {row.actionType === 'wa_message' && <MessageCircle size={10} className="text-green-500 shrink-0" />}
              <span className="truncate">{row.title}</span>
            </div>
            {row.description && (
              <div className="text-[9px] text-muted-foreground truncate">{row.description}</div>
            )}
          </div>
          {row.actionType && row.actionType !== 'reply' && (
            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-muted/60 text-foreground/70 uppercase shrink-0">
              {row.actionType === 'wa_message' ? 'WA' : row.actionType}
            </span>
          )}
          <OutputHandle id={`row_${row.id}`} color="#10b981" />
        </div>
      ))}
    </BaseNode>
  );
}

