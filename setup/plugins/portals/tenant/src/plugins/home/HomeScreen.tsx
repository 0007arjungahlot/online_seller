import React from 'react';
import { PortalDynamicScreen } from '../../theme/PortalDynamicScreen';
import { tenantHomeScreenSchema } from './screenConfig';

// Mock order data for demonstration (will connect to Supabase/API)
const mockOrders = [
  { id: 'ORD-7821', customer: 'Aarav Sharma', channel: 'Online Store', amount: '₹1,450', status: 'paid', date: '2026-06-28' },
  { id: 'ORD-7822', customer: 'Priya Patel', channel: 'WhatsApp', amount: '₹3,200', status: 'paid', date: '2026-06-28' },
  { id: 'ORD-7823', customer: 'Rohan Gupta', channel: 'Online Store', amount: '₹890', status: 'pending', date: '2026-06-27' },
  { id: 'ORD-7824', customer: 'Ananya Roy', channel: 'In-Store', amount: '₹4,750', status: 'paid', date: '2026-06-27' },
  { id: 'ORD-7825', customer: 'Vikram Singh', channel: 'Online Store', amount: '₹2,100', status: 'cancelled', date: '2026-06-26' },
  { id: 'ORD-7826', customer: 'Sneha Reddy', channel: 'WhatsApp', amount: '₹950', status: 'paid', date: '2026-06-26' },
  { id: 'ORD-7827', customer: 'Kabir Mehta', channel: 'Online Store', amount: '₹6,400', status: 'paid', date: '2026-06-25' },
];

/**
 * Tenant Portal — Home Screen
 *
 * Rendered via Server-Driven UI (SDUI) schema engine.
 * Automatically delegates to the active theme engine selected by the user.
 */
export function HomeScreen(): React.JSX.Element {
  return (
    <PortalDynamicScreen
      schema={tenantHomeScreenSchema}
      data={{
        recent_orders_table: mockOrders,
      }}
      onAction={(action, payload) => {
        console.log(`[Tenant Portal Action] ${action}:`, payload);
        if (action === 'create_order') {
          alert('Create Order action triggered!');
        } else if (action === 'view_order') {
          alert(`Viewing order details: ${(payload as any)?.id}`);
        } else if (action === 'refund_order') {
          alert(`Refund initiated for order: ${(payload as any)?.id}`);
        }
      }}
    />
  );
}
