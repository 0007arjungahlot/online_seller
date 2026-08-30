'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getTranslations,
  saveTranslation,
  deleteTranslation,
  addTranslationLanguage,
  getFlows,
} from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import {
  Languages,
  Plus,
  Trash2,
  Check,
  Search,
  AlertTriangle,
  CheckCircle2,
  Workflow,
  Sparkles,
  Globe,
  Sliders,
  Filter,
  X,
  Copy,
  Users,
  Code2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { WaFlow, FlowNode } from '@/lib/types';

const SQL_MIGRATION_TEXT = `-- Run this in your Supabase SQL Editor:
ALTER TABLE IF EXISTS "00_Whatsapp".wa_contacts
  ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'english';

CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_translations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id  TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  flow_id          UUID NOT NULL REFERENCES "00_Whatsapp".wa_flows(id) ON DELETE CASCADE,
  node_id          TEXT NOT NULL,
  message_title    TEXT,
  english          TEXT NOT NULL,
  hindi            TEXT,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE (phone_number_id, flow_id, node_id)
);

CREATE OR REPLACE FUNCTION "00_Whatsapp".add_translation_language(p_language_column TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  clean_col TEXT;
BEGIN
  clean_col := lower(regexp_replace(p_language_column, '[^a-z0-9_]', '', 'g'));
  IF clean_col IS NULL OR clean_col = '' THEN
    RAISE EXCEPTION 'Invalid language column name';
  END IF;
  EXECUTE format('ALTER TABLE "00_Whatsapp".wa_translations ADD COLUMN IF NOT EXISTS %I TEXT', clean_col);
  RETURN TRUE;
END;
$$;

ALTER TABLE "00_Whatsapp".wa_translations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'wa_translations' AND policyname = 'select_wa_translations') THEN
    CREATE POLICY select_wa_translations ON "00_Whatsapp".wa_translations FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY insert_wa_translations ON "00_Whatsapp".wa_translations FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY update_wa_translations ON "00_Whatsapp".wa_translations FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY delete_wa_translations ON "00_Whatsapp".wa_translations FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
END $$;`;

// Pre-defined available languages (keys in lowercase)
const AVAILABLE_LANGUAGES = [
  { key: 'spanish', label: 'spanish', flag: '🇪🇸', native: 'español' },
  { key: 'hindi', label: 'hindi', flag: '🇮🇳', native: 'हिन्दी' },
  { key: 'french', label: 'french', flag: '🇫🇷', native: 'français' },
  { key: 'portuguese', label: 'portuguese', flag: '🇧🇷', native: 'português' },
  { key: 'german', label: 'german', flag: '🇩🇪', native: 'deutsch' },
  { key: 'arabic', label: 'arabic', flag: '🇸🇦', native: 'العربية' },
  { key: 'italian', label: 'italian', flag: '🇮🇹', native: 'italiano' },
  { key: 'russian', label: 'russian', flag: '🇷🇺', native: 'русский' },
  { key: 'japanese', label: 'japanese', flag: '🇯🇵', native: '日本語' },
  { key: 'indonesian', label: 'indonesian', flag: '🇮🇩', native: 'bahasa indonesia' },
  { key: 'turkish', label: 'turkish', flag: '🇹🇷', native: 'türkçe' },
  { key: 'dutch', label: 'dutch', flag: '🇳🇱', native: 'nederlands' },
  { key: 'bengali', label: 'bengali', flag: '🇧🇩', native: 'বাংলা' },
];

export default function TranslationsPage() {
  const { activePhone, supabaseConfig, nodes: localNodes, currentFlowId, currentFlowName } = useFlowStore();
  const qc = useQueryClient();

  // Active language columns in the table (starts with english and hindi only)
  const [activeLanguages, setActiveLanguages] = useState<string[]>([
    'english',
    'hindi',
  ]);

  // Filters & Search
  const [selectedFlowId, setSelectedFlowId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMissingOnly, setShowMissingOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Add Language Modal
  const [addLangOpen, setAddLangOpen] = useState(false);
  const [customLangInput, setCustomLangInput] = useState('');

  // SQL Migration Help Modal
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Editing translation row in progress
  const [editingCell, setEditingCell] = useState<{ rowId: string; lang: string } | null>(null);

  // 1. Fetch Flows to map names & extract messages
  const {
    data: flows = [],
    refetch: refetchFlows,
  } = useQuery({
    queryKey: ['flows', activePhone?.phone_number_id],
    queryFn: () => getFlows(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // 2. Fetch Translations from Supabase wa_translations table
  const {
    data: translations = [],
    isLoading,
    refetch: refetchTranslations,
  } = useQuery({
    queryKey: ['translations', activePhone?.phone_number_id, selectedFlowId],
    queryFn: () =>
      getTranslations(
        supabaseConfig!,
        activePhone!.phone_number_id,
        selectedFlowId === 'ALL' ? undefined : selectedFlowId
      ),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // Automatically detect any active language columns present in fetched DB rows
  useEffect(() => {
    if (translations.length > 0) {
      const detectedLangs = new Set<string>(['english', 'hindi']);
      translations.forEach((t) => {
        Object.keys(t).forEach((k) => {
          if (
            !['id', 'phone_number_id', 'flow_id', 'node_id', 'message_title', 'created_at', 'updated_at'].includes(k)
          ) {
            detectedLangs.add(k.toLowerCase());
          }
        });
      });
      setActiveLanguages(Array.from(detectedLangs));
    }
  }, [translations]);

  // Mutations
  const saveMut = useMutation({
    mutationFn: (entry: Record<string, unknown>) => saveTranslation(supabaseConfig!, entry),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['translations'] });
    },
    onError: (err: Error) => {
      if (err.message.includes('wa_translations') || err.message.includes('schema cache')) {
        setShowSqlModal(true);
      }
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteTranslation(supabaseConfig!, activePhone!.phone_number_id, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['translations'] }),
  });

  // Mutation to add new physical language column
  const addLangMut = useMutation({
    mutationFn: (lang: string) => addTranslationLanguage(supabaseConfig!, lang),
    onSuccess: (_, lang) => {
      const clean = lang.toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (!activeLanguages.includes(clean)) {
        setActiveLanguages((prev) => [...prev, clean]);
      }
      setAddLangOpen(false);
      setCustomLangInput('');
      qc.invalidateQueries({ queryKey: ['translations'] });
    },
    onError: (err: Error) => {
      if (err.message.includes('wa_translations') || err.message.includes('add_translation_language')) {
        setShowSqlModal(true);
      } else {
        alert(`Error adding language: ${err.message}`);
      }
    },
  });

  // Extract English text messages from active canvas nodes or saved flows
  const handleAutoExtractFromFlow = async () => {
    if (!activePhone || !supabaseConfig) return;

    // Source nodes from current canvas or loaded flows
    const nodesToScan: Array<{ flowId: string; flowName: string; node: FlowNode }> = [];

    if (flows.length > 0) {
      flows.forEach((f: WaFlow) => {
        const flowNodes = (f.flow_data?.nodes as FlowNode[]) || [];
        flowNodes.forEach((n) => {
          if (['text', 'buttons', 'list', 'form'].includes(n.type)) {
            nodesToScan.push({ flowId: f.id, flowName: f.name, node: n });
          }
        });
      });
    } else if (localNodes.length > 0) {
      localNodes.forEach((n) => {
        if (['text', 'buttons', 'list', 'form'].includes(n.type as string)) {
          nodesToScan.push({
            flowId: currentFlowId || '00000000-0000-0000-0000-000000000000',
            flowName: currentFlowName || 'main flow',
            node: n as unknown as FlowNode,
          });
        }
      });
    }

    if (nodesToScan.length === 0) {
      alert('no text or interactive message nodes found to extract. create nodes on the flow builder canvas first.');
      return;
    }

    try {
      // Upsert extracted nodes into wa_translations
      for (const item of nodesToScan) {
        const d = (item.node.data as Record<string, unknown>) || {};
        const body = (d.body as string) || (d.header as string) || (d.title as string) || '';
        if (!body.trim()) continue;

        const title =
          (d.title as string) ||
          (d.label as string) ||
          `${item.node.type.toLowerCase()}: ${body.slice(0, 24)}...`;

        await saveTranslation(supabaseConfig, {
          phone_number_id: activePhone.phone_number_id,
          flow_id: item.flowId,
          node_id: item.node.id,
          message_title: title.toLowerCase(),
          english: body,
        });
      }
      qc.invalidateQueries({ queryKey: ['translations'] });
    } catch (err: unknown) {
      const msg = (err as Error)?.message || '';
      if (msg.includes('wa_translations') || msg.includes('schema cache')) {
        setShowSqlModal(true);
      } else {
        alert(`could not save translation: ${msg}`);
      }
    }
  };

  // Inline Cell Edit Handler
  const handleCellBlur = (row: Record<string, unknown>, lang: string, newText: string) => {
    if (row[lang] === newText) {
      setEditingCell(null);
      return;
    }
    saveMut.mutate({
      ...row,
      [lang]: newText,
    });
    setEditingCell(null);
  };

  // Copy SQL Migration
  const handleCopySql = () => {
    navigator.clipboard.writeText(SQL_MIGRATION_TEXT);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2000);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    refetchFlows();
    refetchTranslations();
    setTimeout(() => setRefreshing(false), 1200);
  };

  // Analytics Computation: Per-Language Completion & Empty Cells
  const analytics = useMemo(() => {
    const totalMessages = translations.length;
    const stats: Record<string, { total: number; filled: number; empty: number; percentage: number }> = {};

    activeLanguages.forEach((lang) => {
      stats[lang] = { total: totalMessages, filled: 0, empty: 0, percentage: 100 };
    });

    translations.forEach((t) => {
      activeLanguages.forEach((lang) => {
        const val = t[lang];
        if (typeof val === 'string' && val.trim().length > 0) {
          stats[lang].filled++;
        } else {
          stats[lang].empty++;
        }
      });
    });

    activeLanguages.forEach((lang) => {
      if (totalMessages > 0) {
        stats[lang].percentage = Math.round((stats[lang].filled / totalMessages) * 100);
      }
    });

    const totalEmptyAll = Object.values(stats).reduce((sum, s) => sum + s.empty, 0);

    return {
      totalMessages,
      stats,
      totalEmptyAll,
    };
  }, [translations, activeLanguages]);

  // Filtered rows
  const filteredRows = useMemo(() => {
    return translations.filter((t) => {
      // Flow filter
      if (selectedFlowId !== 'ALL' && t.flow_id !== selectedFlowId) return false;

      // Keyword search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchTitle = String(t.message_title || '').toLowerCase().includes(q);
        const matchEnglish = String(t.english || '').toLowerCase().includes(q);
        const matchAny = activeLanguages.some((lang) =>
          String(t[lang] || '').toLowerCase().includes(q)
        );
        if (!matchTitle && !matchEnglish && !matchAny) return false;
      }

      // Show missing only
      if (showMissingOnly) {
        const hasMissing = activeLanguages.some((lang) => !t[lang] || !String(t[lang]).trim());
        if (!hasMissing) return false;
      }

      return true;
    });
  }, [translations, selectedFlowId, searchQuery, showMissingOnly, activeLanguages]);

  return (
    <div className="space-y-6 animate-fade-in p-6 lowercase">
      {/* Top Header Card Container */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Languages size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold font-display text-foreground lowercase">
                multi-language translations (i18n)
              </h1>
              <Badge variant="outline" className="text-[10px] font-mono border-primary/40 text-primary lowercase">
                wa_translations
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 lowercase">
              manage dedicated language columns for your chatbot flows and audit translation coverage.
            </p>
          </div>
        </div>

        {/* Global Action Buttons & Top-Right Refresh Button */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSqlModal(true)}
            className="gap-1.5 text-xs rounded-xl border-border text-muted-foreground hover:text-foreground lowercase"
            title="view or copy sql table schema"
          >
            <Code2 size={13} />
            <span>sql migration</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoExtractFromFlow}
            className="gap-1.5 text-xs rounded-xl border-primary/30 text-primary hover:bg-primary/10 lowercase"
            title="scan active flows and extract all english messages"
          >
            <Sparkles size={13} />
            <span>auto-extract from flows</span>
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => setAddLangOpen(true)}
            className="gap-1.5 text-xs rounded-xl shadow-xs lowercase"
          >
            <Plus size={13} />
            <span>+ add language</span>
          </Button>

          {/* Refresh Button at the far top-right */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-muted/40 border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0 shadow-xs lowercase"
            aria-label="refresh translations"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-primary' : ''} />
            <span>{refreshing ? 'refreshing…' : 'refresh'}</span>
          </button>
        </div>
      </div>

      {/* Main Content Area vs Skeletal Loadout */}
      <div className="space-y-5">
        {refreshing || isLoading ? (
          /* ── Skeleton matching tenant-portal ─────────────────────────────────────────────────── */
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-2xl border border-border/40" />
              ))}
            </div>
            <div className="h-28 bg-muted/50 animate-pulse rounded-2xl border border-border/40" />
            <div className="h-96 bg-muted/50 animate-pulse rounded-2xl border border-border/40" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Translation Analytics & Coverage Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Messages Card */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground lowercase">total messages</p>
                  <div className="text-2xl font-bold font-display text-foreground">
                    {analytics.totalMessages}
                  </div>
                  <p className="text-[10px] text-muted-foreground lowercase">across all flow nodes</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Workflow size={20} />
                </div>
              </div>

              {/* Active Languages Card */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground lowercase">active languages</p>
                  <div className="text-2xl font-bold font-display text-foreground">
                    {activeLanguages.length}
                  </div>
                  <p className="text-[10px] text-muted-foreground lowercase">dedicated columns configured</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <Globe size={20} />
                </div>
              </div>

              {/* Missing Translations Alert Card */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground lowercase">empty cells</p>
                  <div className="text-2xl font-bold font-display text-foreground flex items-center gap-1.5">
                    <span>{analytics.totalEmptyAll}</span>
                    {analytics.totalEmptyAll > 0 ? (
                      <Badge variant="warning" className="text-[9px] px-1 py-0 h-4 lowercase">
                        action needed
                      </Badge>
                    ) : (
                      <Badge variant="accent" className="text-[9px] px-1 py-0 h-4 lowercase">
                        100% ready
                      </Badge>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground lowercase">untranslated message strings</p>
                </div>
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center',
                    analytics.totalEmptyAll > 0
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-emerald-500/10 text-emerald-500'
                  )}
                >
                  {analytics.totalEmptyAll > 0 ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                </div>
              </div>

              {/* Customer Language Preferences Card */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground lowercase">customer preference</p>
                  <div className="text-2xl font-bold font-display text-foreground lowercase">wa_contacts</div>
                  <p className="text-[10px] text-muted-foreground lowercase">auto-delivers matched language</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Users size={20} />
                </div>
              </div>
            </div>

            {/* Language Coverage Progress Breakdown Bar */}
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold font-display tracking-wider text-muted-foreground flex items-center gap-1.5 lowercase">
                  <Sliders size={13} className="text-primary" />
                  per-language translation coverage analytics
                </h3>
                {analytics.totalEmptyAll > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowMissingOnly((prev) => !prev)}
                    className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 cursor-pointer lowercase"
                  >
                    <Filter size={11} />
                    <span>{showMissingOnly ? 'show all messages' : 'filter untranslated cells only'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {activeLanguages.map((lang) => {
                  const stat = analytics.stats[lang] || { filled: 0, empty: 0, percentage: 100 };
                  const isFull = stat.percentage === 100;

                  return (
                    <div
                      key={lang}
                      className={cn(
                        'p-3 rounded-xl border transition-all',
                        isFull
                          ? 'border-border/60 bg-muted/20'
                          : 'border-amber-500/30 bg-amber-500/5'
                      )}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5 lowercase">
                        <span className="font-bold text-foreground">
                          {lang}
                        </span>
                        <span
                          className={cn(
                            'font-bold text-[11px]',
                            isFull ? 'text-emerald-500' : 'text-amber-500'
                          )}
                        >
                          {stat.percentage}% ({stat.filled}/{stat.total})
                        </span>
                      </div>
                      <div className="w-full bg-muted/60 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            isFull ? 'bg-emerald-500' : 'bg-amber-500'
                          )}
                          style={{ width: `${stat.percentage}%` }}
                        />
                      </div>
                      {stat.empty > 0 && (
                        <p className="text-[10px] text-amber-500/90 mt-1 flex items-center gap-1 font-medium lowercase">
                          <AlertTriangle size={10} />
                          <span>{stat.empty} empty cell{stat.empty === 1 ? '' : 's'}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Spreadsheet Matrix Section */}
            <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden flex flex-col">
              {/* Table Controls Row */}
              <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Flow Filter */}
                  <select
                    value={selectedFlowId}
                    onChange={(e) => setSelectedFlowId(e.target.value)}
                    className="h-8.5 px-3 text-xs rounded-xl border border-border bg-card font-semibold focus:outline-hidden lowercase"
                  >
                    <option value="ALL">all flows</option>
                    {flows.map((f: WaFlow) => (
                      <option key={f.id} value={f.id} className="lowercase">
                        {f.name.toLowerCase()}
                      </option>
                    ))}
                  </select>

                  {/* Search Box */}
                  <div className="relative w-64">
                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="search message text..."
                      className="pl-7.5 h-8.5 text-xs rounded-xl bg-card lowercase"
                    />
                  </div>

                  {/* Toggle Missing Only */}
                  <Button
                    variant={showMissingOnly ? 'accent' : 'outline'}
                    size="xs"
                    onClick={() => setShowMissingOnly((prev) => !prev)}
                    className="gap-1.5 text-xs rounded-xl h-8.5 lowercase"
                  >
                    <Filter size={12} />
                    <span>show missing only</span>
                  </Button>
                </div>

                <div className="text-xs text-muted-foreground font-mono lowercase">
                  showing {filteredRows.length} of {translations.length} messages
                </div>
              </div>

              {/* Matrix Spreadsheet Grid */}
              <div className="overflow-x-auto">
                {filteredRows.length === 0 ? (
                  <div className="py-20 flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                      <Languages size={24} />
                    </div>
                    <h3 className="font-bold text-sm font-display text-foreground lowercase">
                      {searchQuery || showMissingOnly
                        ? 'no matching translation rows'
                        : 'no translations stored yet'}
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-sm lowercase">
                      click <strong>&quot;auto-extract from flows&quot;</strong> to scan your visual flow canvas and import all english messages into this translation table.
                    </p>
                    <Button
                      size="sm"
                      onClick={handleAutoExtractFromFlow}
                      className="gap-1.5 text-xs rounded-xl lowercase"
                    >
                      <Sparkles size={13} />
                      <span>auto-extract from flows</span>
                    </Button>
                  </div>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/50 text-[11px] font-bold tracking-wider text-muted-foreground select-none lowercase">
                        <th className="py-3 px-4 w-48 shrink-0 lowercase">flow & message title</th>
                        {activeLanguages.map((lang) => (
                          <th
                            key={lang}
                            className={cn(
                              'py-3 px-4 min-w-[260px] lowercase',
                              lang === 'english' && 'bg-primary/5 text-primary border-x border-primary/20'
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="lowercase">{lang} {lang === 'english' && '(baseline)'}</span>
                              {lang !== 'english' && (
                                <Badge
                                  variant={analytics.stats[lang]?.empty === 0 ? 'accent' : 'warning'}
                                  className="text-[8px] px-1 py-0 h-3.5 lowercase"
                                >
                                  {analytics.stats[lang]?.percentage}%
                                </Badge>
                              )}
                            </div>
                          </th>
                        ))}
                        <th className="py-3 px-4 w-16 text-center lowercase">actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredRows.map((row) => {
                        const flowMatch = flows.find((f: WaFlow) => f.id === row.flow_id);
                        const flowName = (flowMatch?.name || 'main flow').toLowerCase();

                        return (
                          <tr
                            key={row.id as string}
                            className="hover:bg-muted/20 transition-colors group"
                          >
                            {/* Title & Metadata */}
                            <td className="py-3 px-4 align-top">
                              <div className="space-y-1">
                                <span className="font-bold text-foreground font-display block truncate max-w-[180px] lowercase">
                                  {((row.message_title as string) || 'message step').toLowerCase()}
                                </span>
                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                  <Workflow size={10} />
                                  <span className="truncate max-w-[140px] lowercase">{flowName}</span>
                                </div>
                                <span className="text-[9px] font-mono text-muted-foreground/60 block">
                                  {(row.node_id as string) || ''}
                                </span>
                              </div>
                            </td>

                            {/* Language Columns */}
                            {activeLanguages.map((lang) => {
                              const val = (row[lang] as string) || '';
                              const isEmpty = !val.trim();
                              const isEditing =
                                editingCell?.rowId === row.id && editingCell?.lang === lang;

                              return (
                                <td
                                  key={lang}
                                  className={cn(
                                    'py-2.5 px-3 align-top',
                                    lang === 'english' && 'bg-primary/[0.02] border-x border-primary/10'
                                  )}
                                >
                                  {isEditing ? (
                                    <textarea
                                      defaultValue={val}
                                      autoFocus
                                      rows={3}
                                      onBlur={(e) =>
                                        handleCellBlur(row, lang, e.target.value)
                                      }
                                      className="w-full p-2 text-xs rounded-xl border border-primary bg-background shadow-xs focus:outline-hidden font-sans leading-relaxed resize-none"
                                    />
                                  ) : (
                                    <div
                                      onClick={() =>
                                        setEditingCell({ rowId: row.id as string, lang })
                                      }
                                      className={cn(
                                        'p-2.5 rounded-xl border transition-all cursor-pointer min-h-[58px] flex flex-col justify-between group/cell',
                                        isEmpty
                                          ? 'border-dashed border-amber-500/40 bg-amber-500/5 hover:border-amber-500'
                                          : 'border-border/60 bg-card hover:border-border hover:shadow-xs'
                                      )}
                                      title="click to edit translation"
                                    >
                                      {isEmpty ? (
                                        <div className="flex items-center gap-1.5 text-amber-500 text-[11px] font-semibold py-1 lowercase">
                                          <AlertTriangle size={12} />
                                          <span>empty · click to translate</span>
                                        </div>
                                      ) : (
                                        <p className="text-xs text-foreground/90 leading-relaxed break-words font-sans">
                                          {val}
                                        </p>
                                      )}
                                      <div className="flex items-center justify-between text-[9px] text-muted-foreground/60 mt-1 opacity-0 group-hover/cell:opacity-100 transition-opacity lowercase">
                                        <span>{val.length} chars</span>
                                        <span className="text-primary font-semibold">click to edit</span>
                                      </div>
                                    </div>
                                  )}
                                </td>
                              );
                            })}

                            {/* Actions */}
                            <td className="py-3 px-4 align-top text-center">
                              <Button
                                size="icon-xs"
                                variant="ghost"
                                onClick={() => deleteMut.mutate(row.id as string)}
                                disabled={deleteMut.isPending}
                                className="text-muted-foreground hover:text-destructive transition-colors"
                                title="delete this translation row"
                              >
                                <Trash2 size={13} />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Language Modal Dialog */}
      {addLangOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none animate-in fade-in duration-150"
          onClick={() => setAddLangOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl p-5 space-y-4 animate-in zoom-in-95 duration-150 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Globe size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm font-display text-foreground lowercase">
                    add language column
                  </h3>
                  <p className="text-[11px] text-muted-foreground lowercase">
                    creates a dedicated column in the <code className="font-mono text-primary">wa_translations</code> table.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddLangOpen(false)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Quick Pick World Languages */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold tracking-wider text-muted-foreground lowercase">
                popular languages
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {AVAILABLE_LANGUAGES.map((lang) => {
                  const isAdded = activeLanguages.includes(lang.key);
                  return (
                    <button
                      key={lang.key}
                      type="button"
                      disabled={isAdded || addLangMut.isPending}
                      onClick={() => addLangMut.mutate(lang.key)}
                      className={cn(
                        'p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer group lowercase',
                        isAdded
                          ? 'border-border/40 bg-muted/30 opacity-50 cursor-not-allowed'
                          : 'border-border/70 bg-card hover:border-primary hover:bg-primary/5 hover:shadow-xs'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base">{lang.flag}</span>
                        <div className="truncate">
                          <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors lowercase">
                            {lang.label}
                          </p>
                          <p className="text-[10px] text-muted-foreground">{lang.native}</p>
                        </div>
                      </div>
                      {isAdded ? (
                        <Check size={13} className="text-emerald-500 shrink-0" />
                      ) : (
                        <Plus size={13} className="text-muted-foreground group-hover:text-primary shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Language Name Input */}
            <div className="space-y-2 pt-2 border-t border-border/50">
              <label className="text-[11px] font-bold tracking-wider text-muted-foreground lowercase">
                or type custom language name (lowercase)
              </label>
              <div className="flex items-center gap-2">
                <Input
                  value={customLangInput}
                  onChange={(e) => setCustomLangInput(e.target.value.toLowerCase())}
                  placeholder="e.g. japanese, swahili, tagalog"
                  className="h-8.5 text-xs rounded-xl bg-background font-mono lowercase"
                />
                <Button
                  size="sm"
                  onClick={() => addLangMut.mutate(customLangInput)}
                  disabled={!customLangInput.trim() || addLangMut.isPending}
                  className="gap-1 text-xs rounded-xl h-8.5 lowercase"
                >
                  <Plus size={13} />
                  <span>add</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SQL Migration Script Modal */}
      {showSqlModal && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none animate-in fade-in duration-150"
          onClick={() => setShowSqlModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl p-5 space-y-4 animate-in zoom-in-95 duration-150 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Code2 size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm font-display text-foreground lowercase">
                    create wa_translations table in supabase
                  </h3>
                  <p className="text-[11px] text-muted-foreground lowercase">
                    copy and run this script in your supabase sql editor to initialize the table.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="relative">
              <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] leading-relaxed max-h-60 overflow-y-auto border border-border/60">
                {SQL_MIGRATION_TEXT}
              </pre>
              <Button
                size="xs"
                variant="secondary"
                onClick={handleCopySql}
                className="absolute top-2.5 right-2.5 gap-1 text-[11px] rounded-lg shadow-sm"
              >
                {sqlCopied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{sqlCopied ? 'copied!' : 'copy sql'}</span>
              </Button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowSqlModal(false)}
                className="text-xs rounded-xl lowercase"
              >
                close
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() => {
                  handleCopySql();
                  setTimeout(() => setShowSqlModal(false), 800);
                }}
                className="gap-1.5 text-xs rounded-xl lowercase"
              >
                <Copy size={13} />
                <span>copy & close</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
