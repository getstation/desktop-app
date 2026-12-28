import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { act, renderWithTheme, screen } from '../../../test/utils';
import { Tooltip } from './index';

// ReactHoverObserver reports a hover after `hoverDelayInMs` (500ms)
const HOVER_DELAY = 500;

describe('Tooltip', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // async act: Popper schedules state updates of its own once mounted
  const elapse = () => act(async () => {
    jest.advanceTimersByTime(HOVER_DELAY + 50);
  });

  const hover = async (element: HTMLElement) => {
    userEvent.hover(element);
    await elapse();
  };

  const unhover = async (element: HTMLElement) => {
    userEvent.unhover(element);
    await elapse();
  };

  it('renders its children', async () => {
    renderWithTheme(<Tooltip tooltip="Hint"><button>Target</button></Tooltip>);

    expect(screen.getByRole('button', { name: 'Target' })).toBeInTheDocument();
    expect(screen.queryByText('Hint')).not.toBeInTheDocument();
  });

  it('shows the tooltip once the target has been hovered, and hides it on leave', async () => {
    renderWithTheme(<Tooltip tooltip="Hint"><button>Target</button></Tooltip>);
    const target = screen.getByRole('button', { name: 'Target' });

    await hover(target);
    expect(screen.getByText('Hint')).toBeInTheDocument();

    await unhover(target);
    expect(screen.queryByText('Hint')).not.toBeInTheDocument();
  });

  it('shows nothing when there is no tooltip text', async () => {
    renderWithTheme(<Tooltip><button>Target</button></Tooltip>);

    await hover(screen.getByRole('button', { name: 'Target' }));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(document.querySelector('[data-placement]')).toBeNull();
  });

  it('does not pop up a tooltip that appears while the target is hovered, until the next hover', async () => {
    const { rerender } = renderWithTheme(<Tooltip><button>Target</button></Tooltip>);
    const target = screen.getByRole('button', { name: 'Target' });
    await hover(target);

    // e.g. the label changes after a click: it must not appear under the cursor
    rerender(<Tooltip tooltip="Hint"><button>Target</button></Tooltip>);
    expect(screen.queryByText('Hint')).not.toBeInTheDocument();

    // ... it is available again on the next hover
    await unhover(target);
    await hover(target);
    expect(screen.getByText('Hint')).toBeInTheDocument();
  });

  it('keeps showing an unchanged tooltip across re-renders of the parent', async () => {
    const { rerender } = renderWithTheme(<Tooltip tooltip="Hint"><button>Target</button></Tooltip>);
    await hover(screen.getByRole('button', { name: 'Target' }));

    rerender(<Tooltip tooltip="Hint" className="other"><button>Target</button></Tooltip>);

    expect(screen.getByText('Hint')).toBeInTheDocument();
  });
});
