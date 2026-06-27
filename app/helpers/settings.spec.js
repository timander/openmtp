jest.mock('./storageHelper', () => {
  return {
    settingsStorage: {
      getItems: jest.fn(),
    },
  };
});

jest.mock('./theme', () => {
  return {
    getAppThemeMode: jest.fn((value) => `resolved:${value}`),
  };
});

jest.mock('../containers/Settings/reducers', () => {
  return {
    initialState: {
      appThemeMode: 'auto',
      mtpMode: 'kalam',
      enablePrereleaseUpdates: false,
      filesPreprocessingBeforeTransfer: {
        upload: true,
        download: true,
      },
    },
  };
});

jest.mock('../utils/funcs', () => {
  const actual = jest.requireActual('../utils/funcs');

  return {
    ...actual,
    isPrereleaseVersion: jest.fn(() => false),
  };
});

import { settingsStorage } from './storageHelper';
import { getAppThemeMode } from './theme';
import { isPrereleaseVersion } from '../utils/funcs';
import {
  getAppThemeModeSetting,
  getEnablePrereleaseUpdatesSetting,
  getFilesPreprocessingBeforeTransferSetting,
  getMtpModeSetting,
} from './settings';

describe('settings helper seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldResolveThemeUsingPersistedValue_whenAppThemeModeExists', () => {
    settingsStorage.getItems.mockReturnValueOnce({
      appThemeMode: 'dark',
    });

    const value = getAppThemeModeSetting();

    expect(value).toBe('resolved:dark');
    expect(getAppThemeMode).toHaveBeenCalledWith('dark');
  });

  it('shouldFallbackToReducerDefault_whenMtpModeIsMissing', () => {
    settingsStorage.getItems.mockReturnValueOnce({
      mtpMode: null,
    });

    const value = getMtpModeSetting();

    expect(value).toBe('kalam');
  });

  it('shouldAlwaysEnablePrereleaseUpdates_whenRunningPrereleaseBuild', () => {
    isPrereleaseVersion.mockReturnValueOnce(true);
    settingsStorage.getItems.mockReturnValueOnce({
      enablePrereleaseUpdates: false,
    });

    const value = getEnablePrereleaseUpdatesSetting();

    expect(value).toBe(true);
  });

  it('shouldFallbackToDefaultTransferPreprocessingSetting_whenPersistedValueMissing', () => {
    settingsStorage.getItems.mockReturnValueOnce({
      filesPreprocessingBeforeTransfer: null,
    });

    const value = getFilesPreprocessingBeforeTransferSetting({
      direction: 'upload',
    });

    expect(value).toBe(true);
  });
});
