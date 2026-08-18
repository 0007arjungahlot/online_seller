'use client';

import { useState } from 'react';
import { onboardPhone, getPhoneNumbers } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Users,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  RefreshCw,
  PhoneCall,
  ChevronDown,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { PhoneNumber } from '@/lib/types';

export function OnboardTenantModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { supabaseConfig } = useFlowStore();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    tenant_id: '',
    phone_number_id: '',
    waba_id: '',
    business_id: '',
    display_phone_number: '',
    verified_name: '',
    access_token: '',
    webhook_verify_token: 'my_secure_webhook_secret_123',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showConfirmOverwrite, setShowConfirmOverwrite] = useState(false);
  const [isUpdatingExisting, setIsUpdatingExisting] = useState(false);
  const [showUpdatePicker, setShowUpdatePicker] = useState(false);

  // Fetch existing phones to detect duplicates and allow updating
  const { data: rawPhones = [] } = useQuery({
    queryKey: ['phones', supabaseConfig?.url],
    queryFn: () => getPhoneNumbers(supabaseConfig!),
    enabled: !!supabaseConfig && open,
  });

  const phones = Array.from(
    new Map(rawPhones.map((p) => [p.phone_number_id, p])).values()
  ) as PhoneNumber[];

  // Find if phone_number_id or display_phone_number already exists
  const existingPhone = phones.find(
    (p) =>
      (form.phone_number_id && p.phone_number_id === form.phone_number_id.trim()) ||
      (form.display_phone_number && p.display_phone_number.trim() === form.display_phone_number.trim())
  );

  // Handle selecting an existing phone number to populate the form
  function handleSelectPhoneToUpdate(phone: PhoneNumber) {
    setForm({
      tenant_id: phone.phone_number_id,
      phone_number_id: phone.phone_number_id,
      waba_id: phone.waba_id || '',
      business_id: phone.business_id || '',
      display_phone_number: phone.display_phone_number || '',
      verified_name: phone.verified_name || '',
      access_token: '',
      webhook_verify_token: 'my_secure_webhook_secret_123',
    });
    setIsUpdatingExisting(true);
    setShowUpdatePicker(false);
    setError('');
  }

  function handleResetForm() {
    setForm({
      tenant_id: '',
      phone_number_id: '',
      waba_id: '',
      business_id: '',
      display_phone_number: '',
      verified_name: '',
      access_token: '',
      webhook_verify_token: 'my_secure_webhook_secret_123',
    });
    setIsUpdatingExisting(false);
    setShowUpdatePicker(false);
    setError('');
  }

  async function executeOnboard() {
    setSubmitting(true);
    setError('');
    setShowConfirmOverwrite(false);
    try {
      if (!supabaseConfig) throw new Error('Not connected to Supabase');
      await onboardPhone(supabaseConfig, {
        ...form,
        phone_number_id: form.phone_number_id.trim(),
        display_phone_number: form.display_phone_number.trim(),
      });
      qc.invalidateQueries({ queryKey: ['phones'] });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit() {
    const required = [
      'tenant_id',
      'phone_number_id',
      'waba_id',
      'display_phone_number',
      'verified_name',
      'access_token',
    ];
    if (required.some((k) => !form[k as keyof typeof form]?.trim())) {
      setError('Please fill all required fields marked with *');
      return;
    }

    // If duplicate phone number found and not already in update mode, ask for confirmation
    if (existingPhone && !isUpdatingExisting) {
      setShowConfirmOverwrite(true);
      return;
    }

    await executeOnboard();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users size={17} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold font-display text-foreground">
                {isUpdatingExisting ? 'Update WhatsApp Number' : 'Onboard WhatsApp Number'}
              </span>
              {isUpdatingExisting && (
                <Badge variant="outline" className="text-[10px] font-mono border-primary/40 text-primary">
                  Editing Existing
                </Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {isUpdatingExisting
                ? 'Update Meta Graph API credentials and configurations'
                : 'Register a tenant channel with Meta Graph API credentials'}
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
        <div className="p-5 space-y-3.5 max-h-[65vh] overflow-y-auto text-xs">
          {success && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-accent/10 border border-accent/25 text-accent font-semibold">
              <CheckCircle2 size={15} />
              <span>
                {isUpdatingExisting
                  ? 'WhatsApp channel updated successfully!'
                  : 'WhatsApp channel onboarded successfully!'}
              </span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive">
              <AlertTriangle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Mode Switch Banner when updating */}
          {isUpdatingExisting ? (
            <div className="flex items-center justify-between p-3 rounded-xl border border-primary/30 bg-primary/5 text-primary">
              <div className="flex items-center gap-2 font-medium">
                <Edit3 size={14} />
                <span>Editing: <strong>{form.display_phone_number}</strong> ({form.verified_name})</span>
              </div>
              <button
                type="button"
                onClick={handleResetForm}
                className="text-xs underline hover:opacity-80 cursor-pointer font-semibold"
              >
                + New Registration
              </button>
            </div>
          ) : existingPhone ? (
            <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs">
                <AlertTriangle size={15} className="shrink-0" />
                <span>Existing Phone Number Detected</span>
              </div>
              <p className="text-[11px] text-amber-500/90 leading-relaxed">
                Phone Number ID <code className="font-mono bg-black/20 px-1 py-0.5 rounded">{existingPhone.phone_number_id}</code> is already registered as <strong>{existingPhone.verified_name}</strong> ({existingPhone.display_phone_number}). Submitting will update and overwrite its previous configuration.
              </p>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Tenant ID *
              </label>
              <Input
                value={form.tenant_id}
                onChange={(e) => setForm((f) => ({ ...f, tenant_id: e.target.value }))}
                placeholder="UUID or org key"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Phone Number ID *
              </label>
              <Input
                value={form.phone_number_id}
                onChange={(e) => setForm((f) => ({ ...f, phone_number_id: e.target.value }))}
                placeholder="Meta Developer ID"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                WABA ID *
              </label>
              <Input
                value={form.waba_id}
                onChange={(e) => setForm((f) => ({ ...f, waba_id: e.target.value }))}
                placeholder="Business Account ID"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Meta Business ID
              </label>
              <Input
                value={form.business_id}
                onChange={(e) => setForm((f) => ({ ...f, business_id: e.target.value }))}
                placeholder="Meta Business Suite ID"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Display Phone Number *
              </label>
              <Input
                value={form.display_phone_number}
                onChange={(e) => setForm((f) => ({ ...f, display_phone_number: e.target.value }))}
                placeholder="+91 98765 43210"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                Verified Display Name *
              </label>
              <Input
                value={form.verified_name}
                onChange={(e) => setForm((f) => ({ ...f, verified_name: e.target.value }))}
                placeholder="Store Brand Name"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">
              Meta System User Access Token *
            </label>
            <Input
              type="password"
              value={form.access_token}
              onChange={(e) => setForm((f) => ({ ...f, access_token: e.target.value }))}
              placeholder={isUpdatingExisting ? "Enter new access token (or keep current)" : "EAAx... (saved into Supabase Vault)"}
              className="font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">
              Webhook Verify Token
            </label>
            <Input
              value={form.webhook_verify_token}
              onChange={(e) => setForm((f) => ({ ...f, webhook_verify_token: e.target.value }))}
              placeholder="webhook_secret_token"
              className="font-mono"
            />
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl border border-border/80 bg-muted/20 text-muted-foreground text-[11px]">
            <ShieldCheck size={16} className="text-primary shrink-0" />
            <span>
              All Meta API secret keys are sealed with libsodium cryptographic envelopes in Supabase Vault.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-border bg-muted/10">
          {/* Bottom Left: Update Existing Phone Dropdown */}
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowUpdatePicker((prev) => !prev)}
              className="gap-1.5 text-xs rounded-xl border-primary/30 text-primary hover:bg-primary/10"
              title="Select an onboarded phone number to load and update its details"
            >
              <PhoneCall size={12} />
              <span>Update Existing</span>
              <ChevronDown size={11} />
            </Button>

            {/* Dropdown list of phones to select */}
            {showUpdatePicker && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowUpdatePicker(false)}
                />
                <div className="absolute bottom-full left-0 mb-1.5 z-50 rounded-xl shadow-xl border border-border bg-popover overflow-hidden min-w-[260px] animate-fade-in-up">
                  <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">
                    Select Number to Update ({phones.length})
                  </div>
                  <div className="max-h-52 overflow-y-auto py-1">
                    {phones.length === 0 ? (
                      <div className="px-3 py-3 text-xs text-muted-foreground text-center">
                        No onboarded phones found
                      </div>
                    ) : (
                      phones.map((phone) => (
                        <button
                          key={phone.phone_number_id}
                          type="button"
                          onClick={() => handleSelectPhoneToUpdate(phone)}
                          className="w-full flex items-start gap-2 px-3 py-2 text-left text-xs hover:bg-muted transition-colors cursor-pointer border-b border-border/40 last:border-0"
                        >
                          <div className="w-2 h-2 rounded-full bg-accent mt-1.5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-foreground truncate">
                              {phone.display_phone_number}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {phone.verified_name || phone.phone_number_id}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Bottom Right: Cancel & Submit Buttons */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 size={12} className="animate-spin" />}
              <span>
                {submitting
                  ? 'Saving...'
                  : isUpdatingExisting
                  ? 'Update & Save'
                  : existingPhone
                  ? 'Overwrite Number'
                  : 'Register Number'}
              </span>
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Overwriting */}
      {showConfirmOverwrite && existingPhone && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs select-none animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-2xl border border-amber-500/40 bg-card shadow-2xl p-5 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm font-display text-foreground">
                  Confirm Overwrite
                </h3>
                <p className="text-xs text-muted-foreground">
                  This phone number is already registered.
                </p>
              </div>
            </div>

            <p className="text-xs text-foreground/80 leading-relaxed bg-muted/30 p-3 rounded-xl border border-border/60">
              Are you sure you want to overwrite the existing configuration for{' '}
              <strong className="text-foreground">{existingPhone.display_phone_number}</strong> (ID: <code className="font-mono text-primary">{existingPhone.phone_number_id}</code>)?
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConfirmOverwrite(false)}
                disabled={submitting}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={executeOnboard}
                disabled={submitting}
                className="gap-1.5 text-xs rounded-xl"
              >
                {submitting ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                <span>Yes, Overwrite Previous</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
