import * as Immutable from 'immutable';
import * as React from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
// @ts-ignore: no declaration file
import { massUpdateUI, mountUI, setDefaultUI, unmountUI, updateUI } from 'redux-ui/transpiled/action-reducer';

/**
 * Replacement of the component decorator of `redux-ui` (`import ui from 'redux-ui'`).
 *
 * The original relies on the legacy context API (`childContextTypes` / `contextTypes`)
 * and on a nested `react-redux` 4, both unsupported by `react-redux` >= 6 and flagged by
 * React 18.3. This one is built on `react-redux` hooks. It reuses the action creators and the
 * reducer of `redux-ui` (`reducers/index.ts`), so the shape of the `ui` state is unchanged.
 *
 * Same props contract as `redux-ui`: the wrapped component receives `ui` (its state),
 * `updateUI(name, value)` / `updateUI({ ...values })`, `resetUI()`, `uiKey` and `uiPath`.
 *
 * The result is a class (not `React.memo(...)`): it is used as a class decorator
 * (`@withUI({...}) class Foo`), and `Reflect.decorate` (reflect-metadata) throws a TypeError when a
 * class decorator returns something that is not a constructor. Being a `PureComponent`, it also
 * keeps the pure behaviour of the original, which was wrapped in `connect()`.
 *
 * Not supported (not used in this code base): nested scopes (a `withUI` component inside
 * another one inherits nothing), `mergeProps` and `options` forwarded to `connect`.
 */

export interface UIOptions<UIStateShape> {
  /** UI state is stored under this key of the `ui` slice. */
  key: string;
  /** Default state. Values can be functions `(props, globalState) => value`. */
  state: UIStateShape;
  /** Keep the state when the component unmounts (default: it is deleted). */
  persist?: boolean;
  /** Custom reducer handling the state of this scope. */
  reducer?(state: any, action: any): any;
}

type AnyProps = { [key: string]: any };

const getUIState = (state: Immutable.Map<string, any>): Immutable.Map<string, any> => state.get('ui');

export default function withUI<UIStateShape extends AnyProps>(opts: UIOptions<UIStateShape>) {
  const path = [opts.key];
  const uiVars: { [name: string]: string[] } = {};
  Object.keys(opts.state).forEach((name) => {
    uiVars[name] = path;
  });

  return <T extends any>(WrappedComponent: T): T => {
    const Wrapped = WrappedComponent as unknown as React.ComponentType<any>;
    const wrappedName = Wrapped.displayName || Wrapped.name || 'Component';

    const WithUI = (props: AnyProps) => {
      const store = useStore();
      const dispatch = useDispatch();
      const uiState = useSelector(getUIState);

      // always read the latest props from callbacks and effects
      const propsRef = React.useRef(props);
      propsRef.current = props;

      const getDefaultUIState = React.useCallback((): AnyProps => {
        const globalState = store.getState();
        const state: AnyProps = { ...opts.state };
        Object.keys(state).forEach((name) => {
          if (typeof state[name] === 'function') {
            state[name] = state[name](propsRef.current, globalState);
          }
        });
        return state;
      }, [store]);

      // Set the default state before the first paint, and again if a parent
      // blew the subtree away (same as componentWillMount / componentWillReceiveProps).
      const mounted = React.useRef(false);
      React.useLayoutEffect(() => {
        if (getUIState(store.getState()).getIn(path) === undefined) {
          const defaults = getDefaultUIState();
          dispatch(mounted.current ? setDefaultUI(path, defaults) : mountUI(path, defaults, opts.reducer));
        }
        mounted.current = true;
      });

      // Delete the state on unmount. requestAnimationFrame: components connected
      // to this state must not see it vanish before they unmount.
      React.useEffect(() => () => {
        if (opts.persist !== true) {
          window.requestAnimationFrame(() => dispatch(unmountUI(path)));
        }
      }, [dispatch]);

      const updateUIProp = React.useCallback((name: string | AnyProps, value?: any) => {
        if (typeof name === 'object' && value === undefined) {
          dispatch(massUpdateUI(uiVars, name));
          return;
        }
        if (!uiVars[name as string]) {
          throw new Error(
            `The '${name}' UI variable is not defined in the UI context of "${wrappedName}". ` +
            'Declare it in the `state` option of withUI before using it.'
          );
        }
        dispatch(updateUI(path, name, value));
      }, [dispatch]);

      const resetUI = React.useCallback(() => {
        dispatch(setDefaultUI(path, getDefaultUIState()));
      }, [dispatch, getDefaultUIState]);

      // Until the layout effect above has mounted the state, render with the defaults.
      const scopeState = uiState.getIn(path);
      const defaults = scopeState === undefined ? getDefaultUIState() : undefined;
      const ui: AnyProps = {};
      Object.keys(uiVars).forEach((name) => {
        ui[name] = defaults ? defaults[name] : uiState.getIn(path.concat(name));
      });

      return (
        <Wrapped
          {...props}
          uiKey={opts.key}
          uiPath={path}
          ui={ui}
          resetUI={resetUI}
          updateUI={updateUIProp}
        />
      );
    };

    WithUI.displayName = `WithUI(${wrappedName})`;

    class PureWithUI extends React.PureComponent<AnyProps> {
      static displayName = `PureWithUI(${wrappedName})`;

      render() {
        return <WithUI {...this.props} />;
      }
    }

    return PureWithUI as unknown as T;
  };
}
