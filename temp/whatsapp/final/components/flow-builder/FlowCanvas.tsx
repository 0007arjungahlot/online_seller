'use client';

import {
  ReactFlow,
  Background,
  Controls,
  ControlButton,
  MiniMap,
  useNodesState,
  useEdgesState,
  useNodes,
  useEdges,
  addEdge,
  BackgroundVariant,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type MiniMapNodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFlowStore } from '@/lib/store';
import { useTheme } from 'next-themes';
import { Maximize2, Minimize2, Target, AlertTriangle } from 'lucide-react';
import { getPhoneNumbers, getFlows } from '@/lib/service';
import { TriggerNode } from './nodes/TriggerNode';
import { TextNode } from './nodes/TextNode';
import { ButtonsNode } from './nodes/ButtonsNode';
import { ListNode } from './nodes/ListNode';
import { FormNode } from './nodes/FormNode';
import { ConditionNode } from './nodes/ConditionNode';
import { DbLookupNode } from './nodes/DbLookupNode';
import { StickyNoteNode } from './nodes/StickyNoteNode';
import { LanguageNode, DEFAULT_LANGUAGES } from './nodes/LanguageNode';
import { FlowEdge } from './FlowEdge';
import { FlowBoundingBoxes } from './FlowBoundingBoxes';
import { FlowNavigator } from './FlowNavigator';
import { FlowToolbar } from './FlowToolbar';
import { NodeInsertMenu } from './NodeInsertMenu';
import { cn } from '@/lib/utils';
import type { FlowNode, FlowConnection } from '@/lib/types';

interface CanvasSnapshot {
  nodes: Node[];
  edges: Edge[];
}

const nodeTypes = {
  trigger: TriggerNode,
  text: TextNode,
  buttons: ButtonsNode,
  list: ListNode,
  language: LanguageNode,
  form: FormNode,
  condition: ConditionNode,
  condition_multi: ConditionNode,
  db_lookup: DbLookupNode,
  sticky_note: StickyNoteNode,
};

const edgeTypes = {
  flow: FlowEdge,
};

const defaultEdgeOptions = {
  type: 'flow',
};

// ── Custom MiniMap Node Renderer with Connection Lines ─────────
function CustomMiniMapNode(props: MiniMapNodeProps) {
  const { id, x, y, width, height, className } = props;
  const edges = useEdges();
  const nodes = useNodes();

  const outgoing = useMemo(() => {
    return edges.filter((e) => e.source === id);
  }, [edges, id]);

  const nodeMap = useMemo(() => {
    return new Map(nodes.map((n) => [n.id, n]));
  }, [nodes]);

  const node = nodeMap.get(id);
  const nodeType = node?.type || '';
  const isSticky = nodeType === 'sticky_note';

  // Explicit vibrant node color palette
  const nodeColor = useMemo(() => {
    if (isSticky) return 'rgba(234, 179, 8, 0.22)';
    const colorMap: Record<string, string> = {
      trigger: '#f59e0b',
      text: '#3b82f6',
      buttons: '#8b5cf6',
      list: '#10b981',
      language: '#0ea5e9',
      form: '#06b6d4',
      condition: '#f97316',
      condition_multi: '#6366f1',
      db_lookup: '#14b8a6',
    };
    return colorMap[nodeType] || '#3FA772';
  }, [isSticky, nodeType]);

  const nodeStroke = isSticky ? 'rgba(234, 179, 8, 0.7)' : 'rgba(255, 255, 255, 0.25)';

  return (
    <g className={cn('react-flow__minimap-node-group pointer-events-none', className)}>
      {/* 1. Outgoing Connection Curves */}
      {outgoing.map((edge) => {
        const targetNode = nodeMap.get(edge.target);
        if (!targetNode) return null;

        const targetW = (targetNode.measured?.width as number) || (targetNode.width as number) || 270;
        const targetH = (targetNode.measured?.height as number) || (targetNode.height as number) || 150;

        const sx = x + width;
        const sy = y + height / 2;
        const tx = targetNode.position.x;
        const ty = targetNode.position.y + targetH / 2;

        const dx = Math.max(30, Math.abs(tx - sx) * 0.45);
        const pathData = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;

        return (
          <path
            key={edge.id}
            d={pathData}
            fill="none"
            stroke="rgba(148, 163, 184, 0.85)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={edge.animated ? '4 3' : undefined}
          />
        );
      })}

      {/* 2. Node Shape (Painted with vibrant color via inline style to prevent CSS override) */}
      <rect
        x={x}
        y={y}
        rx={isSticky ? 8 : 4}
        ry={isSticky ? 8 : 4}
        width={width}
        height={height}
        style={{
          fill: nodeColor,
          stroke: nodeStroke,
          strokeWidth: isSticky ? 1.5 : 1,
          strokeDasharray: isSticky ? '5 4' : undefined,
        }}
      />
    </g>
  );
}

