# Modular Plugin Architecture & Component Guidelines

## 1. High-Level Architecture Overview

```mermaid
graph TD
    subgraph L1["Layer 1: Core Orchestrator (App Shell)"]
        ORCH["Orchestrator Host / Router / Plugin Manager / Event Bus"]
    end

    subgraph L2["Layer 2: Foundation Plugins"]
        AUTH["Auth & Tenant Plugin"]
        THEME["Theme & Layout Plugin<br/>(Design System, Slots, UI Primitives)"]
    end

    subgraph L3["Layer 3: Integration Plugins"]
        RZP["Razorpay Plugin<br/>(UI + Supabase Edge Functions)"]
        WA["WhatsApp Plugin<br/>(Flows, RPCs, Webhooks)"]
    end

    subgraph L4["Layer 4: Domain / App-Specific Modules"]
        ORDERS["Orders / Sales App"]
        PRODUCTS["Catalog / Products App"]
        ANALYTICS["Analytics & Reports App"]
    end

    ORCH --> AUTH
    ORCH --> THEME
    ORCH --> RZP
    ORCH --> WA
    ORCH --> ORDERS
    ORCH --> PRODUCTS
    ORCH --> ANALYTICS

    ORDERS -.->|Consumes Primitives & Slots| THEME
    ANALYTICS -.->|Provides Data + Config| THEME
```

---

## 2. Rendering Flow Architecture: Direct vs Proxy

### Flow Comparison

| Approach | Flow | Speed & Performance | Maintainability | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (Recommended)** | `AppSpecific -> Theme -> Orchestrator -> Display` | ⚡ **Fastest (Single-pass):** Standard React reconciliation, zero proxy overhead, instant event latency (<1ms). | 🟢 **High:** Isolated components, easy to unit test, full TypeScript type-safety. | **BEST APPROACH** |
| **Option B (Anti-Pattern)** | `AppSpecific -> Orchestrator -> Theme -> Orchestrator -> Display` | 🐢 **Slow (Multi-pass):** Hops across orchestrator cause extra re-render cycles and shell-wide re-rendering. | 🔴 **Poor:** "God Object" bottleneck; Orchestrator must mediate every single prop, hover, and click event. | **AVOID** |

### How Option A Works in Code

```tsx
// 1. Core Orchestrator (App Shell) - Sets the layout and active theme
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme="modern-dark">
      <DashboardLayout sidebar={<SidebarNav />} header={<Header />}>
        {children} {/* Renders the active App Route */}
      </DashboardLayout>
    </ThemeProvider>
  );
}

// 2. App-Specific Page - Consumes Theme primitives directly
import { DataChart, StatCard } from '@plugins/theme';

export function SalesAppPage() {
  const { data } = useSalesMetrics();

  // Directly uses Theme components. 
  // Fast, type-safe, and instantly swaps look if ThemeProvider changes!
  return (
    <div>
      <StatCard title="Revenue" value={data.revenue} />
      <DataChart variant="line" data={data.chart} />
    </div>
  );
}
```

---

## 3. TypeScript / React SDK vs JSON: Decision Matrix

| Use Case | Format | Why |
| :--- | :--- | :--- |
| **Theme Primitives & Layouts** (Charts, Tables, Metric Cards, Modals) | **TypeScript / React SDK** | Compiled ahead-of-time (AOT), tree-shakeable, fastest 60fps rendering, supports rich interaction & event handlers. |
| **App-Specific Business Views** (Orders page, Catalog, Analytics dashboard) | **TypeScript / React SDK** | Full type-safety with backend API types, clean state management (`useQuery`, `useMutation`), autocomplete. |
| **Plugin Configurations & Credentials** (Razorpay keys, webhook secrets, currency) | **JSON (Supabase DB)** | Editable per tenant at runtime without redeploying code. |
| **Plugin Manifests & Route Registration** (Sidebar menus, permissions) | **JSON / Metadata** | Orchestrator dynamically registers enabled plugin tabs/routes. |
| **Dynamic Workflows & Graphs** (WhatsApp bot builder, user-customized dashboard grid) | **JSON (Supabase DB)** | Serialized node trees saved in database and loaded into canvas editors. |

---

## 4. Performance & Speed Summary

* **TypeScript / React SDK:**
  * **Speed:** ⚡ **Fastest** (zero JSON parsing, native compiled JS/React VDOM updates).
  * **Bundle:** Tree-shaken at build time (unused components stripped out).
  * **Dev Experience:** Instant compile errors, full autocomplete.

* **JSON (Server-Driven UI):**
  * **Speed:** 🐢 **Slower** (requires `JSON.parse()`, runtime schema validation, and dynamic registry lookups).
  * **Bundle:** Must bundle every possible component in the registry just in case JSON requests it.
  * **Use solely for:** Dynamic DB-stored configs, permissions, and tenant customizations.

---

## 5. Implementation Rules of Thumb

### Rule 1: The Theme Plugin Defines "How It Looks"
Export typed UI contracts & primitives from `@plugins/theme`:
```tsx
// packages/theme
export interface MetricCardProps {
  title: string;
  value: string | number;
  trend?: { value: number; isPositive: boolean };
}
export function MetricCard(props: MetricCardProps) { ... }
```

### Rule 2: App Modules Define "What Data to Show"
Consume theme primitives inside domain apps:
```tsx
// apps/tenant-portal/modules/sales
import { MetricCard } from '@plugins/theme';
import { useSalesMetrics } from './hooks/useSalesMetrics';

export function SalesOverview() {
  const { data } = useSalesMetrics();
  return <MetricCard title="Total Revenue" value={data.revenue} trend={data.trend} />;
}
```

### Rule 3: Integrations (Razorpay, WhatsApp) Are Self-Contained
* **Backend:** Edge Functions & Database migrations isolated in `supabase/<plugin-name>/`.
* **Frontend:** Admin config panel + checkout SDK exported in `packages/plugin-<name>/`.
* **Tenant Config:** Stored in Supabase `plugin_configs` table as JSON.

---

## 6. Golden Summary
> **Code, Views, Layouts, and Interactions** $\rightarrow$ **TypeScript / React SDK Components** *(AOT, fast, type-safe)*  
> **Rendering Flow** $\rightarrow$ **Option A (`App -> Theme -> Orchestrator -> Display`)** *(single-pass, zero middleman bottleneck)*  
> **Tenant Configs, Saved Workflows, and Dynamic Permissions** $\rightarrow$ **JSON / DB Metadata** *(flexible, runtime)*
