'use client';

import { useFlowStore } from '@/lib/store';
import {
  X,
  Zap,
  MessageSquare,
  SquareMousePointer,
  List,
  FileInput,
  GitBranch,
  Database,
  Plus,
  Trash2,
  Settings2,
  Globe,
  Phone,
  MessageCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ThemedActionSelect } from '@/components/ui/themed-action-select';
import { cn } from '@/lib/utils';
import type { LanguageOption } from '@/lib/types';
import { DEFAULT_LANGUAGES } from './nodes/LanguageNode';

const ACTION_TYPE_OPTIONS = [
  { value: 'reply', label: 'Quick Reply', icon: MessageSquare, color: 'text-sky-400' },
  { value: 'url', label: 'Open Link (URL)', icon: Globe, color: 'text-emerald-400' },
  { value: 'phone', label: 'Phone Call', icon: Phone, color: 'text-indigo-400' },
  { value: 'wa_message', label: 'WhatsApp Chat', icon: MessageCircle, color: 'text-green-400' },
];

const OPERATORS = [
  { key: 'equals', label: 'equals' },
  { key: 'not_equals', label: 'not equals' },
  { key: 'contains', label: 'contains' },
  { key: 'not_contains', label: "doesn't contain" },
  { key: 'starts_with', label: 'starts with' },
  { key: 'greater_than', label: 'greater than' },
  { key: 'less_than', label: 'less than' },
  { key: 'is_set', label: 'is set' },
  { key: 'is_empty', label: 'is empty' },
];

