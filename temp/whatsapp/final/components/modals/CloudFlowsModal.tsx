'use client';

import { useQuery } from '@tanstack/react-query';
import { getFlows } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import { X, CloudDownload, Activity, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import type { WaFlow } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function CloudFlowsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activePhone, setCurrentFlow, loadFlowData, setDirty, supabaseConfig } = useFlowStore();
  const { data: flows = [], isLoading } = useQuery({
    queryKey: ['flows', activePhone?.phone_number_id],
    queryFn: () => getFlows(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig && open,
  });

  if (!open) return null;

  function handleLoad(flow: WaFlow) {
    setCurrentFlow(flow.id, flow.name);
    loadFlowData(flow.flow_data);
    setDirty(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <CloudDownload size={17} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold font-display text-foreground">
              Cloud Flow Registry
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {activePhone?.display_phone_number || 'Select channel'} · {flows.length} saved versions
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* List */}
        <div className="max-h-96 overflow-y-auto p-4 space-y-2 text-xs">
          {!activePhone ? (
            <p className="text-center py-8 text-xs text-muted-foreground">
              Select a WhatsApp phone number to fetch saved flows
            </p>
          ) : isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : flows.length === 0 ? (
            <p className="text-center py-8 text-xs text-muted-foreground">
              No saved flows found on this phone number
            </p>
          ) : (
            flows.map((flow) => (
              <button
                key={flow.id}
                onClick={() => handleLoad(flow)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left border border-border/70 bg-card hover:bg-muted/40 hover:border-border transition-all cursor-pointer group shadow-2xs"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-foreground font-display truncate">
                      {flow.name}
                    </span>
                    {flow.is_active && (
                      <Badge variant="accent" className="text-[9px] px-1.5 py-0 h-4">
                        Live Active
                      </Badge>
                    )}
                    <span className="text-[10px] text-muted-foreground font-mono">
                      v{flow.version}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {flow.flow_data?.nodes?.length || 0} nodes · Updated {formatDate(flow.updated_at)}
                  </div>
                </div>
                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <ArrowRight size={13} />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
