const mockCreatedWindows = [];

const createMockWindow = (title = 'OpenMTP') => {
  const handlers = {};

  return {
    webContents: {
      on: jest.fn((event, cb) => {
        handlers[event] = cb;
      }),
    },
    loadURL: jest.fn(),
    on: jest.fn((event, cb) => {
      handlers[event] = cb;
    }),
    focus: jest.fn(),
    show: jest.fn(),
    minimize: jest.fn(),
    getTitle: jest.fn(() => title),
    _handlers: handlers,
  };
};

const mockBrowserWindow = jest.fn((config) => {
  const windowObj = createMockWindow(config?.title || 'OpenMTP');
  mockCreatedWindows.push(windowObj);

  return windowObj;
});

mockBrowserWindow.getAllWindows = jest.fn(() => []);

const mockRemoteWindowList = [];
const mockRemoteEnable = jest.fn();
const mockRemoteMainEnable = jest.fn();
const mockRemoteBrowserWindow = {
  getAllWindows: jest.fn(() => mockRemoteWindowList),
};

jest.mock('electron', () => {
  return {
    BrowserWindow: mockBrowserWindow,
  };
});

jest.mock('./remoteWindowHelpers', () => {
  return {
    getRemoteWindow: jest.fn(() => {
      return {
        enable: mockRemoteEnable,
        BrowserWindow: mockRemoteBrowserWindow,
        require: jest.fn(() => ({
          enable: mockRemoteMainEnable,
        })),
      };
    }),
  };
});

jest.mock('../utils/log', () => {
  return {
    log: {
      error: jest.fn(),
      doLog: jest.fn(),
    },
  };
});

jest.mock('../constants/paths', () => {
  return {
    PATHS: {
      loadUrlPath: 'file://openmtp/index.html',
    },
  };
});

jest.mock('../templates/loadProfileError', () => {
  return {
    loadProfileErrorHtml: '<h1>Profile error</h1>',
  };
});

jest.mock('../constants/meta', () => {
  return {
    APP_TITLE: 'OpenMTP',
  };
});

jest.mock('../templates/privacyPolicyPage', () => {
  return {
    PRIVACY_POLICY_PAGE_TITLE: 'Privacy Policy',
  };
});

jest.mock('../templates/helpFaqsPage', () => {
  return {
    FAQS_PAGE_TITLE: 'FAQs',
    HELP_PHONE_IS_NOT_CONNECTING: 'Help Phone Not Connecting',
  };
});

jest.mock('../templates/appFeaturesPage', () => {
  return {
    APP_FEATURES_PAGE_TITLE: 'App Features',
  };
});

jest.mock('../templates/keyboardShortcutsPage', () => {
  return {
    KEYBOARD_SHORTCUTS_PAGE_TITLE: 'Keyboard Shortcuts',
  };
});

jest.mock('../templates/generateErrorReport', () => {
  return {
    REPORT_BUGS_PAGE_TITLE: 'Report Bugs',
  };
});

jest.mock('./windowHelper', () => {
  return {
    getWindowBackgroundColor: jest.fn(() => '#000000'),
  };
});

const loadModule = () => {
  let moduleRef;
  jest.isolateModules(() => {
    moduleRef = require('./createWindows');
  });

  return moduleRef;
};

