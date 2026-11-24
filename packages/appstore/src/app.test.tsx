import * as React from 'react';
import { Provider } from 'react-redux';

import { act, createTestStore, render } from '../test/utils';
import App from './app';

/**
 * Smoke test of the whole app tree. `App` reads `window.bxApi` (injected by the
 * desktop app) in `UNSAFE_componentWillMount`, so both environments are covered.
 */
describe('App', () => {
  afterEach(() => {
    delete (window as any).bxApi;
  });

  it('mounts in a plain browser (no bxApi)', () => {
    const { container } = render(
      <Provider store={createTestStore()}>
        <App />
      </Provider>,
    );

    expect(container).not.toBeEmptyDOMElement();
  });

  it('mounts inside the desktop app and loads data from bxApi', async () => {
    const getMostPopularApps = jest.fn().mockResolvedValue({
      body: { creamOfTheCropApps: [], runnerUps: [], noteworthy: [] },
    });
    const getAllCategories = jest.fn().mockResolvedValue({ body: [] });
    const getApplicationsByCategory = jest.fn().mockResolvedValue({ body: {} });
    (window as any).bxApi = {
      theme: { addThemeColorsChangeListener: jest.fn() },
      applications: {
        install: jest.fn(),
        search: jest.fn().mockResolvedValue({ body: [] }),
        getMostPopularApps,
        getAllCategories,
        getApplicationsByCategory,
      },
    };

    render(
      <Provider store={createTestStore()}>
        <App />
      </Provider>,
    );

    // let the resolved promises update the state
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(getMostPopularApps).toHaveBeenCalledTimes(1);
    expect(getAllCategories).toHaveBeenCalledTimes(1);
    expect(getApplicationsByCategory).toHaveBeenCalledTimes(1);
  });
});
