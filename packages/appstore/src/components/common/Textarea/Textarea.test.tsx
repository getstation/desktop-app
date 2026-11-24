import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithProviders, screen } from '../../../../test/utils';
import { Textarea } from './Textarea';

describe('Textarea', () => {
  it('shows the label and the text', () => {
    renderWithProviders(
      <Textarea canEdit label="Description" text="hello" placeholder="Type here" onChange={jest.fn()} />,
    );

    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('hello');
  });

  it('forwards typed text to onChange when editable', () => {
    const onChange = jest.fn();
    renderWithProviders(<Textarea canEdit text="" placeholder="Type here" onChange={onChange} />);

    userEvent.type(screen.getByRole('textbox'), 'a');

    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('is disabled and silent when not editable', () => {
    const onChange = jest.fn();
    renderWithProviders(<Textarea canEdit={false} text="locked" placeholder="Type here" onChange={onChange} />);

    const textbox = screen.getByRole('textbox');
    userEvent.type(textbox, 'a');

    expect(textbox).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
