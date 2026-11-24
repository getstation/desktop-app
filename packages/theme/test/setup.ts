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
  // add entries here with a comment explaining why, keep this list as short as possible
];

/**
 * React warns once per component about unprefixed lifecycles
 * ("componentWillMount has been renamed ... Please update the following components: A, B").
 * Tolerated, as known debt:
 *  - react-jss v8 wrappers (`Jss(...)`) and its `ThemeProvider`: removed with the react-jss upgrade;
 *  - `TooltipImpl` (componentWillReceiveProps) and `SearchInputImpl` (componentWillMount): this package's
 *    own components. REMOVE them from this list when they are renamed to UNSAFE_* / refactored.
 * Any other component in that warning still fails the test.
 */
const KNOWN_LEGACY_LIFECYCLE_COMPONENTS = /^(Jss\(.+\)|ThemeProvider|TooltipImpl|SearchInputImpl)$/;

const isKnownLegacyLifecycleWarning = (message: string): boolean => {
  if (!/(componentWill\w+) has been renamed/.test(message)) {
    return false;
  }
  const match = message.match(/Please update the following components: (?:%s )?(.+)$/m);
  if (!match) {
    return false;
  }
  // component names may contain commas inside parentheses, e.g. Jss(Foo(Bar))
  const names = match[1].split(/,\s*(?![^()]*\))/).map(name => name.trim());
  return names.every(name => KNOWN_LEGACY_LIFECYCLE_COMPONENTS.test(name));
};

/**
 * React 18.3 warns about the legacy context API ("X uses the legacy childContextTypes API ...").
 * It still works until React 19. Only react-jss v8 / theming components are tolerated (known debt,
 * removed with the react-jss upgrade). Any other component still fails the test.
 */
const KNOWN_LEGACY_CONTEXT_COMPONENTS = /^(Jss\(.+\)|ThemeProvider|WithTheme\(.+\))$/;

const isKnownLegacyContextWarning = (message: string): boolean => {
  if (!/uses the legacy (childContextTypes|contextTypes) API/.test(message)) {
    return false;
  }
  const match = message.match(/legacy-context%s\s*(.+)$/m);
  return !!match && KNOWN_LEGACY_CONTEXT_COMPONENTS.test(match[1].trim());
};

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
      if (!IGNORED.some(pattern => pattern.test(message)) && !isKnownLegacyLifecycleWarning(message)
        && !isKnownLegacyContextWarning(message)) {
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
