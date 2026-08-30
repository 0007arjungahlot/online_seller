'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getTemplates,
  saveTemplate,
  deleteTemplate,
  submitTemplateToMeta,
  syncTemplatesFromMeta,
} from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import {
  X,
  Plus,
  Trash2,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  Sparkles,
  LayoutTemplate,
  Loader2,
} from 'lucide-react';
import type { WaTemplate } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export function TemplatesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activePhone, supabaseConfig } = useFlowStore();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'UTILITY', language: 'en_US', body: '' });
  const [submitting, setSubmitting] = useState(false);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['templates', activePhone?.phone_number_id],
    queryFn: () => getTemplates(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig && open,
  });

  const syncMut = useMutation({
    mutationFn: () =>
      syncTemplatesFromMeta(supabaseConfig!, {
        phone_number_id: activePhone!.phone_number_id,
        waba_id: activePhone!.waba_id,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteTemplate(supabaseConfig!, activePhone!.phone_number_id, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });

  async function handleCreate() {
    if (!activePhone || !form.name || !form.body || !supabaseConfig) return;
    setSubmitting(true);
    try {
      await saveTemplate(supabaseConfig, {
        phone_number_id: activePhone.phone_number_id,
        name: form.name.toLowerCase().replace(/\s+/g, '_'),
        category: form.category,
        language: form.language,
        components: [{ type: 'BODY', text: form.body }],
        status: 'DRAFT',
      });
      qc.invalidateQueries({ queryKey: ['templates'] });
      setCreating(false);
      setForm({ name: '', category: 'UTILITY', language: 'en_US', body: '' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitToMeta(t: WaTemplate) {
    if (!activePhone || !supabaseConfig) return;
    setSubmitting(true);
    try {
      await submitTemplateToMeta(supabaseConfig, {
        phone_number_id: activePhone.phone_number_id,
        waba_id: activePhone.waba_id,
        name: t.name,
        category: t.category,
        language: t.language,
        components: t.components,
      });
      qc.invalidateQueries({ queryKey: ['templates'] });
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <LayoutTemplate size={17} />
            </div>
            <div>
              <div className="text-sm font-bold font-display text-foreground">
                WhatsApp Message Templates (HSM)
              </div>
              <div className="text-xs text-muted-foreground">
                {activePhone?.display_phone_number || 'Select phone'} · Meta approval manager
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => syncMut.mutate()}
              disabled={syncMut.isPending || !activePhone}
              className="gap-1"
            >
              <RefreshCw size={11} className={syncMut.isPending ? 'animate-spin' : ''} />
              <span>Sync with Meta</span>
            </Button>
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto text-xs">
          {/* Create Form Mode */}
          {creating ? (
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground font-display">New Template Proposal</span>
                <Button variant="ghost" size="xs" onClick={() => setCreating(false)}>
                  Cancel
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Template Name
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="order_confirmation"
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-card text-foreground outline-none"
                  >
                    <option value="UTILITY">UTILITY</option>
                    <option value="MARKETING">MARKETING</option>
                    <option value="AUTHENTICATION">AUTHENTICATION</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Language
                  </label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-card text-foreground outline-none"
                  >
                    <option value="en_US">English (en_US)</option>
                    <option value="hi">Hindi (hi)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Message Body (Variables like {'{{1}}'}, {'{{2}}'})
                </label>
                <textarea
                  value={form.body}
                  onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                  placeholder="Hi {{1}}, your order {{2}} has been confirmed!"
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-card text-foreground outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" onClick={handleCreate} disabled={submitting || !form.name || !form.body}>
                  Save Draft Template
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">
                Approved templates can be sent outside the 24h customer support window.
              </span>
              <Button size="xs" onClick={() => setCreating(true)} className="gap-1">
                <Plus size={12} /> Create Template
              </Button>
            </div>
          )}

          {/* Templates List */}
          <div className="space-y-2">
            {!activePhone ? (
              <p className="text-center py-8 text-muted-foreground">Select a phone number first</p>
            ) : isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : templates.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground border border-dashed rounded-xl">
                No templates configured yet. Click "Create Template" above to start.
              </div>
            ) : (
              templates.map((tmpl) => (
                <div
                  key={tmpl.id}
                  className="flex items-start justify-between gap-4 p-3.5 rounded-xl border border-border bg-card hover:border-border/80 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-foreground text-xs">{tmpl.name}</span>
                      <Badge
                        variant={
                          tmpl.status === 'APPROVED'
                            ? 'accent'
                            : tmpl.status === 'PENDING'
                            ? 'warning'
                            : tmpl.status === 'REJECTED'
                            ? 'destructive'
                            : 'outline'
                        }
                        className="text-[9px] px-1.5 py-0 h-4 font-bold"
                      >
                        {tmpl.status}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{tmpl.category}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {tmpl.language}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {tmpl.components?.[0]?.text || '(No body text)'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {tmpl.status === 'DRAFT' && (
                      <Button
                        variant="default"
                        size="xs"
                        onClick={() => handleSubmitToMeta(tmpl)}
                        className="gap-1 text-[10px]"
                      >
                        <Send size={10} /> Submit to Meta
                      </Button>
                    )}
                    <button
                      onClick={() => deleteMut.mutate(tmpl.id)}
                      className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      title="Delete template"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
