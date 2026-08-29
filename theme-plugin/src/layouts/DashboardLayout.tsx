import type { ReactNode } from 'react';

export interface DashboardLayoutProps {
  sidebar: ReactNode;
  header: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({ sidebar, header, children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-[var(--theme-bg-app)] font-[var(--theme-font-sans)] text-[var(--theme-text-primary)]">
      <div className="flex min-h-screen">
        <aside className="w-64 shrink-0 border-r border-[var(--theme-border)] bg-[var(--theme-bg-card)]">
          {sidebar}
        </aside>
        <div className="flex flex-1 flex-col">
          <header className="border-b border-[var(--theme-border)] bg-[var(--theme-bg-card)]">
            {header}
          </header>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
