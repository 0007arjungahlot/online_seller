import { BrowserRouter, Link } from 'react-router-dom';
import {
  OrchestratorProvider,
  DynamicRouter,
  TenantSelector,
  useNavigationTree,
  OrchestratorState,
  useOrchestratorState,
} from '@platform/orchestrator';
import { ThemeProvider, AppShellLayout } from '@platform/theme';
import '@platform/theme/styles';
import { supabase } from './supabaseClient';
import { tenantPluginCatalog } from './config/tenantPluginCatalog';
import { ThemeChoiceProvider } from './theme/ThemeChoiceContext';
import { ThemeChooserButton } from './theme/ThemeChooserButton';

/**
 * Inner shell — must be inside OrchestratorProvider so useNavigationTree() works.
 */
function TenantShell({ children }: { children: React.ReactNode }) {
  const navTree = useNavigationTree();
  const state = useOrchestratorState();

  const navSections = [
    { label: 'Main',         items: navTree.main },
    { label: 'Sales',        items: navTree.sales },
    { label: 'Integrations', items: navTree.integrations },
    { label: 'Settings',     items: navTree.settings },
  ].filter((s) => s.items.length > 0);

  const headerRight = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <ThemeChooserButton />
      <TenantSelector />
    </div>
  );

  return (
    <AppShellLayout
      navSections={navSections}
      LinkComponent={Link}
      portalName="Merchant Portal"
      portalBadge="Pro"
      badgeColor="var(--success)"
      headerRight={headerRight}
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
 * Tenant Portal App
 */
export function App() {
  return (
    <BrowserRouter>
      <ThemeChoiceProvider>
        <ThemeProviderWrapper>
          <OrchestratorProvider
            supabase={supabase}
            pluginCatalog={tenantPluginCatalog}
            knownTenantSlugs={[]}
            isPlatformAdmin={false}
          >
            <TenantShell>
              <DynamicRouter />
            </TenantShell>
          </OrchestratorProvider>
        </ThemeProviderWrapper>
      </ThemeChoiceProvider>
    </BrowserRouter>
  );
}
