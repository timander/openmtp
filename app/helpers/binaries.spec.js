describe('binaries helper contracts', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('shouldExposeExpectedBinaryPathsForDebugBuilds', () => {
    jest.isolateModules(() => {
      jest.doMock('../constants/env', () => ({
        IS_PROD: false,
      }));
      jest.doMock('../constants/paths', () => ({
        PATHS: {
          root: '/app',
        },
      }));
      jest.doMock('../utils/getPlatform', () => ({
        getPlatform: () => 'mac',
        getBinariesSupportedSystemArchitecture: () => 'amd64',
      }));
      jest.doMock('../utils/isPackaged', () => ({
        isPackaged: false,
      }));
      jest.doMock('macos-version', () =>
        Object.assign(() => false, {
          is: () => false,
        })
      );
      jest.doMock('../constants', () => ({
        KALAM_HISTORIC_MACOS_VERSION_RANGE: {
          medieval: '>=10.14 <=10.15.999',
        },
        KALAM_MODE_MIN_MACOS_VERSION: '>=10.14',
      }));

      const { mtpCliPath, kalamDebugReportCli, kalamLibPath } = require('./binaries');

      expect(mtpCliPath).toContain('/app/build/mac/bin/mtp-cli');
      expect(kalamDebugReportCli).toContain('/app/build/mac/bin/amd64/kalam_debug_report');
      expect(kalamLibPath).toContain('/app/build/mac/bin/amd64/kalam.dylib');
    });
  });

  it('shouldReportKalamSupportBasedOnVersionRule', () => {
    jest.isolateModules(() => {
      const mockIs = jest.fn(() => true);
      jest.doMock('../constants/env', () => ({
        IS_PROD: false,
      }));
      jest.doMock('../constants/paths', () => ({
        PATHS: {
          root: '/app',
        },
      }));
      jest.doMock('../utils/getPlatform', () => ({
        getPlatform: () => 'mac',
        getBinariesSupportedSystemArchitecture: () => 'amd64',
      }));
      jest.doMock('../utils/isPackaged', () => ({
        isPackaged: false,
      }));
      jest.doMock('macos-version', () =>
        Object.assign(() => false, {
          is: (...args) => mockIs(...args),
        })
      );
      jest.doMock('../constants', () => ({
        KALAM_HISTORIC_MACOS_VERSION_RANGE: {
          medieval: '>=10.14 <=10.15.999',
        },
        KALAM_MODE_MIN_MACOS_VERSION: '>=10.14',
      }));

      const { isKalamModeSupported } = require('./binaries');

      expect(isKalamModeSupported()).toBe(true);
      expect(mockIs).toHaveBeenCalledWith('>=10.14');
    });
  });
});
