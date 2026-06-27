import { MTP_MODE } from '../enums';
import { MTP_ERROR } from '../enums/mtpError';
import {
  _processKalamMtpBuffer,
  _processLegacyMtpBuffer,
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

  it('shouldMapKalamNoMtpToNonAlertingError_whenAftIsNotRunning', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(false);

    const result = await _processKalamMtpBuffer({
      stderr: MTP_ERROR.ErrorMtpDetectFailed,
    });

    expect(result.error).toContain('No Phone or MTP device found.');
    expect(result.throwAlert).toBe(false);
    expect(result.reportError).toBe(false);
  });

  it('shouldMapKalamDeviceChangedToSilentAlertBehavior_whenProcessingKalamBuffer', async () => {
    const result = await processMtpBuffer({
      error: null,
      stderr: MTP_ERROR.ErrorDeviceChanged,
      mtpMode: MTP_MODE.kalam,
    });

    expect(result.error).toBeNull();
    expect(result.throwAlert).toBe(false);
    expect(result.logError).toBe(true);
    expect(result.mtpStatus).toBe(false);
  });

  it('shouldMapLegacyNoMtpToGoogleAftInstruction_whenAftIsRunning', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(true);

    const result = await processMtpBuffer({
      error: 'no mtp',
      stderr: null,
      mtpMode: MTP_MODE.legacy,
    });

    expect(result.error).toContain("Quit 'Android File Transfer'");
    expect(result.mtpStatus).toBe(false);
    expect(result.reportError).toBe(false);
  });

  it('shouldMapLegacyInvalidObjectHandleToUnresponsiveMessage', async () => {
    const result = await _processLegacyMtpBuffer({
      error: 'invalid response code InvalidObjectHandle',
      stderr: null,
    });

    expect(result.error).toContain('not responding');
    expect(result.mtpStatus).toBe(false);
    expect(result.reportError).toBe(true);
  });

  it('shouldSanitizeLegacyFileNotFoundMessages_whenMatchingFileNotFoundPath', async () => {
    const result = await _processLegacyMtpBuffer({
      error: null,
      stderr: 'error: could not find /storage/emulated/0/DCIM/a.jpg',
    });

    expect(result.error).toContain('Could not find');
    expect(result.throwAlert).toBe(true);
    expect(result.reportError).toBe(true);
  });

  it('shouldMapLegacyPartialDeletionToInaccessiblePathMessage', async () => {
    const result = await _processLegacyMtpBuffer({
      error: 'PartialDeletion',
      stderr: null,
    });

    expect(result.error).toBe('The path is inaccessible.');
    expect(result.mtpStatus).toBe(true);
    expect(result.reportError).toBe(true);
  });

  it('shouldNormalizePermissionDeniedError_whenProcessingLocalBuffer', () => {
    const result = processLocalBuffer({
      error: 'Permission denied',
      stderr: '',
    });

    expect(result.error).toBe('Operation not permitted');
    expect(result.throwAlert).toBe(true);
  });

  it('shouldMapLocalCommandFailedAndFileNotFoundAndFallbackErrors', () => {
    const commandFailed = processLocalBuffer({
      error: 'Command failed with exit code 1',
      stderr: '',
    });
    const fileNotFound = processLocalBuffer({
      error: '',
      stderr: 'No such file or directory',
    });
    const fallback = processLocalBuffer({
      error: 'unknown local failure',
      stderr: '',
    });

    expect(commandFailed.error).toBe('Could not complete! Try again.');
    expect(fileNotFound.error).toBe('File not found! Try again.');
    expect(fallback.error).toBe('Oops.. Your device has gone crazy! Try again.');
  });
});
