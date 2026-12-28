/**
 * @jest-environment jsdom
 */
import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from 'react-jss';

import injectSheet from '../../../src/ui/injectSheet';

const { act } = React;

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe('ui:injectSheet', () => {
  // `@injectSheet(...)` is used as a class decorator all over the app, which loads reflect-metadata.
  // Reflect.decorate throws a TypeError when a class decorator returns something that is not a
  // constructor (react-jss >= 10 returns a forwardRef object): that is a blank screen at startup.
  it('can be used as a class decorator, with reflect-metadata loaded (as in the app)', () => {
    @injectSheet((theme: any) => ({ box: { color: theme.color } }))
    class Decorated extends React.Component<{ classes?: { box: string } }> {
      static someStatic = 'kept';

      render() {
        return <span className={this.props.classes!.box}>hello</span>;
      }
    }

    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => {
      root.render(<ThemeProvider theme={{ color: 'red' }}><Decorated /></ThemeProvider>);
    });

    expect(container.textContent).toBe('hello');
    expect(container.querySelector('span')!.className).toMatch(/box/);
    expect((Decorated as any).someStatic).toBe('kept');
    act(() => root.unmount());
  });

  it('works in function form too, and forwards the other props', () => {
    const Inner = (props: { classes?: { box: string }, label: string }) => (
      <b className={props.classes!.box}>{props.label}</b>
    );
    const Styled = injectSheet({ box: { margin: 0 } })(Inner);

    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => {
      root.render(<Styled label="x" />);
    });

    expect(container.textContent).toBe('x');
    act(() => root.unmount());
  });

  // Same failure mode as above, but caught at the source: every module of src/ must use this
  // wrapper, a direct `import injectSheet from 'react-jss'` breaks the decorator usage.
  it('is the only way src/ imports injectSheet', () => {
    const srcDir = path.resolve(__dirname, '../../../src');
    const offenders: string[] = [];
    const walk = (dir: string) => {
      fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(tsx?|jsx?)$/.test(entry.name) && !full.endsWith(path.join('ui', 'injectSheet.tsx'))) {
          if (/import\s+\w+(\s*,\s*\{[^}]*\})?\s+from\s+'react-jss'/.test(fs.readFileSync(full, 'utf8'))) {
            offenders.push(path.relative(srcDir, full));
          }
        }
      });
    };
    walk(srcDir);

    expect(offenders).toEqual([]);
  });
});
