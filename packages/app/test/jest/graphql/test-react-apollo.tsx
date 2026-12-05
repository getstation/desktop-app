/**
 * @jest-environment jsdom
 */
import { InMemoryCache } from 'apollo-cache-inmemory';
import { ApolloClient } from 'apollo-client';
import { ApolloLink, Observable } from 'apollo-link';
import gql from 'graphql-tag';
import * as React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { ApolloProvider, withApollo, withMutation, withQuery } from 'react-apollo';
import { useMutation as useMutationV3, useQuery as useQueryV3 } from '@apollo/react-hooks';
import { ApolloProvider as ApolloHooksProvider, useQuery } from 'react-apollo-hooks';
import { compose } from 'redux';

const { act } = React;

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const STATUS = gql`
  query GetStatus {
    enabled
  }
`;

const SET_STATUS = gql`
  mutation SetStatus($enabled: Boolean!) {
    setEnabled(enabled: $enabled)
  }
`;

// Same shape as the generated code (`withGetXxx` / `withXxx` in `*.gql.generated.tsx`)
const withGetStatus = (options?: any) => withQuery(STATUS, { alias: 'withGetStatus', ...options });
const withSetStatus = (options?: any) => withMutation(SET_STATUS, { alias: 'withSetStatus', ...options });

type Operation = { operationName: string, variables: any };

