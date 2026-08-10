// ============================================================
// BROCHURE PORTAL — Design Tokens
// Warm Commerce: Orange CTAs, Emerald green accents, warm white bg
// ============================================================
export const brochureTokens = {
  primary: 'hsl(24, 90%, 50%)',
  primarySoft: 'hsl(24, 90%, 96%)',
  accent: 'hsl(142, 72%, 42%)',
  surface: 'hsl(0, 0%, 100%)',
  background: 'hsl(40, 20%, 97%)',
  textPrimary: 'hsl(220, 15%, 12%)',
  textMuted: 'hsl(220, 10%, 48%)',
  border: 'hsl(220, 13%, 91%)',
  destructive: 'hsl(0, 72%, 51%)',
  warning: 'hsl(38, 92%, 50%)',
};

// ============================================================
// TENANT PORTAL — Design Tokens
// Dark-first SaaS: Deep navy sidebar, royal blue CTAs
// ============================================================
export const tenantTokens = {
  sidebarBg: 'hsl(222, 47%, 11%)',
  headerBg: 'hsl(222, 40%, 14%)',
  cardBg: 'hsl(220, 25%, 18%)',
  pageBg: 'hsl(222, 28%, 9%)',
  primary: 'hsl(217, 91%, 60%)',
  primaryHover: 'hsl(217, 91%, 52%)',
  accent: 'hsl(142, 72%, 42%)',
  warning: 'hsl(38, 92%, 50%)',
  destructive: 'hsl(0, 72%, 51%)',
  textPrimary: 'hsl(0, 0%, 97%)',
  textMuted: 'hsl(220, 10%, 60%)',
  border: 'hsl(220, 20%, 22%)',
};

// ============================================================
// DEVELOPER PORTAL — Design Tokens
// Dev Console: Near-black bg, purple CTAs, data-dense
// ============================================================
export const developerTokens = {
  pageBg: 'hsl(0, 0%, 4%)',
  cardBg: 'hsl(0, 0%, 10%)',
  sidebarBg: 'hsl(0, 0%, 7%)',
  primary: 'hsl(259, 94%, 65%)',
  accent: 'hsl(142, 72%, 42%)',
  destructive: 'hsl(0, 72%, 51%)',
  warning: 'hsl(38, 92%, 50%)',
  textPrimary: 'hsl(0, 0%, 96%)',
  textMuted: 'hsl(0, 0%, 55%)',
  border: 'hsl(0, 0%, 16%)',
};

// ============================================================
// SHARED — Typography, Spacing, Motion, Radius
// ============================================================
export const typography = {
  fontBody: "'Inter', system-ui, sans-serif",
  fontDisplay: "'Plus Jakarta Sans', system-ui, sans-serif",
  xs: '0.75rem',   // 12px
  sm: '0.875rem',  // 14px
  base: '1rem',    // 16px
  lg: '1.125rem',  // 18px
  xl: '1.25rem',   // 20px
  '2xl': '1.5rem', // 24px
  '3xl': '1.875rem', // 30px
};

export const spacing = {
  1: '4px', 2: '8px', 3: '12px', 4: '16px',
  5: '20px', 6: '24px', 8: '32px', 10: '40px', 12: '48px',
};

export const radius = {
  sm: '6px', md: '10px', lg: '14px', xl: '20px', full: '9999px',
};

export const motion = {
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  easeSpring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  durationFast: '150ms',
  durationBase: '250ms',
  durationSlow: '400ms',
};

// ============================================================
// PLAN FEATURE GATING
// ============================================================
export const planFeatures = {
  free: {
    catalog: true,
    orders: true,
    analytics: 'limited' as const,
    promoCodes: false,
    discounts: false,
    customerChurner: false,
    discountBlast: false,
  },
  pro: {
    catalog: true,
    orders: true,
    analytics: true,
    promoCodes: true,
    discounts: true,
    customerChurner: false,
    discountBlast: false,
  },
  max: {
    catalog: true,
    orders: true,
    analytics: true,
    promoCodes: true,
    discounts: true,
    customerChurner: true,
    discountBlast: true,
  },
};

// ============================================================
// CREDITS SYSTEM CONSTANTS
// ============================================================
export const CREDITS_PER_DISCOUNT = 160; // 160 credits = Rs.10 off
export const DISCOUNT_VALUE_PER_MILESTONE = 10; // Rs.10

export function creditsToRupees(credits: number): number {
  return Math.floor(credits / CREDITS_PER_DISCOUNT) * DISCOUNT_VALUE_PER_MILESTONE;
}

export function creditsUntilNextMilestone(credits: number): number {
  return CREDITS_PER_DISCOUNT - (credits % CREDITS_PER_DISCOUNT);
}
