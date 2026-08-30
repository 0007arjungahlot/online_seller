import React from 'react';
import { BrowserRouter, Link } from 'react-router-dom';
import {
  OrchestratorProvider,
  DynamicRouter,
  useNavigationTree,
  OrchestratorState,
  useOrchestratorState,
} from '@platform/orchestrator';
import { ThemeProvider as ClassicThemeProvider, AppShellLayout as ClassicAppShellLayout } from '@platform/theme';
import { ThemeProvider as ShadcnThemeProvider, AppShellLayout as ShadcnAppShellLayout } from '@platform/theme-shadcn';
import '@platform/theme/styles';
import '@platform/theme-shadcn/styles';
import { supabase } from './supabaseClient';
import { platformPluginCatalog } from './config/platformPluginCatalog';
import { ThemeChoiceProvider, useThemeChoice } from './theme/ThemeChoiceContext';
import { ThemeChooserButton } from './theme/ThemeChooserButton';

/**
 * Inner shell — must be inside OrchestratorProvider so useNavigationTree() works.
 */
function DevShell({ children }: { children: React.ReactNode }) {
  const navTree = useNavigationTree();
  const state = useOrchestratorState();
  const { themeChoice } = useThemeChoice();

  const navSections = [
    { label: 'Main',         items: navTree.main },
    { label: 'Sales',        items: navTree.sales },
    { label: 'Integrations', items: navTree.integrations },
    { label: 'Settings',     items: navTree.settings },
  ].filter((s) => s.items.length > 0);

  const shellProps = {
    navSections,
    LinkComponent: Link,
    portalName: "Developer Portal",
    portalBadge: "Super-Admin",
    badgeColor: "var(--primary)",
    headerRight: <ThemeChooserButton />,
    isLoading: state === OrchestratorState.Loading,
  };

  if (themeChoice === 'shadcn') {
    return (
      <ShadcnAppShellLayout {...shellProps}>
        {children}
      </ShadcnAppShellLayout>
    );
  }

  return (
    <ClassicAppShellLayout {...shellProps}>
      {children}
    </ClassicAppShellLayout>
  );
}

function ThemeProviderWrapper({ children }: { children: React.ReactNode }) {
  const { themeChoice } = useThemeChoice();

  if (themeChoice === 'shadcn') {
    return <ShadcnThemeProvider>{children}</ShadcnThemeProvider>;
  }

  return <ClassicThemeProvider>{children}</ClassicThemeProvider>;
}

/**
 * Developer Portal App
 */
export function App() {
  return (
    <BrowserRouter>
      <ThemeChoiceProvider>
        <ThemeProviderWrapper>
          <OrchestratorProvider
            supabase={supabase}
            pluginCatalog={platformPluginCatalog}
            knownTenantSlugs={[]}
            isPlatformAdmin={true}
          >
            <DevShell>
              <DynamicRouter />
            </DevShell>
          </OrchestratorProvider>
        </ThemeProviderWrapper>
      </ThemeChoiceProvider>
    </BrowserRouter>
  );
}
