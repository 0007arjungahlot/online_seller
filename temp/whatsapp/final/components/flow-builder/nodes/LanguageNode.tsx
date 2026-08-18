'use client';

import { Globe, ArrowRight } from 'lucide-react';
import { BaseNode, InputHandle, OutputHandle, WaBubble } from './BaseNode';
import { type NodeProps } from '@xyflow/react';
import type { LanguageOption } from '@/lib/types';

export const DEFAULT_LANGUAGES: LanguageOption[] = [
  { id: 'lang_en', code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧' },
  { id: 'lang_hi', code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी', flag: '🇮🇳' },
  { id: 'lang_es', code: 'es', label: 'Spanish', nativeLabel: 'Español', flag: '🇪🇸' },
  { id: 'lang_mr', code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', flag: '🇮🇳' },
  { id: 'lang_bn', code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', flag: '🇮🇳' },
  { id: 'lang_te', code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', flag: '🇮🇳' },
  { id: 'lang_ta', code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', flag: '🇮🇳' },
  { id: 'lang_gu', code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', flag: '🇮🇳' },
  { id: 'lang_kn', code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', flag: '🇮🇳' },
];

export function LanguageNode({ id, selected, data }: NodeProps) {
  const d = data as Record<string, unknown>;
  const languages = ((d.languages as LanguageOption[]) || DEFAULT_LANGUAGES).slice(0, 9);
  const enableMoreOption = d.enableMoreOption !== false;
  const moreOptionLabel = (d.moreOptionLabel as string) || '🌐 More Languages...';

  return (
    <BaseNode
      id={id}
      accentColor="#0ea5e9"
      icon={<Globe size={13} />}
      typeLabel="Language Selector"
      selected={selected}
    >
      <InputHandle />
      <WaBubble
        header={(d.header as string) || 'Choose Language'}
        body={(d.body as string) || 'Please select your preferred language below 👇'}
        empty="No message content"
      />

      <div className="border-t border-border/60 px-3 py-1.5 text-[11px] font-semibold text-sky-400 flex items-center justify-between">
        <span>{(d.buttonText as string) || 'Select Language'}</span>
        <span className="text-[9px] font-mono text-muted-foreground">
          {languages.length + (enableMoreOption ? 1 : 0)}/10 options
        </span>
      </div>

      {/* Up to 9 Primary Language Rows */}
      {languages.map((lang, i) => (
        <div
          key={lang.id || lang.code}
          className="relative border-t border-border/50 flex items-center gap-2 px-3 py-1.5 text-[10px] text-muted-foreground hover:bg-muted/30 transition-colors"
        >
          <span className="text-xs shrink-0">{lang.flag}</span>
          <div className="flex-1 min-w-0">
            <div className="truncate font-semibold text-foreground flex items-center gap-1.5">
              <span>{lang.nativeLabel}</span>
              <span className="text-[9px] font-mono text-muted-foreground font-normal">({lang.label})</span>
            </div>
            <div className="text-[8px] font-mono text-sky-400">code: {lang.code}</div>
          </div>
          <OutputHandle id={`lang_${lang.code}`} color="#0ea5e9" />
        </div>
      ))}

      {/* 10th Row: Sub-Node Continuation Port for More Languages */}
      {enableMoreOption && (
        <div className="relative border-t border-sky-500/30 bg-sky-500/5 flex items-center gap-2 px-3 py-2 text-[10px] text-sky-400 font-medium">
          <Globe size={12} className="shrink-0 text-sky-400 animate-pulse" />
          <div className="flex-1 min-w-0">
            <div className="truncate font-bold text-sky-300">{moreOptionLabel}</div>
            <div className="text-[8px] text-sky-400/80">Connect to Sub-Language Node</div>
          </div>
          <OutputHandle id="lang_more" color="#38bdf8" />
        </div>
      )}

      {/* Default Outgoing Port for Universal Next Step */}
      <div className="relative border-t border-border/40 px-3 py-1 flex items-center justify-between text-[9px] text-muted-foreground bg-muted/20">
        <span>Default (Any selection)</span>
        <OutputHandle id="out" color="#0ea5e9" />
      </div>
    </BaseNode>
  );
}
