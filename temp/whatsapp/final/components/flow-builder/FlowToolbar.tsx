'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useFlowStore } from '@/lib/store';
import { saveFlow, deployFlow, getFlows } from '@/lib/service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn, downloadJson, formatDate } from '@/lib/utils';
import {
  Plus,
  Undo2,
  Redo2,
  Grid3X3,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Save,
  Cloud,
  CheckCircle2,
  ChevronDown,
  X,
  AlertTriangle,
  Zap,
  Type,
  SquareMousePointer,
  List,
  FileInput,
  GitBranch,
  Database,
  Rocket,
  FilePlus2,
  FileDown,
  FileUp,
  Edit3,
  Workflow,
  Loader2,
  Check,
  StickyNote,
  Tag,
  Globe,
} from 'lucide-react';
import { ValidateFlowModal } from '@/components/modals/ValidateFlowModal';
import { TemplatesModal } from '@/components/modals/TemplatesModal';
import { LiveConversationsModal } from '@/components/modals/LiveConversationsModal';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import type { WaFlow } from '@/lib/types';

const NODE_TYPES_MENU = [
  { type: 'trigger', label: 'Keyword Trigger', icon: Zap, desc: 'Entry match keyword' },
  { type: 'text', label: 'Text Message', icon: Type, desc: 'Simple text/media bubble' },
  { type: 'buttons', label: 'Interactive Buttons', icon: SquareMousePointer, desc: 'Quick replies (up to 3)' },
  { type: 'list', label: 'Interactive List', icon: List, desc: 'Menu list (up to 10 rows)' },
  { type: 'language', label: 'Language Selector', icon: Globe, desc: 'Interactive list language chooser' },
  { type: 'form', label: 'Multi-Step Form', icon: FileInput, desc: 'Collect user fields' },
  { type: 'condition', label: 'If / Else Logic', icon: GitBranch, desc: 'Evaluate conditions' },
  { type: 'condition_multi', label: 'Multi-Switch', icon: GitBranch, desc: 'Branch router' },
  { type: 'db_lookup', label: 'Database Lookup', icon: Database, desc: 'Query Supabase table' },
  { type: 'sticky_note', label: 'Sticky Note', icon: StickyNote, desc: 'Rich comments with markdown & pin' },
];

interface FlowToolbarProps {
  onAddNode?: (type: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onTidyUp?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomReset?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  zoomLevel?: number;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
}

export function FlowToolbar({
  onAddNode,
  onUndo,
  onRedo,
  onTidyUp,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  canUndo,
  canRedo,
  zoomLevel = 1,
  searchValue,
  onSearchChange,
}: FlowToolbarProps) {
  const {
    activePhone,
    currentFlowId,
    currentFlowName,
    isDirty,
    setCurrentFlow,
    setDirty,
    getFlowData,
    clearCanvas,
    loadFlowData,
    supabaseConfig,
    showNodeNames,
    toggleShowNodeNames,
  } = useFlowStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [savedFlowsOpen, setSavedFlowsOpen] = useState(false);
  const [flowSearch, setFlowSearch] = useState('');
  const [validateOpen, setValidateOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentFlowName);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const { data: flows = [], isLoading: flowsLoading } = useQuery({
    queryKey: ['flows', activePhone?.phone_number_id],
    queryFn: () => getFlows(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig,
  });

  const filteredFlows = flows.filter((f) =>
    f.name.toLowerCase().includes(flowSearch.toLowerCase())
  );

  useEffect(() => {
    setNameInput(currentFlowName);
  }, [currentFlowName]);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleSave = useCallback(async () => {
    if (!activePhone) return showToast('Please select an active WhatsApp phone number first', 'error');
    if (!supabaseConfig) return showToast('Supabase connection not configured', 'error');
    setSaving(true);
    try {
      const flowData = getFlowData();
      const result = await saveFlow(supabaseConfig, {
        id: currentFlowId || undefined,
        phone_number_id: activePhone.phone_number_id,
        name: currentFlowName,
        flow_data: flowData,
      });
      setCurrentFlow(result.id, currentFlowName);
      setDirty(false);
      qc.invalidateQueries({ queryKey: ['flows'] });
      showToast('Flow saved to Supabase ✓');
    } catch (e: unknown) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }, [activePhone, supabaseConfig, currentFlowId, currentFlowName, getFlowData, setCurrentFlow, setDirty, qc, showToast]);

  const handleDeploy = useCallback(async () => {
    if (!activePhone) return showToast('Select a phone number first', 'error');
    if (!currentFlowId) return showToast('Please save the flow to cloud before deploying', 'error');
    if (!supabaseConfig) return showToast('Not connected to Supabase', 'error');
    setDeploying(true);
    try {
      await deployFlow(supabaseConfig, activePhone.phone_number_id, currentFlowId);
      qc.invalidateQueries({ queryKey: ['flows'] });
      showToast('Flow deployed live to production ✓');
    } catch (e: unknown) {
      showToast((e as Error).message, 'error');
    } finally {
      setDeploying(false);
    }
  }, [activePhone, supabaseConfig, currentFlowId, qc, showToast]);

  const handleExport = useCallback(() => {
    const data = getFlowData();
    if (!data.nodes || data.nodes.length === 0) {
      return showToast('Flow is empty. Add nodes before exporting.', 'error');
    }
    const filename = `${currentFlowName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}_flow.json`;
    downloadJson(data, filename);
    showToast(`Flow exported as ${filename} ✓`);
  }, [getFlowData, currentFlowName, showToast]);

  const handleImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const json = JSON.parse(evt.target?.result as string);
          if (!json.nodes || !Array.isArray(json.nodes)) {
            throw new Error('Invalid flow JSON: missing nodes array');
          }
          loadFlowData(json);
          setDirty(true);
          showToast(`Successfully imported "${file.name}" ✓`);
        } catch (err: unknown) {
          showToast(`Import failed: ${(err as Error).message}`, 'error');
        } finally {
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsText(file);
    },
    [loadFlowData, setDirty, showToast]
  );

