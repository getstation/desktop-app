import * as React from 'react';
import withStyles from 'react-jss';

import hoistNonReactStatics = require('hoist-non-react-statics');

/**
 * `injectSheet` of `react-jss`, for the code of this package.
 *
 * Why not `import injectSheet from 'react-jss'`: this package uses it as a class decorator
 * (`@injectSheet(styles) class Foo`) and loads `reflect-metadata`. `Reflect.decorate` throws a
 * TypeError ("blank screen") when a class decorator returns something that is not a constructor.
 * `react-jss` 8 returned a class, `react-jss` >= 10 returns a `forwardRef` object.
 *
 * This wrapper returns a class again. As with `react-jss` 8, a `ref` on the result gives the
 * wrapper (not the wrapped component), and the statics of the wrapped component are hoisted.
 */
export default function injectSheet(styles: any, options?: any) {
  return <T extends any>(WrappedComponent: T): T => {
    const Styled = withStyles(styles, options)(WrappedComponent as any) as React.ComponentType<any>;

    class InjectSheet extends React.Component<any> {
      static displayName = Styled.displayName;

      render() {
        return <Styled {...this.props} />;
      }
    }

    return hoistNonReactStatics(InjectSheet, WrappedComponent as any) as unknown as T;
  };
}
