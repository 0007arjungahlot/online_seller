'use client';

import { useMemo, useState } from 'react';
import { useViewport, type Node, type Edge } from '@xyflow/react';
import { useFlowStore } from '@/lib/store';
import { Edit2, X, Palette, AlignLeft, Check, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FlowBoundingBoxesProps {
  nodes: Node[];
  edges: Edge[];
  isDark?: boolean;
}

interface ComponentBox {
  id: string;
  name: string;
  description: string;
  accent: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const PALETTE_COLORS = [
  { label: 'Amber', hex: '#f59e0b' },
  { label: 'Royal Blue', hex: '#3b82f6' },
  { label: 'Emerald', hex: '#10b981' },
  { label: 'Purple', hex: '#8b5cf6' },
  { label: 'Cyan', hex: '#06b6d4' },
  { label: 'Orange', hex: '#f97316' },
  { label: 'Indigo', hex: '#6366f1' },
  { label: 'Teal', hex: '#14b8a6' },
  { label: 'Rose', hex: '#f43f5e' },
  { label: 'Slate', hex: '#64748b' },
];

export function FlowBoundingBoxes({ nodes, edges, isDark }: FlowBoundingBoxesProps) {
  const { x: vx, y: vy, zoom: vz } = useViewport();
  const { flowMeta, setFlowMeta } = useFlowStore();

  const [hoveredBoxId, setHoveredBoxId] = useState<string | null>(null);

  const [editingBox, setEditingBox] = useState<{
    id: string;
    name: string;
    description: string;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  const boxes = useMemo(() => {
    if (nodes.length === 0) return [];

    // Union-Find to group connected nodes & associated sticky notes
    const parent = new Map<string, string>();
    const find = (id: string): string => {
      if (!parent.has(id)) parent.set(id, id);
      if (parent.get(id) !== id) {
        parent.set(id, find(parent.get(id)!));
      }
      return parent.get(id)!;
    };
    const union = (a: string, b: string) => {
      const rootA = find(a);
      const rootB = find(b);
      if (rootA !== rootB) parent.set(rootA, rootB);
    };

    // Initialize all nodes (including sticky notes)
    nodes.forEach((n) => find(n.id));

    // Union edge-connected nodes
    edges.forEach((e) => {
      if (nodes.some((n) => n.id === e.source) && nodes.some((n) => n.id === e.target)) {
        union(e.source, e.target);
      }
    });

    // Union sticky notes with their pinned nodes or overlapping nodes
    const stickyNotes = nodes.filter((n) => n.type === 'sticky_note');
    const standardNodes = nodes.filter((n) => n.type !== 'sticky_note');

    stickyNotes.forEach((st) => {
      const pinned = (st.data?.pinnedNodeIds as string[]) || [];
      pinned.forEach((pId) => {
        if (nodes.some((n) => n.id === pId)) {
          union(st.id, pId);
        }
      });

      // Also check bounding-box overlap with standard nodes
      const sx = st.position.x;
      const sy = st.position.y;
      const sw = (st.measured?.width as number) || (st.data?.width as number) || 300;
      const sh = (st.measured?.height as number) || (st.data?.height as number) || 220;

      standardNodes.forEach((sn) => {
        const nx = sn.position.x;
        const ny = sn.position.y;
        const nw = (sn.measured?.width as number) || 270;
        const nh = (sn.measured?.height as number) || 160;
        if (nx + nw >= sx && nx <= sx + sw && ny + nh >= sy && ny <= sy + sh) {
          union(st.id, sn.id);
        }
      });
    });

    const groups = new Map<string, Node[]>();
    nodes.forEach((n) => {
      const root = find(n.id);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root)!.push(n);
    });

    const result: ComponentBox[] = [];
    const PAD = 36;

    let groupIndex = 1;
    groups.forEach((groupNodes, rootId) => {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      groupNodes.forEach((n) => {
        const x = n.position.x;
        const y = n.position.y;
        const defaultW = n.type === 'sticky_note' ? 300 : 270;
        const defaultH = n.type === 'sticky_note' ? 220 : 160;
        const w = (n.measured?.width as number) || (n.width as number) || defaultW;
        const h = (n.measured?.height as number) || (n.height as number) || defaultH;

        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + w);
        maxY = Math.max(maxY, y + h);
      });

      if (!isFinite(minX) || !isFinite(minY)) return;

      const trigger = groupNodes.find((n) => n.type === 'trigger');
      const firstNonSticky = groupNodes.find((n) => n.type !== 'sticky_note') || groupNodes[0];
      const d = (trigger || firstNonSticky)?.data as Record<string, unknown>;

      let defaultName = '';
      if (trigger) {
        const kw = (trigger.data as Record<string, unknown>)?.keywords as Array<{ text: string }> | undefined;
        const firstKw = kw?.[0]?.text;
        defaultName = firstKw ? `Flow: "${firstKw}"` : 'Trigger Flow';
      } else {
        defaultName = (d?.name as string) || (d?.title as string) || `Flow Group ${groupIndex}`;
      }

      const getAccent = (type?: string) => {
        switch (type) {
          case 'trigger':
            return '#f59e0b';
          case 'text':
            return '#3b82f6';
          case 'buttons':
            return '#8b5cf6';
          case 'list':
            return '#10b981';
          case 'form':
            return '#06b6d4';
          case 'condition':
          case 'condition_multi':
            return '#f97316';
          case 'db_lookup':
            return '#14b8a6';
          case 'sticky_note':
            return '#eab308';
          default:
            return '#3FA772';
        }
      };

      const customMeta = flowMeta[rootId] || {};
      const finalName = customMeta.name || defaultName;
      const finalDesc = customMeta.description || '';
      const finalColor = customMeta.color || getAccent(firstNonSticky?.type);

      result.push({
        id: rootId,
        name: finalName,
        description: finalDesc,
        accent: finalColor,
        x: minX - PAD,
        y: minY - PAD,
        width: maxX - minX + PAD * 2,
        height: maxY - minY + PAD * 2,
      });

      groupIndex++;
    });

    return result;
  }, [nodes, edges, flowMeta]);

  if (boxes.length === 0) return null;

  return (
    <>
      {/* Background Bounding Box Outlines */}
      <div
        className="absolute top-0 left-0 pointer-events-none z-0 origin-top-left"
        style={{
          transform: `translate(${vx}px, ${vy}px) scale(${vz})`,
        }}
      >
        {boxes.map((box) => (
          <div
            key={box.id}
            className="absolute rounded-2xl border-2 border-dashed pointer-events-none"
            style={{
              left: `${box.x}px`,
              top: `${box.y}px`,
              width: `${box.width}px`,
              height: `${box.height}px`,
              borderColor: `${box.accent}88`,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.015)' : 'rgba(0, 0, 0, 0.015)',
            }}
          />
        ))}
      </div>

      {/* Foreground Clickable Badges with Hover Description Popovers */}
      <div
        className="absolute top-0 left-0 pointer-events-none z-30 origin-top-left"
        style={{
          transform: `translate(${vx}px, ${vy}px) scale(${vz})`,
        }}
      >
        {boxes.map((box) => {
          const isHovered = hoveredBoxId === box.id;

          return (
            <div
              key={box.id}
              className="absolute pointer-events-auto"
              style={{
                left: `${box.x + 14}px`,
                top: `${box.y - 14}px`,
              }}
              onMouseEnter={() => setHoveredBoxId(box.id)}
              onMouseLeave={() => setHoveredBoxId(null)}
            >
              {/* Pill Button */}
              <button
                type="button"
                className="px-3 py-1 rounded-full text-xs font-bold font-display shadow-lg border flex items-center gap-1.5 cursor-pointer select-none hover:scale-105 active:scale-95 transition-all group backdrop-blur-md"
                style={{
                  color: box.accent,
                  backgroundColor: 'var(--card)',
                  borderColor: `${box.accent}99`,
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingBox({
                    id: box.id,
                    name: box.name,
                    description: box.description,
                    color: box.accent,
                    x: box.x,
                    y: box.y,
                  });
                }}
                title="Click to rename flow, edit description and change color"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 animate-pulse"
                  style={{ backgroundColor: box.accent }}
                />
                <span className="truncate max-w-[200px]">{box.name}</span>
                <Edit2 size={11} className="opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 text-muted-foreground" />
              </button>

              {/* Hover Description Tooltip Card */}
              {isHovered && !editingBox && (
                <div
                  className="absolute left-0 top-full mt-2 w-64 p-3 rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl z-50 animate-in fade-in zoom-in-95 pointer-events-none"
                  style={{ borderLeft: `3px solid ${box.accent}` }}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs font-display text-foreground mb-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: box.accent }}
                    />
                    <span className="truncate">{box.name}</span>
                  </div>

                  {box.description ? (
                    <p className="text-[11px] text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {box.description}
                    </p>
                  ) : (
                    <p className="text-[11px] italic text-muted-foreground/70">
                      No description added yet. Click to add notes or description.
                    </p>
                  )}

                  <div className="mt-2 pt-1.5 border-t border-border/50 text-[9px] text-primary flex items-center gap-1 font-semibold">
                    <Edit2 size={9} />
                    <span>Click badge to edit name & color</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Flow Region Editor Modal */}
      {editingBox && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs select-none"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setEditingBox(null)}
        >
          <div
            className="w-96 rounded-2xl border border-border bg-card shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150 relative z-[10000]"
            onClick={(e) => e.stopPropagation()}
            style={{ borderTop: `4px solid ${editingBox.color}` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: editingBox.color }}
                />
                <h3 className="font-bold text-sm font-display text-foreground">
                  Customize Flow Container
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBox(null)}
                className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Flow Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Flow Title
              </label>
              <input
                type="text"
                value={editingBox.name}
                onChange={(e) => setEditingBox({ ...editingBox, name: e.target.value })}
                placeholder="e.g. Greeting & Support Router"
                autoFocus
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background font-semibold focus:outline-hidden focus:border-primary"
              />
            </div>

            {/* Flow Description */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <AlignLeft size={12} />
                <span>Description / Notes</span>
              </label>
              <textarea
                value={editingBox.description}
                onChange={(e) => setEditingBox({ ...editingBox, description: e.target.value })}
                placeholder="Describe what this flow component accomplishes..."
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-hidden focus:border-primary resize-none leading-relaxed"
              />
            </div>

            {/* Color Picker */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Palette size={12} />
                <span>Container Accent Color</span>
              </label>
              <div className="grid grid-cols-5 gap-2 pt-1">
                {PALETTE_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setEditingBox({ ...editingBox, color: c.hex })}
                    className={cn(
                      'h-8 rounded-xl flex items-center justify-center border transition-all cursor-pointer shadow-xs hover:scale-105',
                      editingBox.color === c.hex
                        ? 'ring-2 ring-primary ring-offset-2 scale-105'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    )}
                    style={{ backgroundColor: c.hex }}
                    title={c.label}
                  >
                    {editingBox.color === c.hex && <Check size={14} className="text-white drop-shadow-md" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingBox(null)}
              >
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setFlowMeta(editingBox.id, {
                    name: editingBox.name.trim(),
                    description: editingBox.description.trim(),
                    color: editingBox.color,
                  });
                  setEditingBox(null);
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