let idCounter = 1;
function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${idCounter++}`;
}

function makeDefaultNodeData(type: string): Record<string, unknown> {
  switch (type) {
    case 'trigger':
      return { matchType: 'contains', keywords: [{ id: uid('kw'), text: 'hi' }] };
    case 'text':
      return { header: '', body: 'Hello! How can I help you today?', footer: '' };
    case 'buttons':
      return {
        header: '',
        body: 'Please choose an option:',
        footer: '',
        buttonMode: 'quick_reply',
        buttons: [{ id: uid('btn'), title: 'Option 1' }],
        ctaButtons: [],
      };
    case 'list':
      return {
        header: '',
        body: 'Select from the list below:',
        footer: '',
        buttonText: 'View options',
        rows: [{ id: uid('row'), title: 'Option 1', description: '' }],
      };
    case 'language':
      return {
        header: 'Choose Language',
        body: 'Please select your preferred language below 👇',
        footer: '',
        buttonText: 'Select Language',
        languages: DEFAULT_LANGUAGES,
        enableMoreOption: true,
        moreOptionLabel: '🌐 More Languages...',
      };
    case 'form':
      return {
        body: 'Please provide the requested details:',
        buttonText: 'Open form',
        fields: [{ id: uid('fld'), type: 'short_text', label: 'Your name', required: true, options: [] }],
      };
    case 'condition':
      return { mode: 'if_else', rules: [{ id: uid('r'), variable: 'name', operator: 'is_set', value: '' }] };
    case 'condition_multi':
      return { mode: 'multi', rules: [{ id: uid('r'), variable: 'name', operator: 'equals', value: '' }] };
    case 'db_lookup':
      return {
        schema: 'public',
        table: 'orders',
        filterColumn: 'phone_number',
        filterValue: '{{wa_id}}',
        selectColumn: 'status',
        saveAsVariable: 'order_status',
      };
    case 'sticky_note':
      return {
        title: 'Sticky Note',
        content: `# 📌 Flow Notes & Objectives\n\n## 1. Flow Purpose\n- Handles initial customer greetings\n- Routes user by inquiry type\n\n### 📝 Key Variables\n- \`{{customer_name}}\`\n- \`{{order_status}}\`\n\n> **Tip:** Drag a node over this note to pin it and move together!`,
        colorIndex: 0,
        pinnedNodeIds: [],
        width: 320,
        height: 240,
      };
    default:
      return {};
  }
}

// Helper to calculate node height for layout
function getNodeEstimateHeight(node: Node): number {
  if (node.measured?.height) return node.measured.height;
  const d = (node.data as Record<string, unknown>) || {};
  switch (node.type) {
    case 'trigger':
      return 140;
    case 'text':
      return 150;
    case 'buttons':
      const btnCount = ((d.buttons as unknown[]) || []).length || 1;
      return 140 + btnCount * 30;
    case 'list':
      const rowCount = ((d.rows as unknown[]) || []).length || 1;
      return 150 + rowCount * 34;
    case 'condition':
    case 'condition_multi':
      const ruleCount = ((d.rules as unknown[]) || []).length || 1;
      return 140 + ruleCount * 28;
    case 'form':
      const fieldCount = ((d.fields as unknown[]) || []).length || 1;
      return 150 + fieldCount * 28;
    case 'db_lookup':
      return 160;
    case 'sticky_note':
      return (d.height as number) || 240;
    default:
      return 160;
  }
}

// Helper to get port index on source node for strict top-to-bottom branching
function getSourcePortIndex(node: Node | undefined, portId: string | null | undefined): number {
  if (!node || !portId) return 0;
  const d = (node.data as Record<string, unknown>) || {};
  if (portId === 'out' || portId === 'yes') return 0;
  if (portId === 'no' || portId === 'else') return 999;
  if (portId.startsWith('btn_')) {
    const btnId = portId.replace('btn_', '');
    const btns = (d.buttons as Array<{ id: string }>) || [];
    const idx = btns.findIndex((b) => b.id === btnId);
    return idx >= 0 ? idx : 0;
  }
  if (portId.startsWith('row_')) {
    const rowId = portId.replace('row_', '');
    const rows = (d.rows as Array<{ id: string }>) || [];
    const idx = rows.findIndex((r) => r.id === rowId);
    return idx >= 0 ? idx : 0;
  }
  if (portId.startsWith('rule_')) {
    const ruleId = portId.replace('rule_', '');
    const rules = (d.rules as Array<{ id: string }>) || [];
    const idx = rules.findIndex((r) => r.id === ruleId);
    return idx >= 0 ? idx : 0;
  }
  return 0;
}

