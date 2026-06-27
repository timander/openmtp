jest.mock('electron', () => {
  const mockNativeTheme = {
    shouldUseDarkColors: false,
  };

  return {
    nativeTheme: mockNativeTheme,
    __mockNativeTheme: mockNativeTheme,
  };
});

jest.mock('./settings', () => {
  const mockGetAppThemeModeSetting = jest.fn(() => 'auto');

  return {
    getAppThemeModeSetting: mockGetAppThemeModeSetting,
    __mockGetAppThemeModeSetting: mockGetAppThemeModeSetting,
  };
});

jest.mock('./remoteWindowHelpers', () => {
  const mockRemote = {
    nativeTheme: {
      shouldUseDarkColors: false,
    },
  };

  return {
    getRemoteWindow: jest.fn(() => mockRemote),
    __mockRemote: mockRemote,
  };
});

import { __mockGetAppThemeModeSetting } from './settings';
import { __mockRemote } from './remoteWindowHelpers';
import { getAppThemeMode, getContrastingTheme } from './theme';

describe('theme helper contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldReturnExplicitThemeModes_whenProvidedDirectly', () => {
    expect(getAppThemeMode('dark')).toBe('dark');
    expect(getAppThemeMode('light')).toBe('light');
  });

  it('shouldResolveAutoThemeFromSystemPreference_whenSettingIsAuto', () => {
    __mockGetAppThemeModeSetting.mockReturnValueOnce('auto');
    __mockRemote.nativeTheme.shouldUseDarkColors = true;
    expect(getAppThemeMode()).toBe('dark');
    __mockRemote.nativeTheme.shouldUseDarkColors = false;
    expect(getAppThemeMode()).toBe('light');
  });

  it('shouldReturnContrastingThemeBasedOnCurrentMode', () => {
    expect(getContrastingTheme('dark')).toBe('light');
    expect(getContrastingTheme('light')).toBe('dark');
  });
});
