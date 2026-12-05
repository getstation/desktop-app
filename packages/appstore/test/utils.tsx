import { BrowserXThemeProvider } from '@getstation/theme';
import { render, RenderOptions, RenderResult } from '@testing-library/react';
import { InMemoryCache } from 'apollo-cache-inmemory';
import { ApolloClient } from 'apollo-client';
import { ApolloLink, Observable } from 'apollo-link';
import * as React from 'react';
import { ApolloProvider } from 'react-apollo';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createStore, Store } from 'redux';

import rootReducer from '../src/reducers';

/**
 * Maps a GraphQL operation name to the `data` it should resolve with.
 * Operations without an entry resolve with `{}`.
 */
export type MockResults = Record<string, Record<string, any>>;

export const createMockApolloClient = (results: MockResults = {}) => new ApolloClient({
  cache: new InMemoryCache(),
  link: new ApolloLink(operation => new Observable((observer) => {
    observer.next({ data: results[operation.operationName] || {} });
    observer.complete();
  })),
});

export interface ProvidersOptions {
  /** Redux store. Defaults to a fresh store built from the real root reducer. */
  store?: Store<any>;
  /** Apollo client. Defaults to a client resolving every operation with `{}`. */
  apolloClient?: ApolloClient<any>;
  /** Initial router entries. */
  route?: string;
}

export const createTestStore = () => createStore(rootReducer);

/**
 * Renders `ui` wrapped with every provider the appstore components expect:
 * redux, apollo, the theme (react-jss) and a router.
 */
export const renderWithProviders = (
  ui: React.ReactElement,
  options: ProvidersOptions & Omit<RenderOptions, 'queries' | 'wrapper'> = {},
): RenderResult & { store: Store<any>, apolloClient: ApolloClient<any> } => {
  const {
    store = createTestStore(),
    apolloClient = createMockApolloClient(),
    route = '/',
    ...renderOptions
  } = options;

  // explicit `children` so this keeps compiling with @types/react 18
  const Wrapper = ({ children }: { children?: React.ReactNode }) => (
    <Provider store={store}>
      <ApolloProvider client={apolloClient}>
        <BrowserXThemeProvider>
          <MemoryRouter initialEntries={[route]}>
            {children}
          </MemoryRouter>
        </BrowserXThemeProvider>
      </ApolloProvider>
    </Provider>
  );

  return {
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
    store,
    apolloClient,
  };
};

export * from '@testing-library/react';
