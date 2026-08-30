'use client';
import { SquareMousePointer, Globe, Phone, MessageCircle } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle, WaBubble } from './BaseNode';
import { type NodeProps } from '@xyflow/react';

export function ButtonsNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const buttons = (d.buttons as Array<{
    id: string;
    title: string;
    actionType?: 'reply' | 'url' | 'phone' | 'wa_message';
    url?: string;
    phone?: string;
  }>) || [];

  return (
    <BaseNode
      id={id}
      accentColor="#8b5cf6"
      icon={<SquareMousePointer size={13} />}
      typeLabel="Interactive Buttons"
      selected={selected}
    >
      <InputHandle />
      <WaBubble
        header={d.header as string}
        body={d.body as string}
        footer={d.footer as string}
        empty="No message content"
      />
      {buttons.map((btn, i) => (
        <div
          key={btn.id}
          className="relative border-t border-border/60 flex items-center justify-between px-3 py-1.5 text-[11px] text-muted-foreground font-medium gap-2"
        >
          <div className="flex items-center gap-1.5 truncate">
            {btn.actionType === 'url' && <Globe size={11} className="text-emerald-500 shrink-0" />}
            {btn.actionType === 'phone' && <Phone size={11} className="text-indigo-500 shrink-0" />}
            {btn.actionType === 'wa_message' && <MessageCircle size={11} className="text-green-500 shrink-0" />}
            <span className="truncate">{btn.title || `Button ${i + 1}`}</span>
          </div>
          {btn.actionType && btn.actionType !== 'reply' && (
            <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-muted/60 text-foreground/70 uppercase shrink-0">
              {btn.actionType === 'wa_message' ? 'WA' : btn.actionType}
            </span>
          )}
          <OutputHandle id={`btn_${btn.id}`} color="#8b5cf6" />
        </div>
      ))}
    </BaseNode>
  );
}

