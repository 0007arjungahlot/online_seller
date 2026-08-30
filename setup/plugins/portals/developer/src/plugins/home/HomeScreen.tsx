import React from 'react';
import { PortalDynamicScreen } from '../../theme/PortalDynamicScreen';
import { developerHomeScreenSchema } from './screenConfig';

// Mock tenant data for demonstration (will connect to Supabase/telemetry API)
const mockTenants = [
  { tenant_id: 'tnt_acme_corp', company: 'Acme Global Corp', plan: 'Enterprise', monthly_calls: '840K reqs', status: 'healthy', created_at: '2026-01-15' },
  { tenant_id: 'tnt_urban_style', company: 'Urban Outfitters Co', plan: 'Pro', monthly_calls: '420K reqs', status: 'healthy', created_at: '2026-02-10' },
  { tenant_id: 'tnt_fresh_eats', company: 'Fresh Eats Kitchen', plan: 'Pro', monthly_calls: '310K reqs', status: 'degraded', created_at: '2026-03-01' },
  { tenant_id: 'tnt_hyper_store', company: 'Hyper Mart Online', plan: 'Enterprise', monthly_calls: '1.2M reqs', status: 'healthy', created_at: '2026-03-22' },
  { tenant_id: 'tnt_quick_retail', company: 'Quick Retail Pvt', plan: 'Starter', monthly_calls: '45K reqs', status: 'healthy', created_at: '2026-04-05' },
  { tenant_id: 'tnt_solaris_tech', company: 'Solaris Gadgets', plan: 'Starter', monthly_calls: '12K reqs', status: 'suspended', created_at: '2026-05-18' },
];

/**
 * Developer Portal — Home Screen
 *
 * Rendered via Server-Driven UI (SDUI) schema engine.
 * Automatically delegates to the active theme engine selected by the user.
 */
export function HomeScreen(): React.JSX.Element {
  return (
    <PortalDynamicScreen
      schema={developerHomeScreenSchema}
      data={{
        tenants_table: mockTenants,
      }}
      onAction={(action, payload) => {
        console.log(`[Developer Portal Action] ${action}:`, payload);
        if (action === 'provision_tenant') {
          alert('Provision Tenant wizard triggered!');
        } else if (action === 'view_telemetry') {
          alert(`Viewing telemetry for: ${(payload as any)?.tenant_id}`);
        } else if (action === 'suspend_tenant') {
          alert(`Suspend confirmed for: ${(payload as any)?.tenant_id}`);
        }
      }}
    />
  );
}
