describe('remoteWindowHelpers contracts', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('shouldLoadRendererRemote_whenRendererModeIsEnabled', () => {
    jest.isolateModules(() => {
      const mockRendererRemote = { kind: 'renderer' };
      global.window = {
        require: jest.fn(() => mockRendererRemote),
      };
      jest.doMock('../constants/env', () => ({
        IS_RENDERER: true,
      }));
      const { getRemoteWindow } = require('./remoteWindowHelpers');

      expect(getRemoteWindow()).toBe(mockRendererRemote);
    });
  });

  it('shouldLoadMainRemote_whenRendererModeIsDisabled', () => {
    jest.isolateModules(() => {
      const mockMainRemote = { kind: 'main' };
      jest.doMock('../constants/env', () => ({
        IS_RENDERER: false,
      }));
      jest.doMock('@electron/remote/main', () => mockMainRemote, {
        virtual: true,
      });
      const { getRemoteWindow } = require('./remoteWindowHelpers');

      expect(getRemoteWindow()).toBe(mockMainRemote);
    });
  });
});
