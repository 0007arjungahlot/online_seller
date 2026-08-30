# @yourorg/theme — scaffold

This is the empty shell for `theme-plugin-format-spec.md`. It builds and
typechecks as-is with placeholder tokens/markup — clone it fresh for every
new theme you download instead of editing the spec doc each time.

## Every time you convert a downloaded theme

1. **Drop in the source** — put the downloaded theme/kit somewhere outside
   `src/` (e.g. `reference/`) so you can diff against it as you go, then
   delete `reference/` before publishing.
2. **Palette → `src/styles/tokens.css`** — replace the placeholder hex
   values only. Keep every `--theme-*` variable name. Duplicate the
   `[data-theme="dark"]` block per variant the source ships (brand,
   high-contrast, etc.), always defining the full set.
3. **New colors with no slot** — add a new `--theme-*` variable in
   `tokens.css` rather than hardcoding it in a component.
4. **Components** — for each file in `src/primitives/`, `src/layouts/`,
   `src/data-display/`, swap the JSX structure and Tailwind classes for
   the source theme's look, but keep every exported name and prop type
   exactly as they are now. New components from the source theme go in
   whichever of those three folders matches their role.
5. **Extra variants** — if the source theme's Button has more looks
   (e.g. "outline"), add them as extra members of the `variant` union in
   `Button.tsx` — never remove `primary`/`secondary`/`ghost`/`danger`.
6. **New export** — add it to `src/index.ts` explicitly (never
   `export *`).

## Verify before publishing

```bash
npm run verify
```

Runs, in order: `tsc --noEmit`, the literal-color grep audit, then the
`tsup` + Tailwind build. All three must be clean per the spec's
Definition of Done. Two manual steps the script can't do for you:

- `grep -c '\.theme-btn\|StatCard\|DataTable' dist/theme.css` (or open the
  file) — confirm the compiled classes actually made it in, not just that
  the build didn't error.
- `npm link` (or `npm pack` + install) this into one real Next.js app,
  render one page through every `data-theme` variant, before calling it
  done.

## Using it in a Next.js app

```tsx
// app/layout.tsx
import '@yourorg/theme/styles.css';
import { ThemeProvider } from '@yourorg/theme';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider initialTheme="light">{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

```tsx
// app/dashboard/page.tsx
import { DashboardLayout, PageContainer, StatCard, DataChart } from '@yourorg/theme';

export default function DashboardPage() {
  return (
    <DashboardLayout sidebar={<Sidebar />} header={<Header />}>
      <PageContainer title="Overview">
        <StatCard title="Revenue" value="$42,000" trend={{ value: 12, isPositive: true }} />
        <DataChart
          variant="line"
          data={[{ month: 'Jan', revenue: 4000 }, { month: 'Feb', revenue: 4800 }]}
          xAxisKey="month"
          series={[{ key: 'revenue' }]}
        />
      </PageContainer>
    </DashboardLayout>
  );
}
```

Every consuming app should import components only from `@yourorg/theme` —
never reach into `@yourorg/theme/dist/...` or duplicate one of these
components locally. That's what keeps every project in sync when you swap
the theme package version.
