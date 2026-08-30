/**
 * Typed registry of every UI Event Bus event name to its payload shape.
 * Extend this map when a new plugin needs to emit/listen to a new event —
 * never emit an ad-hoc string not present here, since `EventBus.on/emit`
 * are generic over `keyof UIEventMap` and will fail to compile otherwise.
 */
export interface UIEventMap {
  /** Fired by TenantSwitcher after a tenant switch completes successfully. */
  'tenant.switched': { fromTenantId: string | null; toTenantId: string };
  /** Fired by the Razorpay plugin when its payment modal opens. */
  'payment.modal.opened': { orderId: string; amount: number; currency: string };
  /** Fired by the Razorpay plugin when a payment capture succeeds. */
  'payment.captured': { orderId: string; paymentId: string; amount: number };
  /** Fired by DynamicRouter/Sidebar when a nav item is clicked. */
  'navigation.item.clicked': { pluginId: string; path: string };
  /** Fired by the Theme plugin when the active theme changes. */
  'theme.changed': { themeId: string };
  /** Fired when a new order is created (client-side notice; durable side
   * effects go through BackendTriggerBridge, not this event). */
  'order.created': { orderId: string; tenantId: string };
  /** Fired when a plugin's route or slot contribution throws and is caught
   * by a PluginErrorBoundary, so other UI (e.g. a notifications widget)
   * can react without importing the failing plugin. */
  'plugin.error': { pluginId: string; message: string };
}

/** Generic response shape returned by BackendTriggerBridge.trigger(). */
export interface BackendTriggerPayload<T = unknown> {
  data: T | null;
  error: Error | null;
}
