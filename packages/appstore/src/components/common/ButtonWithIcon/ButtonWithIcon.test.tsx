import { IconSymbol } from '@getstation/theme';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithProviders, screen } from '../../../../test/utils';
import { ButtonWithIcon } from './ButtonWithIcon';

describe('ButtonWithIcon', () => {
  it('renders its label as a button', () => {
    renderWithProviders(<ButtonWithIcon label="Add app" icon={IconSymbol.PLUS} />);

    expect(screen.getByRole('button', { name: /add app/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    renderWithProviders(<ButtonWithIcon label="Add app" icon={IconSymbol.PLUS} onClick={onClick} />);

    userEvent.click(screen.getByRole('button', { name: /add app/i }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
