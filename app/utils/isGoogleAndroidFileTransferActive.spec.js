const mockIsProcessRunning = jest.fn();

jest.mock('./process', () => ({
  isProcessRunning: (...args) => mockIsProcessRunning(...args),
}));

import { isGoogleAndroidFileTransferActive } from './isGoogleAndroidFileTransferActive';

describe('isGoogleAndroidFileTransferActive contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldReturnTrueOnlyWhenBothAftProcessesAreRunning', async () => {
    mockIsProcessRunning.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
    await expect(isGoogleAndroidFileTransferActive()).resolves.toBe(true);
    expect(mockIsProcessRunning).toHaveBeenNthCalledWith(
      1,
      'Android File transfer.app'
    );
    expect(mockIsProcessRunning).toHaveBeenNthCalledWith(
      2,
      'Android File Transfer Agent.app'
    );

    mockIsProcessRunning.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(isGoogleAndroidFileTransferActive()).resolves.toBe(false);
    expect(mockIsProcessRunning).toHaveBeenCalledTimes(4);
  });
});
