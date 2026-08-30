import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat('en-IN').format(n);
}

export function formatCurrency(amount: number, currency = 'INR') {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

export function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Meta WhatsApp conversation pricing estimates (USD per conversation, India tier)
export const META_PRICING = {
  utility:        0.0042,
  marketing:      0.0128,
  authentication: 0.0042,
  service:        0.0000, // free inbound 24h window
};

export function estimateCost(counts: { utility?: number; marketing?: number; authentication?: number; service?: number }) {
  return (
    (counts.utility || 0) * META_PRICING.utility +
    (counts.marketing || 0) * META_PRICING.marketing +
    (counts.authentication || 0) * META_PRICING.authentication +
    (counts.service || 0) * META_PRICING.service
  );
}