// Custom Grid Layout:
// 1. Assign each node to a column.
// 2. Sort nodes in each column strictly by source port order.
// 3. Find column with maximum rows.
// 4. Assign rows in other columns centered/aligned with that column.
function computeLayeredLayout(
  nodesSubset: Node[],
  edges: Edge[]
): { positions: Map<string, { x: number; y: number }>; width: number; height: number } {
  const NODE_WIDTH = 270;
  const COL_GAP = 120;
  const ROW_GAP = 48;
  const idSet = new Set(nodesSubset.map((n) => n.id));
  const nodeMap = new Map<string, Node>(nodesSubset.map((n) => [n.id, n]));

  // 1. Adjacency & incoming edge maps (including port info)
  const outEdges = new Map<string, Array<{ target: string; sourcePort?: string }>>();
  const inEdges = new Map<string, Array<{ source: string; sourcePort?: string }>>();
  nodesSubset.forEach((n) => {
    outEdges.set(n.id, []);
    inEdges.set(n.id, []);
  });
  edges.forEach((c) => {
    if (idSet.has(c.source) && idSet.has(c.target)) {
      outEdges.get(c.source)!.push({ target: c.target, sourcePort: c.sourceHandle || undefined });
      inEdges.get(c.target)!.push({ source: c.source, sourcePort: c.sourceHandle || undefined });
    }
  });

  // 2. ASSIGN GRID COLUMNS (Topological Longest-Path Depth)
  const depth = new Map<string, number>();
  const indegree = new Map<string, number>();
  nodesSubset.forEach((n) => indegree.set(n.id, inEdges.get(n.id)!.length));
  const roots = nodesSubset
    .filter((n) => indegree.get(n.id) === 0)
    .sort((a, b) => (a.type === 'trigger' ? 0 : 1) - (b.type === 'trigger' ? 0 : 1));

  const queue = roots.map((n) => n.id);
  const queued = new Set(queue);
  queue.forEach((id) => depth.set(id, 0));

  let guard = 0;
  while (queue.length && guard++ < nodesSubset.length * 10) {
    const id = queue.shift()!;
    queued.delete(id);
    const d = depth.get(id)!;
    outEdges.get(id)!.forEach(({ target }) => {
      const nd = d + 1;
      if (!depth.has(target) || depth.get(target)! < nd) {
        depth.set(target, nd);
        if (!queued.has(target)) {
          queue.push(target);
          queued.add(target);
        }
      }
    });
  }

  let maxKnownCol = 0;
  depth.forEach((d) => {
    if (d > maxKnownCol) maxKnownCol = d;
  });
  nodesSubset.forEach((n) => {
    if (!depth.has(n.id)) depth.set(n.id, maxKnownCol + 1);
  });

  const columns = new Map<number, Node[]>();
  nodesSubset.forEach((n) => {
    const d = depth.get(n.id)!;
    if (!columns.has(d)) columns.set(d, []);
    columns.get(d)!.push(n);
  });
  const colKeys = [...columns.keys()].sort((a, b) => a - b);

  // 3. STRICT PORT-ORDER SORTING IN EACH COLUMN TO PREVENT CROSSING WIRES
  colKeys.forEach((c) => {
    const colNodes = columns.get(c)!;
    colNodes.sort((a, b) => {
      const inA = inEdges.get(a.id) || [];
      const inB = inEdges.get(b.id) || [];
      const parentA = inA[0];
      const parentB = inB[0];

      if (parentA && parentB) {
        // If from the same parent node, order by port index!
        if (parentA.source === parentB.source) {
          const srcNode = nodeMap.get(parentA.source);
          return (
            getSourcePortIndex(srcNode, parentA.sourcePort) -
            getSourcePortIndex(srcNode, parentB.sourcePort)
          );
        }
        // If different parents, order by parent position
        const pNodeA = nodeMap.get(parentA.source);
        const pNodeB = nodeMap.get(parentB.source);
        return (pNodeA?.position?.y || 0) - (pNodeB?.position?.y || 0);
      }
      return (a.position?.y || 0) - (b.position?.y || 0);
    });
  });

  // 4. FIND THE COLUMN WITH MAXIMUM ROWS (The Anchor Column)
  let maxColIndex = colKeys[0] || 0;
  let maxRowsCount = 0;
  colKeys.forEach((c) => {
    const count = columns.get(c)!.length;
    if (count > maxRowsCount) {
      maxRowsCount = count;
      maxColIndex = c;
    }
  });

  // 5. ASSIGN ROWS ACCORDING TO THE MAXIMUM-ROW COLUMN
  const rowAssignment = new Map<string, number>();

  // In the maximum column, assign uniform 0, 1, 2, ...
  columns.get(maxColIndex)!.forEach((node, idx) => {
    rowAssignment.set(node.id, idx);
  });

  // Backward propagation (from maxColIndex - 1 down to 0):
  // Each node's row is centered relative to its children in subsequent columns
  for (let c = maxColIndex - 1; c >= 0; c--) {
    const colNodes = columns.get(c) || [];
    let lastRow = -1;
    colNodes.forEach((node) => {
      const targets = outEdges.get(node.id) || [];
      const childRows = targets
        .map(({ target }) => rowAssignment.get(target))
        .filter((r): r is number => r !== undefined);

      let targetRow: number;
      if (childRows.length > 0) {
        // Center between topmost and bottommost child row
        const minR = Math.min(...childRows);
        const maxR = Math.max(...childRows);
        targetRow = (minR + maxR) / 2;
      } else {
        targetRow = lastRow + 1;
      }

      if (targetRow <= lastRow) {
        targetRow = lastRow + 1;
      }
      rowAssignment.set(node.id, targetRow);
      lastRow = targetRow;
    });
  }

  // Forward propagation (from maxColIndex + 1 up to max):
  // Each node's row aligns directly with its parent row + port offset
  for (let c = maxColIndex + 1; c <= colKeys[colKeys.length - 1]; c++) {
    const colNodes = columns.get(c) || [];
    let lastRow = -1;
    colNodes.forEach((node) => {
      const sources = inEdges.get(node.id) || [];
      const parentRows = sources
        .map(({ source }) => rowAssignment.get(source))
        .filter((r): r is number => r !== undefined);

      let targetRow: number;
      if (parentRows.length > 0) {
        targetRow = parentRows.reduce((a, b) => a + b, 0) / parentRows.length;
      } else {
        targetRow = lastRow + 1;
      }

      if (targetRow <= lastRow) {
        targetRow = lastRow + 1;
      }
      rowAssignment.set(node.id, targetRow);
      lastRow = targetRow;
    });
  }

  // 6. MAP ROW ASSIGNMENTS TO PIXEL Y COORDINATES WITH OVERLAP RESOLUTION
  const yTop = new Map<string, number>();
  const ROW_BASE_UNIT = 180; // height per logical row

  colKeys.forEach((c) => {
    const colNodes = columns.get(c)!;
    let currentY = 0;
    colNodes.forEach((node, i) => {
      const idealRow = rowAssignment.get(node.id) ?? i;
      const idealY = idealRow * (ROW_BASE_UNIT + ROW_GAP);
      const placedY = Math.max(currentY, idealY);
      yTop.set(node.id, placedY);
      currentY = placedY + getNodeEstimateHeight(node) + ROW_GAP;
    });
  });

  // Final grid coordinates
  const positions = new Map<string, { x: number; y: number }>();
  let colX = 0;
  let maxBottom = 0;
  colKeys.forEach((c) => {
    columns.get(c)!.forEach((n) => {
      const y = Math.round(yTop.get(n.id)!);
      positions.set(n.id, { x: colX, y });
      maxBottom = Math.max(maxBottom, y + getNodeEstimateHeight(n));
    });
    colX += NODE_WIDTH + COL_GAP;
  });

  const width = Math.max(NODE_WIDTH, colX - COL_GAP);
  const height = Math.max(1, maxBottom);
  return { positions, width, height };
}

