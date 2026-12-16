import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithTheme, screen } from '../../../test/utils';
import { Button, Size, Style } from './index';

describe('Button', () => {
  it('renders its children as a button', () => {
    renderWithTheme(<Button>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    renderWithTheme(<Button onClick={onClick}>Save</Button>);

    userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when disabled', () => {
    const onClick = jest.fn();
    renderWithTheme(<Button disabled onClick={onClick}>Save</Button>);

    userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([Size.XXSMALL, Size.SMALL, Size.NORMAL, Size.BIG])('renders with size %s', (btnSize) => {
    renderWithTheme(<Button btnSize={btnSize}>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it.each([Style.MAIN, Style.PRIMARY, Style.SECONDARY, Style.DANGER])('renders with style %s', (btnStyle) => {
    renderWithTheme(<Button btnStyle={btnStyle}>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
