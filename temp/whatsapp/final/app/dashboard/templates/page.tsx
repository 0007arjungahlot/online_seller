'use client';

import { useState, useMemo } from 'react';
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
  LayoutTemplate,
  Plus,
  Trash2,
  Send,
  RefreshCw,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  Check,
  Copy,
  Smartphone,
  Info,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  MessageCircle,
  Phone,
  PhoneCall,
  Globe,
  Tag,
  List,
  AlertCircle,
  HelpCircle,
  X,
  FileText,
  Sliders,
  Eye,
  CheckCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ThemedActionSelect } from '@/components/ui/themed-action-select';
import { cn, formatDate } from '@/lib/utils';
import type { WaTemplate } from '@/lib/types';

export type TemplateInteractiveType = 'none' | 'button' | 'list';

export interface TemplateButton {
  id: string;
  type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER' | 'WA_MESSAGE' | 'COPY_CODE';
  text: string;
  url?: string;
  phoneNumber?: string;
  waMessage?: string;
  couponCode?: string;
}

export interface TemplateRow {
  id: string;
  title: string;
  description: string;
  actionType?: 'reply' | 'url' | 'phone' | 'wa_message';
  url?: string;
  phoneNumber?: string;
  waMessage?: string;
}

const TEMPLATE_BUTTON_ACTION_OPTIONS = [
  { value: 'QUICK_REPLY', label: 'Quick Reply', icon: MessageSquare, color: 'text-sky-400' },
  { value: 'URL', label: 'Website Link (URL)', icon: Globe, color: 'text-emerald-400' },
  { value: 'PHONE_NUMBER', label: 'Phone Call', icon: Phone, color: 'text-indigo-400' },
  { value: 'WA_MESSAGE', label: 'WhatsApp Message', icon: MessageCircle, color: 'text-green-400' },
  { value: 'COPY_CODE', label: 'Copy Offer Code', icon: Tag, color: 'text-amber-400' },
];

const TEMPLATE_ROW_ACTION_OPTIONS = [
  { value: 'reply', label: 'Quick Reply', icon: MessageSquare, color: 'text-sky-400' },
  { value: 'url', label: 'Open Link (URL)', icon: Globe, color: 'text-emerald-400' },
  { value: 'phone', label: 'Phone Call', icon: Phone, color: 'text-indigo-400' },
  { value: 'wa_message', label: 'WhatsApp Chat', icon: MessageCircle, color: 'text-green-400' },
];

const CATEGORIES = [
  { value: 'UTILITY', label: 'Utility', desc: 'Order confirmations, shipping updates, account alerts' },
  { value: 'MARKETING', label: 'Marketing', desc: 'Promotions, offers, announcements, re-engagement' },
  { value: 'AUTHENTICATION', label: 'Authentication', desc: 'One-time passwords, login codes' },
];

const LANGUAGES = [
  { code: 'en_US', label: 'English (US)' },
  { code: 'en_GB', label: 'English (UK)' },
  { code: 'es_ES', label: 'Spanish' },
  { code: 'pt_BR', label: 'Portuguese (BR)' },
  { code: 'hi_IN', label: 'Hindi' },
  { code: 'ar_SA', label: 'Arabic' },
  { code: 'fr_FR', label: 'French' },
  { code: 'de_DE', label: 'German' },
];

const STARTER_TEMPLATES = [
  {
    name: 'order_status_update',
    category: 'UTILITY',
    language: 'en_US',
    headerType: 'text',
    headerText: 'Order #{{1}} Update',
    body: 'Hi {{2}}, your order is now *{{3}}*. Expected delivery is {{4}}.\n\nThank you for shopping with us!',
    footer: 'Reply STOP to unsubscribe',
    interactiveType: 'button' as TemplateInteractiveType,
    buttons: [
      { id: 'btn_1', type: 'QUICK_REPLY', text: 'Track Order' },
      { id: 'btn_2', type: 'URL', text: 'Open Website', url: 'https://example.com/order/{{1}}' },
      { id: 'btn_3', type: 'PHONE_NUMBER', text: 'Call Support', phoneNumber: '+15551969802' },
    ] as TemplateButton[],
    listButtonText: 'View Options',
    listRows: [] as TemplateRow[],
    sampleVars: { '1': '98421', '2': 'Sarah', '3': 'Out for Delivery', '4': 'Today by 5 PM' },
  },
  {
    name: 'service_catalog_menu',
    category: 'MARKETING',
    language: 'en_US',
    headerType: 'none',
    headerText: '',
    body: 'Hello {{1}}, explore our online services and choose an option from the menu below to get started:',
    footer: 'Nimbus Support Team',
    interactiveType: 'list' as TemplateInteractiveType,
    buttons: [] as TemplateButton[],
    listButtonText: 'Explore Menu',
    listRows: [
      { id: 'row_1', title: 'Schedule Appointment', description: 'Book a priority consultation slot', actionType: 'reply' },
      { id: 'row_2', title: 'Visit Website', description: 'Browse full pricing & features', actionType: 'url', url: 'https://example.com' },
      { id: 'row_3', title: 'Call Direct Helpdesk', description: 'Speak with our support specialist', actionType: 'phone', phoneNumber: '+15551969802' },
      { id: 'row_4', title: 'WhatsApp Live Chat', description: 'Chat with customer representative', actionType: 'wa_message', phoneNumber: '+15551969802', waMessage: 'Hi, I need assistance' },
    ] as TemplateRow[],
    sampleVars: { '1': 'Michael' },
  },
  {
    name: 'flash_sale_announcement',
    category: 'MARKETING',
    language: 'en_US',
    headerType: 'image',
    headerMediaUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80',
    body: 'Exclusive 24-Hour Flash Sale!\n\nGet *30% OFF* on all catalog items using coupon code *{{1}}* at checkout.\n\nOffer ends tonight at midnight!',
    footer: 'Terms and conditions apply',
    interactiveType: 'button' as TemplateInteractiveType,
    buttons: [
      { id: 'btn_1', type: 'COPY_CODE', text: 'Copy Coupon', couponCode: 'FLASH30' },
      { id: 'btn_2', type: 'URL', text: 'Shop Deals', url: 'https://store.example.com/deals' },
      { id: 'btn_3', type: 'PHONE_NUMBER', text: 'Order via Call', phoneNumber: '+15551969802' },
    ] as TemplateButton[],
    listButtonText: 'View Options',
    listRows: [] as TemplateRow[],
    sampleVars: { '1': 'FLASH30' },
  },
];

