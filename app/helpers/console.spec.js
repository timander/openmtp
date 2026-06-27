describe('console helper contracts', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('shouldOverrideConsoleWarnAndFilterKnownNoisyWarnings_whenFlagEnabled', () => {
    jest.isolateModules(() => {
      const mockClp = jest.fn();
      const originalWarn = console.warn;
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      jest.doMock('console-log-plus', () => (...args) => mockClp(...args));
      jest.doMock('../constants/env', () => ({
        ENV_FLAVOR: {
          disableReactWarnings: true,
        },
      }));

      require('./console');

      console.warn('UNSAFE_componentWillMount');
      console.warn('custom warning');

      expect(mockClp).toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith('custom warning');
      console.warn = originalWarn;
      warnSpy.mockRestore();
    });
  });
});
