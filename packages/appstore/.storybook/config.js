import * as React from 'react';
import { addDecorator, configure } from '@storybook/react';
import { withOptions } from '@storybook/addon-options';
import { withNotes } from '@storybook/addon-notes';
import { withInfo } from '@storybook/addon-info';

import { BrowserXThemeProvider } from '@getstation/theme';
import StoryRouter from 'storybook-react-router';

withOptions({
  name: 'Station AppStore Styleguide v' + require('../package.json').version,
  hierarchySeparator: /\//,
  hierarchyRootSeparator: /\|/,
});

const req = require.context('../src', true, /stories.tsx$/);
function loadStories() {
  req.keys().forEach(filename => req(filename));
}

const style = {
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: 'white',
  minWidth: '300px',
  WebkitOverflowScrolling: 'touch',
  overflow: 'visible',
  fontFamily: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial,
                  sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"`,
  fontWeight: 'normal',
  WebkitFontSmoothing: 'antialiased',
};

addDecorator((story) => (
  <BrowserXThemeProvider>
    <div style={style} >
      {story()}
    </div>
  </BrowserXThemeProvider>
));

addDecorator(withNotes);
addDecorator(withInfo);
addDecorator(StoryRouter());

configure(loadStories, module);