export function NodeEditPanel() {
  const { selectedNodeId, nodes, setNodes, setSelectedNodeId } = useFlowStore();
  const node = nodes.find((n) => n.id === selectedNodeId);

  if (!node) return null;

  function updateData(patch: Record<string, unknown>) {
    setNodes(
      nodes.map((n) =>
        n.id === node!.id ? { ...n, data: { ...n.data, ...patch } } : n
      )
    );
  }

  const d = node.data as Record<string, unknown>;
  const accent = getAccent(node.type);

  return (
    <div className="absolute top-0 right-0 bottom-0 z-40 w-80 flex flex-col border-l border-border bg-card shadow-2xl select-none animate-slide-in-right">
      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-muted/30"
        style={{ borderTop: `3px solid ${accent}` }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${accent}18`, color: accent }}
        >
          {getIcon(node.type)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold font-display text-foreground">
            {getLabel(node.type)}
          </div>
          <div className="text-[10px] text-muted-foreground font-mono truncate">
            {node.id}
          </div>
        </div>
        <button
          onClick={() => setSelectedNodeId(null)}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Body — scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Node custom display label */}
        <div>
          <FieldLabel>Node Label</FieldLabel>
          <InputField
            value={(d.label as string) || ''}
            onChange={(v) => updateData({ label: v })}
            placeholder={getLabel(node.type)}
          />
        </div>

        {/* Per-type fields */}
        {node.type === 'trigger' && <TriggerEditor d={d} onUpdate={updateData} />}
        {node.type === 'text' && <MessageEditor d={d} onUpdate={updateData} />}
        {node.type === 'buttons' && <ButtonsEditor d={d} onUpdate={updateData} />}
        {node.type === 'list' && <ListEditor d={d} onUpdate={updateData} />}
        {node.type === 'language' && <LanguageEditor d={d} onUpdate={updateData} />}
        {node.type === 'form' && <FormEditor d={d} onUpdate={updateData} />}
        {(node.type === 'condition' || (node.type as string) === 'condition_multi') && (
          <ConditionEditor
            d={d}
            onUpdate={updateData}
            isSwitch={(node.type as string) === 'condition_multi' || d.mode === 'multi'}
          />
        )}
        {node.type === 'db_lookup' && <DbLookupEditor d={d} onUpdate={updateData} />}
      </div>
    </div>
  );
}

// ── Sub-editors ───────────────────────────────────────────────
function TriggerEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  const keywords = (d.keywords as Array<{ id: string; text: string }>) || [];
  const [kw, setKw] = useState('');
  return (
    <>
      <div>
        <FieldLabel>Match Mode</FieldLabel>
        <SelectField
          value={(d.matchType as string) || 'contains'}
          onChange={(v) => onUpdate({ matchType: v })}
          options={[
            { value: 'contains', label: 'Contains keyword (default)' },
            { value: 'exact', label: 'Exact match only' },
            { value: 'any', label: 'Any inbound message' },
          ]}
        />
      </div>
      <div>
        <FieldLabel>Trigger Keywords</FieldLabel>
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {keywords.map((item) => (
            <Badge
              key={item.id}
              variant="accent"
              className="gap-1.5 py-0.5 text-[11px] font-mono"
            >
              <span>{item.text}</span>
              <button
                onClick={() =>
                  onUpdate({ keywords: keywords.filter((k) => k.id !== item.id) })
                }
                className="hover:opacity-75 cursor-pointer"
              >
                <X size={10} />
              </button>
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <InputField
            value={kw}
            onChange={setKw}
            placeholder="e.g. menu, help, order"
          />
          <Button
            size="sm"
            onClick={() => {
              if (kw.trim()) {
                onUpdate({
                  keywords: [...keywords, { id: `kw_${Date.now()}`, text: kw.trim() }],
                });
                setKw('');
              }
            }}
          >
            Add
          </Button>
        </div>
      </div>
    </>
  );
}

function MessageEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  return (
    <>
      <div>
        <FieldLabel>
          Header <span className="text-muted-foreground font-normal">(optional bold)</span>
        </FieldLabel>
        <InputField
          value={(d.header as string) || ''}
          onChange={(v) => onUpdate({ header: v })}
          placeholder="e.g. Order Confirmation"
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <FieldLabel>Message Body</FieldLabel>
          <span className="font-mono text-[10px] text-muted-foreground">
            {((d.body as string) || '').length}/4096
          </span>
        </div>
        <TextareaField
          value={(d.body as string) || ''}
          onChange={(v) => onUpdate({ body: v })}
          placeholder="Type message text... variables like {{name}} supported"
          rows={4}
        />
      </div>
      <div>
        <FieldLabel>
          Footer <span className="text-muted-foreground font-normal">(optional italic)</span>
        </FieldLabel>
        <InputField
          value={(d.footer as string) || ''}
          onChange={(v) => onUpdate({ footer: v })}
          placeholder="e.g. Powered by OpenSeller"
        />
      </div>
    </>
  );
}

function ButtonsEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  const buttons = (d.buttons as Array<{
    id: string;
    title: string;
    actionType?: 'reply' | 'url' | 'phone' | 'wa_message';
    url?: string;
    phone?: string;
    waMessage?: string;
  }>) || [];

  return (
    <>
      <MessageEditor d={d} onUpdate={onUpdate} />
      <div className="pt-2 border-t border-border">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>
            Interactive Buttons <span className="text-muted-foreground font-normal">(max 3)</span>
          </FieldLabel>
          <span className="text-[10px] text-muted-foreground font-mono font-semibold">
            {buttons.length}/3
          </span>
        </div>

        <div className="space-y-2.5">
          {buttons.map((btn, i) => (
            <div key={btn.id} className="p-2.5 rounded-xl border border-border bg-card space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                    {i + 1}
                  </span>
                  <ThemedActionSelect
                    value={btn.actionType || 'reply'}
                    size="sm"
                    options={ACTION_TYPE_OPTIONS}
                    onChange={(newType) => {
                      onUpdate({
                        buttons: buttons.map((b) =>
                          b.id === btn.id
                            ? {
                                ...b,
                                actionType: newType as 'reply' | 'url' | 'phone' | 'wa_message',
                                url: newType === 'url' ? (b.url || 'https://example.com') : b.url,
                                phone: (newType === 'phone' || newType === 'wa_message') ? (b.phone || '+15551969802') : b.phone,
                              }
                            : b
                        ),
                      });
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ buttons: buttons.filter((b) => b.id !== btn.id) })
                  }
                  className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <InputField
                value={btn.title}
                onChange={(v) =>
                  onUpdate({
                    buttons: buttons.map((b) => (b.id === btn.id ? { ...b, title: v } : b)),
                  })
                }
                placeholder="Button Label (e.g. Confirm / Visit Store)"
              />

              {btn.actionType === 'url' && (
                <InputField
                  value={btn.url || ''}
                  onChange={(v) =>
                    onUpdate({
                      buttons: buttons.map((b) => (b.id === btn.id ? { ...b, url: v } : b)),
                    })
                  }
                  placeholder="https://example.com/order/{{order_id}}"
                />
              )}

              {btn.actionType === 'phone' && (
                <InputField
                  value={btn.phone || ''}
                  onChange={(v) =>
                    onUpdate({
                      buttons: buttons.map((b) => (b.id === btn.id ? { ...b, phone: v } : b)),
                    })
                  }
                  placeholder="+15551969802 (Direct Phone Call)"
                />
              )}

              {btn.actionType === 'wa_message' && (
                <div className="space-y-1.5">
                  <InputField
                    value={btn.phone || ''}
                    onChange={(v) =>
                      onUpdate({
                        buttons: buttons.map((b) => (b.id === btn.id ? { ...b, phone: v } : b)),
                      })
                    }
                    placeholder="Recipient Phone (+15551234567)"
                  />
                  <InputField
                    value={btn.waMessage || ''}
                    onChange={(v) =>
                      onUpdate({
                        buttons: buttons.map((b) => (b.id === btn.id ? { ...b, waMessage: v } : b)),
                      })
                    }
                    placeholder="Pre-filled message text..."
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {buttons.length < 3 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdate({
                buttons: [
                  ...buttons,
                  { id: `btn_${Date.now()}`, title: `Option ${buttons.length + 1}`, actionType: 'reply' },
                ],
              })
            }
            className="w-full mt-3 border-dashed"
          >
            <Plus size={12} /> Add Button
          </Button>
        )}
      </div>
    </>
  );
}

function ListEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  const rows = (d.rows as Array<{
    id: string;
    title: string;
    description: string;
    actionType?: 'reply' | 'url' | 'phone' | 'wa_message';
    url?: string;
    phone?: string;
    waMessage?: string;
  }>) || [];

  return (
    <>
      <MessageEditor d={d} onUpdate={onUpdate} />
      <div className="pt-2 border-t border-border">
        <FieldLabel>List Action Button Title</FieldLabel>
        <InputField
          value={(d.buttonText as string) || 'View options'}
          onChange={(v) => onUpdate({ buttonText: v })}
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>
            Menu Rows <span className="text-muted-foreground font-normal">(max 10)</span>
          </FieldLabel>
          <span className="text-[10px] text-muted-foreground font-mono font-semibold">
            {rows.length}/10
          </span>
        </div>

        <div className="space-y-2.5">
          {rows.map((row, i) => (
            <div
              key={row.id}
              className="p-2.5 rounded-xl border border-border bg-card space-y-2 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="w-4 h-4 rounded-full bg-accent/15 text-accent flex items-center justify-center text-[10px] font-bold shrink-0">
                    {i + 1}
                  </span>
                  <ThemedActionSelect
                    value={row.actionType || 'reply'}
                    size="sm"
                    options={ACTION_TYPE_OPTIONS}
                    onChange={(newType) => {
                      onUpdate({
                        rows: rows.map((r) =>
                          r.id === row.id
                            ? {
                                ...r,
                                actionType: newType as 'reply' | 'url' | 'phone' | 'wa_message',
                                url: newType === 'url' ? (r.url || 'https://example.com') : r.url,
                                phone: (newType === 'phone' || newType === 'wa_message') ? (r.phone || '+15551969802') : r.phone,
                              }
                            : r
                        ),
                      });
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onUpdate({ rows: rows.filter((r) => r.id !== row.id) })}
                  className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <InputField
                  value={row.title}
                  onChange={(v) =>
                    onUpdate({
                      rows: rows.map((r) => (r.id === row.id ? { ...r, title: v } : r)),
                    })
                  }
                  placeholder="Row title"
                />
                <InputField
                  value={row.description}
                  onChange={(v) =>
                    onUpdate({
                      rows: rows.map((r) => (r.id === row.id ? { ...r, description: v } : r)),
                    })
                  }
                  placeholder="Subtitle (optional)"
                />
              </div>

              {row.actionType === 'url' && (
                <InputField
                  value={row.url || ''}
                  onChange={(v) =>
                    onUpdate({
                      rows: rows.map((r) => (r.id === row.id ? { ...r, url: v } : r)),
                    })
                  }
                  placeholder="https://example.com/order/{{order_id}}"
                />
              )}

              {row.actionType === 'phone' && (
                <InputField
                  value={row.phone || ''}
                  onChange={(v) =>
                    onUpdate({
                      rows: rows.map((r) => (r.id === row.id ? { ...r, phone: v } : r)),
                    })
                  }
                  placeholder="+15551969802 (Phone Call)"
                />
              )}

              {row.actionType === 'wa_message' && (
                <div className="space-y-1.5">
                  <InputField
                    value={row.phone || ''}
                    onChange={(v) =>
                      onUpdate({
                        rows: rows.map((r) => (r.id === row.id ? { ...r, phone: v } : r)),
                      })
                    }
                    placeholder="Recipient Phone (+15551234567)"
                  />
                  <InputField
                    value={row.waMessage || ''}
                    onChange={(v) =>
                      onUpdate({
                        rows: rows.map((r) => (r.id === row.id ? { ...r, waMessage: v } : r)),
                      })
                    }
                    placeholder="Pre-filled message text..."
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {rows.length < 10 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdate({
                rows: [
                  ...rows,
                  { id: `row_${Date.now()}`, title: `Option ${rows.length + 1}`, description: '', actionType: 'reply' },
                ],
              })
            }
            className="w-full mt-3 border-dashed"
          >
            <Plus size={12} /> Add Row
          </Button>
        )}
      </div>
    </>
  );
}

function FormEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  const fields =
    (d.fields as Array<{ id: string; type: string; label: string; required: boolean }>) || [];
  const fieldTypes = [
    'short_text',
    'long_text',
    'single_choice',
    'multiple_choice',
    'date_picker',
  ];
  return (
    <>
      <MessageEditor d={d} onUpdate={onUpdate} />
      <div className="pt-2 border-t border-border">
        <FieldLabel>Form Button Label</FieldLabel>
        <InputField
          value={(d.buttonText as string) || 'Open form'}
          onChange={(v) => onUpdate({ buttonText: v })}
        />
      </div>
      <div>
        <FieldLabel>Form Input Fields</FieldLabel>
        <div className="space-y-2 mt-2">
          {fields.map((f, i) => (
            <div
              key={f.id}
              className="p-2.5 rounded-xl border border-border bg-muted/20 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-accent">{i + 1}</span>
                <SelectField
                  value={f.type}
                  onChange={(v) =>
                    onUpdate({
                      fields: fields.map((x) => (x.id === f.id ? { ...x, type: v } : x)),
                    })
                  }
                  options={fieldTypes.map((t) => ({
                    value: t,
                    label: t.replace(/_/g, ' '),
                  }))}
                />
                <button
                  onClick={() => onUpdate({ fields: fields.filter((x) => x.id !== f.id) })}
                  className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <InputField
                value={f.label}
                onChange={(v) =>
                  onUpdate({
                    fields: fields.map((x) => (x.id === f.id ? { ...x, label: v } : x)),
                  })
                }
                placeholder="Question / field label"
              />
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={f.required}
                  onChange={(e) =>
                    onUpdate({
                      fields: fields.map((x) =>
                        x.id === f.id ? { ...x, required: e.target.checked } : x
                      ),
                    })
                  }
                  id={`req_${f.id}`}
                  className="rounded border-border accent-primary cursor-pointer"
                />
                <label
                  htmlFor={`req_${f.id}`}
                  className="text-[11px] text-muted-foreground cursor-pointer"
                >
                  Required field
                </label>
              </div>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onUpdate({
              fields: [
                ...fields,
                {
                  id: `fld_${Date.now()}`,
                  type: 'short_text',
                  label: 'Question',
                  required: false,
                },
              ],
            })
          }
          className="w-full mt-3 border-dashed"
        >
          <Plus size={12} /> Add Field
        </Button>
      </div>
    </>
  );
}

function ConditionEditor({
  d,
  onUpdate,
  isSwitch,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
  isSwitch: boolean;
}) {
  const { variables } = useFlowStore();
  const rules =
    (d.rules as Array<{ id: string; variable: string; operator: string; value: string }>) || [];
  return (
    <>
      <div>
        <FieldLabel>Logic Mode</FieldLabel>
        <SelectField
          value={(d.mode as string) || 'if_else'}
          onChange={(v) => onUpdate({ mode: v })}
          options={[
            { value: 'if_else', label: 'If / Else (True/False)' },
            { value: 'multi', label: 'Switch Router (Multi-branch)' },
          ]}
        />
      </div>
      <div className="space-y-2.5">
        {rules.map((rule, i) => (
          <div
            key={rule.id}
            className="p-3 rounded-xl border border-border bg-muted/20 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-warning">Branch Rule {i + 1}</span>
              {isSwitch && (
                <button
                  onClick={() =>
                    onUpdate({ rules: rules.filter((r) => r.id !== rule.id) })
                  }
                  className="text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
            <SelectField
              value={rule.variable}
              onChange={(v) =>
                onUpdate({
                  rules: rules.map((r) => (r.id === rule.id ? { ...r, variable: v } : r)),
                })
              }
              options={variables.map((v) => ({ value: v, label: `{{${v}}}` }))}
            />
            <SelectField
              value={rule.operator}
              onChange={(v) =>
                onUpdate({
                  rules: rules.map((r) => (r.id === rule.id ? { ...r, operator: v } : r)),
                })
              }
              options={OPERATORS.map((o) => ({ value: o.key, label: o.label }))}
            />
            {!['is_set', 'is_empty'].includes(rule.operator) && (
              <InputField
                value={rule.value}
                onChange={(v) =>
                  onUpdate({
                    rules: rules.map((r) => (r.id === rule.id ? { ...r, value: v } : r)),
                  })
                }
                placeholder="Target value"
              />
            )}
          </div>
        ))}
        {isSwitch && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdate({
                rules: [
                  ...rules,
                  {
                    id: `rule_${Date.now()}`,
                    variable: variables[0] || 'name',
                    operator: 'equals',
                    value: '',
                  },
                ],
              })
            }
            className="w-full border-dashed"
          >
            <Plus size={12} /> Add Rule Branch
          </Button>
        )}
      </div>
    </>
  );
}

function DbLookupEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>Schema</FieldLabel>
          <InputField
            value={(d.schema as string) || 'public'}
            onChange={(v) => onUpdate({ schema: v })}
          />
        </div>
        <div>
          <FieldLabel>Table</FieldLabel>
          <InputField
            value={(d.table as string) || ''}
            onChange={(v) => onUpdate({ table: v })}
            placeholder="orders"
          />
        </div>
      </div>
      <div>
        <FieldLabel>Filter Column</FieldLabel>
        <InputField
          value={(d.filterColumn as string) || ''}
          onChange={(v) => onUpdate({ filterColumn: v })}
          placeholder="phone_number"
        />
      </div>
      <div>
        <FieldLabel>Filter Value</FieldLabel>
        <InputField
          value={(d.filterValue as string) || ''}
          onChange={(v) => onUpdate({ filterValue: v })}
          placeholder="{{wa_id}}"
        />
      </div>
      <div>
        <FieldLabel>Select Column</FieldLabel>
        <InputField
          value={(d.selectColumn as string) || ''}
          onChange={(v) => onUpdate({ selectColumn: v })}
          placeholder="order_status"
        />
      </div>
      <div>
        <FieldLabel>Save Result As Variable</FieldLabel>
        <InputField
          value={(d.saveAsVariable as string) || ''}
          onChange={(v) => onUpdate({ saveAsVariable: v })}
          placeholder="status_result"
        />
      </div>
    </>
  );
}

function LanguageEditor({
  d,
  onUpdate,
}: {
  d: Record<string, unknown>;
  onUpdate: (p: Record<string, unknown>) => void;
}) {
  const languages = ((d.languages as LanguageOption[]) || DEFAULT_LANGUAGES).slice(0, 9);
  const enableMoreOption = d.enableMoreOption !== false;
  const moreOptionLabel = (d.moreOptionLabel as string) || '🌐 More Languages...';

  const PRESET_LANGUAGES: LanguageOption[] = [
    { id: 'lang_en', code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧' },
    { id: 'lang_hi', code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी', flag: '🇮🇳' },
    { id: 'lang_es', code: 'es', label: 'Spanish', nativeLabel: 'Español', flag: '🇪🇸' },
    { id: 'lang_mr', code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', flag: '🇮🇳' },
    { id: 'lang_bn', code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', flag: '🇮🇳' },
    { id: 'lang_te', code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', flag: '🇮🇳' },
    { id: 'lang_ta', code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', flag: '🇮🇳' },
    { id: 'lang_gu', code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', flag: '🇮🇳' },
    { id: 'lang_kn', code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { id: 'lang_pa', code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { id: 'lang_ml', code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', flag: '🇮🇳' },
    { id: 'lang_ur', code: 'ur', label: 'Urdu', nativeLabel: 'اردو', flag: '🇵🇰' },
    { id: 'lang_ar', code: 'ar', label: 'Arabic', nativeLabel: 'العربية', flag: '🇸🇦' },
    { id: 'lang_fr', code: 'fr', label: 'French', nativeLabel: 'Français', flag: '🇫🇷' },
    { id: 'lang_de', code: 'de', label: 'German', nativeLabel: 'Deutsch', flag: '🇩🇪' },
    { id: 'lang_pt', code: 'pt', label: 'Portuguese', nativeLabel: 'Português', flag: '🇧🇷' },
    { id: 'lang_ru', code: 'ru', label: 'Russian', nativeLabel: 'Русский', flag: '🇷🇺' },
    { id: 'lang_zh', code: 'zh', label: 'Chinese', nativeLabel: '中文', flag: '🇨🇳' },
    { id: 'lang_ja', code: 'ja', label: 'Japanese', nativeLabel: '日本語', flag: '🇯🇵' },
  ];

  const addLanguage = (preset: LanguageOption) => {
    if (languages.length >= 9) return;
    if (languages.some((l) => l.code === preset.code)) return;
    onUpdate({ languages: [...languages, preset] });
  };

  const removeLanguage = (code: string) => {
    onUpdate({ languages: languages.filter((l) => l.code !== code) });
  };

  return (
    <>
      <MessageEditor d={d} onUpdate={onUpdate} />

      <div>
        <FieldLabel>List Menu Button Text</FieldLabel>
        <InputField
          value={(d.buttonText as string) || ''}
          onChange={(v) => onUpdate({ buttonText: v })}
          placeholder="e.g. Choose Language"
        />
      </div>

      <div className="pt-2 border-t border-border space-y-3">
        <div className="flex items-center justify-between">
          <FieldLabel>
            Active Languages <span className="text-muted-foreground font-normal">({languages.length}/9 primary)</span>
          </FieldLabel>
        </div>

        <div className="space-y-2">
          {languages.map((lang) => (
            <div
              key={lang.code}
              className="p-2.5 rounded-xl border border-border bg-card flex items-center justify-between gap-2 shadow-2xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base shrink-0">{lang.flag}</span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground truncate">
                    {lang.nativeLabel} <span className="font-normal text-muted-foreground">({lang.label})</span>
                  </div>
                  <div className="text-[10px] font-mono text-sky-400">
                    code: {lang.code} · port: lang_{lang.code}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeLanguage(lang.code)}
                className="p-1 hover:text-destructive text-muted-foreground transition-colors cursor-pointer shrink-0"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* Quick Add Preset Dropdown */}
        {languages.length < 9 && (
          <div>
            <FieldLabel>Add Quick Preset Language</FieldLabel>
            <select
              value=""
              onChange={(e) => {
                const found = PRESET_LANGUAGES.find((p) => p.code === e.target.value);
                if (found) addLanguage(found);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-card text-foreground outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              <option value="" disabled>+ Select a language to add...</option>
              {PRESET_LANGUAGES.filter((p) => !languages.some((l) => l.code === p.code)).map((p) => (
                <option key={p.code} value={p.code}>
                  {p.flag} {p.nativeLabel} ({p.label}) — [{p.code}]
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 10th Row "More Languages" Setting */}
        <div className="p-3 rounded-xl border border-sky-500/25 bg-sky-500/5 space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enable_more_lang"
              checked={enableMoreOption}
              onChange={(e) => onUpdate({ enableMoreOption: e.target.checked })}
              className="rounded border-border text-primary focus:ring-primary cursor-pointer"
            />
            <label htmlFor="enable_more_lang" className="text-xs font-semibold text-foreground cursor-pointer">
              Enable 10th "More Languages" Continuation Port
            </label>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            WhatsApp lists permit maximum 10 items. This adds a 10th option to chain into a secondary Language Node for more dialects.
          </p>
          {enableMoreOption && (
            <div>
              <FieldLabel>Continuation Row Title</FieldLabel>
              <InputField
                value={moreOptionLabel}
                onChange={(v) => onUpdate({ moreOptionLabel: v })}
                placeholder="🌐 More Languages..."
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ── Shared UI Inputs ──────────────────────────────────────────
function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-semibold text-muted-foreground mb-1">{children}</div>;
}

function InputField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-1.5 rounded-lg text-xs border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring transition-all"
    />
  );
}

function TextareaField({
  value,
  onChange,
  placeholder,
  rows,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows || 3}
      className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring transition-all resize-y leading-relaxed"
    />
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-card text-foreground outline-none focus:ring-2 focus:ring-ring transition-all cursor-pointer"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function getAccent(type: string) {
  return (
    {
      trigger: '#f59e0b',
      text: '#3b82f6',
      buttons: '#8b5cf6',
      list: '#10b981',
      language: '#0ea5e9',
      form: '#06b6d4',
      condition: '#f97316',
      condition_multi: '#6366f1',
      db_lookup: '#14b8a6',
    }[type] || 'var(--primary)'
  );
}

function getLabel(type: string) {
  return (
    {
      trigger: 'Keyword Trigger',
      text: 'Text Message',
      buttons: 'Interactive Buttons',
      list: 'Interactive List',
      language: 'Language Selector',
      form: 'Multi-Step Form',
      condition: 'If / Else Logic',
      condition_multi: 'Switch Router',
      db_lookup: 'Database Lookup',
    }[type] || type
  );
}

function getIcon(type: string) {
  const icons: Record<string, React.ReactNode> = {
    trigger: <Zap size={14} />,
    text: <MessageSquare size={14} />,
    buttons: <SquareMousePointer size={14} />,
    list: <List size={14} />,
    language: <Globe size={14} />,
    form: <FileInput size={14} />,
    condition: <GitBranch size={14} />,
    condition_multi: <GitBranch size={14} />,
    db_lookup: <Database size={14} />,
  };
  return icons[type] || null;
}
