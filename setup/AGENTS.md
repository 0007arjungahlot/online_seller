# AGENTS.md — Setup & Plugin Development Guidelines

> **CRITICAL DIRECTIVE FOR ALL AI AGENTS:**
> When building, modifying, or styling screens, portals, or plugins in this project, you MUST strictly follow the rules in this document.

---

## 1. UI & Screen Development (Server-Driven UI Pattern)

### Mandatory Rule:
**Portals NEVER create custom layouts, ad-hoc CSS grids, or bespoke form rendering components.**
Portals only declare **what** goes on each screen using a typed TypeScript `ScreenSchema`. The Theme plugin (`@platform/theme`) 100% owns and renders layout, responsiveness, animations, state filtering, and dark/light styling.

### Required Reference:
Before creating or editing any screen, **read the complete specification in:**
👉 **`setup/plugins/themes/theme_dashboard/THEME_SCHEMA_GUIDE.md`**

---

## 2. Standard Screen Implementation Pattern

Every portal screen must follow this pattern:

```tsx
// 1. Declare screenConfig.ts
import type { ScreenSchema } from '@platform/theme';

export const screenConfig: ScreenSchema = {
  metadata: {
    portal_type: 'dashboard',
    theme: 'theme_dashboard',
  },
  screen: {
    name: 'Screen Name',
    sidebar: { category: 'Main', priority: 1, icon: '📊' },
    header: {
      title: 'Screen Title',
      badge: { text: 'Active', variant: 'green_pill' },
      actions: [
        { label: 'Action Label', action: 'action_name', variant: 'primary' },
      ],
    },
    sections: [
      // Block definitions (grid, dynamic_form, data_table, filter_bar, status_board, custom_slot)
    ],
  },
};

// 2. Render Screen in Component
import React from 'react';
import { DynamicScreen } from '@platform/theme';
import { screenConfig } from './screenConfig';

export function MyScreen() {
  const { data: rows } = useMyData();

  return (
    <DynamicScreen
      schema={screenConfig}
      data={{ table_data_key: rows }}
      onAction={(action, payload) => {
        // Handle emitted action events
      }}
      slots={{
        // Optional bespoke custom components if declared in schema
      }}
    />
  );
}
```

---

## 3. Core Engine Rules

1. **Imports:** Always import theme components and types from `'@platform/theme'`. Never import from deep relative paths inside the theme.
2. **Chart Data:** Series data must always be an array of `{ x: string, y: number }` points (`ChartDataPoint[]`). Never use parallel label/value arrays.
3. **Responsive Layouts:** Always use `colSpan: ColSpan` objects (`{ desktop: 1, tablet: 2, smartphone: 4 }`). Never use legacy percentage arrays.
4. **Reactive Forms:** Use `showWhen`, `requiredWhen`, and `disabledWhen` on form fields for cross-field dynamic logic.
5. **Escape Hatch:** If a screen requires custom 3D canvases, interactive builders, or custom editors, use `{ type: 'custom_slot', slotId: '...' }` and pass the JSX to the `slots` prop of `<DynamicScreen>`.
