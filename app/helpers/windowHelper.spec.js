jest.mock('electron', () => {
  const mockBrowserWindow = {
    getAllWindows: jest.fn(() => []),
  };

  return {
    BrowserWindow: mockBrowserWindow,
    __mockBrowserWindow: mockBrowserWindow,
  };
});

jest.mock('./theme', () => {
  return {
    getAppThemeMode: jest.fn(() => 'dark'),
  };
});

jest.mock('../containers/App/styles', () => {
  return {
    getCurrentThemePalette: jest.fn(() => ({
      background: {
        paper: '#111111',
      },
    })),
  };
});

jest.mock('nice-utils', () => {
  const mockUrlsGetHash = jest.fn(() => '#/files');

  return {
    urls: jest.fn(() => ({
      getHash: mockUrlsGetHash,
    })),
    __mockUrlsGetHash: mockUrlsGetHash,
  };
});

jest.mock('./remoteWindowHelpers', () => {
  const mockRemote = {
    BrowserWindow: {
      getAllWindows: jest.fn(() => []),
    },
  };

  return {
    getRemoteWindow: jest.fn(() => mockRemote),
    __mockRemote: mockRemote,
  };
});

jest.mock('../constants/env', () => {
  return {
    IS_RENDERER: true,
  };
});

import { __mockBrowserWindow } from 'electron';
import { __mockUrlsGetHash } from 'nice-utils';
import { __mockRemote } from './remoteWindowHelpers';
import {
  getCurrentWindowHash,
  getMainWindowMainProcess,
  getMainWindowRendererProcess,
  getWindowBackgroundColor,
} from './windowHelper';

describe('windowHelper contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldReturnLastMainWindowForMainAndRendererProcesses', () => {
    const mainWindowA = { id: 1 };
    const mainWindowB = { id: 2 };
    const remoteWindowA = { id: 3 };
    const remoteWindowB = { id: 4 };
    __mockBrowserWindow.getAllWindows.mockReturnValue([
      mainWindowA,
      mainWindowB,
    ]);
    __mockRemote.BrowserWindow.getAllWindows.mockReturnValue([
      remoteWindowA,
      remoteWindowB,
    ]);

    expect(getMainWindowMainProcess()).toBe(mainWindowB);
    expect(getMainWindowRendererProcess()).toBe(remoteWindowB);
  });

  it('shouldReturnNullMainWindow_whenWindowArraysAreMissing', () => {
    __mockBrowserWindow.getAllWindows.mockReturnValue(null);
    __mockRemote.BrowserWindow.getAllWindows.mockReturnValue(undefined);

    expect(getMainWindowMainProcess()).toBeNull();
    expect(getMainWindowRendererProcess()).toBeNull();
  });

  it('shouldResolveBackgroundColorAndCurrentHashContracts', () => {
    expect(getWindowBackgroundColor()).toBe('#111111');
    expect(getCurrentWindowHash()).toBe('#/files');
    __mockUrlsGetHash.mockReturnValueOnce('');
    expect(getCurrentWindowHash()).toBe('/');
  });
});
