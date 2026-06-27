describe('deviceInfo helper contracts', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('shouldReturnEmptyObject_whenNotRunningInRenderer', () => {
    jest.isolateModules(() => {
      jest.doMock('../constants/env', () => ({
        IS_RENDERER: false,
      }));
      const { getDeviceInfo } = require('./deviceInfo');

      expect(getDeviceInfo()).toEqual({});
    });
  });

  it('shouldExtractExpectedDeviceFields_whenRendererStateHasMtpInfo', () => {
    jest.isolateModules(() => {
      jest.doMock('../constants/env', () => ({
        IS_RENDERER: true,
      }));
      jest.doMock('../store/configureStore', () => ({
        store: {
          getState: () => ({
            Home: {
              mtpDevice: {
                info: {
                  mtpDeviceInfo: {
                    StandardVersion: '1.1',
                    MTPVersion: '1.0',
                    MTPExtension: 'ext',
                    Manufacturer: 'Acme',
                    Model: 'ModelX',
                    DeviceVersion: 'v1',
                    Ignored: 'n/a',
                  },
                },
              },
            },
          }),
        },
      }));
      const { getDeviceInfo } = require('./deviceInfo');

      expect(getDeviceInfo()).toEqual({
        StandardVersion: '1.1',
        MTPVersion: '1.0',
        MTPExtension: 'ext',
        Manufacturer: 'Acme',
        Model: 'ModelX',
        DeviceVersion: 'v1',
      });
    });
  });
});
