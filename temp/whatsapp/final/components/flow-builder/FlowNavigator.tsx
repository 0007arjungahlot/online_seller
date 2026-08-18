'use client';

import { useState, useMemo } from 'react';
import { useReactFlow, type Node, type Edge } from '@xyflow/react';
import { Layers, ChevronRight, Workflow, X, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useFlowStore } from '@/lib/store';

interface FlowNavigatorProps {
  nodes: Node[];
  edges: Edge[];
}

interface FlowComponent {
  id: string;
  name: string;
  description: string;
  accent: string;
  nodeCount: number;
  triggerKeywords?: string[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function FlowNavigator({ nodes, edges }: FlowNavigatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredCompId, setHoveredCompId] = useState<string | null>(null);
  const { fitBounds } = useReactFlow();
  const { flowMeta } = useFlowStore();

  const components = useMemo(() => {
    if (nodes.length === 0) return [];

    // Union-Find grouping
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

    nodes.forEach((n) => find(n.id));
    edges.forEach((e) => {
      if (nodes.some((n) => n.id === e.source) && nodes.some((n) => n.id === e.target)) {
        union(e.source, e.target);
      }
    });

    const stickyNotes = nodes.filter((n) => n.type === 'sticky_note');
    const standardNodes = nodes.filter((n) => n.type !== 'sticky_note');

    stickyNotes.forEach((st) => {
      const pinned = (st.data?.pinnedNodeIds as string[]) || [];
      pinned.forEach((pId) => {
        if (nodes.some((n) => n.id === pId)) {
          union(st.id, pId);
        }
      });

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

    const result: FlowComponent[] = [];
    const PAD = 48;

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
          default:
            return '#3FA772';
        }
      };

      const customMeta = flowMeta[rootId] || {};

      result.push({
        id: rootId,
        name: customMeta.name || defaultName,
        description: customMeta.description || '',
        accent: customMeta.color || getAccent(firstNonSticky?.type),
        nodeCount: groupNodes.length,
        minX: minX - PAD,
        minY: minY - PAD,
        maxX: maxX + PAD,
        maxY: maxY + PAD,
      });

      groupIndex++;
    });

    return result;
  }, [nodes, edges, flowMeta]);

  const handleJumpToFlow = (comp: FlowComponent) => {
    fitBounds(
      {
        x: comp.minX,
        y: comp.minY,
        width: comp.maxX - comp.minX,
        height: comp.maxY - comp.minY,
      },
      { padding: 0.25, duration: 400 }
    );
  };

  const hoveredComp = useMemo(() => {
    if (!hoveredCompId) return null;
    return components.find((c) => c.id === hoveredCompId) || null;
  }, [components, hoveredCompId]);

  if (nodes.length === 0) return null;

  return (
    <div className="absolute top-3.5 left-3.5 z-20 select-none">
      {/* Navigator Toggle Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setHoveredCompId(null);
        }}
        className={cn(
          'h-8 px-2.5 gap-2 rounded-xl shadow-md border-border bg-card/90 backdrop-blur-md transition-all cursor-pointer',
          isOpen && 'border-primary ring-1 ring-primary/40 bg-card'
        )}
        title="Quickly jump to a flow container"
      >
        <Layers size={14} className="text-primary" />
        <span className="text-xs font-bold font-display">Flows</span>
        <Badge variant="secondary" className="px-1 py-0 text-[10px] h-4">
          {components.length}
        </Badge>
      </Button>

      {/* Capsule Menu Popup */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30 bg-transparent"
            onClick={() => {
              setIsOpen(false);
              setHoveredCompId(null);
            }}
          />
          <div className="absolute top-full left-0 mt-2 z-40 w-72 rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-2xl p-2.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-2 py-1.5 border-b border-border/50 mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold font-display uppercase tracking-wider text-muted-foreground">
                <Workflow size={12} className="text-primary" />
                <span>Jump to Flow Container</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setHoveredCompId(null);
                }}
                className="w-5 h-5 rounded-md flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>

            {/* List of Capsule Buttons */}
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
              {components.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => handleJumpToFlow(comp)}
                  onMouseEnter={() => setHoveredCompId(comp.id)}
                  onMouseLeave={() => setHoveredCompId(null)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full border border-border/70 hover:border-primary/60 bg-muted/30 hover:bg-muted/80 transition-all text-left cursor-pointer group shadow-xs hover:shadow-sm"
                  style={{
                    borderLeftWidth: 3,
                    borderLeftColor: comp.accent,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: comp.accent }}
                    />
                    <span className="text-xs font-semibold font-display text-foreground truncate group-hover:text-primary transition-colors">
                      {comp.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-background/80">
                      {comp.nodeCount} node{comp.nodeCount === 1 ? '' : 's'}
                    </Badge>
                    <ChevronRight size={12} className="text-muted-foreground opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>

            {/* Hover Description Tooltip Card (Positioned right alongside the menu popup, exactly like FlowBoundingBoxes) */}
            {hoveredComp && (
              <div
                className="absolute left-full top-0 ml-2.5 w-64 p-3 rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl z-50 animate-in fade-in zoom-in-95 pointer-events-none"
                style={{ borderLeft: `3px solid ${hoveredComp.accent}` }}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs font-display text-foreground mb-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hoveredComp.accent }}
                  />
                  <span className="truncate">{hoveredComp.name}</span>
                </div>

                {hoveredComp.description ? (
                  <p className="text-[11px] text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {hoveredComp.description}
                  </p>
                ) : (
                  <p className="text-[11px] italic text-muted-foreground/70">
                    No description added yet. Click to add notes or description.
                  </p>
                )}

                <div className="mt-2 pt-1.5 border-t border-border/50 text-[9px] text-primary flex items-center justify-between font-semibold">
                  <span>{hoveredComp.nodeCount} nodes</span>
                  <span>Click to jump into view</span>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
