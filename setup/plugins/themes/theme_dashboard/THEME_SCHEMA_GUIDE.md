# @platform/theme — Complete Unified Architecture, Schema & Component Guide (`theme_dashboard`)

> **MANDATORY AI & DEVELOPER REFERENCE**
> Read this complete guide before building, generating, or modifying any screen, portal, layout, or component in this system.
> - **Rule 1:** Always import from `'@platform/theme'` — never from deep sub-paths.
> - **Rule 2:** Theme components are pure renderers; never hardcode business data inside them.
> - **Rule 3:** Portals declare **what** is on a screen via `ScreenSchema`; the Theme plugin 100% owns layout, responsive behaviors, styling, and interactions.

---

# Table of Contents
1. [Core Architecture & Flow](#1-core-architecture--flow)
2. [Portal Screen Implementation Patterns](#2-portal-screen-implementation-patterns)
3. [Complete ScreenSchema Specification](#3-complete-screenschema-specification)
4. [SDUI Blocks & Presets Detailed Reference](#4-sdui-blocks--presets-detailed-reference)
   - [Title & Section Headers](#41-title--section-header-blocks)
   - [Responsive Grid (Metrics & Charts)](#42-responsive-grid-metric--chart-blocks)
   - [Dynamic Form (Sync/Async Validation & Fieldsets)](#43-dynamic-form-preset)
   - [Multi-Step Form Wizard](#44-multi-step-form-preset)
   - [Data Table with 5-Window Pagination](#45-data-table-preset)
   - [Filter Bar (Auto-Wired)](#46-filter-bar-preset)
   - [Status Board (Kanban with Drag & Drop)](#47-status-board-preset)
   - [Custom Slot Escape Hatch](#48-custom-slot-escape-hatch)
5. [Reactive Cross-Field Conditional Logic (`showWhen`, `requiredWhen`, `disabledWhen`)](#5-reactive-cross-field-conditional-logic)
6. [Form Fields & Validation Engine](#6-form-fields--validation-engine)
7. [App Layouts & Shell (`AppShellLayout`, Sidebar, Header)](#7-app-layouts--shell)
8. [Standalone UI Primitives API](#8-standalone-ui-primitives-api)
9. [Standalone Charts API](#9-standalone-charts-api)
10. [Standalone Metrics & KPI Cards API](#10-standalone-metrics--kpi-cards-api)
11. [Layout Containers (`Section`, `Grid`, `Stack`, `PageHeader`)](#11-layout-containers)
12. [CSS Design Tokens Reference (OKLCH & Themes)](#12-css-design-tokens-reference)
13. [Theme Portability & Extensibility](#13-theme-portability--extensibility)

---

# 1. Core Architecture & Flow

The platform separates **Screen Declaration** (owned by portals) from **Screen Presentation & Behavior** (owned by the Theme plugin).

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           PORTAL SCREEN                                 │
│  - screenConfig.ts  -> Declares ScreenSchema JSON structure            │
│  - ScreenView.tsx   -> Fetches live data, handles action dispatch       │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ props: schema, data, onAction, slots
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      THEME ENGINE (@platform/theme)                     │
│  <DynamicScreen />                                                      │
│    ├── Screen Header (Title, Pill Badge, Action CTAs)                   │
│    ├── BlockRenderer (Dispatches schema block types)                    │
│    │     ├── GridRenderer (CSS Grid with responsive ColSpan)            │
│    │     ├── DynamicFormPreset (Reactive validation & fieldsets)        │
│    │     ├── MultiStepFormPreset (State snapshots across steps)         │
│    │     ├── DataTablePreset (Sorting, search, 5-window pagination)    │
│    │     ├── FilterBarPreset (Auto-wires filter state into DataTable)   │
│    │     ├── StatusBoardPreset (HTML5 Drag-and-Drop kanban)             │
│    │     └── CustomSlotRenderer (Themed wrapper around custom JSX)      │
│    └── Primitives & CSS Tokens (OKLCH color system & ThemeProvider)     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

# 2. Portal Screen Implementation Patterns

### Pattern A: Standard SDUI Dynamic Screen (Recommended for 95% of screens)

```tsx
// 1. Declare Schema: src/plugins/orders/screenConfig.ts
import type { ScreenSchema } from '@platform/theme';

export const ordersScreenSchema: ScreenSchema = {
  metadata: { portal_type: 'dashboard', theme: 'apex_dashboard' },
  screen: {
    name: 'Orders',
    sidebar: { category: 'Sales', priority: 1, icon: '📦' },
    header: {
      title: 'Orders Management',
      badge: { text: 'Live Sync', variant: 'green_pill' },
      actions: [
        { label: 'Export CSV', action: 'export_orders', variant: 'outline' },
        { label: '+ Create Order', action: 'create_order', variant: 'primary' },
      ],
    },
    sections: [
      {
        type: 'filter_bar',
        id: 'orders_filter',
        associatedTableId: 'orders_table',
        filters: [
          { type: 'search', key: '__search__', placeholder: 'Search orders, customers...' },
          { type: 'select', key: 'status', label: 'Filter Status', options: ['pending', 'paid', 'shipped', 'cancelled'] },
          { type: 'date_range', key: 'date', label: 'Date Range', presets: ['7d', '30d', '90d', '1y'] },
        ],
      },
      {
        type: 'data_table',
        id: 'orders_table',
        title: 'All Orders',
        dataKey: 'orders_table',
        columns: [
          { key: 'id', label: 'Order ID', type: 'text', sortable: true },
          { key: 'customer', label: 'Customer', type: 'avatar_text' },
          { key: 'total', label: 'Total', type: 'currency', sortable: true },
          {
            key: 'status',
            label: 'Status',
            type: 'badge',
            badgeMap: { pending: 'warning', paid: 'success', shipped: 'info', cancelled: 'danger' },
          },
          { key: 'created_at', label: 'Created Date', type: 'date', sortable: true },
          {
            key: 'actions',
            label: '',
            type: 'actions_dropdown',
            rowActions: [
              { label: 'View Details', action: 'view_order' },
              { label: 'Print Invoice', action: 'print_invoice' },
              { label: 'Cancel Order', action: 'cancel_order', variant: 'destructive' },
            ],
          },
        ],
        pagination: { enabled: true, pageSizeOptions: [10, 25, 50, 100, 'all'], defaultPageSize: 25 },
      },
    ],
  },
};

// 2. Render Screen Component: src/plugins/orders/OrdersScreen.tsx
import React from 'react';
import { DynamicScreen } from '@platform/theme';
import { ordersScreenSchema } from './screenConfig';
import { useOrders } from './useOrders';
import { useEventBus } from '../../context/EventBus';

export function OrdersScreen() {
  const { emit } = useEventBus();
  const { data: ordersList, refresh } = useOrders();

  return (
    <DynamicScreen
      schema={ordersScreenSchema}
      data={{ orders_table: ordersList }}
      onAction={(action, payload) => {
        switch (action) {
          case 'create_order': emit('OPEN_CREATE_MODAL'); break;
          case 'view_order':   emit('NAVIGATE_ORDER', payload); break;
          case 'cancel_order': emit('ORDER_CANCELLED', payload); break;
          case 'export_orders': emit('EXPORT_DATA', { type: 'orders' }); break;
        }
      }}
    />
  );
}
```

---

# 3. Complete ScreenSchema Specification

```typescript
export interface ScreenSchema {
  metadata: {
    portal_type: 'dashboard' | 'admin' | 'merchant' | 'developer';
    theme: string; // e.g. 'apex_dashboard'
  };
  sidebar?: {
    header?: {
      logo?: { size: 'icon' | 'full'; url?: string };
      text?: { value: string; level: 'heading' | 'subheading' };
    };
    footer?: {
      showThemeToggle?: boolean;
      showLogout?: boolean;
      logoutAction?: string;
    };
  };
  screen: {
    name: string;
    sidebar: {
      category: 'Main' | 'Sales' | 'Integrations' | 'Settings';
      priority: number;
      icon?: string;
    };
    header?: {
      title: string;
      badge?: {
        text: string;
        variant: 'blue_pill' | 'green_pill' | 'warning_pill' | 'red_pill';
      };
      actions?: Array<{
        label: string;
        action: string;
        variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive';
        icon?: string;
      }>;
    };
    sections: Array<
      | TitleSection
      | SectionHeaderBlock
      | GridBlock
      | CustomSlotBlock
      | DynamicFormBlock
      | MultiStepFormBlock
      | DataTableBlock
      | StatusBoardBlock
      | FilterBarBlock
    >;
  };
}
```

---

# 4. SDUI Blocks & Presets Detailed Reference

## 4.1 Title & Section Header Blocks

### Title Section
```typescript
{
  type: 'title',
  heading: 'Platform Analytics',
  subheading: 'Monitor performance metrics across regions in real time.'
}
```

### Section Header Block
```typescript
{
  type: 'section_header',
  title: 'Revenue & Volume',
  subtitle: 'Updated every 5 minutes'
}
```

---

## 4.2 Responsive Grid (Metric & Chart Blocks)

`GridBlock` organizes KPI Metric cards and Recharts-based visualizers using responsive `colSpan`.

```typescript
{
  type: 'grid',
  columns: { desktop: 4, tablet: 2, smartphone: 1 },
  gap: 'var(--space-4)',
  items: [
    // Metric Card 1
    {
      type: 'metric',
      colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
      title: 'Net Revenue',
      value: '$124,500',
      unit: '',
      trend: { type: 'positive', value: '+18.2%', subText: 'vs last cycle' },
      sparkline: { type: 'onlyline', color: 'green', data: [90, 110, 105, 130, 124.5] },
    },
    // Metric Card 2
    {
      type: 'metric',
      colSpan: { desktop: 1, tablet: 2, smartphone: 4 },
      title: 'Refund Rate',
      value: '0.42%',
      trend: { type: 'negative', value: '-0.1%', subText: 'improved' },
    },
    // Area Chart (spans 2 desktop cols)
    {
      type: 'chart',
      colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
      title: 'Revenue vs Target',
      subtitle: 'Monthly tracking (USD)',
      chartType: 'area_chart',
      series: [
        {
          name: 'Revenue',
          color: 'var(--chart-1)',
          data: [{ x: 'Jan', y: 32000 }, { x: 'Feb', y: 45000 }, { x: 'Mar', y: 58000 }],
        },
        {
          name: 'Target',
          color: 'var(--chart-2)',
          data: [{ x: 'Jan', y: 30000 }, { x: 'Feb', y: 40000 }, { x: 'Mar', y: 50000 }],
        },
      ],
    },
    // Donut Chart (spans 2 desktop cols)
    {
      type: 'chart',
      colSpan: { desktop: 2, tablet: 4, smartphone: 4 },
      title: 'Sales by Channel',
      chartType: 'donut_chart',
      series: [
        {
          name: 'Direct',
          color: 'var(--chart-1)',
          data: [
            { x: 'Direct Store', y: 55 },
            { x: 'Marketplace', y: 30 },
            { x: 'Affiliates', y: 15 },
          ],
        },
      ],
    },
  ],
}
```

### Supported `chartType` values:
- `'line_graph'` · `'area_chart'` · `'bar_chart'` · `'donut_chart'` · `'pie_chart'` · `'radial_bar'`

---

## 4.3 Dynamic Form Preset

Handles input dispatching, sync validation, onBlur/onChange validation modes, async checks, field grouping (fieldsets), and responsive column layouts.

```typescript
{
  type: 'dynamic_form',
  id: 'create_merchant_form',
  title: 'Merchant Registration',
  subtitle: 'Enter store details and payment preferences',
  layout: {
    columns: { desktop: 2, tablet: 1 },
    gap: 'var(--space-4)',
  },
  validation: {
    mode: 'onBlur',                       // 'onSubmit' | 'onBlur' | 'onChange'
    asyncValidateAction: 'verify_tax_id', // Emits { field, value, resolve } to portal
  },
  fieldsets: [
    {
      title: 'General Information',
      description: 'Public store credentials',
      fields: [
        { name: 'store_name', label: 'Store Name', type: 'text', required: true, minLength: 3 },
        { name: 'contact_email', label: 'Business Email', type: 'email', required: true },
        { name: 'store_slug', label: 'Custom Domain Slug', type: 'text', placeholder: 'my-store' },
        { name: 'category', label: 'Store Category', type: 'select', options: ['Retail', 'Services', 'Digital', 'Food'] },
      ],
      showDivider: true,
    },
    {
      title: 'Billing & Compliance',
      fields: [
        { name: 'account_type', label: 'Account Type', type: 'radio_group', options: ['Individual', 'Company'] },
        {
          name: 'company_tax_id',
          label: 'Company Tax ID / EIN',
          type: 'text',
          showWhen: { field: 'account_type', operator: 'equals', value: 'Company' },
          requiredWhen: { field: 'account_type', operator: 'equals', value: 'Company' },
        },
      ],
    },
  ],
  actions: {
    alignment: 'right',
    buttons: [
      { label: 'Cancel', action: 'cancel_form', variant: 'ghost' },
      { label: 'Register Merchant', action: 'submit_merchant', variant: 'primary', isSubmit: true },
    ],
  },
}
```

---

## 4.4 Multi-Step Form Preset

Manages multi-step wizards with automatic step navigation, progress tracking, and step-back state persistence.

```typescript
{
  type: 'multi_step_form',
  id: 'setup_wizard',
  title: 'Store Setup Wizard',
  showStepNumbers: true,
  showProgressBar: true,
  onCompleteAction: 'complete_wizard',
  steps: [
    {
      id: 'step_1',
      title: 'Account',
      fields: [
        { name: 'owner_name', label: 'Owner Name', type: 'text', required: true },
        { name: 'owner_email', label: 'Email', type: 'email', required: true },
      ],
      nextLabel: 'Proceed to Store Details',
    },
    {
      id: 'step_2',
      title: 'Store Setup',
      fields: [
        { name: 'currency', label: 'Base Currency', type: 'select', options: ['USD', 'EUR', 'GBP', 'INR'] },
        { name: 'allow_crypto', label: 'Enable Crypto Payments', type: 'switch' },
      ],
      nextLabel: 'Proceed to Review',
      canSaveAndExit: true,
      saveAndExitAction: 'save_draft',
    },
    {
      id: 'step_3',
      title: 'Confirmation',
      fields: [
        { name: 'terms_accepted', label: 'I accept the Platform Merchant Agreement', type: 'checkbox', required: true },
      ],
      nextLabel: 'Finish Setup',
    },
  ],
}
```

---

## 4.5 Data Table Preset

A fully featured table component supporting client/server data, sorting, text search, badge cell maps, currency/date formatters, kebab dropdown menus, and smart pagination.

```typescript
{
  type: 'data_table',
  id: 'users_table',
  title: 'Platform Users',
  dataKey: 'users_table',    // Matched with <DynamicScreen data={{ users_table: [...] }} />
  columns: [
    { key: 'id', label: 'ID', type: 'text', sortable: true },
    { key: 'name', label: 'User Name', type: 'avatar_text' },
    { key: 'email', label: 'Email', type: 'text' },
    { key: 'balance', label: 'Account Balance', type: 'currency', sortable: true },
    {
      key: 'role',
      label: 'Role',
      type: 'badge',
      badgeMap: { admin: 'warning', owner: 'primary', customer: 'neutral' },
    },
    { key: 'last_login', label: 'Last Active', type: 'date', sortable: true },
    {
      key: 'actions',
      label: '',
      type: 'actions_dropdown',
      rowActions: [
        { label: 'View Profile', action: 'view_profile' },
        { label: 'Reset Password', action: 'reset_pwd' },
        { label: 'Suspend Account', action: 'suspend_user', variant: 'destructive' },
      ],
    },
  ],
  toolbar: {
    showSearch: true,
    searchPlaceholder: 'Search users...',
    actions: [{ label: '+ Add User', action: 'add_user', variant: 'primary' }],
  },
  pagination: {
    enabled: true,
    pageSizeOptions: [10, 25, 50, 100, 'all'],
    defaultPageSize: 25,
  },
}
```

### Table Column Types (`TableColumnType`)
- `'text'` · `'number'` · `'currency'` · `'date'` · `'badge'` · `'avatar_text'` · `'actions_dropdown'`

---

## 4.6 Filter Bar Preset

Provides instant search and filter controls. When `associatedTableId` is defined, the filter bar **automatically filters the target `DataTablePreset`** with zero boilerplate in portal components.

```typescript
{
  type: 'filter_bar',
  id: 'inventory_filters',
  associatedTableId: 'inventory_table',
  filters: [
    { type: 'search', key: '__search__', placeholder: 'Search SKU, title, barcode...' },
    { type: 'select', key: 'category', label: 'Category', options: ['Apparel', 'Electronics', 'Home'] },
    { type: 'date_range', key: 'restock_date', label: 'Restocked', presets: ['7d', '30d', '90d'] },
    { type: 'toggle', key: 'low_stock', label: 'Low Stock Only' },
  ],
}
```

---

## 4.7 Status Board Preset (Kanban)

HTML5 Drag-and-Drop Kanban board. Moving cards triggers the specified `onCardMoveAction` event with `{ cardId, newColumnId, oldColumnId }`.

```typescript
{
  type: 'status_board',
  id: 'support_tickets_board',
  title: 'Support Desk',
  draggable: true,
  onCardMoveAction: 'move_ticket',
  dataKey: 'tickets_board',
  columns: [
    {
      id: 'open',
      title: 'Open Tickets',
      accentColor: 'var(--chart-1)',
      headerAction: { label: '+ New', action: 'create_ticket' },
      items: [
        {
          id: 'ticket-101',
          title: 'Unable to process checkout',
          subtitle: 'Checkout API 500 error on Stripe gateway',
          badge: { text: 'Urgent', variant: 'danger' },
          avatarText: 'JS',
          meta: { Priority: 'P0', Customer: 'John Smith' },
          cardActions: [{ label: 'Assign', action: 'assign_ticket', variant: 'ghost' }],
        },
      ],
    },
    { id: 'in_progress', title: 'In Progress', accentColor: 'var(--chart-2)', items: [] },
    { id: 'resolved', title: 'Resolved', accentColor: 'var(--success)', items: [] },
  ],
}
```

---

## 4.8 Custom Slot Escape Hatch

When a bespoke interface cannot be modeled in SDUI (e.g., interactive 3D scene, visual email canvas, live POS pad), use a `custom_slot`.

```typescript
// 1. In Schema:
{
  type: 'custom_slot',
  slotId: 'pos_terminal_canvas',
  title: 'Live POS Cashier Pad',
  wrapInCard: true,
  minHeight: '450px',
}

// 2. In Portal Screen Component:
<DynamicScreen
  schema={screenSchema}
  slots={{
    pos_terminal_canvas: <LivePOSKeyboard onBarcodeScanned={handleScan} />,
  }}
/>
```

---

# 5. Reactive Cross-Field Conditional Logic

`FormField` allows dynamic evaluation of conditions against current form values:

```typescript
export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'in'
  | 'not_in'
  | 'greater_than'
  | 'less_than'
  | 'is_truthy'
  | 'is_falsy';

export interface FieldCondition {
  field: string;
  operator: ConditionOperator;
  value?: unknown;
}
```

### Rules:
1. **`showWhen`**: When false, the field is omitted from render and automatically bypassed during form validation.
2. **`requiredWhen`**: Dynamically enforces `required` only when active.
3. **`disabledWhen`**: Dynamically applies disabled state.
4. **Arrays**: Passing an array of conditions uses **AND** logic (all must evaluate to true).

```typescript
// Example: Conditional Shipping Address Form
fields: [
  { name: 'same_as_billing', label: 'Shipping address matches billing', type: 'switch' },
  {
    name: 'shipping_address',
    label: 'Shipping Address',
    type: 'text',
    showWhen: { field: 'same_as_billing', operator: 'is_falsy' },
    requiredWhen: { field: 'same_as_billing', operator: 'is_falsy' },
  },
  {
    name: 'vat_id',
    label: 'EU VAT Registration',
    type: 'text',
    showWhen: [
      { field: 'is_company', operator: 'equals', value: true },
      { field: 'country', operator: 'in', value: ['DE', 'FR', 'IT', 'ES', 'NL'] },
    ],
  },
]
```

---

# 6. Form Fields & Validation Engine

### `ValidationEngine` Public API
```typescript
import {
  validateFields,
  validateField,
  evaluateCondition,
  evaluateConditions,
  collectFields,
} from '@platform/theme';

// Sync validation
const { isValid, errors } = validateFields(schemaFields, currentFormValues);

// Condition evaluation
const isVisible = evaluateConditions(field.showWhen, currentFormValues);
```

### Async Field Validation Pattern
When `validation.asyncValidateAction: 'check_slug'` is configured on a form, field blur triggers an action event:
```tsx
onAction={(action, payload) => {
  if (action === 'check_slug') {
    const { field, value, resolve } = payload as {
      field: string;
      value: unknown;
      resolve: (errMsg: string) => void;
    };
    api.checkSlugAvailability(value).then((available) => {
      resolve(available ? '' : 'This slug is already taken by another store.');
    });
  }
}}
```

---

# 7. App Layouts & Shell

### `AppShellLayout`
The root application container featuring collapsible responsive sidebar, mobile drawer, user profile popover, and theme switcher.

```tsx
import React from 'react';
import { AppShellLayout, ThemeProvider } from '@platform/theme';

export function App() {
  return (
    <ThemeProvider defaultScheme="system">
      <AppShellLayout
        currentPath={window.location.pathname}
        pageTitle="Merchant Dashboard"
        logo={{ text: 'Apex Commerce', icon: '⚡' }}
        navSections={[
          {
            title: 'Management',
            items: [
              { label: 'Overview', href: '/', icon: '📊' },
              { label: 'Orders', href: '/orders', icon: '📦', badge: '12' },
              { label: 'Inventory', href: '/inventory', icon: '🏷️' },
            ],
          },
          {
            title: 'Settings',
            items: [
              { label: 'Store Config', href: '/settings', icon: '⚙️' },
            ],
          },
        ]}
      >
        <YourScreenRouter />
      </AppShellLayout>
    </ThemeProvider>
  );
}
```

---

# 8. Standalone UI Primitives API

All primitives are accessible directly for custom interfaces:

### `Button`
```tsx
<Button variant="primary" size="md" loading={isLoading} onClick={handleClick}>
  Submit Order
</Button>
```
*Variants:* `'primary'` · `'secondary'` · `'outline'` · `'ghost'` · `'destructive'`
*Sizes:* `'sm'` · `'md'` · `'lg'`

### `Badge`
```tsx
<Badge variant="success">Completed</Badge>
<Badge variant="warning">Action Required</Badge>
<Badge variant="destructive">Failed</Badge>
```

### `Modal`
```tsx
<Modal
  open={isModalOpen}
  onClose={() => setModalOpen(false)}
  title="Delete Confirmation"
  description="Are you sure you want to delete this resource? This action cannot be undone."
  footer={
    <>
      <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
      <Button variant="destructive" onClick={handleDelete}>Delete</Button>
    </>
  }
>
  <p>Resource ID: #10492</p>
</Modal>
```

### `DropdownMenu`
```tsx
<DropdownMenu
  items={[
    { label: 'Edit Record', onClick: () => edit() },
    { label: 'Duplicate', onClick: () => duplicate() },
    { label: 'Delete Record', onClick: () => remove(), variant: 'destructive' },
  ]}
/>
```

### `DatePicker` & `TimePicker`
```tsx
<DatePicker label="Start Date" value={startDate} onChange={setStartDate} min="2026-01-01" />
<TimePicker label="Event Time" value={startTime} onChange={setStartTime} use12Hour={true} />
```

### `Input`, `Select`, `Textarea`, `Switch`, `Checkbox`, `RadioGroup`, `Slider`
```tsx
<Input label="Email" type="email" placeholder="user@company.com" error={errors.email} />
<Select label="Country" options={[{ label: 'United States', value: 'US' }]} searchable />
<Switch label="Email Notifications" checked={enabled} onChange={setEnabled} />
<Slider label="Discount Percentage" min={0} max={100} value={discount} onChange={setDiscount} />
```

---

# 9. Standalone Charts API

All charts use OKLCH CSS colors and Recharts. Zero hardcoded data.

### `AreaChart`
```tsx
<AreaChart
  title="Monthly Revenue Trend"
  data={[
    { month: 'Jan', revenue: 42000, profit: 12000 },
    { month: 'Feb', revenue: 58000, profit: 19000 },
  ]}
  xKey="month"
  lines={[
    { key: 'revenue', label: 'Gross Revenue', color: 'var(--chart-1)' },
    { key: 'profit', label: 'Net Profit', color: 'var(--chart-2)', fillOpacity: 0.1 },
  ]}
  yAxisFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
/>
```

### `BarChart`
```tsx
<BarChart
  title="Sales by Category"
  data={[{ category: 'Electronics', actual: 12000, target: 10000 }]}
  xKey="category"
  bars={[
    { key: 'actual', label: 'Actual', color: 'var(--chart-1)' },
    { key: 'target', label: 'Target', color: 'var(--chart-2)' },
  ]}
/>
```

### `DonutChart` & `PieChart`
```tsx
<DonutChart
  title="Traffic Sources"
  centerLabel="Total Visits"
  centerValue="120k"
  slices={[
    { label: 'Organic Search', value: 45, color: 'var(--chart-1)' },
    { label: 'Direct', value: 30, color: 'var(--chart-2)' },
    { label: 'Social', value: 25, color: 'var(--chart-3)' },
  ]}
  valueFormatter={(v) => `${v}%`}
/>
```

### `RadialBarChart`
```tsx
<RadialBarChart
  title="System Health"
  data={[
    { name: 'CPU', value: 32, fill: 'var(--chart-1)' },
    { name: 'Memory', value: 68, fill: 'var(--chart-2)' },
    { name: 'Disk', value: 45, fill: 'var(--chart-3)' },
  ]}
/>
```

### `SparkLine`
```tsx
<SparkLine data={[12, 18, 14, 25, 22, 30]} color="var(--chart-1)" height={40} />
```

---

# 10. Standalone Metrics & KPI Cards API

### `MetricCard`
```tsx
<MetricCard
  title="Total Gross Volume"
  value="$84,200"
  change={14.8}
  description="vs prior month"
  sparkline={[45000, 52000, 68000, 75000, 84200]}
/>
```

### `StatCard`
```tsx
<StatCard
  label="Active Subscriptions"
  value="1,420"
  subLabel="98.5% retention"
  accentColor="var(--chart-2)"
/>
```

### `ProgressCard`
```tsx
<ProgressCard
  title="Quarterly Targets"
  items={[
    { label: 'MRR Goal', value: 85, displayValue: '$85k / $100k', color: 'var(--chart-1)' },
    { label: 'User Signups', value: 60, displayValue: '600 / 1000', color: 'var(--chart-2)' },
  ]}
/>
```

---

# 11. Layout Containers

### `Section`
```tsx
<Section title="Active Integrations" subtitle="Connected API webhooks" actions={<Button size="sm">Add Webhook</Button>}>
  <IntegrationsTable />
</Section>
```

### `Grid`
```tsx
<Grid cols={3} gap="var(--space-6)">
  <MetricCard ... />
  <MetricCard ... />
  <MetricCard ... />
</Grid>
```

### `Stack`
```tsx
<Stack direction="vertical" gap="var(--space-6)">
  <PageHeader title="Billing" description="Manage payment methods and invoices" />
  <BillingForm />
</Stack>
```

---

# 12. CSS Design Tokens Reference

Tokens are defined using OKLCH color spaces in `src/styles/tokens.css`.

### Surface & Semantic Color Tokens
- `--background`: Page background
- `--foreground`: Primary text color
- `--card`: Panel / card surface
- `--card-foreground`: Text on card surfaces
- `--primary` / `--primary-foreground`: Main action / brand color
- `--secondary` / `--secondary-foreground`: Secondary surface & text
- `--muted` / `--muted-foreground`: Inputs, table headers, hints, placeholders
- `--accent`: Hover & focus interaction highlights
- `--border`: Dividers, outlines, borders
- `--input`: Form input background
- `--ring`: Active focus glow
- `--success`: Positive indicator
- `--warning`: Warning alert indicator
- `--destructive`: Destructive action / error message
- `--chart-1` through `--chart-5`: 5-step harmonious chart colors
- `--sidebar`, `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-accent`: Sidebar tokens

### Spacing Scale
- `--space-1` (0.25rem / 4px) · `--space-2` (0.5rem / 8px) · `--space-3` (0.75rem / 12px)
- `--space-4` (1rem / 16px) · `--space-6` (1.5rem / 24px) · `--space-8` (2rem / 32px) · `--space-12` (3rem / 48px)

### Typography Scale
- `--text-xs` (0.75rem) · `--text-sm` (0.875rem) · `--text-base` (1rem) · `--text-lg` (1.125rem)
- `--text-xl` (1.25rem) · `--text-2xl` (1.5rem) · `--text-3xl` (1.875rem) · `--text-4xl` (2.25rem)

---

# 13. Theme Portability & Extensibility

The system guarantees **100% theme portability**. To introduce a new theme (e.g. `midnight_theme` or `minimal_light`):

1. Duplicate `setup/plugins/themes/apex_dashboard` into `setup/plugins/themes/new_theme`.
2. Edit `src/styles/tokens.css` with your new color palette, radii, and fonts.
3. In the portal's entry point (`App.tsx`), update the import:
   ```tsx
   import { ThemeProvider, AppShellLayout } from '@platform/theme-new-theme';
   import '@platform/theme-new-theme/styles';
   ```
4. **All screen schemas, dynamic screens, charts, and portals function immediately without changing a single line of application code.**
