# theme_dashboard — Theme Plugin

A self-contained React theme plugin that implements the **Theme Dashboard** (Unified Apex & Shadcn engine) design system with a full **SDUI (Server-Driven UI) engine**. Portals declare _what_ goes on each screen via a typed `ScreenSchema`; the theme handles all layout, rendering, animation, dark/light mode, and interactive behaviour.

---

## Architecture in one sentence

> **Portals declare. Theme renders.**

```
Portal HomeScreen.tsx
    │
    ├── Declares ScreenSchema (typed JSON)
    ├── Passes live data as { [dataKey]: rows[] }
    ├── Passes onAction handler
    └── Optionally passes custom slot components
            │
            ▼
    <DynamicScreen schema={…} data={…} onAction={…} slots={…} />
            │
            └── Theme engine owns EVERYTHING else:
                layout, responsiveness, sorting, filtering,
                pagination, validation, drag-and-drop, animations
```

---

## What's inside

| Layer | Files | Purpose |
|---|---|---|
| **Schema** | `src/schema/` | `ScreenSchema`, all block/preset types, `FormField`, `FieldCondition` |
| **Engine** | `src/engine/` | `DynamicScreen`, `BlockRenderer`, `GridRenderer`, `ValidationEngine` |
| **Presets** | `src/presets/` | `DynamicFormPreset`, `MultiStepFormPreset`, `DataTablePreset`, `StatusBoardPreset`, `FilterBarPreset` |
| **Primitives** | `src/primitives/` | `Button`, `Badge`, `Card`, `Input`, `Select`, `Modal`, `DatePicker`, `DropdownMenu`, … |
| **Charts** | `src/charts/` | `AreaChart`, `BarChart`, `LineChart`, `DonutChart`, `PieChart`, `SparkLine` |
| **Metrics** | `src/metrics/` | `MetricCard`, `StatCard`, `ProgressCard` |
| **Layouts** | `src/layouts/` | `AppShellLayout`, `AppSidebar`, `AppHeader` |
| **Context** | `src/context/` | `ThemeProvider`, `useTheme` |
| **Tokens** | `src/styles/tokens.css` | All design tokens as OKLCH CSS variables |

---

## Quick start

```tsx
// 1. Import styles (once, at your portal root)
import '@platform/theme/styles';

// 2. Wrap with ThemeProvider + AppShellLayout
import { ThemeProvider, AppShellLayout, DynamicScreen } from '@platform/theme';
import type { ScreenSchema } from '@platform/theme';

export function HomeScreen() {
  const { data: orders } = useOrders();

  return (
    <DynamicScreen
      schema={homeSchema}
      data={{ orders_table: orders }}
      onAction={(action, payload) => {
        if (action === 'create_order') createOrder(payload);
      }}
    />
  );
}
```

> **See `THEME_SCHEMA_GUIDE.md`** for the full block reference, all field types, validation config, and the 3 enhancements (custom slots, conditional fields, 5-window pagination).

---

## Key enhancements

| # | Feature | How |
|---|---|---|
| **Enhancement 1** | Custom slot escape hatch | `{ type: 'custom_slot', slotId: 'my_widget' }` + `<DynamicScreen slots={{ my_widget: <MyComp /> }} />` |
| **Enhancement 2** | Cross-field conditional fields | `showWhen`, `requiredWhen`, `disabledWhen` on `FormField` |
| **Enhancement 3** | Smart 5-window pagination | Auto-hides ≤10 rows · `pageSize='all'` · `«‹ 3 4 5* 6 7 ›»` |

---

## Dark / Light mode

Uses `data-theme="dark"` on `<html>` (not a CSS class). `ThemeProvider` handles this automatically.

```js
document.documentElement.setAttribute('data-theme', 'dark');  // dark
document.documentElement.removeAttribute('data-theme');        // light
```

---

## Peer dependencies

| Package | Version | Why |
|---|---|---|
| `react` | ≥ 18 | Core |
| `react-dom` | ≥ 18 | DOM rendering |
| `recharts` | ≥ 3 | All chart components |
| `clsx` + `tailwind-merge` | any | `cn()` utility |

---

## Verify & build

```bash
npm install
npx tsc --noEmit     # must exit 0
npm run build        # dist/ must have .js + .d.ts for every export
```

---

## Conversion checklist (run before publishing)

- [ ] **No literal colors** — no `#`, `rgb(`, or bare `hsl(` hardcoded in `.tsx`. Run: `grep -rn "hsl([0-9]" src/`
- [ ] **All colors via CSS vars** — every color uses `var(--color-*)` or `var(--primary)` etc.
- [ ] **`[data-theme="dark"]` parity** — every `:root` token has a matching dark override in `tokens.css`
- [ ] **TypeScript strict passes** — `npx tsc --noEmit` exits 0
- [ ] **Build is clean** — `npm run build` exits 0, `dist/` populated
- [ ] **No framework imports** — `grep -rn "next/" src/` returns nothing (theme is framework-agnostic)
- [ ] **No hardcoded data** — theme components are pure renderers; data always comes from props
