import React from 'react';
import type { ScreenSchema } from '@platform/theme';
import { DynamicScreen as ClassicDynamicScreen } from '@platform/theme';
import { DynamicScreen as ShadcnDynamicScreen } from '@platform/theme-shadcn';
import { useThemeChoice } from './ThemeChoiceContext';

export interface PortalDynamicScreenProps {
  schema: ScreenSchema;
  data?: Record<string, unknown[]>;
  onAction?: (action: string, payload: unknown) => void;
  slots?: Record<string, React.ReactNode>;
}

export function PortalDynamicScreen(props: PortalDynamicScreenProps): React.JSX.Element {
  const { themeChoice } = useThemeChoice();

  if (themeChoice === 'shadcn') {
    return <ShadcnDynamicScreen {...props} />;
  }

  return <ClassicDynamicScreen {...props} />;
}
