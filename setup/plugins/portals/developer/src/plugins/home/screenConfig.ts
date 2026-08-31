import type { ScreenSchema } from '@platform/theme';

export const developerHomeScreenSchema: ScreenSchema = {
  metadata: {
    portal_type: 'developer',
    theme: 'theme_dashboard',
  },
  screen: {
    name: 'Home',
    sidebar: {
      category: 'Main',
      priority: 0,
      icon: 'home',
    },
    header: {
      title: 'Platform Overview',
      badge: {
        text: 'Production',
        variant: 'blue_pill',
      },
      actions: [
        { label: 'API Documentation', action: 'view_docs', variant: 'outline' },
        { label: '+ Provision Tenant', action: 'provision_tenant', variant: 'primary' },
      ],
    },
    sections: [
      // Platform KPIs & Charts Grid
      {
        type: 'grid',
        columns: { desktop: 4, tablet: 2, smartphone: 1 },
        gap: 'var(--space-4)',
        items: [
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Active Tenants',
            value: '142',
            trend: { type: 'positive', value: '+12.4%', subText: 'vs last month' },
            sparkline: { type: 'onlyline', color: 'green', data: [80, 95, 110, 118, 130, 142] },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Daily API Calls',
            value: '1.84 M',
            trend: { type: 'positive', value: '+8.2%', subText: 'requests today' },
            sparkline: { type: 'onlyline', color: 'blue', data: [1200000, 1450000, 1580000, 1690000, 1840000] },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'P99 API Latency',
            value: '38 ms',
            trend: { type: 'negative', value: '-4.5%', subText: 'faster response' },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Plugin System Health',
            value: '99.9%',
            trend: { type: 'positive', value: '+0.1%', subText: 'system uptime' },
          },
          {
            type: 'chart',
            colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
            title: 'Platform Revenue vs Infra Expenses',
            subtitle: 'Monthly tracking (USD)',
            chartType: 'area_chart',
            series: [
              {
                name: 'Revenue',
                color: 'var(--chart-1)',
                data: [
                  { x: 'Jan', y: 38000 },
                  { x: 'Feb', y: 42000 },
                  { x: 'Mar', y: 47000 },
                  { x: 'Apr', y: 44000 },
                  { x: 'May', y: 52000 },
                  { x: 'Jun', y: 58000 },
                ],
              },
              {
                name: 'Expenses',
                color: 'var(--chart-2)',
                data: [
                  { x: 'Jan', y: 24000 },
                  { x: 'Feb', y: 26000 },
                  { x: 'Mar', y: 28000 },
                  { x: 'Apr', y: 27000 },
                  { x: 'May', y: 30000 },
                  { x: 'Jun', y: 31000 },
                ],
              },
            ],
          },
          {
            type: 'chart',
            colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
            title: 'API Calls vs Error Volume',
            subtitle: 'Gateway request telemetry',
            chartType: 'bar_chart',
            series: [
              {
                name: 'API Calls (M)',
                color: 'var(--chart-1)',
                data: [
                  { x: 'Jan', y: 1.2 },
                  { x: 'Feb', y: 1.45 },
                  { x: 'Mar', y: 1.62 },
                  { x: 'Apr', y: 1.58 },
                  { x: 'May', y: 1.84 },
                  { x: 'Jun', y: 2.01 },
                ],
              },
              {
                name: 'Errors (K)',
                color: 'var(--destructive)',
                data: [
                  { x: 'Jan', y: 0.032 },
                  { x: 'Feb', y: 0.028 },
                  { x: 'Mar', y: 0.041 },
                  { x: 'Apr', y: 0.036 },
                  { x: 'May', y: 0.029 },
                  { x: 'Jun', y: 0.024 },
                ],
              },
            ],
          },
        ],
      },
      // Section header for Platform Tenants
      {
        type: 'section_header',
        title: 'Tenant Instances & Infrastructure',
        subtitle: 'Manage active merchant tenants, plan tiers, and cluster nodes',
      },
      // Auto-wired Filter Bar
      {
        type: 'filter_bar',
        id: 'tenants_filter',
        associatedTableId: 'tenants_table',
        filters: [
          { type: 'search', key: '__search__', placeholder: 'Search tenant ID, company, plan...' },
          { type: 'select', key: 'plan', label: 'Subscription Plan', options: ['Pro', 'Enterprise', 'Starter'] },
          { type: 'select', key: 'status', label: 'Cluster Status', options: ['healthy', 'degraded', 'suspended'] },
        ],
      },
      // Tenants Data Table
      {
        type: 'data_table',
        id: 'tenants_table',
        title: 'Active Tenants',
        dataKey: 'tenants_table',
        columns: [
          { key: 'tenant_id', label: 'Tenant ID', type: 'text', sortable: true },
          { key: 'company', label: 'Organization', type: 'avatar_text' },
          { key: 'plan', label: 'Plan', type: 'badge', badgeMap: { Enterprise: 'info', Pro: 'warning', Starter: 'neutral' } },
          { key: 'monthly_calls', label: 'Monthly Calls', type: 'text', sortable: true },
          {
            key: 'status',
            label: 'Cluster Health',
            type: 'badge',
            badgeMap: { healthy: 'success', degraded: 'warning', suspended: 'danger' },
          },
          { key: 'created_at', label: 'Provisioned', type: 'date', sortable: true },
          {
            key: 'actions',
            label: '',
            type: 'actions_dropdown',
            rowActions: [
              { label: 'View Telemetry', action: 'view_telemetry' },
              { label: 'Manage Secrets', action: 'manage_secrets' },
              { label: 'Suspend Tenant', action: 'suspend_tenant', variant: 'destructive' },
            ],
          },
        ],
        pagination: {
          enabled: true,
          pageSizeOptions: [5, 10, 25, 'all'],
          defaultPageSize: 5,
        },
      },
    ],
  },
};
