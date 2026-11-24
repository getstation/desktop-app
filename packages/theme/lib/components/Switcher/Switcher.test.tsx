import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithTheme, screen } from '../../../test/utils';
import { Switcher, TEXT } from './index';

// the real <input> is hidden with CSS, users interact with its <label>
const checkbox = () => screen.getByRole('checkbox', { hidden: true });
const clickLabel = () => userEvent.click(screen.getByText('on'));

describe('Switcher', () => {
  it('reflects the checked prop', () => {
    const { rerender } = renderWithTheme(<Switcher checked={false} />);
    expect(checkbox()).not.toBeChecked();

    rerender(<Switcher checked />);
    expect(checkbox()).toBeChecked();
  });

  it('calls onChange when toggled', () => {
    const onChange = jest.fn();
    renderWithTheme(<Switcher checked={false} onChange={onChange} />);

    clickLabel();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does not call onChange when disabled', () => {
    const onChange = jest.fn();
    renderWithTheme(<Switcher checked={false} disabled onChange={onChange} />);

    clickLabel();

    expect(checkbox()).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses on/off labels by default and yes/no on demand', () => {
    const { rerender } = renderWithTheme(<Switcher />);
    expect(screen.getByText('on')).toBeInTheDocument();
    expect(screen.getByText('off')).toBeInTheDocument();

    rerender(<Switcher text={TEXT.YES_NO} />);
    expect(screen.getByText('yes')).toBeInTheDocument();
    expect(screen.getByText('no')).toBeInTheDocument();
  });
});
