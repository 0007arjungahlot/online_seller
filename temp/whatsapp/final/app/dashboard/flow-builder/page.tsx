'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { ReactFlowProvider } from '@xyflow/react';
import { NodeEditPanel } from '@/components/flow-builder/NodeEditPanel';

// Dynamically load FlowCanvas on client only to prevent ReactFlow SSR hydration mismatch
const FlowCanvas = dynamic(
  () => import('@/components/flow-builder/FlowCanvas').then((mod) => mod.FlowCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex flex-col min-w-0 bg-canvas items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <span className="text-xs font-semibold text-muted-foreground font-display">
            Loading Flow Builder...
          </span>
        </div>
      </div>
    ),
  }
);

export default function FlowBuilderPage() {
  return (
    <ReactFlowProvider>
      <div className="relative w-full h-full overflow-hidden flex flex-col">
        <Suspense fallback={
          <div className="flex-1 flex flex-col min-w-0 bg-canvas items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span className="text-xs font-semibold text-muted-foreground font-display">
                Loading Flow Builder...
              </span>
            </div>
          </div>
        }>
          <FlowCanvas />
        </Suspense>
        <NodeEditPanel />
      </div>
    </ReactFlowProvider>
  );
}