describe('createWindows contract characterization', () => {
  beforeEach(() => {
    mockCreatedWindows.length = 0;
    mockRemoteWindowList.length = 0;
    mockBrowserWindow.mockClear();
    mockBrowserWindow.getAllWindows.mockClear();
    mockRemoteEnable.mockClear();
    mockRemoteMainEnable.mockClear();
    process.env.START_MINIMIZED = '';
    jest.resetModules();
  });

  it('shouldCreateAndLoadNonBootableWindow_andHandleFinishLoadAndCloseEvents', () => {
    const windows = loadModule();
    const windowObj = windows.nonBootableDeviceWindow();

    expect(windowObj.loadURL).toHaveBeenCalledWith(
      expect.stringContaining('data:text/html;charset=utf-8')
    );
    windowObj._handlers['did-finish-load']();
    expect(windowObj.show).toHaveBeenCalledTimes(1);
    expect(windowObj.focus).toHaveBeenCalledTimes(1);
    windowObj._handlers.closed();

    const recreated = windows.nonBootableDeviceWindow();
    expect(recreated).not.toBe(windowObj);
  });

  it('shouldMinimizeNonBootableWindow_whenStartMinimizedIsEnabled', () => {
    process.env.START_MINIMIZED = '1';
    const windows = loadModule();
    const windowObj = windows.nonBootableDeviceWindow();

    windowObj._handlers['did-finish-load']();
    expect(windowObj.minimize).toHaveBeenCalledTimes(1);
    expect(windowObj.show).not.toHaveBeenCalled();
  });

  it('shouldCreateMainProcessUtilityWindows_andReuseFocusedInstances', () => {
    const windows = loadModule();
    const report = windows.reportBugsWindow(false, true);
    const privacy = windows.privacyPolicyWindow(false, true);
    const faqs = windows.faqsWindow(false, true);
    const helpPhone = windows.helpPhoneNotConnectingWindow(false, true);
    const appFeatures = windows.appFeaturesWindow(false, true);
    const keyboard = windows.keyboardShortcutsWindow(false, true);
    const appUpdate = windows.appUpdateAvailableWindow();

    report._handlers['did-finish-load']();
    privacy._handlers['did-finish-load']();
    faqs._handlers['did-finish-load']();
    helpPhone._handlers['did-finish-load']();
    appFeatures._handlers['did-finish-load']();
    keyboard._handlers['did-finish-load']();
    appUpdate._handlers['did-finish-load']();

    expect(report.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#reportBugsPage'
    );
    expect(privacy.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#privacyPolicyPage'
    );
    expect(faqs.loadURL).toHaveBeenCalledWith('file://openmtp/index.html#faqsPage');
    expect(helpPhone.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#helpPhoneNotConnectingPage'
    );
    expect(appFeatures.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#appFeaturesPage'
    );
    expect(keyboard.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#keyboardShortcutsPage'
    );
    expect(appUpdate.loadURL).toHaveBeenCalledWith(
      'file://openmtp/index.html#appUpdatePage/updateAvailable'
    );

    // Reuse existing instances
    expect(windows.reportBugsWindow(false, true)).toBe(report);
    expect(windows.privacyPolicyWindow(false, true)).toBe(privacy);
    expect(windows.faqsWindow(false, true)).toBe(faqs);
    expect(windows.helpPhoneNotConnectingWindow(false, true)).toBe(helpPhone);
    expect(windows.appFeaturesWindow(false, true)).toBe(appFeatures);
    expect(windows.keyboardShortcutsWindow(false, true)).toBe(keyboard);
    expect(windows.appUpdateAvailableWindow()).toBe(appUpdate);
  });

  it('shouldThrowForDeprecatedRenderedPageCalls_whenRendererFlagIsTrue', () => {
    const windows = loadModule();

    expect(() => windows.reportBugsWindow(true)).toThrow('deprecated');
    expect(() => windows.privacyPolicyWindow(true)).toThrow('deprecated');
    expect(() => windows.faqsWindow(true)).toThrow('deprecated');
    expect(() => windows.helpPhoneNotConnectingWindow(true)).toThrow('deprecated');
    expect(() => windows.appFeaturesWindow(true)).toThrow('deprecated');
    expect(() => windows.keyboardShortcutsWindow(true)).toThrow('deprecated');
  });

  it('shouldLoadAndFocusMatchingExistingWindow_whenTitleMatches', () => {
    const windows = loadModule();
    const first = createMockWindow('Privacy Policy - OpenMTP');
    const second = createMockWindow('Another Window');

    const matched = windows.loadExistingWindow([second, first], 'Privacy Policy');

    expect(matched).toBe(first);
    expect(first.focus).toHaveBeenCalledTimes(1);
    expect(first.show).toHaveBeenCalledTimes(1);
    expect(windows.loadExistingWindow([], 'missing')).toBeNull();
  });

  it('shouldReturnExistingMainProcessWindows_whenAlreadyOpen', () => {
    const windows = loadModule();
    const report = createMockWindow('Report Bugs - OpenMTP');
    const privacy = createMockWindow('Privacy Policy - OpenMTP');
    const faqs = createMockWindow('FAQs - OpenMTP');
    const help = createMockWindow('Help Phone Not Connecting - OpenMTP');
    const features = createMockWindow('App Features - OpenMTP');
    const keyboard = createMockWindow('Keyboard Shortcuts - OpenMTP');
    mockBrowserWindow.getAllWindows
      .mockReturnValueOnce([report])
      .mockReturnValueOnce([privacy])
      .mockReturnValueOnce([features])
      .mockReturnValueOnce([keyboard])
      .mockReturnValueOnce([faqs])
      .mockReturnValueOnce([help]);

    expect(windows.reportBugsWindow()).toBe(report);
    expect(windows.privacyPolicyWindow()).toBe(privacy);
    expect(windows.appFeaturesWindow()).toBe(features);
    expect(windows.keyboardShortcutsWindow()).toBe(keyboard);
    expect(windows.faqsWindow()).toBe(faqs);
    expect(windows.helpPhoneNotConnectingWindow()).toBe(help);
  });

  it('shouldNotFocusUtilityWindows_whenFocusIsFalse', () => {
    const windows = loadModule();
    const report = windows.reportBugsWindow(false, false);
    const privacy = windows.privacyPolicyWindow(false, false);
    const faqs = windows.faqsWindow(false, false);
    const helpPhone = windows.helpPhoneNotConnectingWindow(false, false);
    const appFeatures = windows.appFeaturesWindow(false, false);
    const keyboard = windows.keyboardShortcutsWindow(false, false);

    report._handlers['did-finish-load']();
    privacy._handlers['did-finish-load']();
    faqs._handlers['did-finish-load']();
    helpPhone._handlers['did-finish-load']();
    appFeatures._handlers['did-finish-load']();
    keyboard._handlers['did-finish-load']();

    expect(report.show).not.toHaveBeenCalled();
    expect(privacy.show).not.toHaveBeenCalled();
    expect(faqs.show).not.toHaveBeenCalled();
    expect(helpPhone.show).not.toHaveBeenCalled();
    expect(appFeatures.show).not.toHaveBeenCalled();
    expect(keyboard.show).not.toHaveBeenCalled();
  });

  it('shouldHandleWindowErrorAndCloseCallbacks_forUtilityWindows', () => {
    const windows = loadModule();
    const report = windows.reportBugsWindow(false, true);
    const appUpdate = windows.appUpdateAvailableWindow();
    const faqs = windows.faqsWindow(false, true);

    report.onerror(new Error('report'));
    appUpdate.onerror(new Error('update'));
    faqs.onerror(new Error('faqs'));
    report._handlers.closed();
    appUpdate._handlers.closed();
    faqs._handlers.closed();

    const recreatedReport = windows.reportBugsWindow(false, true);
    const recreatedUpdate = windows.appUpdateAvailableWindow();
    const recreatedFaqs = windows.faqsWindow(false, true);

    expect(recreatedReport).not.toBe(report);
    expect(recreatedUpdate).not.toBe(appUpdate);
    expect(recreatedFaqs).not.toBe(faqs);
  });
});
