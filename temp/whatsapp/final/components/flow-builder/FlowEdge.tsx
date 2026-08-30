'use client';

import {
  BaseEdge,
  getBezierPath,
  type EdgeProps,
  EdgeLabelRenderer,
  useReactFlow,
} from '@xyflow/react';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useFlowStore } from '@/lib/store';

export function FlowEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const { nodes } = useFlowStore();
  const { deleteElements } = useReactFlow();
  const [isHovered, setIsHovered] = useState(false);

  const sourceNode = nodes.find((n) => n.id === source);

  // Determine edge color based on source node type or selection
  const getEdgeAccent = () => {
    if (selected) return '#ef4444';
    if (!sourceNode) return 'var(--primary)';
    switch (sourceNode.type) {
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
        return 'var(--primary)';
    }
  };

  const accent = getEdgeAccent();

  return (
    <>
      {/* Base Solid Connection Line */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke: isHovered || selected ? '#ef4444' : accent,
          strokeWidth: selected || isHovered ? 3.5 : 2.5,
          strokeDasharray: selected ? '6,4' : undefined,
          opacity: 0.95,
          transition: 'stroke 0.15s ease, stroke-width 0.15s ease',
        }}
        markerEnd={markerEnd}
      />

      {/* Animated Flow Pulse Line */}
      <path
        d={edgePath}
        fill="none"
        className="pointer-events-none"
        style={{
          stroke: 'rgba(255, 255, 255, 0.65)',
          strokeWidth: 2,
          strokeDasharray: '2, 10',
          strokeLinecap: 'round',
          animation: 'flowmove 1.1s linear infinite',
        }}
      />

      {/* Invisible wider hit area for hover interaction */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={28}
        className="cursor-pointer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />

      {/* Visible Delete Button on Hover or when Connection is Selected */}
      {(isHovered || selected) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              zIndex: 1000,
              pointerEvents: 'all',
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="nodrag nopan animate-in fade-in zoom-in-75 duration-100 select-none"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteElements({ edges: [{ id }] });
              }}
              className="w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 active:scale-95 text-white flex items-center justify-center shadow-2xl border-2 border-white dark:border-zinc-900 cursor-pointer transition-all hover:scale-125"
              title="Delete connection"
            >
              <Trash2 size={11} className="stroke-[2.5]" />
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
