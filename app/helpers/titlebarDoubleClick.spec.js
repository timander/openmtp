const mockGetCurrentWindow = jest.fn();

jest.mock('./remoteWindowHelpers', () => ({
  getRemoteWindow: jest.fn(() => ({
    getCurrentWindow: (...args) => mockGetCurrentWindow(...args),
  })),
}));

import { toggleWindowSizeOnDoubleClick } from './titlebarDoubleClick';

describe('titlebarDoubleClick helper contracts', () => {
  it('shouldMaximizeOrUnmaximizeBasedOnCurrentWindowState', () => {
    const maximize = jest.fn();
    const unmaximize = jest.fn();
    mockGetCurrentWindow.mockReturnValueOnce({
      isMaximized: () => false,
      maximize,
      unmaximize,
    });
    toggleWindowSizeOnDoubleClick();
    expect(maximize).toHaveBeenCalledTimes(1);

    mockGetCurrentWindow.mockReturnValueOnce({
      isMaximized: () => true,
      maximize,
      unmaximize,
    });
    toggleWindowSizeOnDoubleClick();
    expect(unmaximize).toHaveBeenCalledTimes(1);
  });
});
