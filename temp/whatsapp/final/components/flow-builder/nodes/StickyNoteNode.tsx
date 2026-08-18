'use client';

import { useState } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import { useFlowStore } from '@/lib/store';
import {
  StickyNote,
  Trash2,
  Pin,
  Palette,
  Eye,
  Edit2,
  Plus,
  X,
  PinOff,
  Check,
  Copy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const STICKY_COLORS = [
  { name: 'Yellow', bg: 'rgba(254, 240, 138, 0.28)', border: '#eab308', text: '#ca8a04', headerBorder: 'rgba(234, 179, 8, 0.35)' },
  { name: 'Blue', bg: 'rgba(191, 219, 254, 0.28)', border: '#3b82f6', text: '#2563eb', headerBorder: 'rgba(59, 130, 246, 0.35)' },
  { name: 'Green', bg: 'rgba(187, 247, 208, 0.28)', border: '#22c55e', text: '#16a34a', headerBorder: 'rgba(34, 197, 94, 0.35)' },
  { name: 'Purple', bg: 'rgba(233, 213, 255, 0.28)', border: '#a855f7', text: '#9333ea', headerBorder: 'rgba(168, 85, 247, 0.35)' },
  { name: 'Pink', bg: 'rgba(251, 207, 232, 0.28)', border: '#ec4899', text: '#db2777', headerBorder: 'rgba(236, 72, 153, 0.35)' },
  { name: 'Orange', bg: 'rgba(254, 215, 170, 0.28)', border: '#f97316', text: '#ea580c', headerBorder: 'rgba(249, 115, 22, 0.35)' },
  { name: 'Slate', bg: 'rgba(226, 232, 240, 0.28)', border: '#64748b', text: '#475569', headerBorder: 'rgba(100, 116, 139, 0.35)' },
];

const DEFAULT_STICKY_CONTENT = `# 📌 Flow Notes & Objectives

## 1. Flow Purpose
- Handles initial customer greetings
- Routes user by inquiry type (e.g. *Support* or *Sales*)

### 📝 Key Variables
- \`{{customer_name}}\` — Caller's profile name
- \`{{order_status}}\` — DB fetched status

> **Tip:** Drag a node over this note to pin it and move together!`;

export function StickyNoteNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const title = (d.title as string) || 'Sticky Note';
  const content = (d.content as string) !== undefined ? (d.content as string) : DEFAULT_STICKY_CONTENT;
  const colorIndex = typeof d.colorIndex === 'number' ? d.colorIndex : 0;
  const pinnedNodeIds = (d.pinnedNodeIds as string[]) || [];

  const [isEditing, setIsEditing] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showPinSelector, setShowPinSelector] = useState(false);
  const [copied, setCopied] = useState(false);

  const { setSelectedNodeId, showNodeNames } = useFlowStore();
  const { getNodes, setNodes, deleteElements } = useReactFlow();

  const copyNodeId = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const allNodes = getNodes();
  const themeColor = STICKY_COLORS[colorIndex] || STICKY_COLORS[0];

  const updateData = (patch: Record<string, unknown>) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n))
    );
  };

  const deleteNode = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteElements({ nodes: [{ id }] });
    setSelectedNodeId(null);
  };

  const togglePinNode = (targetId: string) => {
    const isPinned = pinnedNodeIds.includes(targetId);
    const newPinned = isPinned
      ? pinnedNodeIds.filter((p) => p !== targetId)
      : [...pinnedNodeIds, targetId];
    updateData({ pinnedNodeIds: newPinned });
  };

  // Candidate nodes for pinning
  const candidateNodes = allNodes.filter((n) => n.id !== id && n.type !== 'sticky_note');

  const customWidth = typeof d.width === 'number' ? d.width : undefined;
  const customHeight = typeof d.height === 'number' ? d.height : undefined;

  return (
    <div
      className={cn(
        'rounded-2xl border-2 shadow-lg backdrop-blur-md transition-all duration-150 min-w-[280px] min-h-[200px] select-none group/sticky relative flex flex-col',
        selected ? 'ring-2 ring-primary ring-offset-2' : '',
        showNodeNames && 'ring-2 ring-primary'
      )}
      style={{
        width: customWidth ? `${customWidth}px` : '100%',
        height: customHeight ? `${customHeight}px` : '100%',
        backgroundColor: themeColor.bg,
        borderColor: `${themeColor.border}88`,
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
      onClick={() => setSelectedNodeId(id)}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={260}
        minHeight={180}
        lineClassName="border-primary"
        handleClassName="h-3 w-3 bg-white border-2 border-primary rounded"
        onResize={(_, params) => {
          updateData({ width: params.width, height: params.height });
        }}
      />

      {/* Normal Content (Blurred if showNodeNames is active) */}
      <div className={cn('flex flex-col flex-1 h-full', showNodeNames && 'filter blur-[3.5px] opacity-20 select-none pointer-events-none')}>
        {/* Header */}
        <div
          className="flex items-center justify-between px-3 py-2 border-b border-black/10 shrink-0 cursor-move"
          style={{ borderColor: `${themeColor.border}44` }}
        >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <StickyNote size={14} style={{ color: themeColor.border }} />
          <input
            type="text"
            value={title}
            onChange={(e) => updateData({ title: e.target.value })}
            placeholder="Note Title"
            className="font-bold text-xs font-display bg-transparent border-none focus:outline-hidden truncate w-full"
            style={{ color: 'inherit' }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-1 shrink-0 ml-1">
          {/* View / Edit Mode Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(!isEditing);
            }}
            className="p-1 rounded-md hover:bg-black/10 transition-colors cursor-pointer"
            title={isEditing ? 'Preview Formatted' : 'Edit Markdown'}
          >
            {isEditing ? <Eye size={12} /> : <Edit2 size={12} />}
          </button>

          {/* Color Palette Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowColorPicker(!showColorPicker);
              setShowPinSelector(false);
            }}
            className="p-1 rounded-md hover:bg-black/10 transition-colors cursor-pointer"
            title="Change Note Color"
          >
            <Palette size={12} />
          </button>

          {/* Pin Nodes Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowPinSelector(!showPinSelector);
              setShowColorPicker(false);
            }}
            className={cn(
              'p-1 rounded-md transition-colors cursor-pointer',
              pinnedNodeIds.length > 0
                ? 'bg-primary text-primary-foreground font-bold'
                : 'hover:bg-black/10'
            )}
            title="Pin Nodes to Move Together"
          >
            <Pin size={12} />
          </button>

          {/* Delete Button */}
          <button
            type="button"
            onClick={deleteNode}
            className="p-1 rounded-md hover:bg-red-500/20 hover:text-red-700 transition-colors cursor-pointer"
            title="Delete Sticky Note"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Color Picker Dropdown */}
      {showColorPicker && (
        <div
          className="p-2 border-b border-black/10 flex items-center justify-center gap-2 bg-white/80 dark:bg-black/80 backdrop-blur-md rounded-lg mx-2 my-1.5 shadow-md z-20"
          onClick={(e) => e.stopPropagation()}
        >
          {STICKY_COLORS.map((c, idx) => (
            <button
              key={c.name}
              type="button"
              onClick={() => {
                updateData({ colorIndex: idx });
                setShowColorPicker(false);
              }}
              className={cn(
                'w-5 h-5 rounded-full border-2 transition-transform hover:scale-125 cursor-pointer shadow-xs',
                colorIndex === idx ? 'ring-2 ring-black dark:ring-white scale-110' : ''
              )}
              style={{ backgroundColor: c.border, borderColor: '#ffffff' }}
              title={c.name}
            />
          ))}
        </div>
      )}

      {/* Pin Nodes Manager Panel */}
      {showPinSelector && (
        <div
          className="p-2.5 border-b border-black/10 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-xl mx-2 my-1.5 shadow-xl text-xs space-y-2 z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between font-bold font-display text-[11px] text-foreground">
            <span className="flex items-center gap-1.5">
              <Pin size={11} className="text-primary" />
              Pinned Nodes ({pinnedNodeIds.length})
            </span>
            <button
              type="button"
              onClick={() => setShowPinSelector(false)}
              className="hover:text-foreground text-muted-foreground cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground leading-tight">
            Drag any node over this note to pin, or toggle nodes below:
          </p>

          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {candidateNodes.length === 0 ? (
              <div className="text-[10px] italic text-muted-foreground py-2 text-center">
                No other nodes on canvas to pin
              </div>
            ) : (
              candidateNodes.map((n) => {
                const isPinned = pinnedNodeIds.includes(n.id);
                const nodeData = n.data as Record<string, unknown>;
                const label = (nodeData?.name as string) || (nodeData?.label as string) || n.type;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => togglePinNode(n.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer text-left',
                      isPinned
                        ? 'bg-primary/15 border-primary text-primary font-semibold'
                        : 'bg-muted/40 border-border hover:bg-muted text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="truncate">{label}</span>
                    {isPinned ? <PinOff size={11} /> : <Plus size={11} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Pinned Badges Bar */}
      {pinnedNodeIds.length > 0 && !showPinSelector && (
        <div className="px-3 py-1 flex items-center gap-1 flex-wrap bg-black/5 text-[10px]">
          <Pin size={10} className="opacity-70 shrink-0" />
          <span className="font-semibold opacity-70">Pinned Nodes:</span>
          {pinnedNodeIds.map((pId) => {
            const node = allNodes.find((n) => n.id === pId);
            const name = (node?.data as Record<string, unknown>)?.name as string || node?.type || pId;
            return (
              <span
                key={pId}
                className="px-1.5 py-0.2 rounded-md bg-black/10 font-mono text-[9px] truncate max-w-[100px] flex items-center gap-1"
                title={pId}
              >
                <span>{name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePinNode(pId);
                  }}
                  className="hover:text-destructive cursor-pointer"
                  title="Unpin node"
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Content Area */}
      <div className="p-3 text-xs flex-1 min-h-[140px] flex flex-col cursor-text">
        {isEditing ? (
          <textarea
            value={content}
            onChange={(e) => updateData({ content: e.target.value })}
            placeholder="Write notes, markdown `# Heading`, `- list`, etc..."
            className="w-full h-full min-h-[160px] resize-none p-2 rounded-lg bg-black/5 font-mono text-[11px] leading-relaxed border-none focus:outline-hidden placeholder:opacity-50"
            style={{ color: 'inherit' }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div
            className="space-y-1.5 leading-relaxed overflow-y-auto max-h-[320px] pr-1 cursor-text"
            onDoubleClick={() => setIsEditing(true)}
            title="Double-click to edit note"
          >
            {renderMarkdown(content)}
          </div>
        )}
      </div>

        {/* Footer info hint */}
        <div className="px-3 py-1 border-t border-black/10 text-[9px] opacity-60 flex items-center justify-between">
          <span>{isEditing ? 'Editing markdown' : 'Double-click to edit'}</span>
          {pinnedNodeIds.length > 0 && (
            <span className="font-semibold flex items-center gap-1">
              <Pin size={9} /> {pinnedNodeIds.length} pinned
            </span>
          )}
        </div>
      </div>

      {/* ── Prominent Sticky Note ID Overlay (Active in "Show Node Names" Mode) ── */}
      {showNodeNames && (
        <div
          className="absolute inset-0 z-40 rounded-2xl bg-background/90 backdrop-blur-md border-2 border-primary shadow-2xl flex flex-col items-center justify-center p-3 text-center space-y-2 animate-fade-in"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedNodeId(id);
          }}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <StickyNote size={14} className="text-amber-500" />
            <span className="truncate max-w-[200px]">{title || 'Sticky Note'}</span>
          </div>

          <div className="w-full max-w-[220px] px-2.5 py-1.5 rounded-lg bg-muted/90 border border-border flex items-center justify-between gap-2 shadow-inner">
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

          <span className="text-[9px] font-medium text-muted-foreground">
            {copied ? '✅ ID Copied to clipboard!' : 'Sticky Note Container ID'}
          </span>
        </div>
      )}
    </div>
  );
}

function renderMarkdown(md: string) {
  if (!md) return <span className="opacity-50 italic">Empty note. Double click to edit.</span>;
  const lines = md.split('\n');

  return lines.map((line, idx) => {
    if (line.startsWith('# ')) {
      return (
        <h3 key={idx} className="font-extrabold text-sm border-b border-black/10 pb-0.5 mt-1 font-display">
          {line.replace('# ', '')}
        </h3>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <h4 key={idx} className="font-bold text-xs mt-1.5 font-display">
          {line.replace('## ', '')}
        </h4>
      );
    }
    if (line.startsWith('### ')) {
      return (
        <h5 key={idx} className="font-semibold text-[11px] mt-1 opacity-90 font-display">
          {line.replace('### ', '')}
        </h5>
      );
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-1.5 ml-1 text-[11px]">
          <span className="font-bold mt-0.5">•</span>
          <span>{parseInline(line.slice(2))}</span>
        </div>
      );
    }
    if (/^\d+\.\s/.test(line)) {
      const match = line.match(/^(\d+)\.\s(.*)/);
      return (
        <div key={idx} className="flex items-start gap-1.5 ml-1 text-[11px]">
          <span className="font-bold">{match?.[1]}.</span>
          <span>{parseInline(match?.[2] || '')}</span>
        </div>
      );
    }
    if (line.startsWith('> ')) {
      return (
        <div key={idx} className="border-l-2 border-current/40 pl-2 py-0.5 italic text-[10px] opacity-90 my-1">
          {parseInline(line.replace('> ', ''))}
        </div>
      );
    }
    if (line.trim() === '') {
      return <div key={idx} className="h-1.5" />;
    }
    return (
      <p key={idx} className="text-[11px]">
        {parseInline(line)}
      </p>
    );
  });
}

function parseInline(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1 py-0.2 rounded-md bg-black/10 font-mono text-[10px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
