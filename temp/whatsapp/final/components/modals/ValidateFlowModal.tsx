'use client';

import { useFlowStore } from '@/lib/store';
import { X, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Issue {
  severity: 'error' | 'warn' | 'info';
  msg: string;
  nodeId?: string;
}

function validateFlow(
  nodes: ReturnType<typeof useFlowStore.getState>['nodes'],
  connections: ReturnType<typeof useFlowStore.getState>['connections']
): Issue[] {
  const issues: Issue[] = [];
  if (nodes.length === 0) {
    issues.push({ severity: 'error', msg: 'Flow is empty — add at least one node.' });
    return issues;
  }

  const triggers = nodes.filter((n) => n.type === 'trigger');
  if (triggers.length === 0) {
    issues.push({
      severity: 'error',
      msg: 'No Trigger node found. Every flow must start with a Keyword Trigger entry.',
    });
  }
  if (triggers.length > 1) {
    issues.push({
      severity: 'warn',
      msg: `Multiple Trigger nodes (${triggers.length}). Only one main entry point is recommended.`,
    });
  }

  nodes.forEach((n) => {
    const d = n.data as Record<string, unknown>;
    const hasOut = connections.some((c) => c.sourceId === n.id);
    const hasIn = connections.some((c) => c.targetId === n.id);

    if (n.type !== 'trigger' && !hasIn) {
      issues.push({
        severity: 'warn',
        msg: `"${n.id.slice(0, 12)}" node has no incoming connection.`,
        nodeId: n.id,
      });
    }

    if (n.type === 'trigger') {
      const kws = (d.keywords as Array<{ text: string }>) || [];
      if (d.matchType !== 'any' && kws.length === 0) {
        issues.push({ severity: 'error', msg: 'Trigger has no keywords configured.', nodeId: n.id });
      }
    }
    if (n.type === 'text' && !d.body) {
      issues.push({ severity: 'warn', msg: 'Message node has an empty message body.', nodeId: n.id });
    }
    if (n.type === 'buttons') {
      const btns = (d.buttons as Array<unknown>) || [];
      if (btns.length === 0) {
        issues.push({ severity: 'error', msg: 'Buttons node has no options configured.', nodeId: n.id });
      }
    }
    if (n.type === 'list') {
      const rows = (d.rows as Array<unknown>) || [];
      if (rows.length === 0) {
        issues.push({ severity: 'error', msg: 'List node has no menu rows configured.', nodeId: n.id });
      }
    }
    if (n.type === 'form') {
      const fields = (d.fields as Array<unknown>) || [];
      if (fields.length === 0) {
        issues.push({ severity: 'error', msg: 'Form node has no input fields configured.', nodeId: n.id });
      }
    }
    if (n.type === 'db_lookup') {
      if (!d.table) issues.push({ severity: 'error', msg: 'DB Lookup node has no table specified.', nodeId: n.id });
      if (!d.filterColumn) issues.push({ severity: 'error', msg: 'DB Lookup node has no filter column.', nodeId: n.id });
      if (!d.saveAsVariable) issues.push({ severity: 'error', msg: 'DB Lookup node has no destination variable.', nodeId: n.id });
    }
  });

  const deadEnds = nodes.filter(
    (n) => n.type !== 'trigger' && !connections.some((c) => c.sourceId === n.id)
  );
  deadEnds.forEach((n) =>
    issues.push({
      severity: 'info',
      msg: `Node "${n.id.slice(0, 12)}" is a terminal step (no outgoing connection).`,
      nodeId: n.id,
    })
  );

  if (issues.length === 0) {
    issues.push({ severity: 'info', msg: 'All validation checks passed! Flow structure is healthy.' });
  }
  return issues;
}

export function ValidateFlowModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { nodes, connections, setSelectedNodeId } = useFlowStore();
  if (!open) return null;

  const issues = validateFlow(nodes, connections);
  const errors = issues.filter((i) => i.severity === 'error');
  const warns = issues.filter((i) => i.severity === 'warn');
  const infos = issues.filter((i) => i.severity === 'info');
  const allOk = errors.length === 0 && warns.length === 0;

  function jumpTo(nodeId?: string) {
    if (nodeId) {
      setSelectedNodeId(nodeId);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
              allOk ? 'bg-accent/15 text-accent' : 'bg-destructive/15 text-destructive'
            )}
          >
            {allOk ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold font-display text-foreground">
              Flow Health Diagnostic
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {nodes.length} nodes · {connections.length} connections evaluated
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Summary Badges Bar */}
        <div className="flex items-center gap-2 px-5 py-3 border-b border-border bg-muted/10 text-xs">
          <Badge variant={errors.length > 0 ? 'destructive' : 'outline'} className="gap-1">
            <span>{errors.length}</span> Errors
          </Badge>
          <Badge variant={warns.length > 0 ? 'warning' : 'outline'} className="gap-1">
            <span>{warns.length}</span> Warnings
          </Badge>
          <Badge variant="outline" className="gap-1">
            <span>{infos.length}</span> Info notes
          </Badge>
        </div>

        {/* Diagnostic Issues List */}
        <div className="max-h-80 overflow-y-auto p-4 space-y-2 text-xs">
          {issues.map((issue, i) => (
            <div
              key={i}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl border transition-all',
                issue.severity === 'error'
                  ? 'bg-destructive/10 border-destructive/25 text-foreground'
                  : issue.severity === 'warn'
                  ? 'bg-warning/10 border-warning/25 text-foreground'
                  : 'bg-muted/30 border-border/80 text-foreground',
                issue.nodeId && 'cursor-pointer hover:border-primary/50'
              )}
              onClick={() => jumpTo(issue.nodeId)}
            >
              {issue.severity === 'error' && (
                <AlertCircle size={15} className="text-destructive shrink-0 mt-0.5" />
              )}
              {issue.severity === 'warn' && (
                <AlertTriangle size={15} className="text-warning shrink-0 mt-0.5" />
              )}
              {issue.severity === 'info' && (
                <CheckCircle2 size={15} className="text-accent shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium leading-snug">{issue.msg}</div>
                {issue.nodeId && (
                  <div className="text-[10px] text-primary mt-1 font-semibold flex items-center gap-1">
                    <span>Jump to node</span>
                    <ArrowRight size={10} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3.5 border-t border-border bg-muted/10">
          <Button variant="default" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
