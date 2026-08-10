// Re-export all shared types for convenient use within this app
// When Supabase is integrated, database types will be added here alongside these
export type {
  Product,
  ProductCategory,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Customer,
  CreditTransaction,
  PromoCode,
  Discount,
  StockStatus,
  FeedbackEntry,
} from "@open-seller/shared";
