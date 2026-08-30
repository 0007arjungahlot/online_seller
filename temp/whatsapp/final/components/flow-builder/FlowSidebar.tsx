'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFlows, saveFlow } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import { cn, formatDate } from '@/lib/utils';
import { Cloud, Plus, Trash2, CloudOff, Activity, Workflow } from 'lucide-react';
import type { WaFlow } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function FlowSidebar() {
  const {
    activePhone,
    currentFlowId,
    setCurrentFlow,
    loadFlowData,
    clearCanvas,
    setDirty,
    supabaseConfig,
  } = useFlowStore();
  const qc = useQueryClient();

  const { data: flows = [] } = useQuery({
    queryKey: ['flows', activePhone?.phone_number_id],
    queryFn: () => getFlows(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig,
  });

  function handleLoad(flow: WaFlow) {
    setCurrentFlow(flow.id, flow.name);
    loadFlowData(flow.flow_data);
    setDirty(false);
  }

  return (
    <div className="flex-none w-52 flex flex-col border-r border-border bg-card/60 backdrop-blur-xs overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/60 shrink-0">
        <div className="flex items-center gap-1.5 text-xs font-bold font-display text-foreground">
          <Workflow size={13} className="text-primary" />
          <span>Saved Flows</span>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={clearCanvas}
          title="Create new flow canvas"
          className="text-muted-foreground hover:text-foreground"
        >
          <Plus size={14} />
        </Button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {!activePhone ? (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-muted-foreground">
            <CloudOff size={24} className="opacity-50" />
            <p className="text-xs">Select a phone number to load flows</p>
          </div>
        ) : flows.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            <p>No saved flows found</p>
            <Button
              variant="outline"
              size="xs"
              onClick={clearCanvas}
              className="mt-3 text-[10px]"
            >
              <Plus size={11} /> Start Blank Flow
            </Button>
          </div>
        ) : (
          flows.map((flow) => {
            const isSelected = currentFlowId === flow.id;
            return (
              <button
                key={flow.id}
                onClick={() => handleLoad(flow)}
                className={cn(
                  'w-full text-left p-2.5 rounded-lg transition-all text-xs border cursor-pointer group relative',
                  isSelected
                    ? 'bg-primary/10 border-primary/30 text-foreground shadow-xs'
                    : 'bg-card border-border/40 hover:bg-muted/50 hover:border-border text-muted-foreground hover:text-foreground'
                )}
              >
                {isSelected && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-full bg-primary" />
                )}
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="font-semibold text-foreground truncate flex-1">
                    {flow.name}
                  </span>
                  {flow.is_active && (
                    <Badge variant="accent" className="text-[9px] px-1.5 py-0 h-3.5">
                      Live
                    </Badge>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  {formatDate(flow.updated_at)}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
