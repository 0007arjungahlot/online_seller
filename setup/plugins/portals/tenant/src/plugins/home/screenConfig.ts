import type { ScreenSchema } from '@platform/theme';

export const tenantHomeScreenSchema: ScreenSchema = {
  metadata: {
    portal_type: 'merchant',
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
      title: 'Store Overview',
      badge: {
        text: 'Live',
        variant: 'green_pill',
      },
      actions: [
        { label: 'Export Report', action: 'export_report', variant: 'outline' },
        { label: '+ Create Order', action: 'create_order', variant: 'primary' },
      ],
    },
    sections: [
      // KPI & Charts Grid
      {
        type: 'grid',
        columns: { desktop: 4, tablet: 2, smartphone: 1 },
        gap: 'var(--space-4)',
        items: [
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Gross Revenue',
            value: '₹48,250',
            trend: { type: 'positive', value: '+14.8%', subText: 'vs last period' },
            sparkline: { type: 'onlyline', color: 'green', data: [28000, 31000, 36000, 33000, 41000, 48250] },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Orders Completed',
            value: '1,248',
            trend: { type: 'positive', value: '+9.1%', subText: 'vs last period' },
            sparkline: { type: 'onlyline', color: 'blue', data: [820, 940, 1050, 980, 1140, 1248] },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Avg Order Value',
            value: '₹38.65',
            trend: { type: 'positive', value: '+2.3%', subText: 'avg per order' },
          },
          {
            type: 'metric',
            colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
            title: 'Conversion Rate',
            value: '3.2%',
            trend: { type: 'negative', value: '-0.4%', subText: 'visitor conversion' },
          },
          {
            type: 'chart',
            colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
            title: 'Revenue vs Expenses',
            subtitle: 'Monthly tracking (INR)',
            chartType: 'area_chart',
            series: [
              {
                name: 'Revenue',
                color: 'var(--chart-1)',
                data: [
                  { x: 'Jan', y: 28000 },
                  { x: 'Feb', y: 31000 },
                  { x: 'Mar', y: 36000 },
                  { x: 'Apr', y: 33000 },
                  { x: 'May', y: 41000 },
                  { x: 'Jun', y: 48250 },
                ],
              },
              {
                name: 'Expenses',
                color: 'var(--chart-2)',
                data: [
                  { x: 'Jan', y: 18000 },
                  { x: 'Feb', y: 19500 },
                  { x: 'Mar', y: 21000 },
                  { x: 'Apr', y: 20000 },
                  { x: 'May', y: 22000 },
                  { x: 'Jun', y: 24000 },
                ],
              },
            ],
          },
          {
            type: 'chart',
            colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
            title: 'Orders vs Returns',
            subtitle: 'Order volume breakdown',
            chartType: 'bar_chart',
            series: [
              {
                name: 'Orders',
                color: 'var(--chart-1)',
                data: [
                  { x: 'Jan', y: 820 },
                  { x: 'Feb', y: 940 },
                  { x: 'Mar', y: 1050 },
                  { x: 'Apr', y: 980 },
                  { x: 'May', y: 1140 },
                  { x: 'Jun', y: 1248 },
                ],
              },
              {
                name: 'Returns',
                color: 'var(--destructive)',
                data: [
                  { x: 'Jan', y: 42 },
                  { x: 'Feb', y: 38 },
                  { x: 'Mar', y: 55 },
                  { x: 'Apr', y: 49 },
                  { x: 'May', y: 40 },
                  { x: 'Jun', y: 35 },
                ],
              },
            ],
          },
        ],
      },
      // Section header for Recent Orders
      {
        type: 'section_header',
        title: 'Recent Transactions & Orders',
        subtitle: 'Filter and inspect store checkout operations',
      },
      // Auto-wired Filter Bar
      {
        type: 'filter_bar',
        id: 'recent_orders_filter',
        associatedTableId: 'recent_orders_table',
        filters: [
          { type: 'search', key: '__search__', placeholder: 'Search order ID, customer, status...' },
          { type: 'select', key: 'status', label: 'Order Status', options: ['paid', 'pending', 'cancelled'] },
          { type: 'date_range', key: 'date', label: 'Date Range', presets: ['7d', '30d', '90d'] },
        ],
      },
      // Recent Orders Table
      {
        type: 'data_table',
        id: 'recent_orders_table',
        title: 'Recent Orders',
        dataKey: 'recent_orders_table',
        columns: [
          { key: 'id', label: 'Order #', type: 'text', sortable: true },
          { key: 'customer', label: 'Customer', type: 'avatar_text' },
          { key: 'channel', label: 'Sales Channel', type: 'text' },
          { key: 'amount', label: 'Amount', type: 'currency', sortable: true },
          {
            key: 'status',
            label: 'Status',
            type: 'badge',
            badgeMap: { paid: 'success', pending: 'warning', cancelled: 'danger' },
          },
          { key: 'date', label: 'Order Date', type: 'date', sortable: true },
          {
            key: 'actions',
            label: '',
            type: 'actions_dropdown',
            rowActions: [
              { label: 'View Details', action: 'view_order' },
              { label: 'Print Invoice', action: 'print_invoice' },
              { label: 'Refund Order', action: 'refund_order', variant: 'destructive' },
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
