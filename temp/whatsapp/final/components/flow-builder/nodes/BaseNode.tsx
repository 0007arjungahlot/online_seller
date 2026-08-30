'use client';

import { useState } from 'react';
import { Handle, Position, useReactFlow, type Node } from '@xyflow/react';
import { useFlowStore } from '@/lib/store';
import { Trash2, Copy, Pin, PinOff, Check, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface BaseNodeProps {
  id: string;
  accentColor: string;
  icon: ReactNode;
  typeLabel: string;
  children: ReactNode;
  selected?: boolean;
  badge?: ReactNode;
  extraClass?: string;
}

export function BaseNode({
  id,
  accentColor,
  icon,
  typeLabel,
  children,
  selected,
  badge,
  extraClass,
}: BaseNodeProps) {
  const { setSelectedNodeId, showNodeNames } = useFlowStore();
  const { getNode, getNodes, setNodes, deleteElements } = useReactFlow();
  const [copied, setCopied] = useState(false);

  const currentNode = getNode(id);

  const copyNodeId = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Check if this node is pinned to ANY sticky note container on canvas
  const allNodes = getNodes();
  const stickyNotes = allNodes.filter((n) => n.type === 'sticky_note');

  const parentSticky = stickyNotes.find((st) =>
    ((st.data?.pinnedNodeIds as string[]) || []).includes(id)
  );

  let overlappingSticky: Node | null = null;
  if (currentNode) {
    const nx = currentNode.position.x;
    const ny = currentNode.position.y;
    const nw = (currentNode.measured?.width as number) || 270;
    const nh = (currentNode.measured?.height as number) || 160;

    overlappingSticky =
      stickyNotes.find((st) => {
        const sx = st.position.x;
        const sy = st.position.y;
        const sw = (st.measured?.width as number) || (st.data?.width as number) || 320;
        const sh = (st.measured?.height as number) || (st.data?.height as number) || 240;
        return nx + nw >= sx && nx <= sx + sw && ny + nh >= sy && ny <= sy + sh;
      }) || null;
  }

  const activeSticky = parentSticky || overlappingSticky;
  const isPinned = !!parentSticky;

  const togglePinToSticky = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeSticky) return;
    const currentPinned = (activeSticky.data?.pinnedNodeIds as string[]) || [];
    const currentlyPinned = currentPinned.includes(id);
    const newPinned = currentlyPinned
      ? currentPinned.filter((p) => p !== id)
      : [...currentPinned, id];

    setNodes((nds) =>
      nds.map((n) =>
        n.id === activeSticky.id
          ? { ...n, data: { ...n.data, pinnedNodeIds: newPinned } }
          : n
      )
    );
  };

  const deleteNode = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteElements({ nodes: [{ id }] });
    setSelectedNodeId(null);
  };

  const duplicateNode = (e: React.MouseEvent) => {
    e.stopPropagation();
    const curr = getNode(id);
    if (!curr) return;
    const newId = `node_${Date.now()}`;
    const newNode: Node = {
      ...curr,
      id: newId,
      position: { x: curr.position.x + 30, y: curr.position.y + 30 },
      selected: true,
    };
    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
    setSelectedNodeId(newId);
  };

  return (
    <div
      className={cn(
        'rounded-xl border bg-card text-card-foreground shadow-md transition-all duration-200 w-[270px] relative group/node cursor-pointer select-none z-10',
        selected
          ? 'ring-2 ring-primary border-primary shadow-lg'
          : 'border-border hover:border-border/80 hover:shadow-lg',
        isPinned && 'border-amber-400/70 shadow-amber-500/5',
        showNodeNames && 'ring-2 ring-primary/60 border-primary',
        extraClass
      )}
      onClick={() => setSelectedNodeId(id)}
    >
      {/* Floating Pin Action Bubble when overlapping or pinned */}
      {activeSticky && !showNodeNames && (
        <button
          type="button"
          onClick={togglePinToSticky}
          className={cn(
            'absolute -top-4 right-3 z-30 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xl border flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md',
            isPinned
              ? 'bg-amber-500 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 hover:bg-amber-600 hover:text-white'
              : 'bg-amber-100 text-amber-900 border-amber-400 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200 animate-pulse'
          )}
          title={
            isPinned
              ? `Pinned to "${(activeSticky.data?.title as string) || 'Note Container'}" (Click to unpin)`
              : `Click to Pin Node Container to "${(activeSticky.data?.title as string) || 'Note Container'}"`
          }
        >
          {isPinned ? <PinOff size={11} /> : <Pin size={11} />}
          <span>{isPinned ? 'Pinned to Note' : 'Pin to Note'}</span>
        </button>
      )}

      {/* Pinned Container Badge on Top-Left */}
      {isPinned && parentSticky && !showNodeNames && (
        <div className="absolute -top-3 left-3 z-20 px-2 py-0.5 rounded-md text-[9px] font-bold shadow-xs border bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-400/60 flex items-center gap-1 max-w-[150px] truncate">
          <Pin size={8} className="fill-current text-amber-600 shrink-0" />
          <span className="truncate">{(parentSticky.data?.title as string) || 'Note Container'}</span>
        </div>
      )}

      {/* Normal Node Content (Blurred when showNodeNames is active) */}
      <div className={cn('transition-all duration-200', showNodeNames && 'filter blur-[3.5px] opacity-20 select-none pointer-events-none')}>
        {/* Node Header */}
        <div
          className="flex items-center gap-2 px-3 py-2 border-b border-border/70 bg-muted/40 rounded-t-xl"
          style={{ borderLeft: `3px solid ${accentColor}` }}
        >
          <span style={{ color: accentColor }} className="shrink-0">
            {icon}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-[11px] font-bold font-display text-foreground truncate">
                {typeLabel}
              </span>
              <span className="text-[9px] font-mono text-muted-foreground/70 shrink-0 truncate" title={`Node ID: ${id}`}>
                #{id.length > 12 ? `${id.slice(0, 10)}...` : id}
              </span>
            </div>
          </div>
          {badge}
          <div className="opacity-0 group-hover/node:opacity-100 transition-opacity flex items-center gap-0.5 ml-1">
            <button
              type="button"
              onClick={duplicateNode}
              className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Duplicate node"
            >
              <Copy size={11} />
            </button>
            <button
              type="button"
              onClick={deleteNode}
              className="p-1 rounded-md hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
              title="Delete node"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>

        {/* Node Body */}
        <div className="p-2 relative bg-card text-foreground rounded-b-xl">{children}</div>
      </div>

      {/* ── Prominent Node Name & ID Overlay (Active in "Show Node Names" Mode) ── */}
      {showNodeNames && (
        <div
          className="absolute inset-0 z-40 rounded-xl bg-background/90 backdrop-blur-md border-2 border-primary shadow-2xl flex flex-col items-center justify-center p-3 text-center space-y-2 animate-fade-in"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedNodeId(id);
          }}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <span style={{ color: accentColor }}>{icon}</span>
            <span className="truncate max-w-[170px]">{typeLabel}</span>
          </div>

          <div className="w-full px-2.5 py-1.5 rounded-lg bg-muted/90 border border-border flex items-center justify-between gap-2 shadow-inner">
            <span className="text-[11px] font-mono font-bold text-primary truncate select-all" title={id}>
              {id}
            </span>
            <button
              type="button"
              onClick={copyNodeId}
              className="p-1 rounded-md hover:bg-background text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
              title="Copy exact Node ID to clipboard"
            >
              {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
            </button>
          </div>

          <span className="text-[9px] font-medium text-muted-foreground flex items-center gap-1">
            {copied ? (
              <span className="text-emerald-500 font-bold">✅ Copied to clipboard!</span>
            ) : (
              <span>Click copy icon to copy ID</span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export function InputHandle({
  id,
  style,
}: {
  id?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Handle
      type="target"
      position={Position.Left}
      id={id || 'in'}
      style={{
        background: 'var(--card)',
        borderColor: 'var(--primary)',
        borderWidth: 2.5,
        width: 13,
        height: 13,
        left: -7,
        zIndex: 10,
        ...style,
      }}
    />
  );
}

export function OutputHandle({
  id,
  color,
  style,
}: {
  id?: string;
  color?: string;
  style?: React.CSSProperties;
}) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const handleId = id || 'out';
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const nodeEl = target.closest('.react-flow__node');
    const nodeId = nodeEl?.getAttribute('data-id');
    if (nodeId) {
      window.dispatchEvent(
        new CustomEvent('wafb_open_node_menu', {
          detail: {
            nodeId,
            handleId,
            x: rect.right + 12,
            y: rect.top - 20,
          },
        })
      );
    }
  };

  return (
    <Handle
      type="source"
      position={Position.Right}
      id={id || 'out'}
      onClick={handleClick}
      style={{
        background: 'var(--card)',
        borderColor: color || 'var(--primary)',
        borderWidth: 2.5,
        width: 13,
        height: 13,
        right: -7,
        zIndex: 10,
        ...style,
      }}
    />
  );
}

export function WaBubble({
  header,
  body,
  footer,
  empty,
}: {
  header?: string;
  body?: string;
  footer?: string;
  empty?: string;
}) {
  return (
    <div
      className="rounded-lg p-2.5 wa-bubble text-[11px] leading-relaxed border border-border/40 shadow-xs"
      style={{ minHeight: 52, maxHeight: 85, overflow: 'hidden' }}
    >
      {!body && !header ? (
        <span className="italic opacity-60">{empty || 'Empty message content'}</span>
      ) : (
        <>
          {header && <div className="font-bold text-[11px] mb-0.5">{header}</div>}
          {body && (
            <div
              className="line-clamp-2"
              style={{ lineHeight: 1.35 }}
            >
              {body}
            </div>
          )}
          {footer && (
            <div className="mt-1 text-[9px] opacity-70 italic">{footer}</div>
          )}
        </>
      )}
    </div>
  );
}
