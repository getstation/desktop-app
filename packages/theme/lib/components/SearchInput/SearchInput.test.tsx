import * as React from 'react';

import { fireEvent, renderWithTheme, screen, waitFor } from '../../../test/utils';
import { SearchInput } from './index';

// Mousetrap listens to keydown on the document; `mod` is ctrl outside of macOS
const pressModF = () => fireEvent.keyDown(document, { key: 'f', code: 'KeyF', keyCode: 70, which: 70, ctrlKey: true });

describe('SearchInput', () => {
  it('renders the value in a search field', () => {
    renderWithTheme(<SearchInput placeholder="Search" value="hello" onChange={jest.fn()} />);

    expect(screen.getByPlaceholderText('Search')).toHaveValue('hello');
  });

  it('calls onChange with the typed text (debounced)', async () => {
    const onChange = jest.fn();
    renderWithTheme(<SearchInput placeholder="Search" value="" onChange={onChange} />);

    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'abc' } });

    // DebounceInput waits 150ms: real timers, lodash's debounce also reads Date.now()
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('abc'));
  });

  it('focuses the field on mod+f', () => {
    renderWithTheme(<SearchInput placeholder="Search" value="" onChange={jest.fn()} />);
    expect(screen.getByPlaceholderText('Search')).not.toHaveFocus();

    pressModF();

    expect(screen.getByPlaceholderText('Search')).toHaveFocus();
  });

  it('stops listening to mod+f once unmounted', () => {
    const { unmount } = renderWithTheme(<SearchInput placeholder="Search" value="" onChange={jest.fn()} />);
    const input = screen.getByPlaceholderText('Search');
    unmount();
    const focus = jest.spyOn(input, 'focus');

    pressModF();

    expect(focus).not.toHaveBeenCalled();
  });
});
