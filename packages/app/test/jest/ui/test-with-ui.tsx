/**
 * @jest-environment jsdom
 */
import 'reflect-metadata';
import * as Immutable from 'immutable';
import * as React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { combineReducers } from 'redux-immutable';
import { createStore } from 'redux';
// @ts-ignore: no declaration file
import reduxUI from 'redux-ui/transpiled/action-reducer';

import withUI from '../../../src/ui/withUI';

const { act } = React;

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

type Probe = {
  ui: { count: number, label: string },
  updateUI: (nameOrValues: any, value?: any) => void,
  resetUI: () => void,
  uiKey: string,
  uiPath: string[],
  extra?: string,
};

describe('ui:withUI', () => {
  let container: HTMLElement;
  let root: Root;
  let latest: Probe;
  let renders: number;
  let consoleError: jest.SpyInstance;

  const createTestStore = () => createStore(combineReducers({ ui: reduxUI }) as any);

  const Inner = (props: Probe) => {
    latest = props;
    renders += 1;
    return <span data-testid="count">{props.ui.count}</span>;
  };

  const mount = (element: React.ReactElement, store = createTestStore()) => {
    act(() => {
      root.render(<Provider store={store}>{element}</Provider>);
    });
    return store;
  };

  const scope = (store: any, key = 'test') => store.getState().getIn(['ui', key]) as Immutable.Map<string, any>;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    renders = 0;
    consoleError = jest.spyOn(console, 'error');
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    // no React warning (legacy context, act, ...) may come from the HOC
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('renders with the default state and stores it under its key', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    const store = mount(<Component />);

    expect(latest.ui).toEqual({ count: 1, label: 'a' });
    expect(latest.uiKey).toBe('test');
    expect(latest.uiPath).toEqual(['test']);
    expect(scope(store).toJS()).toEqual({ count: 1, label: 'a' });
    expect(container.textContent).toBe('1');
  });

  it('never renders a frame without its state', () => {
    const seen: number[] = [];
    const Spy = (props: Probe) => {
      seen.push(props.ui.count);
      return null;
    };
    const Component = withUI({ key: 'spy', state: { count: 7, label: 'a' } })(Spy);
    mount(<Component />);

    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every(count => count === 7)).toBe(true);
  });

  it('updates a single value with updateUI(name, value)', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    const store = mount(<Component />);

    act(() => latest.updateUI('count', 5));

    expect(latest.ui).toEqual({ count: 5, label: 'a' });
    expect(scope(store).get('count')).toBe(5);
    expect(container.textContent).toBe('5');
  });

  it('updates many values at once with updateUI({ ... })', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    mount(<Component />);
    const before = renders;

    act(() => latest.updateUI({ count: 2, label: 'b' }));

    expect(latest.ui).toEqual({ count: 2, label: 'b' });
    expect(renders - before).toBe(1); // a single store update
  });

  it('accepts an updater function as value', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    mount(<Component />);

    act(() => latest.updateUI('count', (count: number) => count + 10));

    expect(latest.ui.count).toBe(11);
  });

  it('resets to the default state with resetUI', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    mount(<Component />);
    act(() => latest.updateUI({ count: 9, label: 'z' }));

    act(() => latest.resetUI());

    expect(latest.ui).toEqual({ count: 1, label: 'a' });
  });

  it('throws when updating a variable that is not declared', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    mount(<Component />);

    expect(() => latest.updateUI('nope', 1)).toThrow(/'nope' UI variable is not defined/);
  });

  it('evaluates function defaults with the props and the global state', () => {
    const Component = withUI({
      key: 'test',
      state: { count: (props: any, globalState: any) => props.start + (globalState.has('ui') ? 100 : 0), label: 'a' },
    })(Inner);
    const store = mount(<Component start={5} />);

    expect(latest.ui.count).toBe(105);
    expect(scope(store).get('count')).toBe(105);
  });

  it('restores the defaults when a parent wiped its state', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    const store = mount(<Component />);
    act(() => latest.updateUI('count', 4));

    act(() => {
      store.dispatch({ type: '@@redux-ui/UNMOUNT_UI_STATE', payload: { key: ['test'] } });
    });
    // forces a re-render, like a parent passing new props
    mount(<Component extra="x" />, store);

    expect(latest.ui).toEqual({ count: 1, label: 'a' });
    expect(scope(store).toJS()).toEqual({ count: 1, label: 'a' });
  });

  it('forwards the other props to the wrapped component', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    mount(<Component extra="hello" />);

    expect(latest.extra).toBe('hello');
  });

  it('deletes its state on unmount, unless persist is set', async () => {
    const Volatile = withUI({ key: 'volatile', state: { count: 1, label: 'a' } })(Inner);
    const Persistent = withUI({ key: 'persistent', persist: true, state: { count: 1, label: 'a' } })(Inner);
    const store = mount(<div><Volatile /><Persistent /></div>);
    expect(scope(store, 'volatile')).toBeDefined();
    expect(scope(store, 'persistent')).toBeDefined();

    act(() => {
      root.render(<Provider store={store}><div /></Provider>);
    });
    await act(async () => {
      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
    });

    expect(scope(store, 'volatile')).toBeUndefined();
    expect(scope(store, 'persistent')).toBeDefined();
  });

  it('can be used as a class decorator, with reflect-metadata loaded (as in the app)', () => {
    // Reflect.decorate throws a TypeError if the decorator does not return a constructor
    @withUI({ key: 'test', state: { count: 3, label: 'a' } })
    class Decorated extends React.Component<Probe> {
      render() {
        latest = this.props;
        return <span>{this.props.ui.count}</span>;
      }
    }

    const store = mount(<Decorated />);

    expect(latest.ui).toEqual({ count: 3, label: 'a' });
    expect(scope(store).toJS()).toEqual({ count: 3, label: 'a' });
    expect(container.textContent).toBe('3');
  });

  it('does not re-render when props and state are unchanged', () => {
    const Component = withUI({ key: 'test', state: { count: 1, label: 'a' } })(Inner);
    const store = mount(<Component extra="x" />);
    const before = renders;

    mount(<Component extra="x" />, store);

    expect(renders).toBe(before);
  });
});
