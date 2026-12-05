import { TabWebContentsServiceImpl } from '../../../src/services/services/tab-webcontents/main';
import { DEFAULT_BROWSER } from '../../../src/urlrouter/constants';

const webContentsId = 42;
const fakeWebContents = {
  id: webContentsId,
  once: jest.fn(),
  setWindowOpenHandler: jest.fn(),
};

jest.mock('../../../src/services/services/tab-webcontents/api', () => ({
  ...jest.requireActual('../../../src/services/services/tab-webcontents/api'),
  getWebContentsFromIdOrThrow: async () => fakeWebContents,
}));

const linkClick = (url: string, overrides = {}) => ({
  url,
  frameName: '',
  features: '',
  disposition: 'foreground-tab',
  ...overrides,
});

const setup = async (openLinksInDefaultBrowser: boolean) => {
  const service: any = new TabWebContentsServiceImpl();
  const dispatchUrl = jest.fn();

  await service.setOpenLinksInDefaultBrowser(openLinksInDefaultBrowser);
  await service.setUrlDispatcherProvider({ dispatchUrl });
  service.webviews.next(fakeWebContents);
  await new Promise(resolve => setImmediate(resolve));

  const handler = fakeWebContents.setWindowOpenHandler.mock.calls[0][0];
  return { handler, dispatchUrl };
};

describe('open links in default browser', () => {
  beforeEach(() => {
    fakeWebContents.once.mockClear();
    fakeWebContents.setWindowOpenHandler.mockClear();
  });

  it('opens a clicked link in a new window when the setting is disabled', async () => {
    const { handler, dispatchUrl } = await setup(false);

    expect(handler(linkClick('https://example.com/page')).action).toBe('allow');
    expect(dispatchUrl).not.toHaveBeenCalled();
  });

  it('sends a clicked link to the default browser when the setting is enabled', async () => {
    const { handler, dispatchUrl } = await setup(true);

    expect(handler(linkClick('https://example.com/page'))).toEqual({ action: 'deny' });
    expect(dispatchUrl).toHaveBeenCalledWith('https://example.com/page', webContentsId, DEFAULT_BROWSER);
  });

  it('keeps sign-in windows in the application when the setting is enabled', async () => {
    const { handler, dispatchUrl } = await setup(true);

    expect(handler(linkClick('https://accounts.google.com/o/oauth2/auth?client_id=1')).action).toBe('allow');
    expect(handler(linkClick('https://example.com/login', { features: 'popup=yes' })).action).toBe('allow');
    expect(handler(linkClick('https://example.com/login', { frameName: 'login' })).action).toBe('allow');
    expect(dispatchUrl).not.toHaveBeenCalled();
  });

  it('keeps download windows in the application when the setting is enabled', async () => {
    const { handler, dispatchUrl } = await setup(true);

    expect(handler(linkClick('about:blank')).action).toBe('allow');
    expect(handler(linkClick('https://files.slack.com/files-pri/T1-F1/download/report.pdf')).action).toBe('allow');
    expect(dispatchUrl).not.toHaveBeenCalled();
  });
});
