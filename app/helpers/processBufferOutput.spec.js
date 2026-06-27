import { MTP_MODE } from '../enums';
import { MTP_ERROR } from '../enums/mtpError';
import {
  _processKalamMtpBuffer,
  isNoMtpError,
  processLocalBuffer,
  processMtpBuffer,
} from './processBufferOutput';
import { isGoogleAndroidFileTransferActive } from '../utils/isGoogleAndroidFileTransferActive';

jest.mock('../utils/log', () => ({
  log: {
    doLog: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../utils/isGoogleAndroidFileTransferActive', () => ({
  isGoogleAndroidFileTransferActive: jest.fn(),
}));

describe('processBufferOutput', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldDetectNoMtpError_whenLegacyBufferContainsNoMtpText', () => {
    expect(
      isNoMtpError({
        error: 'No MTP device attached',
        stderr: '',
        mtpMode: MTP_MODE.legacy,
      })
    ).toBe(true);
  });

  it('shouldReturnQuitGoogleAftMessage_whenKalamDetectFailsAndAftIsRunning', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(true);

    const result = await _processKalamMtpBuffer({
      stderr: MTP_ERROR.ErrorMtpDetectFailed,
    });

    expect(result).toEqual({
      error: "Quit 'Android File Transfer' app (by Google) and Refresh",
      throwAlert: true,
      logError: true,
      mtpStatus: false,
      reportError: false,
    });
  });

  it('shouldMapKalamStorageFullToAlertingError_whenProcessingMtpBuffer', async () => {
    const result = await processMtpBuffer({
      error: null,
      stderr: MTP_ERROR.ErrorStorageFull,
      mtpMode: MTP_MODE.kalam,
    });

    expect(result.error).toContain('storage is full');
    expect(result.throwAlert).toBe(true);
    expect(result.mtpStatus).toBe(false);
  });

  it('shouldNormalizePermissionDeniedError_whenProcessingLocalBuffer', () => {
    const result = processLocalBuffer({
      error: 'Permission denied',
      stderr: '',
    });

    expect(result.error).toBe('Operation not permitted');
    expect(result.throwAlert).toBe(true);
  });
});