describe('react-apollo (components and HOCs used by the app)', () => {
  let container: HTMLElement;
  let root: Root;
  let consoleError: jest.SpyInstance;
  let consoleWarn: jest.SpyInstance;
  let operations: Operation[];
  let liveObserver: { next: (data: any) => void } | undefined;

  const createClient = (results: { [operationName: string]: any } = { GetStatus: { enabled: false } }) => {
    const link = new ApolloLink(operation => new Observable((observer) => {
      operations.push({ operationName: operation.operationName, variables: operation.variables });
      const data = results[operation.operationName];
      // like the `@live` queries of the app: results keep coming after the first one
      liveObserver = { next: next => observer.next({ data: next }) };
      setTimeout(() => {
        observer.next({ data });
        if (operation.operationName !== 'GetStatus') observer.complete();
      }, 0);
    }));
    return new ApolloClient({ cache: new InMemoryCache(), link });
  };

  const flush = () => act(async () => {
    await new Promise(resolve => setTimeout(resolve, 20));
  });

  const mount = async (element: React.ReactElement, client = createClient()) => {
    act(() => {
      root.render(
        <ApolloProvider client={client}>
          <ApolloHooksProvider client={client}>{element}</ApolloHooksProvider>
        </ApolloProvider>
      );
    });
    await flush();
    return client;
  };

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    operations = [];
    liveObserver = undefined;
    consoleError = jest.spyOn(console, 'error');
    consoleWarn = jest.spyOn(console, 'warn');
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    // no legacy context / lifecycle / act warning may come from react-apollo
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
    consoleError.mockRestore();
    consoleWarn.mockRestore();
  });

  it('withQuery: gives a data object while loading, then the result', async () => {
    const seen: Array<{ loading: boolean, enabled: boolean }> = [];
    const Probe = (props: any) => {
      seen.push({ loading: props.loading, enabled: props.isEnabled });
      return <span>{props.loading ? 'loading' : String(props.isEnabled)}</span>;
    };
    // the same `props` mapping as SettingsAutoLaunch
    const Connected = withGetStatus({
      props: ({ data }: any) => ({
        loading: !data || data.loading,
        isEnabled: !!data && Boolean(data.enabled),
      }),
    })(Probe);

    await mount(<Connected />, createClient({ GetStatus: { enabled: true } }));

    expect(seen[0]).toEqual({ loading: true, enabled: false });
    expect(seen[seen.length - 1]).toEqual({ loading: false, enabled: true });
    expect(container.textContent).toBe('true');
  });

  it('withQuery: follows the new results of a live query', async () => {
    const Probe = (props: any) => <span>{String(props.data.enabled)}</span>;
    const Connected = withGetStatus()(Probe);
    await mount(<Connected />);
    expect(container.textContent).toBe('false');

    await act(async () => {
      liveObserver!.next({ enabled: true });
    });
    await flush();

    expect(container.textContent).toBe('true');
  });

  it('withMutation: calls the mutation with its variables', async () => {
    let onSet: (enabled: boolean) => any = () => undefined;
    const Probe = (props: any) => {
      onSet = props.onSet;
      return null;
    };
    const Connected = withSetStatus({
      props: ({ mutate }: any) => ({ onSet: (enabled: boolean) => mutate && mutate({ variables: { enabled } }) }),
    })(Probe);
    await mount(<Connected />, createClient({ SetStatus: { setEnabled: true } }));

    let result: any;
    await act(async () => {
      result = await onSet(true);
    });

    expect(operations).toContainEqual({ operationName: 'SetStatus', variables: { enabled: true } });
    expect(result.data).toEqual({ setEnabled: true });
  });

  it('works composed with redux compose, as in the app (query + mutation)', async () => {
    const Probe = (props: any) => <span>{props.loading ? '...' : `${props.isEnabled}:${typeof props.onSet}`}</span>;
    const Connected = compose(
      withGetStatus({
        props: ({ data }: any) => ({ loading: !data || data.loading, isEnabled: !!data && Boolean(data.enabled) }),
      }),
      withSetStatus({
        props: ({ mutate }: any) => ({ onSet: (enabled: boolean) => mutate && mutate({ variables: { enabled } }) }),
      }),
    )(Probe);

    await mount(<Connected />, createClient({ GetStatus: { enabled: true }, SetStatus: { setEnabled: true } }));

    expect(container.textContent).toBe('true:function');
  });

  it('withApollo: gives the client', async () => {
    let received: any;
    const Probe = (props: any) => {
      received = props.client;
      return null;
    };
    const Connected = withApollo(Probe);

    const client = await mount(<Connected />);

    expect(received).toBe(client);
  });

  it('can be used as a class decorator-free HOC on a class component', async () => {
    class Probe extends React.Component<any> {
      render() {
        return <span>{this.props.data.loading ? 'loading' : String(this.props.data.enabled)}</span>;
      }
    }
    const Connected = withGetStatus()(Probe);

    await mount(<Connected />, createClient({ GetStatus: { enabled: true } }));

    expect(container.textContent).toBe('true');
  });

  it('coexists with react-apollo-hooks (same client, two providers)', async () => {
    const Probe = () => {
      const { data, loading } = useQuery(STATUS);
      return <span>{loading ? 'loading' : String(data.enabled)}</span>;
    };

    await mount(<Probe />, createClient({ GetStatus: { enabled: true } }));

    expect(container.textContent).toBe('true');
  });

  // The generated hooks (`useXxxQuery` / `useXxxMutation`) come from @apollo/react-hooks, which reads
  // the client from the ApolloProvider of react-apollo (react-apollo-hooks has a provider of its own).
  it('@apollo/react-hooks: useQuery reads the client of ApolloProvider (data is undefined while loading)', async () => {
    const seen: Array<{ loading: boolean, data: any }> = [];
    const Probe = () => {
      const { data, loading } = useQueryV3(STATUS);
      seen.push({ loading, data });
      return <span>{loading ? 'loading' : String(data.enabled)}</span>;
    };

    await mount(<Probe />, createClient({ GetStatus: { enabled: true } }));

    expect(seen[0]).toEqual({ loading: true, data: undefined });
    expect(container.textContent).toBe('true');
  });

  it('@apollo/react-hooks: useMutation returns a [mutate, result] tuple', async () => {
    let mutate: any;
    const Probe = () => {
      const tuple = useMutationV3(SET_STATUS);
      expect(Array.isArray(tuple)).toBe(true);
      [mutate] = tuple;
      return null;
    };
    await mount(<Probe />, createClient({ SetStatus: { setEnabled: true } }));

    let result: any;
    await act(async () => {
      result = await mutate({ variables: { enabled: false } });
    });

    expect(operations).toContainEqual({ operationName: 'SetStatus', variables: { enabled: false } });
    expect(result.data).toEqual({ setEnabled: true });
  });
});
