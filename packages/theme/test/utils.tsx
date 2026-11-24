import { render, RenderOptions, RenderResult } from '@testing-library/react';
import * as React from 'react';

import { BrowserXThemeProvider } from '../lib/BrowserXThemeProvider';

/**
 * Renders `ui` inside the theme provider, as the host apps do.
 */
export const renderWithTheme = (
  ui: React.ReactElement,
  options: Omit<RenderOptions, 'queries' | 'wrapper'> = {},
): RenderResult => {
  // explicit `children` so this keeps compiling with @types/react 18
  const Wrapper = ({ children }: { children?: React.ReactNode }) => (
    <BrowserXThemeProvider>{children}</BrowserXThemeProvider>
  );

  return render(ui, { wrapper: Wrapper, ...options });
};

export * from '@testing-library/react';
