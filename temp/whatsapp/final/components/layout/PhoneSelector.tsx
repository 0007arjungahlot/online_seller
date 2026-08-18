'use client';

import { useQuery } from '@tanstack/react-query';
import { getPhoneNumbers } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import { ChevronDown, PhoneCall, Check, Wifi, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export function PhoneSelector() {
  const { activePhone, setActivePhone, supabaseConfig } = useFlowStore();
  const [open, setOpen] = useState(false);

  const { data: rawPhones = [] } = useQuery({
    queryKey: ['phones', supabaseConfig?.url],
    queryFn: () => getPhoneNumbers(supabaseConfig!),
    enabled: !!supabaseConfig,
  });

  // Deduplicate by phone_number_id
  const phones = Array.from(
    new Map(rawPhones.map((p) => [p.phone_number_id, p])).values()
  );

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer",
          activePhone
            ? "bg-card border-border hover:border-primary/40 text-foreground"
            : "bg-muted/70 border-border/80 text-muted-foreground hover:text-foreground"
        )}
        title="Select active WhatsApp phone number"
      >
        <div className={cn(
          "w-5 h-5 rounded-md flex items-center justify-center shrink-0",
          activePhone ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
        )}>
          <PhoneCall size={12} />
        </div>
        <span className="max-w-[130px] truncate font-medium hidden sm:inline">
          {activePhone ? activePhone.display_phone_number : 'Select Phone'}
        </span>
        {activePhone?.quality_rating && (
          <span className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            activePhone.quality_rating === 'GREEN' ? "bg-accent" :
            activePhone.quality_rating === 'YELLOW' ? "bg-warning" : "bg-destructive"
          )} />
        )}
        <ChevronDown size={12} className="text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 z-50 rounded-xl shadow-xl border border-border bg-popover overflow-hidden min-w-[250px] animate-fade-in-up">
            <div className="flex items-center justify-between px-3 py-2 text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">
              <span>WhatsApp Numbers</span>
              <span className="font-normal text-[0.5625rem]">{phones.length} total</span>
            </div>

            <div className="max-h-64 overflow-y-auto py-1">
              {phones.length === 0 ? (
                <div className="px-3 py-4 text-xs text-center text-muted-foreground">
                  No phones onboarded yet
                </div>
              ) : (
                phones.map((phone) => {
                  const isSelected = activePhone?.phone_number_id === phone.phone_number_id;
                  const isOnline = phone.status === 'connected';
                  return (
                    <button
                      key={phone.phone_number_id}
                      onClick={() => { setActivePhone(phone); setOpen(false); }}
                      className={cn(
                        "w-full flex items-start gap-2.5 px-3 py-2 text-left text-xs transition-colors cursor-pointer border-b border-border/40 last:border-0",
                        isSelected ? "bg-primary/10 text-foreground" : "hover:bg-muted text-foreground"
                      )}
                    >
                      <div className={cn(
                        "mt-1 w-2 h-2 rounded-full shrink-0",
                        isOnline ? "bg-accent" : "bg-destructive"
                      )} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold truncate">{phone.display_phone_number}</span>
                          {isSelected && <Check size={13} className="text-primary shrink-0" />}
                        </div>
                        <div className="text-[0.625rem] text-muted-foreground truncate">{phone.verified_name || 'Verified Number'}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
