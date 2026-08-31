import React from 'react';
import { BrowserRouter, Link } from 'react-router-dom';
import {
  OrchestratorProvider,
  DynamicRouter,
  useNavigationTree,
  OrchestratorState,
  useOrchestratorState,
} from '@platform/orchestrator';
import { ThemeProvider, AppShellLayout } from '@platform/theme';
import '@platform/theme/styles';
import { supabase } from './supabaseClient';
import { platformPluginCatalog } from './config/platformPluginCatalog';
import { ThemeChoiceProvider } from './theme/ThemeChoiceContext';
import { ThemeChooserButton } from './theme/ThemeChooserButton';

/**
 * Inner shell — must be inside OrchestratorProvider so useNavigationTree() works.
 */
function DevShell({ children }: { children: React.ReactNode }) {
  const navTree = useNavigationTree();
  const state = useOrchestratorState();

  const navSections = [
    { label: 'Main',         items: navTree.main },
    { label: 'Sales',        items: navTree.sales },
    { label: 'Integrations', items: navTree.integrations },
    { label: 'Settings',     items: navTree.settings },
  ].filter((s) => s.items.length > 0);

  return (
    <AppShellLayout
      navSections={navSections}
      LinkComponent={Link}
      portalName="Developer Portal"
      portalBadge="Super-Admin"
      badgeColor="var(--primary)"
      headerRight={<ThemeChooserButton />}
      isLoading={state === OrchestratorState.Loading}
    >
      {children}
    </AppShellLayout>
  );
}

function ThemeProviderWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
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
