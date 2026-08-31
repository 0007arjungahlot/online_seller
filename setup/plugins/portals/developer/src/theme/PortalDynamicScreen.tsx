import React from 'react';
import type { ScreenSchema } from '@platform/theme';
import { DynamicScreen } from '@platform/theme';

export interface PortalDynamicScreenProps {
  schema: ScreenSchema;
  data?: Record<string, unknown[]>;
  onAction?: (action: string, payload: unknown) => void;
  slots?: Record<string, React.ReactNode>;
}

export function PortalDynamicScreen(props: PortalDynamicScreenProps): React.JSX.Element {
  return <DynamicScreen {...props} />;
}

