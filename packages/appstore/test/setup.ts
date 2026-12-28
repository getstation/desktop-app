import '@testing-library/jest-dom';

/**
 * Console tripwire.
 *
 * React reports most breakage (deprecated APIs, invalid hook calls, unprefixed
 * lifecycles, missing `act()`, state updates on unmounted components, prop-type
 * failures...) through `console.error` / `console.warn`. A test that triggers one
 * of them fails, so React upgrades cannot silently introduce new warnings.
 *
 * Known, accepted noise goes in IGNORED with a comment explaining why.
 * A test can also take over a method itself with `jest.spyOn(console, 'error')`
 * (e.g. to assert on an expected warning); the tripwire then stays out of the way.
 */
const IGNORED: RegExp[] = [
  // react-jss 10 dynamic styles: jsdom's CSSOM cannot link rules to the <style> element,
  // so JSS warns on every dynamic rule. Test-environment noise, not an app problem.
  /\[JSS\] Rule is not linked\. Missing sheet option "link: true"\./,
];

type ConsoleMethod = 'error' | 'warn';
const METHODS: ConsoleMethod[] = ['error', 'warn'];

let captured: string[] = [];
const originals = {} as Record<ConsoleMethod, typeof console.error>;

beforeEach(() => {
  captured = [];
  METHODS.forEach((method) => {
    originals[method] = console[method];
    console[method] = (...args: any[]) => {
      const message = args.map(String).join(' ');
      if (!IGNORED.some(pattern => pattern.test(message))) {
        captured.push(`console.${method}: ${message}`);
      }
    };
  });
});

afterEach(() => {
  METHODS.forEach((method) => {
    // a test that replaced the method (jest.spyOn) restores it itself
    if (console[method] !== originals[method]) {
      console[method] = originals[method];
    }
  });

  if (captured.length > 0) {
    const messages = captured.join('\n\n');
    captured = [];
    throw new Error(`Unexpected console output during test:\n\n${messages}`);
  }
});

/**
 * jsdom has no canvas: lottie-web crashes on import. Animations are not what
 * these tests are about, so react-lottie is replaced by an inert element.
 */
jest.mock('react-lottie', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: () => React.createElement('div', { 'data-testid': 'lottie-stub' }),
  };
});

// jsdom does not implement scrolling ("Not implemented: window.scrollTo")
window.scrollTo = jest.fn();