export default function TemplatesPage() {
  const { activePhone, supabaseConfig } = useFlowStore();
  const qc = useQueryClient();

  // Active view tab: 'builder' | 'gallery'
  const [activeTab, setActiveTab] = useState<'builder' | 'gallery'>('builder');

  // Search & Filter in Gallery
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Template Form State
  const [form, setForm] = useState({
    name: 'order_status_update',
    category: 'UTILITY',
    language: 'en_US',
    headerType: 'text' as 'none' | 'text' | 'image' | 'video' | 'document',
    headerText: 'Order #{{1}} Update',
    headerMediaUrl: '',
    body: 'Hi {{1}}, thank you for placing your order! Your order #{{2}} has been confirmed and is scheduled for shipment on {{3}}.',
    footer: 'Nimbus Store Support',
    interactiveType: 'button' as TemplateInteractiveType,
    buttons: [
      { id: 'btn_1', type: 'QUICK_REPLY' as const, text: 'Track Order' },
      { id: 'btn_2', type: 'URL' as const, text: 'Open Website', url: 'https://example.com/order/{{1}}' },
      { id: 'btn_3', type: 'PHONE_NUMBER' as const, text: 'Call Support', phoneNumber: '+15551969802' },
    ] as TemplateButton[],
    listButtonText: 'View Options',
    listRows: [
      { id: 'row_1', title: 'Track Order', description: 'Real-time delivery status', actionType: 'reply' as const },
      { id: 'row_2', title: 'Open Website', description: 'Browse catalogue & deals', actionType: 'url' as const, url: 'https://example.com' },
      { id: 'row_3', title: 'Call Helpdesk', description: 'Speak with priority support', actionType: 'phone' as const, phoneNumber: '+15551969802' },
    ] as TemplateRow[],
  });

  // Sample variable values for live preview rendering
  const [sampleVars, setSampleVars] = useState<Record<string, string>>({
    '1': 'Arjun',
    '2': 'ORD-98214',
    '3': 'Tomorrow morning',
    '4': '$149.00',
  });

  const [saving, setSaving] = useState(false);
  const [submittingMeta, setSubmittingMeta] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch templates from DB
  const { data: dbTemplates = [], isLoading } = useQuery({
    queryKey: ['templates', activePhone?.phone_number_id],
    queryFn: () => getTemplates(supabaseConfig!, activePhone!.phone_number_id),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // Sync with Meta mutation
  const syncMut = useMutation({
    mutationFn: () =>
      syncTemplatesFromMeta(supabaseConfig!, {
        phone_number_id: activePhone!.phone_number_id,
        waba_id: activePhone!.waba_id,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });

  // Delete template mutation
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteTemplate(supabaseConfig!, activePhone!.phone_number_id, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });

  // Extract variables list from body, header & interactive elements (e.g. {{1}}, {{2}})
  const detectedVariables = useMemo(() => {
    const btnUrls = form.buttons.map((b) => b.url || b.waMessage || '').join(' ');
    const rowUrls = form.listRows.map((r) => r.url || r.waMessage || '').join(' ');
    const combined = `${form.headerText} ${form.body} ${btnUrls} ${rowUrls}`;
    const matches = combined.match(/\{\{([a-zA-Z0-9_]+)\}\}/g) || [];
    return Array.from(new Set(matches.map((m) => m.replace(/[{}]/g, ''))));
  }, [form.headerText, form.body, form.buttons, form.listRows]);

  // Insert variable into Body at cursor or end
  const handleInsertVar = (varName: string) => {
    setForm((prev) => ({
      ...prev,
      body: prev.body + ` {{${varName}}}`,
    }));
  };

  // Render text replacing variables with sample preview values
  const renderPreviewText = (text: string) => {
    if (!text) return '';
    return text.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      return sampleVars[key] || `[${key}]`;
    });
  };

  // Format WhatsApp markdown: *bold* and _italic_
  const renderFormattedBody = (raw: string) => {
    const withVars = renderPreviewText(raw);
    return withVars
      .split('\n')
      .map((line, lineIdx) => {
        // Simple bold parser
        const parts = line.split(/(\*[^*]+\*|_[^_]+_)/g);
        return (
          <span key={lineIdx} className="block min-h-[1.2em]">
            {parts.map((part, pIdx) => {
              if (part.startsWith('*') && part.endsWith('*')) {
                return <strong key={pIdx} className="font-bold">{part.slice(1, -1)}</strong>;
              }
              if (part.startsWith('_') && part.endsWith('_')) {
                return <em key={pIdx} className="italic">{part.slice(1, -1)}</em>;
              }
              return part;
            })}
          </span>
        );
      });
  };

  // Load starter template
  const handleLoadStarter = (starter: typeof STARTER_TEMPLATES[0]) => {
    setForm({
      name: starter.name,
      category: starter.category,
      language: starter.language,
      headerType: starter.headerType as 'none' | 'text' | 'image',
      headerText: starter.headerText || '',
      headerMediaUrl: starter.headerMediaUrl || '',
      body: starter.body,
      footer: starter.footer || '',
      interactiveType: starter.interactiveType || (starter.buttons?.length ? 'button' : starter.listRows?.length ? 'list' : 'none'),
      buttons: [...(starter.buttons || [])],
      listButtonText: starter.listButtonText || 'View Options',
      listRows: [...(starter.listRows || [])],
    });
    if (starter.sampleVars) {
      setSampleVars((prev) => ({ ...prev, ...(starter.sampleVars as Record<string, string>) }));
    }
  };

  // Save template to DB
  const handleSave = async (status: 'DRAFT' | 'APPROVED' = 'DRAFT') => {
    if (!form.name.trim() || !form.body.trim()) return;
    setSaving(true);
    try {
      const components: Array<Record<string, unknown>> = [];

      if (form.headerType === 'text' && form.headerText) {
        components.push({ type: 'HEADER', format: 'TEXT', text: form.headerText });
      } else if (form.headerType !== 'none' && form.headerType !== 'text') {
        components.push({ type: 'HEADER', format: form.headerType.toUpperCase(), media_url: form.headerMediaUrl });
      }

      components.push({ type: 'BODY', text: form.body });

      if (form.footer) {
        components.push({ type: 'FOOTER', text: form.footer });
      }

      if (form.interactiveType === 'button' && form.buttons.length > 0) {
        const metaButtons = form.buttons.slice(0, 3).map((b, i) => {
          if (b.type === 'QUICK_REPLY') {
            return { type: 'QUICK_REPLY', text: b.text, index: i };
          }
          if (b.type === 'URL') {
            return { type: 'URL', text: b.text, url: b.url || 'https://example.com' };
          }
          if (b.type === 'PHONE_NUMBER') {
            return { type: 'PHONE_NUMBER', text: b.text, phone_number: b.phoneNumber || '+15551234567' };
          }
          if (b.type === 'WA_MESSAGE') {
            const cleanPhone = (b.phoneNumber || '').replace(/[^0-9]/g, '');
            const encodedMsg = encodeURIComponent(b.waMessage || '');
            const waUrl = `https://wa.me/${cleanPhone}?text=${encodedMsg}`;
            return { type: 'URL', text: b.text, url: waUrl };
          }
          if (b.type === 'COPY_CODE') {
            return { type: 'COPY_CODE', example: b.couponCode || 'SAVE20' };
          }
          return { type: 'QUICK_REPLY', text: b.text, index: i };
        });

        components.push({
          type: 'BUTTONS',
          buttons: metaButtons,
        });
      } else if (form.interactiveType === 'list' && form.listRows.length > 0) {
        components.push({
          type: 'LIST',
          button_text: form.listButtonText || 'View options',
          sections: [
            {
              title: 'Options',
              rows: form.listRows.slice(0, 10).map((r, i) => ({
                id: r.id || `row_${i}`,
                title: r.title,
                description: r.description || '',
                actionType: r.actionType || 'reply',
                url: r.url,
                phone: r.phoneNumber,
                waMessage: r.waMessage,
              })),
            },
          ],
        });
      }

      if (supabaseConfig && activePhone) {
        await saveTemplate(supabaseConfig, {
          phone_number_id: activePhone.phone_number_id,
          name: form.name.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          category: form.category,
          language: form.language,
          components,
          status,
        });
        qc.invalidateQueries({ queryKey: ['templates'] });
      }
    } finally {
      setSaving(false);
    }
  };

  // Submit to Meta
  const handleSubmitToMeta = async () => {
    if (!form.name.trim() || !form.body.trim()) return;
    setSubmittingMeta(true);
    try {
      await handleSave('APPROVED');
      if (supabaseConfig && activePhone) {
        await submitTemplateToMeta(supabaseConfig, {
          phone_number_id: activePhone.phone_number_id,
          waba_id: activePhone.waba_id,
          name: form.name.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          category: form.category,
          language: form.language,
          components: [{ type: 'BODY', text: form.body }],
        });
        qc.invalidateQueries({ queryKey: ['templates'] });
      }
    } finally {
      setSubmittingMeta(false);
    }
  };

  // Copy template JSON payload
  const handleCopyJson = () => {
    const payload = {
      name: form.name,
      category: form.category,
      language: form.language,
      header: form.headerType !== 'none' ? { type: form.headerType, text: form.headerText } : null,
      body: form.body,
      footer: form.footer,
      interactiveType: form.interactiveType,
      buttons: form.interactiveType === 'button' ? form.buttons.slice(0, 3) : undefined,
      list: form.interactiveType === 'list' ? { button_text: form.listButtonText, rows: form.listRows.slice(0, 10) } : undefined,
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filtered Templates list
  const filteredTemplates = useMemo(() => {
    return dbTemplates.filter((t) => {
      const matchQ =
        !searchQuery ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = filterCategory === 'ALL' || t.category === filterCategory;
      const matchStat = filterStatus === 'ALL' || t.status === filterStatus;
      return matchQ && matchCat && matchStat;
    });
  }, [dbTemplates, searchQuery, filterCategory, filterStatus]);

  return (
    <div className="space-y-6 animate-fade-in w-full pb-10">
      {/* Top Header Card Container */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <LayoutTemplate size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold font-display text-foreground flex items-center gap-2">
                WhatsApp Message Templates
                <Badge variant="outline" className="text-[10px] font-mono border-primary/40 text-primary">
                  Meta Graph API
                </Badge>
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Create, customize, preview in real time, and submit verified WhatsApp message templates.
            </p>
          </div>
        </div>

        {/* View Switcher & Global Actions */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold font-display flex items-center gap-1.5 transition-all cursor-pointer',
                activeTab === 'builder'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Sparkles size={13} className={activeTab === 'builder' ? 'text-primary' : ''} />
              <span>Make & Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold font-display flex items-center gap-1.5 transition-all cursor-pointer',
                activeTab === 'gallery'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <FileText size={13} className={activeTab === 'gallery' ? 'text-primary' : ''} />
              <span>Templates Library</span>
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px] h-4">
                {dbTemplates.length}
              </Badge>
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => syncMut.mutate()}
            disabled={syncMut.isPending || !activePhone}
            className="gap-1.5 text-xs rounded-xl h-8.5"
          >
            <RefreshCw size={13} className={syncMut.isPending ? 'animate-spin' : ''} />
            <span>Sync Meta</span>
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="w-full">
        {activeTab === 'builder' ? (
          /* =======================================================
             TAB 1: TEMPLATE BUILDER & LIVE PHONE PREVIEW
             ======================================================= */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
            {/* Left Column: Template Form & Starter Cards (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
              {/* Starters Row */}
              <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-bold font-display text-muted-foreground">
                  <Sparkles size={13} className="text-amber-500" />
                  <span>Starter Templates:</span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {STARTER_TEMPLATES.map((st) => (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => handleLoadStarter(st)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-card border border-border/80 hover:border-primary/50 text-foreground hover:text-primary transition-all cursor-pointer truncate max-w-[140px]"
                      title={`Load ${st.name}`}
                    >
                      {st.name.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Scrollable Area */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Name, Category, Language Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Template Name
                    </label>
                    <Input
                      value={form.name}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                        })
                      }
                      placeholder="e.g. order_confirmed"
                      className="h-8.5 text-xs font-mono rounded-xl bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full h-8.5 px-3 text-xs rounded-xl border border-border bg-background font-semibold focus:outline-hidden focus:border-primary"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Language
                    </label>
                    <select
                      value={form.language}
                      onChange={(e) => setForm({ ...form, language: e.target.value })}
                      className="w-full h-8.5 px-3 text-xs rounded-xl border border-border bg-background font-semibold focus:outline-hidden focus:border-primary"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Header Component Configuration */}
                <div className="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-display text-foreground flex items-center gap-1.5">
                      <FileText size={13} className="text-primary" />
                      Header (Optional)
                    </span>
                    <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg text-[11px]">
                      {(['none', 'text', 'image', 'video', 'document'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setForm({ ...form, headerType: t })}
                          className={cn(
                            'px-2 py-0.5 rounded-md font-semibold capitalize transition-all cursor-pointer',
                            form.headerType === t
                              ? 'bg-card text-foreground shadow-2xs'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {form.headerType === 'text' && (
                    <Input
                      value={form.headerText}
                      onChange={(e) => setForm({ ...form, headerText: e.target.value })}
                      placeholder="e.g. Important Order Notice #{{1}}"
                      className="h-8.5 text-xs rounded-lg bg-card"
                    />
                  )}

                  {form.headerType === 'image' && (
                    <Input
                      value={form.headerMediaUrl}
                      onChange={(e) => setForm({ ...form, headerMediaUrl: e.target.value })}
                      placeholder="https://example.com/sample-banner.jpg"
                      className="h-8.5 text-xs font-mono rounded-lg bg-card"
                    />
                  )}
                </div>

                {/* Body Component (Core Message) */}
                <div className="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-display text-foreground flex items-center gap-1.5">
                      <MessageSquare size={13} className="text-emerald-500" />
                      Body Message Text <span className="text-destructive">*</span>
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {form.body.length} / 1024 characters
                    </span>
                  </div>

                  {/* Variable insertion chips */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-muted-foreground">Insert Variable:</span>
                    {['1', '2', '3', '4', 'customer_name', 'order_id'].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => handleInsertVar(v)}
                        className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-all cursor-pointer"
                      >
                        + {`{{${v}}}`}
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    placeholder="Type your WhatsApp message text here. Use {{1}}, {{2}} for variables, *bold*, _italics_."
                    rows={5}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-card font-sans leading-relaxed focus:outline-hidden focus:border-primary resize-none"
                  />
                </div>

                {/* Footer Component */}
                <div className="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-2">
                  <span className="text-xs font-bold font-display text-foreground flex items-center gap-1.5">
                    <Info size={13} className="text-muted-foreground" />
                    Footer Text (Optional)
                  </span>
                  <Input
                    value={form.footer}
                    onChange={(e) => setForm({ ...form, footer: e.target.value })}
                    placeholder="e.g. Reply STOP to unsubscribe"
                    maxLength={60}
                    className="h-8.5 text-xs rounded-lg bg-card"
                  />
                </div>

                {/* Interactive Component (Message Only / Buttons Max 3 / List Max 10) */}
                <div className="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold font-display text-foreground flex items-center gap-1.5">
                      <Sliders size={13} className="text-purple-500" />
                      Interactive Format
                    </span>
                    <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg text-[11px]">
                      {([
                        { id: 'none', label: 'Message Only' },
                        { id: 'button', label: 'Buttons (Max 3)' },
                        { id: 'list', label: 'List Menu (Max 10)' },
                      ] as const).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setForm({ ...form, interactiveType: t.id })}
                          className={cn(
                            'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1',
                            form.interactiveType === t.id
                              ? 'bg-card text-foreground shadow-2xs'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {t.id === 'none' && <MessageSquare size={11} />}
                          {t.id === 'button' && <Sliders size={11} />}
                          {t.id === 'list' && <List size={11} />}
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mode 1: Plain Message (No Buttons) */}
                  {form.interactiveType === 'none' && (
                    <div className="py-3 px-4 rounded-xl border border-border/80 bg-card/40 text-muted-foreground text-xs flex items-center gap-2">
                      <Info size={14} className="text-primary shrink-0" />
                      <span>Standard WhatsApp text message without interactive action buttons or menus.</span>
                    </div>
                  )}

                  {/* Mode 2: Buttons (Max 3) */}
                  {form.interactiveType === 'button' && (
                    <div className="space-y-3">
                      {form.buttons.length === 0 ? (
                        <div className="py-3 text-center border border-dashed border-border/80 rounded-xl bg-card/40 text-muted-foreground text-xs">
                          <p className="font-semibold text-foreground/80">No buttons added yet</p>
                          <p className="text-[11px]">Add up to 3 action buttons below (Quick Reply, URL, Phone Call, WhatsApp)</p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {form.buttons.slice(0, 3).map((btn, idx) => (
                            <div
                              key={btn.id}
                              className="p-3 rounded-xl border border-border bg-card space-y-2.5 shadow-2xs group"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                                    {idx + 1}
                                  </span>
                                  <ThemedActionSelect
                                    value={btn.type}
                                    options={TEMPLATE_BUTTON_ACTION_OPTIONS}
                                    onChange={(newType) => {
                                      const updated = [...form.buttons];
                                      updated[idx] = {
                                        ...btn,
                                        type: newType as TemplateButton['type'],
                                        url: newType === 'URL' ? (btn.url || 'https://example.com') : btn.url,
                                        phoneNumber: (newType === 'PHONE_NUMBER' || newType === 'WA_MESSAGE') ? (btn.phoneNumber || '+15551969802') : btn.phoneNumber,
                                        couponCode: newType === 'COPY_CODE' ? (btn.couponCode || 'SAVE20') : btn.couponCode,
                                      };
                                      setForm({ ...form, buttons: updated });
                                    }}
                                  />
                                </div>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => {
                                    setForm({ ...form, buttons: form.buttons.filter((b) => b.id !== btn.id) });
                                  }}
                                  className="text-muted-foreground hover:text-destructive cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </Button>
                              </div>

                              {/* Title & Dynamic Inputs */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <Input
                                  value={btn.text}
                                  onChange={(e) => {
                                    const updated = [...form.buttons];
                                    updated[idx] = { ...btn, text: e.target.value };
                                    setForm({ ...form, buttons: updated });
                                  }}
                                  placeholder="Button Text (e.g. Track Order)"
                                  maxLength={25}
                                  className="h-8 text-xs bg-background"
                                />

                                {btn.type === 'URL' && (
                                  <Input
                                    value={btn.url || ''}
                                    onChange={(e) => {
                                      const updated = [...form.buttons];
                                      updated[idx] = { ...btn, url: e.target.value };
                                      setForm({ ...form, buttons: updated });
                                    }}
                                    placeholder="https://example.com/track/{{1}}"
                                    className="h-8 text-xs font-mono bg-background"
                                  />
                                )}

                                {btn.type === 'PHONE_NUMBER' && (
                                  <Input
                                    value={btn.phoneNumber || ''}
                                    onChange={(e) => {
                                      const updated = [...form.buttons];
                                      updated[idx] = { ...btn, phoneNumber: e.target.value };
                                      setForm({ ...form, buttons: updated });
                                    }}
                                    placeholder="+15551969802"
                                    className="h-8 text-xs font-mono bg-background"
                                  />
                                )}

                                {btn.type === 'WA_MESSAGE' && (
                                  <Input
                                    value={btn.phoneNumber || ''}
                                    onChange={(e) => {
                                      const updated = [...form.buttons];
                                      updated[idx] = { ...btn, phoneNumber: e.target.value };
                                      setForm({ ...form, buttons: updated });
                                    }}
                                    placeholder="Recipient Phone (+15551234567)"
                                    className="h-8 text-xs font-mono bg-background"
                                  />
                                )}

                                {btn.type === 'COPY_CODE' && (
                                  <Input
                                    value={btn.couponCode || ''}
                                    onChange={(e) => {
                                      const updated = [...form.buttons];
                                      updated[idx] = { ...btn, couponCode: e.target.value.toUpperCase() };
                                      setForm({ ...form, buttons: updated });
                                    }}
                                    placeholder="Coupon Code (e.g. SUMMER25)"
                                    maxLength={15}
                                    className="h-8 text-xs font-mono font-bold uppercase bg-background text-primary"
                                  />
                                )}
                              </div>

                              {btn.type === 'WA_MESSAGE' && (
                                <Input
                                  value={btn.waMessage || ''}
                                  onChange={(e) => {
                                    const updated = [...form.buttons];
                                    updated[idx] = { ...btn, waMessage: e.target.value };
                                    setForm({ ...form, buttons: updated });
                                  }}
                                  placeholder="Pre-filled message text (e.g. Hello, I have an inquiry about my order)"
                                  className="h-8 text-xs bg-background"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add Button Action Row (Max 3) */}
                      {form.buttons.length < 3 && (
                        <div className="pt-2 border-t border-border/60 flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-muted-foreground mr-1">+ Add:</span>

                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setForm({
                                ...form,
                                buttons: [
                                  ...form.buttons,
                                  { id: `btn_${Date.now()}`, type: 'QUICK_REPLY', text: `Option ${form.buttons.length + 1}` },
                                ],
                              });
                            }}
                            className="text-[11px] gap-1 h-7 rounded-lg"
                          >
                            <MessageSquare size={11} className="text-sky-500" />
                            <span>Quick Reply</span>
                          </Button>

                          {form.buttons.filter((b) => b.type === 'URL').length < 2 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  buttons: [
                                    ...form.buttons,
                                    { id: `btn_${Date.now()}`, type: 'URL', text: 'Visit Website', url: 'https://example.com' },
                                  ],
                                });
                              }}
                              className="text-[11px] gap-1 h-7 rounded-lg"
                            >
                              <Globe size={11} className="text-emerald-500" />
                              <span>Website (URL)</span>
                            </Button>
                          )}

                          {form.buttons.filter((b) => b.type === 'PHONE_NUMBER').length < 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  buttons: [
                                    ...form.buttons,
                                    { id: `btn_${Date.now()}`, type: 'PHONE_NUMBER', text: 'Call Support', phoneNumber: '+15551969802' },
                                  ],
                                });
                              }}
                              className="text-[11px] gap-1 h-7 rounded-lg"
                            >
                              <Phone size={11} className="text-indigo-500" />
                              <span>Phone Call</span>
                            </Button>
                          )}

                          {form.buttons.filter((b) => b.type === 'WA_MESSAGE').length < 2 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  buttons: [
                                    ...form.buttons,
                                    { id: `btn_${Date.now()}`, type: 'WA_MESSAGE', text: 'Chat on WA', phoneNumber: '+15551969802', waMessage: 'Hi, I need assistance' },
                                  ],
                                });
                              }}
                              className="text-[11px] gap-1 h-7 rounded-lg"
                            >
                              <MessageCircle size={11} className="text-green-500" />
                              <span>WA Chat</span>
                            </Button>
                          )}

                          {form.buttons.filter((b) => b.type === 'COPY_CODE').length < 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  buttons: [
                                    ...form.buttons,
                                    { id: `btn_${Date.now()}`, type: 'COPY_CODE', text: 'Copy Coupon', couponCode: 'SAVE20' },
                                  ],
                                });
                              }}
                              className="text-[11px] gap-1 h-7 rounded-lg"
                            >
                              <Tag size={11} className="text-amber-500" />
                              <span>Offer Code</span>
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mode 3: Interactive List (Max 10) */}
                  {form.interactiveType === 'list' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          List Action Button Title
                        </label>
                        <Input
                          value={form.listButtonText}
                          onChange={(e) => setForm({ ...form, listButtonText: e.target.value })}
                          placeholder="e.g. View Options / Select Service"
                          className="h-8 text-xs font-semibold bg-background mt-1"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Menu Rows ({form.listRows.length}/10)
                          </span>
                        </div>

                        {form.listRows.map((row, idx) => (
                          <div
                            key={row.id}
                            className="p-3 rounded-xl border border-border bg-card space-y-2 shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-accent/15 text-accent flex items-center justify-center text-[10px] font-bold shrink-0">
                                  {idx + 1}
                                </span>
                                <ThemedActionSelect
                                  value={row.actionType || 'reply'}
                                  size="sm"
                                  options={TEMPLATE_ROW_ACTION_OPTIONS}
                                  onChange={(newType) => {
                                    const updated = [...form.listRows];
                                    updated[idx] = {
                                      ...row,
                                      actionType: newType as 'reply' | 'url' | 'phone' | 'wa_message',
                                      url: newType === 'url' ? (row.url || 'https://example.com') : row.url,
                                      phoneNumber: (newType === 'phone' || newType === 'wa_message') ? (row.phoneNumber || '+15551969802') : row.phoneNumber,
                                    };
                                    setForm({ ...form, listRows: updated });
                                  }}
                                />
                              </div>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => {
                                  setForm({ ...form, listRows: form.listRows.filter((r) => r.id !== row.id) });
                                }}
                                className="text-muted-foreground hover:text-destructive cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <Input
                                value={row.title}
                                onChange={(e) => {
                                  const updated = [...form.listRows];
                                  updated[idx] = { ...row, title: e.target.value };
                                  setForm({ ...form, listRows: updated });
                                }}
                                placeholder="Row Title (e.g. Schedule Call)"
                                maxLength={24}
                                className="h-8 text-xs bg-background"
                              />
                              <Input
                                value={row.description}
                                onChange={(e) => {
                                  const updated = [...form.listRows];
                                  updated[idx] = { ...row, description: e.target.value };
                                  setForm({ ...form, listRows: updated });
                                }}
                                placeholder="Subtitle / details (optional)"
                                maxLength={72}
                                className="h-8 text-xs bg-background"
                              />
                            </div>

                            {row.actionType === 'url' && (
                              <Input
                                value={row.url || ''}
                                onChange={(e) => {
                                  const updated = [...form.listRows];
                                  updated[idx] = { ...row, url: e.target.value };
                                  setForm({ ...form, listRows: updated });
                                }}
                                placeholder="https://example.com/order/{{1}}"
                                className="h-8 text-xs font-mono bg-background"
                              />
                            )}

                            {row.actionType === 'phone' && (
                              <Input
                                value={row.phoneNumber || ''}
                                onChange={(e) => {
                                  const updated = [...form.listRows];
                                  updated[idx] = { ...row, phoneNumber: e.target.value };
                                  setForm({ ...form, listRows: updated });
                                }}
                                placeholder="+15551969802"
                                className="h-8 text-xs font-mono bg-background"
                              />
                            )}

                            {row.actionType === 'wa_message' && (
                              <div className="space-y-1.5">
                                <Input
                                  value={row.phoneNumber || ''}
                                  onChange={(e) => {
                                    const updated = [...form.listRows];
                                    updated[idx] = { ...row, phoneNumber: e.target.value };
                                    setForm({ ...form, listRows: updated });
                                  }}
                                  placeholder="Recipient Phone (+15551234567)"
                                  className="h-8 text-xs font-mono bg-background"
                                />
                                <Input
                                  value={row.waMessage || ''}
                                  onChange={(e) => {
                                    const updated = [...form.listRows];
                                    updated[idx] = { ...row, waMessage: e.target.value };
                                    setForm({ ...form, listRows: updated });
                                  }}
                                  placeholder="Pre-filled message text..."
                                  className="h-8 text-xs bg-background"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {form.listRows.length < 10 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setForm({
                              ...form,
                              listRows: [
                                ...form.listRows,
                                {
                                  id: `row_${Date.now()}`,
                                  title: `Option ${form.listRows.length + 1}`,
                                  description: '',
                                  actionType: 'reply',
                                },
                              ],
                            });
                          }}
                          className="w-full text-xs gap-1.5 border-dashed"
                        >
                          <Plus size={12} />
                          <span>Add Menu Option ({form.listRows.length}/10)</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Bottom Bar */}
              <div className="p-4 border-t border-border bg-card flex items-center justify-between gap-3 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyJson}
                  className="gap-1.5 text-xs rounded-xl"
                >
                  {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  <span>{copied ? 'Copied Payload!' : 'Copy JSON'}</span>
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSave('DRAFT')}
                    disabled={saving || !form.name || !form.body}
                    className="gap-1.5 text-xs rounded-xl"
                  >
                    <CheckCircle2 size={13} className="text-muted-foreground" />
                    <span>Save Draft</span>
                  </Button>

                  <Button
                    variant="accent"
                    size="sm"
                    onClick={handleSubmitToMeta}
                    disabled={submittingMeta || !form.name || !form.body}
                    className="gap-1.5 text-xs rounded-xl"
                  >
                    <Send size={13} />
                    <span>Submit to Meta</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive WhatsApp Smartphone Live Preview (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col bg-card border border-border rounded-2xl shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Smartphone size={16} className="text-primary" />
                  <h3 className="font-bold text-sm font-display text-foreground">
                    Live Phone Preview
                  </h3>
                </div>
                <Badge variant="secondary" className="text-[10px] uppercase font-mono">
                  {form.category} · {form.language}
                </Badge>
              </div>

              {/* Sample Variable Values Editor */}
              {detectedVariables.length > 0 && (
                <div className="p-3 rounded-xl border border-border/80 bg-muted/30 space-y-2 shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Sliders size={10} />
                    <span>Test Variable Values</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {detectedVariables.map((v) => (
                      <div key={v} className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-muted-foreground shrink-0 font-semibold">
                          {`{{${v}}}`}:
                        </span>
                        <Input
                          value={sampleVars[v] || ''}
                          onChange={(e) =>
                            setSampleVars({ ...sampleVars, [v]: e.target.value })
                          }
                          placeholder={`Value for ${v}`}
                          className="h-7 text-xs bg-card"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Realistic WhatsApp Smartphone Screen Container */}
              <div className="w-full flex justify-center py-2">
                <div className="w-full max-w-[340px] rounded-[36px] bg-[#111b21] p-3 shadow-xl border-4 border-slate-800 flex flex-col text-slate-100 font-sans">
                  {/* Smartphone Top Notch & Dynamic Island */}
                  <div className="w-full flex justify-center mb-3">
                    <div className="w-24 h-4 bg-slate-900 rounded-full flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-950/80 mr-2" />
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                    </div>
                  </div>

                  {/* WhatsApp Chat Top Header Bar */}
                  <div className="flex items-center gap-2.5 px-2 py-2 border-b border-slate-800 bg-[#202c33] rounded-2xl mb-3">
                    <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-[10px] font-bold text-white uppercase shrink-0">
                      WA
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-100 flex items-center gap-1 truncate">
                        <span>{activePhone?.verified_name || 'Business'}</span>
                        <CheckCircle2 size={11} className="text-emerald-400 shrink-0 inline" />
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">
                        Verified Business · online
                      </div>
                    </div>
                  </div>

                  {/* Chat Wallpaper Canvas */}
                  <div className="flex-1 p-2 bg-[#0b141a] rounded-2xl border border-slate-800/60 min-h-[320px] flex flex-col justify-end">
                    {/* WhatsApp Speech Bubble */}
                    <div className="bg-[#202c33] text-slate-100 rounded-2xl rounded-tl-xs shadow-md border border-slate-700/50 max-w-[95%] self-start overflow-hidden w-full">
                      {/* Media or Text Header */}
                      {form.headerType === 'image' && (
                        <div className="w-full h-36 bg-slate-800 relative overflow-hidden">
                          {form.headerMediaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={form.headerMediaUrl}
                              alt="Header"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-[11px]">
                              Image Header Preview
                            </div>
                          )}
                        </div>
                      )}

                      {form.headerType === 'text' && form.headerText && (
                        <div className="px-3 pt-2.5 pb-1 font-bold text-[13px] text-emerald-400">
                          {renderPreviewText(form.headerText)}
                        </div>
                      )}

                      {/* Body Content */}
                      <div className="px-3 py-2 text-[12px] leading-relaxed break-words">
                        {renderFormattedBody(form.body || 'Your message body will appear here.')}
                      </div>

                      {/* Footer & Meta Info */}
                      <div className="px-3 pb-2 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{form.footer}</span>
                        <span className="flex items-center gap-1 text-[9px] ml-auto">
                          10:42 AM <CheckCheck size={11} className="text-sky-400" />
                        </span>
                      </div>

                      {/* Mode 2: Interactive Buttons Preview (Max 3) */}
                      {form.interactiveType === 'button' && form.buttons.length > 0 && (
                        <div className="border-t border-slate-700/60 divide-y divide-slate-700/60">
                          {form.buttons.slice(0, 3).map((btn) => {
                            const getIcon = () => {
                              switch (btn.type) {
                                case 'URL':
                                  return <ExternalLink size={11} />;
                                case 'PHONE_NUMBER':
                                  return <Phone size={11} />;
                                case 'WA_MESSAGE':
                                  return <MessageCircle size={11} />;
                                case 'COPY_CODE':
                                  return <Copy size={11} />;
                                default:
                                  return <MessageSquare size={11} />;
                              }
                            };

                            return (
                              <div
                                key={btn.id}
                                className="py-2 px-3 text-center text-sky-400 font-semibold text-[11px] hover:bg-slate-800/40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                {getIcon()}
                                <span className="truncate">{renderPreviewText(btn.text) || 'Button'}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Mode 3: Interactive List Picker Preview (Max 10) */}
                      {form.interactiveType === 'list' && (
                        <div className="border-t border-slate-700/60">
                          <div className="py-2 px-3 text-center text-emerald-400 font-bold text-[11px] hover:bg-slate-800/40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer bg-slate-800/20">
                            <List size={12} />
                            <span className="truncate">{form.listButtonText || 'View options'}</span>
                          </div>

                          {/* List Rows Preview Drawer */}
                          {form.listRows.length > 0 && (
                            <div className="p-2 bg-[#111b21] border-t border-slate-700/50 space-y-1.5">
                              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-1">
                                Menu Options ({form.listRows.length})
                              </div>
                              {form.listRows.slice(0, 10).map((row, i) => (
                                <div
                                  key={row.id}
                                  className="p-1.5 rounded-lg bg-[#202c33] border border-slate-700/40 text-slate-200 text-[10px] flex items-center justify-between gap-1.5"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-slate-100 truncate flex items-center gap-1">
                                      <span className="text-[9px] text-emerald-400">{i + 1}.</span>
                                      <span>{renderPreviewText(row.title)}</span>
                                    </div>
                                    {row.description && (
                                      <div className="text-[8px] text-slate-400 truncate pl-3">
                                        {renderPreviewText(row.description)}
                                      </div>
                                    )}
                                  </div>
                                  {row.actionType && row.actionType !== 'reply' && (
                                    <span className="text-[7px] font-mono px-1 py-0.2 rounded bg-slate-800 text-sky-300 uppercase shrink-0">
                                      {row.actionType}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* =======================================================
             TAB 2: TEMPLATES LIBRARY / GALLERY
             ======================================================= */
          <div className="flex flex-col h-full space-y-4 max-w-7xl mx-auto overflow-hidden">
            {/* Filter & Search Bar */}
            <div className="flex items-center justify-between gap-3 flex-wrap shrink-0">
              <div className="relative w-72">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates by name..."
                  className="pl-8 h-9 text-xs rounded-xl bg-card"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="h-9 px-3 text-xs rounded-xl border border-border bg-card font-semibold focus:outline-hidden"
                >
                  <option value="ALL">All Categories</option>
                  <option value="UTILITY">Utility</option>
                  <option value="MARKETING">Marketing</option>
                  <option value="AUTHENTICATION">Authentication</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="h-9 px-3 text-xs rounded-xl border border-border bg-card font-semibold focus:outline-hidden"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="APPROVED">Approved</option>
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING">Pending</option>
                  <option value="REJECTED">Rejected</option>
                </select>

                <Button
                  size="sm"
                  onClick={() => {
                    setActiveTab('builder');
                    handleLoadStarter(STARTER_TEMPLATES[0]);
                  }}
                  className="gap-1.5 text-xs rounded-xl"
                >
                  <Plus size={13} />
                  <span>Create Template</span>
                </Button>
              </div>
            </div>

            {/* Templates Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              {isLoading ? (
                <div className="flex items-center justify-center py-20 gap-2 text-xs text-muted-foreground">
                  <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  <span>Loading templates from database...</span>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                    <LayoutTemplate size={24} />
                  </div>
                  <h3 className="font-bold text-sm font-display text-foreground">
                    No Templates Found
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {searchQuery
                      ? 'No templates match your search criteria.'
                      : 'Get started by creating your first WhatsApp pre-approved message template.'}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setActiveTab('builder')}
                    className="gap-1.5 text-xs rounded-xl"
                  >
                    <Plus size={13} /> Create Template
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.map((tpl) => {
                    const bodyComp = tpl.components?.find((c) => c.type === 'BODY');
                    const bodyText = typeof bodyComp?.text === 'string' ? bodyComp.text : '';

                    return (
                      <div
                        key={tpl.id}
                        className="rounded-2xl border border-border bg-card hover:border-primary/50 shadow-xs hover:shadow-md transition-all p-4.5 flex flex-col justify-between space-y-4 group"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-bold text-sm font-display text-foreground group-hover:text-primary transition-colors truncate">
                              {tpl.name}
                            </h4>
                            <Badge
                              variant={
                                tpl.status === 'APPROVED'
                                  ? 'accent'
                                  : tpl.status === 'REJECTED'
                                  ? 'destructive'
                                  : 'secondary'
                              }
                              className="text-[9px] px-1.5 py-0 h-4 uppercase font-mono"
                            >
                              {tpl.status}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                            <span>{tpl.category}</span>
                            <span>•</span>
                            <span>{tpl.language}</span>
                          </div>

                          {/* Body preview */}
                          <p className="text-xs text-muted-foreground/90 line-clamp-3 bg-muted/30 p-2.5 rounded-xl border border-border/50 font-sans leading-relaxed">
                            {bodyText || 'No body text specified.'}
                          </p>
                        </div>

                        {/* Card Bottom Actions */}
                        <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-muted-foreground">
                            {formatDate(tpl.updated_at)}
                          </span>

                          <div className="flex items-center gap-1">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                const headerComp = tpl.components?.find((c) => c.type === 'HEADER');
                                const footerComp = tpl.components?.find((c) => c.type === 'FOOTER');
                                const btnComp = tpl.components?.find((c) => c.type === 'BUTTONS');
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                const listComp = tpl.components?.find((c) => (c as any).type === 'LIST') as Record<string, unknown> | undefined;

                                let detectedType: TemplateInteractiveType = 'none';
                                const parsedButtons: TemplateButton[] = [];
                                const parsedRows: TemplateRow[] = [];
                                let parsedListButtonText = 'View Options';

                                if (Array.isArray(btnComp?.buttons) && btnComp.buttons.length > 0) {
                                  detectedType = 'button';
                                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                  btnComp.buttons.forEach((b: any, idx: number) => {
                                    const bType = String(b.type || '');
                                    if (bType === 'QUICK_REPLY') {
                                      parsedButtons.push({ id: `btn_${idx}`, type: 'QUICK_REPLY', text: String(b.text || '') });
                                    } else if (bType === 'URL') {
                                      const urlStr = String(b.url || '');
                                      if (urlStr.includes('wa.me')) {
                                        parsedButtons.push({ id: `btn_${idx}`, type: 'WA_MESSAGE', text: String(b.text || ''), url: urlStr });
                                      } else {
                                        parsedButtons.push({ id: `btn_${idx}`, type: 'URL', text: String(b.text || ''), url: urlStr });
                                      }
                                    } else if (bType === 'PHONE_NUMBER') {
                                      parsedButtons.push({ id: `btn_${idx}`, type: 'PHONE_NUMBER', text: String(b.text || ''), phoneNumber: String(b.phone_number || '') });
                                    } else if (bType === 'COPY_CODE') {
                                      parsedButtons.push({ id: `btn_${idx}`, type: 'COPY_CODE', text: String(b.text || 'Copy Code'), couponCode: String(b.example || '') });
                                    }
                                  });
                                } else if (listComp) {
                                  detectedType = 'list';
                                  parsedListButtonText = String(listComp.button_text || 'View Options');
                                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                  const sections = (listComp.sections as any[]) || [];
                                  sections.forEach((sec) => {
                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    (sec.rows || []).forEach((r: any, idx: number) => {
                                      parsedRows.push({
                                        id: `row_${idx}`,
                                        title: String(r.title || ''),
                                        description: String(r.description || ''),
                                        actionType: r.actionType || 'reply',
                                        url: r.url,
                                        phoneNumber: r.phone,
                                        waMessage: r.waMessage,
                                      });
                                    });
                                  });
                                }

                                const headerRecord = headerComp as Record<string, unknown> | undefined;
                                const footerRecord = footerComp as Record<string, unknown> | undefined;

                                setForm({
                                  name: tpl.name,
                                  category: tpl.category,
                                  language: tpl.language,
                                  headerType: headerRecord ? (headerRecord.format === 'TEXT' ? 'text' : 'image') : 'none',
                                  headerText: String(headerRecord?.text || ''),
                                  headerMediaUrl: String(headerRecord?.media_url || ''),
                                  body: bodyText,
                                  footer: String(footerRecord?.text || ''),
                                  interactiveType: detectedType,
                                  buttons: parsedButtons,
                                  listButtonText: parsedListButtonText,
                                  listRows: parsedRows,
                                });
                                setActiveTab('builder');
                              }}
                              className="text-[11px] gap-1"
                            >
                              <Eye size={12} />
                              <span>Preview</span>
                            </Button>

                            <Button
                              size="icon-xs"
                              variant="ghost"
                              onClick={() => deleteMut.mutate(tpl.id)}
                              disabled={deleteMut.isPending}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
