import type {
  Product,
  ProductCategory,
  Order,
  Customer,
  CreditTransaction,
  PromoCode,
  Discount,
  Tenant,
  WhatsAppTemplate,
  DailyRevenueStat,
  ProductPerformance,
  FeedbackEntry,
} from '../types';

// ============================================================
// CATEGORIES
// ============================================================
export const mockCategories: ProductCategory[] = [
  { id: 'cat-1', name: 'Electronics', slug: 'electronics', productCount: 12 },
  { id: 'cat-2', name: 'Clothing', slug: 'clothing', productCount: 24 },
  { id: 'cat-3', name: 'Home & Kitchen', slug: 'home-kitchen', productCount: 18 },
  { id: 'cat-4', name: 'Books', slug: 'books', productCount: 8 },
  { id: 'cat-5', name: 'Beauty', slug: 'beauty', productCount: 15 },
  { id: 'cat-6', name: 'Sports', slug: 'sports', productCount: 10 },
];

// ============================================================
// PRODUCTS
// ============================================================
export const mockProducts: Product[] = [
  {
    id: 'prod-1', tenantId: 'tenant-1', name: 'Wireless Noise-Canceling Earbuds',
    description: 'Immersive sound quality with 30hr battery life, spatial audio, and active noise cancellation.',
    price: 3999, discountedPrice: 2499,
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-1', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: true,
    limitedTimeStart: '2026-08-01', limitedTimeEnd: '2026-08-15', createdAt: '2026-07-01',
  },
  {
    id: 'prod-2', tenantId: 'tenant-1', name: 'Handcrafted Cotton Designer Kurta',
    description: 'Pure breathable cotton designer kurta with intricate embroidery work.',
    price: 2499, discountedPrice: 1799,
    images: [
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-2', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-07-10',
  },
  {
    id: 'prod-3', tenantId: 'tenant-1', name: 'Chef Series Stainless Cookware',
    description: '5-piece heavy gauge tri-ply stainless steel cookware with tempered glass lids.',
    price: 4499, discountedPrice: 3299,
    images: [
      'https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-3', stockStatus: 'limited',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-07-15',
  },
  {
    id: 'prod-4', tenantId: 'tenant-1', name: 'Ultra-Fly Running Sneakers',
    description: 'High-rebound foam cushioning with breathable mesh upper for performance running.',
    price: 5999, discountedPrice: 4299,
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-6', stockStatus: 'sold_out',
    isSoldOut: true, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-06-20',
  },
  {
    id: 'prod-5', tenantId: 'tenant-1', name: 'Glow Boost Vitamin C Serum',
    description: 'Advanced antioxidant formula with 20% Vitamin C, Ferulic Acid & Hyaluronic Acid.',
    price: 1199, discountedPrice: 799,
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-5', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-07-22',
  },
  {
    id: 'prod-6', tenantId: 'tenant-1', name: 'Fitness Smartwatch Pro Ultra',
    description: 'AMOLED retina display, continuous heart rate monitoring, GPS & 14-day battery.',
    price: 9999, discountedPrice: 6999,
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-1', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: true,
    limitedTimeStart: '2026-08-05', limitedTimeEnd: '2026-08-20', createdAt: '2026-07-28',
  },
  {
    id: 'prod-7', tenantId: 'tenant-1', name: 'Minimalist Matte Ceramic Mug Set',
    description: 'Set of 4 artisan handcrafted ceramic coffee mugs with matte glaze finish.',
    price: 1299, discountedPrice: 899,
    images: [
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-3', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-08-01',
  },
  {
    id: 'prod-8', tenantId: 'tenant-1', name: 'Leather Minimalist Slim Wallet',
    description: 'Top-grain genuine leather RFID-blocking slim cardholder wallet.',
    price: 1899, discountedPrice: 1299,
    images: [
      'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop&q=80'
    ],
    categoryId: 'cat-2', stockStatus: 'in_stock',
    isSoldOut: false, isOutOfStock: false, isLimitedTime: false, createdAt: '2026-08-03',
  },
];

// ============================================================
// CUSTOMERS
// ============================================================
export const mockCustomers: Customer[] = [
  {
    id: 'cust-1', tenantId: 'tenant-1', name: 'Priya Sharma',
    phone: '9876543210', totalOrders: 8, totalSpend: 24500,
    creditsBalance: 320, lastOrderDate: '2026-08-05', createdAt: '2026-01-15',
  },
  {
    id: 'cust-2', tenantId: 'tenant-1', name: 'Rahul Verma',
    phone: '9812345678', totalOrders: 3, totalSpend: 7800,
    creditsBalance: 80, lastOrderDate: '2026-06-10', createdAt: '2026-03-20',
  },
  {
    id: 'cust-3', tenantId: 'tenant-1', name: 'Anita Patel',
    phone: '9999888777', totalOrders: 15, totalSpend: 52000,
    creditsBalance: 640, lastOrderDate: '2026-08-08', createdAt: '2025-11-02',
  },
];

// ============================================================
// ORDERS
// ============================================================
export const mockOrders: Order[] = [
  {
    id: 'ORD-001', tenantId: 'tenant-1', customerId: 'cust-1',
    customerName: 'Priya Sharma', customerPhone: '9876543210',
    address: { line1: '42 MG Road', city: 'Bangalore', state: 'Karnataka', pin: '560001' },
    items: [
      { productId: 'prod-1', productName: 'Wireless Bluetooth Earbuds', productImage: '/mock/earbuds-1.webp', quantity: 1, unitPrice: 1999 },
    ],
    subtotal: 1999, promoDiscount: 200, creditsDiscount: 10, total: 1789,
    promoCodeUsed: 'SAVE200', creditsRedeemed: 160, paymentMethod: 'upi',
    status: 'delivered',
    statusHistory: [
      { status: 'placed', timestamp: '2026-08-01T10:00:00Z' },
      { status: 'confirmed', timestamp: '2026-08-01T11:30:00Z' },
      { status: 'shipped', timestamp: '2026-08-03T09:00:00Z' },
      { status: 'delivered', timestamp: '2026-08-05T14:00:00Z' },
    ],
    createdAt: '2026-08-01T10:00:00Z',
  },
  {
    id: 'ORD-002', tenantId: 'tenant-1', customerId: 'cust-3',
    customerName: 'Anita Patel', customerPhone: '9999888777',
    address: { line1: '7 Park Street', city: 'Mumbai', state: 'Maharashtra', pin: '400001' },
    items: [
      { productId: 'prod-6', productName: 'Smart Watch Series X', productImage: '/mock/watch-1.webp', quantity: 1, unitPrice: 6999 },
      { productId: 'prod-5', productName: 'Vitamin C Serum', productImage: '/mock/serum-1.webp', quantity: 2, unitPrice: 649 },
    ],
    subtotal: 8297, promoDiscount: 0, creditsDiscount: 0, total: 8297,
    creditsRedeemed: 0, paymentMethod: 'cod',
    status: 'shipped',
    statusHistory: [
      { status: 'placed', timestamp: '2026-08-07T08:00:00Z' },
      { status: 'confirmed', timestamp: '2026-08-07T09:00:00Z' },
      { status: 'shipped', timestamp: '2026-08-08T10:00:00Z' },
    ],
    createdAt: '2026-08-07T08:00:00Z',
  },
  {
    id: 'ORD-003', tenantId: 'tenant-1', customerId: 'cust-2',
    customerName: 'Rahul Verma', customerPhone: '9812345678',
    address: { line1: '15 Civil Lines', city: 'Delhi', state: 'Delhi', pin: '110001' },
    items: [
      { productId: 'prod-3', productName: 'Stainless Steel Cookware Set', productImage: '/mock/cookware-1.webp', quantity: 1, unitPrice: 2799 },
    ],
    subtotal: 2799, promoDiscount: 0, creditsDiscount: 0, total: 2799,
    creditsRedeemed: 0, paymentMethod: 'upi',
    status: 'placed',
    statusHistory: [{ status: 'placed', timestamp: '2026-08-09T07:00:00Z' }],
    createdAt: '2026-08-09T07:00:00Z',
  },
];

// ============================================================
// CREDIT TRANSACTIONS
// ============================================================
export const mockCreditTransactions: CreditTransaction[] = [
  { id: 'ct-1', customerId: 'cust-1', event: 'earned', amount: 160, referenceOrderId: 'ORD-001', date: '2026-08-01' },
  { id: 'ct-2', customerId: 'cust-1', event: 'redeemed', amount: 160, referenceOrderId: 'ORD-001', date: '2026-08-01' },
  { id: 'ct-3', customerId: 'cust-1', event: 'earned', amount: 320, referenceOrderId: 'ORD-002', date: '2026-08-07' },
];

// ============================================================
// PROMO CODES
// ============================================================
export const mockPromoCodes: PromoCode[] = [
  {
    id: 'promo-1', tenantId: 'tenant-1', code: 'SAVE200',
    discountType: 'fixed', discountValue: 200, minOrderValue: 1000,
    usageLimitTotal: 100, usageLimitPerCustomer: 1, usedCount: 47,
    expiresAt: '2026-08-31', isActive: true, createdAt: '2026-08-01',
  },
  {
    id: 'promo-2', tenantId: 'tenant-1', code: 'FLAT10',
    discountType: 'percentage', discountValue: 10,
    usedCount: 12, isActive: true, createdAt: '2026-07-15',
  },
  {
    id: 'promo-3', tenantId: 'tenant-1', code: 'WELCOME50',
    discountType: 'fixed', discountValue: 50, minOrderValue: 500,
    usageLimitPerCustomer: 1, usedCount: 8,
    expiresAt: '2026-07-31', isActive: false, createdAt: '2026-07-01',
  },
];

// ============================================================
// DISCOUNTS
// ============================================================
export const mockDiscounts: Discount[] = [
  {
    id: 'disc-1', tenantId: 'tenant-1', name: 'Electronics Sale 15% Off',
    type: 'product_percentage', value: 15, appliesTo: 'category',
    categoryIds: ['cat-1'], startDate: '2026-08-01', endDate: '2026-08-15',
    isActive: true, createdAt: '2026-08-01',
  },
  {
    id: 'disc-2', tenantId: 'tenant-1', name: 'Cart Discount Rs.100 Off',
    type: 'cart_fixed', value: 100, appliesTo: 'all',
    isActive: false, createdAt: '2026-07-20',
  },
];

// ============================================================
// TENANTS
// ============================================================
export const mockTenants: Tenant[] = [
  {
    id: 'tenant-1', businessName: 'Sharma Bazaar', ownerName: 'Ravi Sharma',
    email: 'ravi@sharmabazaar.com', phone: '9876543200',
    storeSlug: 'sharma-bazaar', plan: 'max', billingCycle: 'monthly',
    status: 'active', subscriptionStartDate: '2026-01-01',
    nextBillingDate: '2026-09-01', lastPaidDate: '2026-08-01',
    paymentStatus: 'paid',
    socialLinks: { youtube: 'https://youtube.com/@sharmabazaar', instagram: 'https://instagram.com/sharmabazaar' },
    createdAt: '2026-01-01',
  },
  {
    id: 'tenant-2', businessName: 'Style Hub', ownerName: 'Neha Kapoor',
    email: 'neha@stylehub.in', phone: '9812345600',
    storeSlug: 'style-hub', plan: 'pro', billingCycle: 'yearly',
    status: 'active', subscriptionStartDate: '2026-03-01',
    nextBillingDate: '2027-03-01', lastPaidDate: '2026-03-01',
    paymentStatus: 'paid', createdAt: '2026-03-01',
  },
  {
    id: 'tenant-3', businessName: 'Fresh Picks', ownerName: 'Amit Joshi',
    email: 'amit@freshpicks.com', phone: '9999111222',
    storeSlug: 'fresh-picks', plan: 'free', billingCycle: 'monthly',
    status: 'trial', subscriptionStartDate: '2026-08-01',
    paymentStatus: 'pending', createdAt: '2026-08-01',
  },
  {
    id: 'tenant-4', businessName: 'Tech World', ownerName: 'Suresh Mehta',
    email: 'suresh@techworld.co', phone: '9988776655',
    storeSlug: 'tech-world', plan: 'pro', billingCycle: 'monthly',
    status: 'locked', subscriptionStartDate: '2026-02-01',
    lastPaidDate: '2026-06-01', paymentStatus: 'failed', createdAt: '2026-02-01',
  },
];

// ============================================================
// WHATSAPP TEMPLATES
// ============================================================
export const mockWhatsAppTemplates: WhatsAppTemplate[] = [
  {
    id: 'tmpl-1', name: 'order_confirmation', category: 'utility',
    language: 'English', status: 'approved',
    header: { type: 'text', content: 'Order Confirmed!' },
    body: 'Hi {{1}}, your order #{{2}} has been confirmed. Total: ₹{{3}}. We\'ll notify you when it ships.',
    footer: 'Reply HELP for support.',
    createdAt: '2026-07-01',
  },
  {
    id: 'tmpl-2', name: 'birthday_offer', category: 'marketing',
    language: 'English', status: 'approved',
    header: { type: 'text', content: '🎂 Happy Birthday {{1}}!' },
    body: 'Celebrate your special day with {{2}}% off on your next order. Use code: {{3}}. Valid till {{4}}.',
    createdAt: '2026-07-15',
  },
  {
    id: 'tmpl-3', name: 'long_time_no_see', category: 'marketing',
    language: 'English', status: 'pending',
    body: 'Hey {{1}}! We miss you at {{2}}. Come back and shop — here\'s {{3}}% off your next order!',
    createdAt: '2026-08-01',
  },
  {
    id: 'tmpl-4', name: 'credits_reminder', category: 'marketing',
    language: 'English', status: 'rejected',
    body: 'Hi {{1}}, you have {{2}} credits worth ₹{{3}} waiting to be used at {{4}}!',
    rejectionReason: 'Variable count exceeds allowed limit for this category.',
    createdAt: '2026-08-05',
  },
];

// ============================================================
// ANALYTICS DATA
// ============================================================
export const mockDailyRevenue: DailyRevenueStat[] = [
  { date: '2026-08-03', revenue: 4200, orders: 3 },
  { date: '2026-08-04', revenue: 8700, orders: 6 },
  { date: '2026-08-05', revenue: 3100, orders: 2 },
  { date: '2026-08-06', revenue: 12400, orders: 9 },
  { date: '2026-08-07', revenue: 6500, orders: 5 },
  { date: '2026-08-08', revenue: 9800, orders: 7 },
  { date: '2026-08-09', revenue: 5300, orders: 4 },
];

export const mockProductPerformance: ProductPerformance[] = [
  { productId: 'prod-6', productName: 'Smart Watch Series X', unitsSold: 34, revenue: 237966, views: 820 },
  { productId: 'prod-1', productName: 'Wireless Bluetooth Earbuds', unitsSold: 56, revenue: 111944, views: 1250 },
  { productId: 'prod-5', productName: 'Vitamin C Serum', unitsSold: 78, revenue: 50622, views: 940 },
  { productId: 'prod-3', productName: 'Stainless Steel Cookware Set', unitsSold: 22, revenue: 61578, views: 430 },
  { productId: 'prod-2', productName: 'Cotton Kurta Set', unitsSold: 45, revenue: 67455, views: 680 },
];

export const mockFeedback: FeedbackEntry[] = [
  { id: 'fb-1', productId: 'prod-1', productName: 'Wireless Bluetooth Earbuds', rating: 5, comment: 'Excellent sound quality!', date: '2026-08-06' },
  { id: 'fb-2', productId: 'prod-6', productName: 'Smart Watch Series X', rating: 4, comment: 'Great features, battery could be better.', date: '2026-08-07' },
  { id: 'fb-3', productId: 'prod-5', productName: 'Vitamin C Serum', rating: 5, comment: 'My skin is glowing!', date: '2026-08-08' },
  { id: 'fb-4', productId: 'prod-3', productName: 'Stainless Steel Cookware Set', rating: 3, comment: 'Good quality but delivery was slow.', date: '2026-08-05' },
];