export function FlowCanvas() {
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const {
    fitView,
    setCenter,
    zoomIn,
    zoomOut,
    zoomTo,
    getZoom,
    getViewport,
    setViewport,
    deleteElements,
  } = useReactFlow();
  const {
    selectedNodeId,
    setSelectedNodeId,
    nodes: storeNodes,
    connections: storeConns,
    isFullscreen,
    toggleFullscreen,
  } = useFlowStore();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [search, setSearch] = useState('');
  const [undoStack, setUndoStack] = useState<CanvasSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<CanvasSnapshot[]>([]);

  // Deep link from troubleshooter
  const searchParams = useSearchParams();
  const urlNodeId = searchParams.get('node');
  const urlPhoneId = searchParams.get('phone');
  const urlFlow = searchParams.get('flow');
  const [focusedNodeAlert, setFocusedNodeAlert] = useState<string | null>(null);

  // State for quick connect node insertion menu
  const [insertMenu, setInsertMenu] = useState<{
    sourceNodeId: string;
    sourcePort: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const centeredNodeRef = useRef<string | null>(null);

  // 1. Auto-switch phone number if specified in URL query
  useEffect(() => {
    if (!urlPhoneId) return;
    const cfg = useFlowStore.getState().supabaseConfig;
    if (!cfg) return;
    const activeP = useFlowStore.getState().activePhone;
    if (activeP?.phone_number_id === urlPhoneId) return;

    getPhoneNumbers(cfg).then((phones) => {
      const match = phones.find((p) => p.phone_number_id === urlPhoneId);
      if (match) {
        useFlowStore.getState().setActivePhone(match);
      }
    }).catch(() => {});
  }, [urlPhoneId]);

  // 2. Auto-focus and smoothly center canvas onto problem node from URL
  useEffect(() => {
    if (!urlNodeId || centeredNodeRef.current === urlNodeId || rfNodes.length === 0) return;

    const targetNode = rfNodes.find((n) => n.id === urlNodeId);
    if (targetNode) {
      centeredNodeRef.current = urlNodeId;
      setSelectedNodeId(urlNodeId);
      setFocusedNodeAlert(urlNodeId);

      // Select target node on canvas
      setRfNodes((nds) =>
        nds.map((n) => ({
          ...n,
          selected: n.id === urlNodeId,
        }))
      );

      // Smooth pan and center directly onto problem node
      setTimeout(() => {
        const cx = targetNode.position.x + 135;
        const cy = targetNode.position.y + 80;
        setCenter(cx, cy, { zoom: 1.25, duration: 600 });
      }, 150);

      const timer = setTimeout(() => {
        setFocusedNodeAlert(null);
      }, 6000);

      return () => clearTimeout(timer);
    }
  }, [urlNodeId, rfNodes.length, setCenter, setSelectedNodeId, setRfNodes]);

  // Snapshot manager for undo/redo
  const pushSnapshot = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-40), { nodes: rfNodes, edges: rfEdges }]);
    setRedoStack([]);
  }, [rfNodes, rfEdges]);

  // Synchronized rigid 1:1 movement for pinned nodes inside note container
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      const extraChanges: NodeChange[] = [];

      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.id) {
          const currentNode = rfNodes.find((n) => n.id === change.id);
          if (currentNode && currentNode.type === 'sticky_note' && change.position) {
            const pinnedIds = (currentNode.data?.pinnedNodeIds as string[]) || [];
            if (pinnedIds.length > 0) {
              const dx = change.position.x - currentNode.position.x;
              const dy = change.position.y - currentNode.position.y;
              if (dx !== 0 || dy !== 0) {
                pinnedIds.forEach((pId) => {
                  const pNode = rfNodes.find((n) => n.id === pId);
                  if (pNode) {
                    extraChanges.push({
                      id: pId,
                      type: 'position',
                      position: {
                        x: pNode.position.x + dx,
                        y: pNode.position.y + dy,
                      },
                      dragging: change.dragging,
                    });
                  }
                });
              }
            }
          }
        }
      });

      onNodesChange([...changes, ...extraChanges]);
    },
    [rfNodes, onNodesChange]
  );

  // Function to map store format to ReactFlow format
  const syncToCanvas = useCallback(
    (nodes: FlowNode[], conns: FlowConnection[], autoFit = false) => {
      const rfN: Node[] = nodes.map((n) => {
        const d = (n.data as Record<string, unknown>) || {};
        const width = (n.width as number) || (d.width as number);
        const height = (n.height as number) || (d.height as number);
        return {
          id: n.id,
          type: n.type,
          position: { x: n.x, y: n.y },
          style: {
            ...(n.style || {}),
            ...(width ? { width } : {}),
            ...(height ? { height } : {}),
          },
          width,
          height,
          data: { ...d, nodeType: n.type },
        };
      });
      const rfE: Edge[] = conns.map((c) => ({
        id: c.id,
        source: c.sourceId,
        sourceHandle: c.sourcePort,
        target: c.targetId,
        targetHandle: c.targetPort,
        type: 'flow',
      }));
      setRfNodes(rfN);
      setRfEdges(rfE);
      if (autoFit && rfN.length > 0) {
        setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 100);
      }
    },
    [fitView, setRfNodes, setRfEdges]
  );

  // Load store nodes & exact viewport position onto canvas on mount
  useEffect(() => {
    if (storeNodes.length > 0) {
      syncToCanvas(storeNodes, storeConns, false);
    }
    const savedVp = useFlowStore.getState().viewport;
    if (savedVp) {
      setTimeout(() => {
        setViewport(savedVp, { duration: 0 });
        setZoom(savedVp.zoom);
      }, 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for store canvas synchronization events (import, clear, load cloud flow)
  useEffect(() => {
    function handleSync(e: Event) {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        syncToCanvas(detail.nodes || [], detail.connections || [], true);
      }
    }
    window.addEventListener('wafb_canvas_sync', handleSync);
    return () => window.removeEventListener('wafb_canvas_sync', handleSync);
  }, [syncToCanvas]);

  // Listen for handle-click events to open the quick-insert menu
  useEffect(() => {
    function handleOpenMenu(e: Event) {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.nodeId) {
        setInsertMenu({
          sourceNodeId: detail.nodeId,
          sourcePort: detail.handleId || 'out',
          x: detail.x,
          y: detail.y,
        });
      }
    }
    window.addEventListener('wafb_open_node_menu', handleOpenMenu);
    return () => window.removeEventListener('wafb_open_node_menu', handleOpenMenu);
  }, []);

  // Sync ReactFlow → store on each change
  useEffect(() => {
    useFlowStore.getState().setNodes(
      rfNodes.map((n) => {
        const d = (n.data as Record<string, unknown>) || {};
        const w = (n.style?.width as number) || (d.width as number) || (n.width as number);
        const h = (n.style?.height as number) || (d.height as number) || (n.height as number);
        return {
          id: n.id,
          type: n.type as string,
          x: n.position.x,
          y: n.position.y,
          width: typeof w === 'number' ? w : undefined,
          height: typeof h === 'number' ? h : undefined,
          style: n.style as Record<string, unknown> | undefined,
          data: {
            ...d,
            ...(typeof w === 'number' ? { width: w } : {}),
            ...(typeof h === 'number' ? { height: h } : {}),
          },
        };
      }) as never
    );
    useFlowStore.getState().setConnections(
      rfEdges.map((e) => ({
        id: e.id,
        sourceId: e.source,
        sourcePort: e.sourceHandle || 'out',
        targetId: e.target,
        targetPort: e.targetHandle || 'in',
      }))
    );
  }, [rfNodes, rfEdges]);

  const onConnect = useCallback(
    (params: Connection) => {
      pushSnapshot();
      setRfEdges((eds) =>
        addEdge(
          {
            ...params,
            type: 'flow',
          },
          eds
        )
      );
    },
    [pushSnapshot, setRfEdges]
  );

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => setSelectedNodeId(node.id),
    [setSelectedNodeId]
  );
  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setInsertMenu(null);
  }, [setSelectedNodeId]);

  // Add node handler: places node at center of viewport
  const handleAddNode = useCallback(
    (type: string) => {
      pushSnapshot();
      const id = uid(type === 'sticky_note' ? 'note' : 'node');

      // Compute center coordinates inside current canvas view
      const { x: vx, y: vy, zoom: vz } = getViewport();
      const rect = document.querySelector('.react-flow')?.getBoundingClientRect();
      const w = rect?.width || window.innerWidth;
      const h = rect?.height || window.innerHeight;

      const posX = (-vx + w / 2 - 140) / (vz || 1);
      const posY = (-vy + h / 2 - 80) / (vz || 1);

      const newNode: Node = {
        id,
        type,
        position: {
          x: isFinite(posX) ? Math.round(posX) : 250,
          y: isFinite(posY) ? Math.round(posY) : 150,
        },
        data: { ...makeDefaultNodeData(type), nodeType: type },
      };

      setRfNodes((prev) => [...prev, newNode]);
      setSelectedNodeId(id);
    },
    [pushSnapshot, setRfNodes, setSelectedNodeId, getViewport]
  );

  // Insert node connected from handle click
  const handleInsertConnectedNode = useCallback(
    (type: string, mode?: string) => {
      if (!insertMenu) return;
      pushSnapshot();
      const sourceNode = rfNodes.find((n) => n.id === insertMenu.sourceNodeId);
      const id = uid('node');

      const posX = sourceNode ? sourceNode.position.x + 320 : 300;
      const posY = sourceNode ? sourceNode.position.y : 150;

      const nodeType = mode === 'multi' ? 'condition_multi' : type;
      const newNode: Node = {
        id,
        type: nodeType,
        position: {
          x: posX,
          y: posY,
        },
        data: { ...makeDefaultNodeData(nodeType), nodeType },
      };

      const newEdge: Edge = {
        id: uid('edge'),
        source: insertMenu.sourceNodeId,
        sourceHandle: insertMenu.sourcePort,
        target: id,
        targetHandle: 'in',
        type: 'flow',
      };

      setRfNodes((prev) => [...prev, newNode]);
      setRfEdges((prev) => [...prev, newEdge]);
      setSelectedNodeId(id);
      setInsertMenu(null);
    },
    [insertMenu, pushSnapshot, rfNodes, setRfNodes, setRfEdges, setSelectedNodeId]
  );

  // Undo / Redo Actions
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const current: CanvasSnapshot = { nodes: rfNodes, edges: rfEdges };
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, current]);
    setUndoStack((s) => s.slice(0, -1));
    setRfNodes(prev.nodes);
    setRfEdges(prev.edges);
  }, [undoStack, rfNodes, rfEdges, setRfNodes, setRfEdges]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const current: CanvasSnapshot = { nodes: rfNodes, edges: rfEdges };
    const next = redoStack[redoStack.length - 1];
    setUndoStack((s) => [...s, current]);
    setRedoStack((r) => r.slice(0, -1));
    setRfNodes(next.nodes);
    setRfEdges(next.edges);
  }, [redoStack, rfNodes, rfEdges, setRfNodes, setRfEdges]);

  // Global Keyboard Shortcuts (Ctrl+Z for Undo, Ctrl+Y or Ctrl+Shift+Z for Redo, Delete/Backspace for selection)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Undo & Redo shortcuts
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      if (isCtrlOrMeta) {
        if (e.key === 'z' || e.key === 'Z') {
          if (e.shiftKey) {
            e.preventDefault();
            handleRedo();
          } else {
            e.preventDefault();
            handleUndo();
          }
        } else if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      // Delete / Backspace key to delete selected edges or nodes
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selEdges = rfEdges.filter((ed) => ed.selected);
        const selNodes = rfNodes.filter((nd) => nd.selected);
        if (selEdges.length > 0 || selNodes.length > 0) {
          e.preventDefault();
          pushSnapshot();
          deleteElements({ nodes: selNodes, edges: selEdges });
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, rfNodes, rfEdges, pushSnapshot, deleteElements]);

  // Tidy up using Sugiyama-style layered grid layout (matching wa-flow-builder_1.html)
  const handleTidyUp = useCallback(() => {
    if (rfNodes.length === 0) return;
    pushSnapshot();

    const MARGIN = 80;
    const FLOW_GAP = 120;

    // 1. Group nodes into connected flow components using Union-Find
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

    rfNodes.forEach((n) => find(n.id));
    rfEdges.forEach((e) => {
      if (rfNodes.some((n) => n.id === e.source) && rfNodes.some((n) => n.id === e.target)) {
        union(e.source, e.target);
      }
    });

    // Also union sticky notes with their pinned nodes or overlapping nodes
    const stickyNotes = rfNodes.filter((n) => n.type === 'sticky_note');
    const standardNodes = rfNodes.filter((n) => n.type !== 'sticky_note');

    stickyNotes.forEach((st) => {
      const pinned = (st.data?.pinnedNodeIds as string[]) || [];
      pinned.forEach((pId) => {
        if (rfNodes.some((n) => n.id === pId)) union(st.id, pId);
      });
      const sx = st.position.x;
      const sy = st.position.y;
      const sw = (st.measured?.width as number) || (st.data?.width as number) || 320;
      const sh = (st.measured?.height as number) || (st.data?.height as number) || 240;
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

    // Group flow components by rootId
    const componentGroups = new Map<string, { flowNodes: Node[]; stickyNotes: Node[] }>();
    rfNodes.forEach((n) => {
      const root = find(n.id);
      if (!componentGroups.has(root)) {
        componentGroups.set(root, { flowNodes: [], stickyNotes: [] });
      }
      if (n.type === 'sticky_note') {
        componentGroups.get(root)!.stickyNotes.push(n);
      } else {
        componentGroups.get(root)!.flowNodes.push(n);
      }
    });

    const newPosMap = new Map<string, { x: number; y: number }>();
    let yOffset = MARGIN;

    componentGroups.forEach(({ flowNodes, stickyNotes }) => {
      if (flowNodes.length === 0) {
        stickyNotes.forEach((st, idx) => {
          newPosMap.set(st.id, { x: MARGIN + idx * 360, y: yOffset });
        });
        yOffset += 280 + FLOW_GAP;
        return;
      }

      // Run 3-pass Sugiyama layered layout for this connected component
      const { positions, height } = computeLayeredLayout(flowNodes, rfEdges);

      flowNodes.forEach((n) => {
        const p = positions.get(n.id);
        if (p) {
          newPosMap.set(n.id, {
            x: MARGIN + p.x,
            y: yOffset + p.y,
          });
        }
      });

      // Position associated sticky notes relative to their pinned nodes
      stickyNotes.forEach((st) => {
        const pinnedIds = (st.data?.pinnedNodeIds as string[]) || [];
        const firstPinnedId = pinnedIds.find((pId) => flowNodes.some((fn) => fn.id === pId));
        if (firstPinnedId) {
          const oldNode = flowNodes.find((fn) => fn.id === firstPinnedId);
          const newPos = newPosMap.get(firstPinnedId);
          if (oldNode && newPos) {
            const dx = newPos.x - oldNode.position.x;
            const dy = newPos.y - oldNode.position.y;
            newPosMap.set(st.id, {
              x: Math.round(st.position.x + dx),
              y: Math.round(st.position.y + dy),
            });
          }
        } else {
          const firstNode = flowNodes[0];
          const newPos = firstNode ? newPosMap.get(firstNode.id) : null;
          if (newPos) {
            newPosMap.set(st.id, {
              x: Math.max(20, newPos.x - 30),
              y: Math.max(20, newPos.y - 30),
            });
          }
        }
      });

      yOffset += height + FLOW_GAP;
    });

    setRfNodes((prev) =>
      prev.map((n) => {
        const newPos = newPosMap.get(n.id);
        return newPos ? { ...n, position: newPos } : n;
      })
    );

    setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 50);
  }, [rfNodes, rfEdges, pushSnapshot, setRfNodes, fitView]);

  // Search: dim non-matching nodes
  useEffect(() => {
    if (!search) {
      setRfNodes((prev) => prev.map((n) => ({ ...n, style: {} })));
      return;
    }
    const q = search.toLowerCase();
    setRfNodes((prev) =>
      prev.map((n) => {
        const d = n.data as Record<string, unknown>;
        const match =
          String(d.label || n.id).toLowerCase().includes(q) ||
          String(d.body || '').toLowerCase().includes(q) ||
          String(d.title || '').toLowerCase().includes(q) ||
          String(d.content || '').toLowerCase().includes(q);
        return { ...n, style: { opacity: match ? 1 : 0.2 } };
      })
    );
  }, [search, setRfNodes]);

  const handleZoomIn = () => {
    zoomIn({ duration: 200 });
    setTimeout(() => setZoom(getZoom()), 210);
  };
  const handleZoomOut = () => {
    zoomOut({ duration: 200 });
    setTimeout(() => setZoom(getZoom()), 210);
  };
  const handleZoomReset = () => {
    fitView({ padding: 0.2, duration: 300 });
    setTimeout(() => setZoom(getZoom()), 310);
  };

  // Ensure sticky notes are ordered first (bottom layer) and action nodes are on top
  const displayNodes = useMemo(() => {
    return [...rfNodes]
      .sort((a, b) => {
        if (a.type === 'sticky_note' && b.type !== 'sticky_note') return -1;
        if (a.type !== 'sticky_note' && b.type === 'sticky_note') return 1;
        return 0;
      })
      .map((n) => ({
        ...n,
        zIndex: n.type === 'sticky_note' ? -1 : 10,
      }));
  }, [rfNodes]);

  if (!mounted) {
    return (
      <div className="flex flex-col flex-1 min-h-0 bg-background">
        <FlowToolbar
          canUndo={false}
          canRedo={false}
          zoomLevel={1}
        />
        <div className="flex-1 min-h-0 relative bg-canvas flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-background relative">
      <FlowToolbar
        onAddNode={handleAddNode}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onTidyUp={handleTidyUp}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        zoomLevel={zoom}
        searchValue={search}
        onSearchChange={setSearch}
      />
      <div className="flex-1 min-h-0 relative bg-canvas">
        <FlowNavigator nodes={rfNodes} edges={rfEdges} />
        <ReactFlow
          nodes={displayNodes}
          edges={rfEdges}
          onNodesChange={handleNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStart={pushSnapshot}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          deleteKeyCode={['Delete', 'Backspace']}
          snapToGrid
          snapGrid={[24, 24]}
          proOptions={{ hideAttribution: true }}
          colorMode={isDark ? 'dark' : 'light'}
          onMoveEnd={(_, vp) => {
            setTimeout(() => setZoom(getZoom()), 50);
            useFlowStore.getState().setViewport(vp);
          }}
          style={{ width: '100%', height: '100%', backgroundColor: 'var(--canvas)' }}
        >
          <FlowBoundingBoxes nodes={rfNodes} edges={rfEdges} isDark={isDark} />
          <Background
            variant={BackgroundVariant.Dots}
            color={isDark ? '#475569' : '#94a3b8'}
            gap={24}
            size={1.5}
          />
          <Controls position="bottom-left" showInteractive={false}>
            <ControlButton
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Cover Full Screen'}
              aria-label="Toggle full screen"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </ControlButton>
          </Controls>
          <MiniMap
            position="bottom-right"
            nodeComponent={CustomMiniMapNode}
            pannable
            zoomable
            onClick={(_, pos) => {
              setCenter(pos.x, pos.y, { duration: 300 });
            }}
            nodeColor={(n) => {
              if (n.type === 'sticky_note') return isDark ? 'rgba(234, 179, 8, 0.20)' : 'rgba(234, 179, 8, 0.28)';
              const c: Record<string, string> = {
                trigger: '#f59e0b',
                text: '#3b82f6',
                buttons: '#8b5cf6',
                list: '#10b981',
                language: '#0ea5e9',
                form: '#06b6d4',
                condition: '#f97316',
                condition_multi: '#6366f1',
                db_lookup: '#14b8a6',
              };
              return c[n.type || ''] || 'var(--primary)';
            }}
            nodeStrokeColor={(n) =>
              n.type === 'sticky_note'
                ? isDark
                  ? 'rgba(234, 179, 8, 0.5)'
                  : 'rgba(202, 138, 4, 0.55)'
                : 'transparent'
            }
            nodeStrokeWidth={1}
            nodeBorderRadius={4}
            maskColor={isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.08)'}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: '0.625rem',
              zIndex: 5,
              cursor: 'grab',
            }}
          />
        </ReactFlow>
      </div>

      {/* 🎯 Target Problem Node Notification Pill */}
      {focusedNodeAlert && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-destructive text-destructive-foreground font-bold text-xs shadow-2xl border-2 border-destructive-foreground/30 flex items-center gap-2.5 animate-fade-in">
          <Target size={16} className="animate-pulse shrink-0" />
          <span>Focused on Diagnostic Problem Node: <code className="font-mono bg-black/20 px-1.5 py-0.5 rounded">{focusedNodeAlert}</code></span>
          <button
            type="button"
            onClick={() => setFocusedNodeAlert(null)}
            className="p-1 hover:bg-black/20 rounded-full transition-colors cursor-pointer text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating Node Insert Menu on Handle Click */}
      {insertMenu && (
        <NodeInsertMenu
          x={insertMenu.x}
          y={insertMenu.y}
          onSelect={handleInsertConnectedNode}
          onClose={() => setInsertMenu(null)}
        />
      )}
    </div>
  );
}
