import { BrowserRouter, Link } from 'react-router-dom';
import {
  OrchestratorProvider,
  DynamicRouter,
  TenantSelector,
  useNavigationTree,
  OrchestratorState,
  useOrchestratorState,
} from '@platform/orchestrator';
import { ThemeProvider as ClassicThemeProvider, AppShellLayout as ClassicAppShellLayout } from '@platform/theme';
import { ThemeProvider as ShadcnThemeProvider, AppShellLayout as ShadcnAppShellLayout } from '@platform/theme-shadcn';
import '@platform/theme/styles';
import '@platform/theme-shadcn/styles';
import { supabase } from './supabaseClient';
import { tenantPluginCatalog } from './config/tenantPluginCatalog';
import { ThemeChoiceProvider, useThemeChoice } from './theme/ThemeChoiceContext';
import { ThemeChooserButton } from './theme/ThemeChooserButton';

/**
 * Inner shell — must be inside OrchestratorProvider so useNavigationTree() works.
 */
function TenantShell({ children }: { children: React.ReactNode }) {
  const navTree = useNavigationTree();
  const state = useOrchestratorState();
  const { themeChoice } = useThemeChoice();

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

  const shellProps = {
    navSections,
    LinkComponent: Link,
    portalName: "Merchant Portal",
    portalBadge: "Pro",
    badgeColor: "var(--success)",
    headerRight,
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
