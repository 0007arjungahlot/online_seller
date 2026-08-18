'use client';
import { type NodeProps } from '@xyflow/react';
import { MessageSquare } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle, WaBubble } from './BaseNode';

export function TextNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  return (
    <BaseNode
      id={id}
      accentColor="#3b82f6"
      icon={<MessageSquare size={13} />}
      typeLabel="Text Message"
      selected={selected}
    >
      <InputHandle />
      <WaBubble
        header={d.header as string}
        body={d.body as string}
        footer={d.footer as string}
        empty="No message text configured"
      />
      <OutputHandle color="#3b82f6" />
    </BaseNode>
  );
}
