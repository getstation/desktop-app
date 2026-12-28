/**
 * State of the `ui` slice: reducer and action creators.
 *
 * Ported from `redux-ui` 0.1.1 (`src/action-reducer.js`, https://github.com/tonyhb/redux-ui).
 * The package is unmaintained and depends on Babel 6 (CVE-2023-45133), React 15 and react-redux 4.
 * The action types and the shape of the state are unchanged.
 *
 * MIT License, Copyright (c) Franklin Ta and Tony Holdstock-Brown
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
 * and associated documentation files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
 * BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import * as Immutable from 'immutable';

type UIState = Immutable.Map<string, any>;
type UIKey = string | string[];
type CustomReducer = (state: any, action: any) => any;

export const UPDATE_UI_STATE = '@@redux-ui/UPDATE_UI_STATE';
// Updates several variables, possibly of different scopes, with a single store change event.
const MASS_UPDATE_UI_STATE = '@@redux-ui/MASS_UPDATE_UI_STATE';
const SET_DEFAULT_UI_STATE = '@@redux-ui/SET_DEFAULT_UI_STATE';
const MOUNT_UI_STATE = '@@redux-ui/MOUNT_UI_STATE';
const UNMOUNT_UI_STATE = '@@redux-ui/UNMOUNT_UI_STATE';

const defaultState: UIState = Immutable.Map<string, any>({
  // Custom reducers by scope path (joined by '.'): { path: string[], func: CustomReducer }
  __reducers: Immutable.Map<string, any>(),
});

function reduceAction(state: UIState, action: any, key: string[]): UIState {
  switch (action.type) {
    case UPDATE_UI_STATE: {
      const { name, value } = action.payload;
      const path = key.concat(name);
      return typeof value === 'function' ? state.updateIn(path, value) : state.setIn(path, value);
    }

    case MASS_UPDATE_UI_STATE: {
      const { uiVars, transforms } = action.payload;
      return state.withMutations((s) => {
        Object.keys(transforms).forEach((name) => {
          const path = uiVars[name];
          if (!path) {
            throw new Error(
              `Couldn't find variable ${name} within your component's UI state context. ` +
              `Define ${name} before using it in the withUI decorator`
            );
          }
          s.setIn(path.concat(name), transforms[name]);
        });
      });
    }

    case SET_DEFAULT_UI_STATE:
      return state.setIn(key, Immutable.Map(action.payload.value));

    case MOUNT_UI_STATE: {
      const { defaults, customReducer } = action.payload;
      return state.withMutations((s) => {
        s.setIn(key, Immutable.Map(defaults));
        if (customReducer) {
          s.setIn(['__reducers', key.join('.')], { path: key, func: customReducer });
        }
      });
    }

    case UNMOUNT_UI_STATE:
      return state.withMutations((s) => {
        s.deleteIn(key);
        s.deleteIn(['__reducers', key.join('.')]);
      });

    default:
      return state;
  }
}

export default function reducer(state: UIState = defaultState, action: any): UIState {
  const actionKey = action.payload && (action.payload.key || []);
  const nextState = reduceAction(state, action, Array.isArray(actionKey) ? actionKey : [actionKey]);

  const customReducers: Immutable.Map<string, any> = nextState.get('__reducers');
  if (customReducers.size === 0) return nextState;

  // Each custom reducer handles every action, but only gets the state of its own scope.
  return nextState.withMutations((s) => {
    customReducers.forEach(({ path, func }: any) => {
      const scopeState = func(s.getIn(path), action);
      if (scopeState === undefined) {
        throw new Error(`Your custom UI reducer at path ${path.join('.')} must return some state`);
      }
      s.setIn(path, scopeState);
    });
  });
}

export const updateUI = (key: UIKey, name: string | string[], value?: any) => ({
  type: UPDATE_UI_STATE,
  payload: { key, name, value },
});

export const massUpdateUI = (uiVars: { [name: string]: string[] }, transforms: { [name: string]: any }) => ({
  type: MASS_UPDATE_UI_STATE,
  payload: { uiVars, transforms },
});

/** Resets a scope (and its children) to the given values. */
export const setDefaultUI = (key: UIKey, value: any) => ({
  type: SET_DEFAULT_UI_STATE,
  payload: { key, value },
});

export const mountUI = (key: UIKey, defaults: any, customReducer?: CustomReducer) => ({
  type: MOUNT_UI_STATE,
  payload: { key, defaults, customReducer },
});

export const unmountUI = (key: UIKey) => ({
  type: UNMOUNT_UI_STATE,
  payload: { key },
});