  const handleNewFlow = useCallback(() => {
    clearCanvas();
    showToast('Created new blank canvas ✓');
  }, [clearCanvas, showToast]);

  const handleSelectSavedFlow = useCallback(
    (flow: WaFlow) => {
      setCurrentFlow(flow.id, flow.name);
      loadFlowData(flow.flow_data);
      setDirty(false);
      setSavedFlowsOpen(false);
      showToast(`Loaded flow "${flow.name}" ✓`);
    },
    [setCurrentFlow, loadFlowData, setDirty, showToast]
  );

  const handleNameSave = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== currentFlowName) {
      setCurrentFlow(currentFlowId, trimmed);
      setDirty(true);
    }
    setEditingName(false);
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImport}
      />

      <div className="flex flex-col border-b border-border bg-card/90 backdrop-blur-xs select-none relative z-50">
        {/* Row 1: Flow Metadata & Global Actions */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 gap-2 flex-wrap text-xs">
          {/* Left: Flow Name Editor */}
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-bold font-display uppercase tracking-wider text-muted-foreground hidden sm:inline">
              Flow:
            </span>
            {editingName ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleNameSave();
                    if (e.key === 'Escape') setEditingName(false);
                  }}
                  autoFocus
                  className="px-2 py-0.5 rounded border border-primary bg-background text-foreground text-xs font-semibold focus:outline-hidden min-w-[160px]"
                />
                <Button size="xs" variant="default" onClick={handleNameSave}>
                  Save
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setEditingName(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <div
                onClick={() => setEditingName(true)}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-md hover:bg-muted/70 cursor-pointer group transition-colors"
                title="Click to rename flow"
              >
                <span className="font-bold text-foreground text-xs font-display truncate max-w-[200px]">
                  {currentFlowName}
                </span>
                <Edit3 size={11} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            )}

            {isDirty ? (
              <Badge variant="warning" className="text-[9px] px-1.5 py-0 h-4">
                Unsaved
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 text-muted-foreground">
                Saved
              </Badge>
            )}
          </div>

          {/* Right: Quick Action Modals */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setTemplatesOpen(true)}
              className="gap-1 text-[11px]"
            >
              Templates
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => setInboxOpen(true)}
              className="gap-1 text-[11px]"
            >
              Inbox
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => setValidateOpen(true)}
              className="gap-1 text-[11px] text-accent border-accent/30 hover:bg-accent/10"
            >
              <CheckCircle2 size={12} />
              <span>Validate</span>
            </Button>
            <Button
              variant="default"
              size="xs"
              onClick={handleSave}
              disabled={saving}
              className="gap-1 text-[11px]"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              <span>Save</span>
            </Button>
            <Button
              variant="accent"
              size="xs"
              onClick={handleDeploy}
              disabled={deploying}
              className="gap-1 text-[11px]"
            >
              {deploying ? <Loader2 size={12} className="animate-spin" /> : <Rocket size={12} />}
              <span>Deploy Live</span>
            </Button>
          </div>
        </div>

        {/* Row 2: Flow Canvas Controls & Tools */}
        <div className="flex items-center justify-between px-3 py-1.5 gap-2 flex-wrap">
          {/* Left Group: Saved Flows Dropdown + Add Node + Canvas Actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* SAVED FLOWS BUTTON WITH DROPDOWN (DB FETCHED) */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSavedFlowsOpen((prev) => !prev)}
                className="gap-1.5 font-semibold text-xs border-primary/30 hover:border-primary bg-card"
              >
                <Workflow size={13} className="text-primary" />
                <span>Saved Flows</span>
                {flows.length > 0 && (
                  <Badge variant="secondary" className="px-1 py-0 text-[10px] h-4">
                    {flows.length}
                  </Badge>
                )}
                <ChevronDown size={11} className={cn('opacity-70 transition-transform duration-200', savedFlowsOpen && 'rotate-180')} />
              </Button>

              {savedFlowsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-[9990] bg-black/10"
                    onClick={() => setSavedFlowsOpen(false)}
                  />
                  <div className="absolute top-full left-0 mt-2 z-[9999] rounded-xl border border-border bg-popover shadow-2xl w-80 p-2 animate-fade-in-up">
                    <div className="flex items-center justify-between px-2 py-1 border-b border-border/50 mb-1.5">
                      <span className="text-[11px] font-bold font-display uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Workflow size={12} className="text-primary" />
                        Supabase Flows
                      </span>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => setSavedFlowsOpen(false)}
                      >
                        <X size={12} />
                      </Button>
                    </div>

                    {/* Search inside Saved Flows */}
                    <div className="px-1 mb-2">
                      <div className="relative">
                        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="text"
                          placeholder="Search saved flows..."
                          value={flowSearch}
                          onChange={(e) => setFlowSearch(e.target.value)}
                          className="w-full pl-7 pr-2 py-1 text-xs rounded-lg border border-border bg-background focus:outline-hidden focus:border-primary"
                        />
                      </div>
                    </div>

                    {/* Flows List */}
                    <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                      {flowsLoading ? (
                        <div className="flex items-center justify-center py-6 gap-2 text-xs text-muted-foreground">
                          <Loader2 size={14} className="animate-spin text-primary" />
                          <span>Loading flows from DB...</span>
                        </div>
                      ) : !activePhone ? (
                        <div className="p-4 text-center text-xs text-muted-foreground">
                          Select a WhatsApp phone number to view flows
                        </div>
                      ) : filteredFlows.length === 0 ? (
                        <div className="p-4 text-center text-xs text-muted-foreground">
                          {flowSearch ? 'No matching flows found' : 'No flows saved in Supabase yet'}
                        </div>
                      ) : (
                        filteredFlows.map((flow) => {
                          const isCurrent = currentFlowId === flow.id;
                          return (
                            <button
                              key={flow.id}
                              type="button"
                              onClick={() => handleSelectSavedFlow(flow)}
                              className={cn(
                                'w-full text-left p-2 rounded-lg transition-colors text-xs border flex items-center justify-between gap-2 cursor-pointer group',
                                isCurrent
                                  ? 'bg-primary/10 border-primary/40 text-foreground font-semibold'
                                  : 'bg-card border-border/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                              )}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate font-semibold">{flow.name}</span>
                                  {flow.is_active && (
                                    <Badge variant="accent" className="text-[8px] px-1 py-0 h-3.5">
                                      Live
                                    </Badge>
                                  )}
                                </div>
                                {flow.description ? (
                                  <div className="text-[10px] text-muted-foreground/90 truncate mt-0.5" title={flow.description}>
                                    {flow.description}
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                                    {formatDate(flow.updated_at)}
                                  </div>
                                )}
                              </div>
                              {isCurrent && <Check size={14} className="text-primary shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Footer Actions inside Dropdown */}
                    <div className="pt-2 mt-2 border-t border-border/50 flex items-center justify-between gap-1.5 px-1">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          handleNewFlow();
                          setSavedFlowsOpen(false);
                        }}
                        className="text-[11px] gap-1"
                      >
                        <Plus size={12} />
                        <span>Blank Flow</span>
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          handleSave();
                          setSavedFlowsOpen(false);
                        }}
                        disabled={saving}
                        className="text-[11px] gap-1"
                      >
                        <Save size={12} />
                        <span>Save Current</span>
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Add Node Menu */}
            <div className="relative">
              <Button
                variant="default"
                size="sm"
                onClick={() => setAddMenuOpen((prev) => !prev)}
                className="gap-1.5 font-semibold shadow-xs"
              >
                <Plus size={14} />
                <span>Add Node</span>
                <ChevronDown size={11} className={cn('opacity-70 transition-transform duration-200', addMenuOpen && 'rotate-180')} />
              </Button>

              {addMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-[9990] bg-black/10"
                    onClick={() => setAddMenuOpen(false)}
                  />
                  <div className="absolute top-full left-0 mt-2 z-[9999] rounded-xl border border-border bg-popover shadow-2xl min-w-[250px] p-1.5 animate-fade-in-up">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 mb-1">
                      Select Node Type
                    </div>
                    <div className="space-y-0.5">
                      {NODE_TYPES_MENU.map(({ type, label, icon: Icon, desc }) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => {
                            onAddNode?.(type);
                            setAddMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors text-left hover:bg-muted cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <Icon size={14} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-foreground leading-tight">{label}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Add Sticky Note Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAddNode?.('sticky_note')}
              title="Add a sticky note with markdown comments and pin options"
              className="gap-1.5 font-semibold text-xs border-amber-400/40 hover:border-amber-400 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
            >
              <StickyNote size={13} />
              <span className="hidden sm:inline">Note</span>
            </Button>

            <Separator orientation="vertical" className="h-5 mx-1" />

            {/* New Flow Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewFlow}
              title="Create a new blank flow"
              className="gap-1.5"
            >
              <FilePlus2 size={13} />
              <span className="hidden sm:inline">New</span>
            </Button>

            {/* Import JSON Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title="Import flow from a JSON file"
              className="gap-1.5"
            >
              <FileUp size={13} />
              <span className="hidden sm:inline">Import</span>
            </Button>

            {/* Export JSON Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              title="Export flow diagram to JSON"
              className="gap-1.5"
            >
              <FileDown size={13} />
              <span className="hidden sm:inline">Export</span>
            </Button>

            <Separator orientation="vertical" className="h-5 mx-1 hidden md:block" />

            {/* Undo / Redo / Tidy */}
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onUndo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z)"
              >
                <Undo2 size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRedo}
                disabled={!canRedo}
                title="Redo (Ctrl+Y)"
              >
                <Redo2 size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onTidyUp}
                title="Auto-arrange layout (Dagre)"
              >
                <Grid3X3 size={14} />
              </Button>
            </div>

            <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />

            {/* Toggle Node IDs / Names Inspection Overlay */}
            <Button
              variant={showNodeNames ? 'default' : 'outline'}
              size="sm"
              onClick={toggleShowNodeNames}
              title="Toggle Node IDs: Blurs nodes and reveals their exact IDs & names for easy flow troubleshooting"
              className={cn(
                'gap-1.5 font-semibold text-xs transition-all cursor-pointer',
                showNodeNames
                  ? 'bg-primary text-primary-foreground shadow-md ring-2 ring-primary/40 font-bold'
                  : 'border-border text-foreground hover:bg-muted'
              )}
            >
              <Tag size={13} className={cn(showNodeNames && 'text-primary-foreground')} />
              <span>{showNodeNames ? 'Hide Node IDs' : 'Show Node IDs'}</span>
            </Button>
          </div>

          {/* Right Group: Search + Zoom Controls */}
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search nodes..."
                value={searchValue || ''}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="w-32 sm:w-44 pl-8 pr-6 py-1 text-xs rounded-lg border border-border bg-background focus:outline-hidden focus:border-primary focus:w-56 transition-all"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={11} />
                </button>
              )}
            </div>

            <Separator orientation="vertical" className="h-5" />

            {/* Zoom Controls */}
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onZoomOut}
                title="Zoom Out"
              >
                <ZoomOut size={14} />
              </Button>
              <span className="text-[11px] font-mono text-muted-foreground w-10 text-center font-medium">
                {Math.round(zoomLevel * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onZoomIn}
                title="Zoom In"
              >
                <ZoomIn size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onZoomReset}
                title="Fit View"
              >
                <RotateCcw size={14} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold border backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200',
            toast.type === 'success'
              ? 'bg-accent/15 border-accent text-accent-foreground dark:text-accent'
              : 'bg-destructive/15 border-destructive text-destructive'
          )}
        >
          {toast.type === 'success' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Modals */}
      <ValidateFlowModal open={validateOpen} onClose={() => setValidateOpen(false)} />
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <LiveConversationsModal open={inboxOpen} onClose={() => setInboxOpen(false)} />
    </>
  );
}
