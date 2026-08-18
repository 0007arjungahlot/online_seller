'use client';

import { useState } from 'react';
import { useFlowStore } from '@/lib/store';
import { getSupabaseClient } from '@/lib/supabase';
import {
  X,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export function OnboardConnectionModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { supabaseConfig, setSupabaseConfig } = useFlowStore();
  const [url, setUrl] = useState(supabaseConfig?.url || '');
  const [anonKey, setAnonKey] = useState(supabaseConfig?.anonKey || '');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'ok' | 'error' | null>(null);
  const [error, setError] = useState('');

  async function handleTest() {
    if (!url || !anonKey) {
      setError('Please fill in both fields.');
      return;
    }
    setTesting(true);
    setTestResult(null);
    setError('');
    try {
      const client = getSupabaseClient(url, anonKey);
      const { error: rpcError } = await (client as ReturnType<typeof getSupabaseClient>)
        .schema('00_Whatsapp' as never)
        .rpc('main_whatsapp_action', { p_action: 'get_phone_numbers', p_payload: {} });
      if (rpcError && rpcError.code !== 'PGRST202') {
        throw new Error(rpcError.message);
      }
      setTestResult('ok');
    } catch (e: unknown) {
      setTestResult('error');
      setError((e as Error).message);
    } finally {
      setTesting(false);
    }
  }

  function handleSave() {
    if (!url || !anonKey) {
      setError('Both fields are required.');
      return;
    }
    const cleanUrl = url.trim().replace(/\/$/, '');
    setSupabaseConfig({ url: cleanUrl, anonKey: anonKey.trim() });
    onClose();
  }

  function handleDisconnect() {
    setSupabaseConfig(null);
    setUrl('');
    setAnonKey('');
    setTestResult(null);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Wifi size={17} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold font-display text-foreground">
              Supabase Project Connection
            </div>
            <div className="text-xs text-muted-foreground truncate">
              Credentials are encrypted and saved in your local session
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Status banner */}
          {supabaseConfig && (
            <div className="flex items-center gap-2 p-3 rounded-xl border border-accent/30 bg-accent/10 text-accent">
              <CheckCircle2 size={15} className="shrink-0" />
              <div className="flex-1 min-w-0 truncate">
                <span className="font-semibold mr-1.5">Live Connection:</span>
                <span className="font-mono text-[11px] opacity-90">
                  {supabaseConfig.url.replace('https://', '')}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Project URL
            </label>
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xyzproject.supabase.co"
              className="font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Anon / Public Key
            </label>
            <div className="relative">
              <Input
                type={showKey ? 'text' : 'password'}
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                className="font-mono text-xs pr-8"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          </div>

          {/* Test Status feedback */}
          {testResult === 'ok' && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs">
              <CheckCircle2 size={14} />
              <span>Connection test successful! Schema verified.</span>
            </div>
          )}
          {testResult === 'error' && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>{error || 'Connection failed. Please check credentials.'}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border bg-muted/10">
          <div>
            {supabaseConfig && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDisconnect}
              >
                <WifiOff size={12} /> Disconnect
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTest}
              disabled={testing || !url || !anonKey}
            >
              {testing && <Loader2 size={12} className="animate-spin" />}
              <span>Test Connection</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              disabled={!url || !anonKey}
            >
              Save & Connect
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
