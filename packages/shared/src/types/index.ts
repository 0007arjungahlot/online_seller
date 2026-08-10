// ============================================================
// PRODUCT & CATALOG TYPES
// ============================================================
export type StockStatus = 'in_stock' | 'limited' | 'sold_out' | 'out_of_stock';

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  productCount: number;
};

export type Product = {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  price: number;
  discountedPrice?: number;
  images: string[]; // always WEBP
  categoryId: string;
  stockStatus: StockStatus;
  isSoldOut: boolean;
  isOutOfStock: boolean;
  isLimitedTime: boolean;
  limitedTimeStart?: string;
  limitedTimeEnd?: string;
  createdAt: string;
};

// ============================================================
// ORDER TYPES
// ============================================================
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'upi' | 'cod';

export type OrderItem = {
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  tenantId: string;
  customerId: string;
  customerName: string;
  customerPhone: string; // Primary lookup key — no login
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pin: string;
  };
  items: OrderItem[];
  subtotal: number;
  promoDiscount: number;
  creditsDiscount: number;
  total: number;
  promoCodeUsed?: string;
  creditsRedeemed: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; timestamp: string }[];
  createdAt: string;
};

// ============================================================
// CUSTOMER & CREDITS TYPES
// ============================================================
export type Customer = {
  id: string;
  tenantId: string;
  name: string;
  phone: string; // WhatsApp ID / lookup key
  totalOrders: number;
  totalSpend: number;
  creditsBalance: number; // 160 credits = Rs.10
  lastOrderDate?: string;
  createdAt: string;
};

export type CreditTransaction = {
  id: string;
  customerId: string;
  event: 'earned' | 'redeemed';
  amount: number;
  referenceOrderId?: string;
  date: string;
};

// ============================================================
// PROMO CODE & DISCOUNT TYPES
// ============================================================
export type DiscountType = 'percentage' | 'fixed';

export type PromoCode = {
  id: string;
  tenantId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue?: number;
  usageLimitTotal?: number;
  usageLimitPerCustomer?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
};

export type DiscountAppliesTo = 'all' | 'category' | 'products';

export type Discount = {
  id: string;
  tenantId: string;
  name: string;
  type: 'product_percentage' | 'cart_percentage' | 'cart_fixed';
  value: number;
  appliesTo: DiscountAppliesTo;
  categoryIds?: string[];
  productIds?: string[];
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
};

// ============================================================
// TENANT & PLAN TYPES
// ============================================================
export type PlanTier = 'free' | 'pro' | 'max';
export type BillingCycle = 'monthly' | 'yearly';
export type TenantStatus = 'active' | 'trial' | 'suspended' | 'locked';

export type Tenant = {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string; // WhatsApp number
  storeSlug: string;
  plan: PlanTier;
  billingCycle: BillingCycle;
  status: TenantStatus;
  subscriptionStartDate: string;
  nextBillingDate?: string;
  lastPaidDate?: string;
  paymentStatus: 'paid' | 'pending' | 'overdue' | 'failed';
  socialLinks?: {
    youtube?: string;
    instagram?: string;
    facebook?: string;
  };
  createdAt: string;
};

// ============================================================
// WHATSAPP TEMPLATE TYPES
// ============================================================
export type TemplateStatus = 'approved' | 'pending' | 'rejected' | 'draft';
export type TemplateCategory = 'marketing' | 'utility' | 'authentication';

export type WhatsAppTemplate = {
  id: string;
  name: string;
  category: TemplateCategory;
  language: string;
  status: TemplateStatus;
  header?: { type: 'text' | 'image' | 'video'; content: string };
  body: string; // uses {{1}}, {{2}} placeholders
  footer?: string;
  buttons?: { type: 'quick_reply' | 'call_to_action'; label: string; value?: string }[];
  rejectionReason?: string;
  createdAt: string;
};

// ============================================================
// ANALYTICS TYPES
// ============================================================
export type DailyRevenueStat = {
  date: string;
  revenue: number;
  orders: number;
};

export type ProductPerformance = {
  productId: string;
  productName: string;
  unitsSold: number;
  revenue: number;
  views: number;
};

export type FeedbackEntry = {
  id: string;
  productId: string;
  productName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
  date: string;
};

// ============================================================
// SUPPORT / HELP TYPES
// ============================================================
export type SupportTicketType = 'bug' | 'feature' | 'account' | 'other';
export type ContactPreference = 'whatsapp' | 'email';

export type SupportTicket = {
  id: string;
  tenantId: string;
  type: SupportTicketType;
  subject: string;
  description: string;
  contactPreference: ContactPreference;
  screenshotUrl?: string;
  createdAt: string;
};
