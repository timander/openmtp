import { MTP_MODE } from '../enums';
import { MTP_ERROR } from '../enums/mtpError';
import {
  _processKalamMtpBuffer,
  _processLegacyMtpBuffer,
  isNoMtpError,
  mtpErrors,
  processLocalBuffer,
  processMtpBuffer,
} from './processBufferOutput';
import { isGoogleAndroidFileTransferActive } from '../utils/isGoogleAndroidFileTransferActive';
import { log } from '../utils/log';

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

  it('shouldOnlyDetectExactKalamNoMtpError_andRejectNearMissValues', () => {
    expect(
      isNoMtpError({
        error: null,
        stderr: MTP_ERROR.ErrorMtpDetectFailed,
        mtpMode: MTP_MODE.kalam,
      })
    ).toBe(true);
    expect(
      isNoMtpError({
        error: null,
        stderr: `${MTP_ERROR.ErrorMtpDetectFailed}-suffix`,
        mtpMode: MTP_MODE.kalam,
      })
    ).toBe(false);
  });

  it('shouldDetectLegacyNoMtpFromEitherErrorOrStderr_caseInsensitively', () => {
    expect(
      isNoMtpError({
        error: null,
        stderr: 'NO MTP available',
        mtpMode: MTP_MODE.legacy,
      })
    ).toBe(true);
    expect(
      isNoMtpError({
        error: 'no mtp device',
        stderr: null,
        mtpMode: MTP_MODE.legacy,
      })
    ).toBe(true);
    expect(
      isNoMtpError({
        error: 'device missing',
        stderr: 'transport failed',
        mtpMode: MTP_MODE.legacy,
      })
    ).toBe(false);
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

  it('shouldMapAdditionalKalamErrorCodes_toTheirContractEnvelopes', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(false);

    const cases = [
      [MTP_ERROR.ErrorNoStorage, true, true, false, true],
      [MTP_ERROR.ErrorStorageInfo, true, true, false, true],
      [MTP_ERROR.ErrorDeviceInfo, true, true, false, true],
      [MTP_ERROR.ErrorMultipleDevice, true, true, false, false],
      [MTP_ERROR.ErrorDeviceSetup, true, true, false, true],
      [MTP_ERROR.ErrorSendObject, true, true, true, true],
      [MTP_ERROR.ErrorFileObjectRead, true, true, true, true],
      [MTP_ERROR.ErrorFileTransfer, true, true, true, true],
      [MTP_ERROR.ErrorInvalidPath, true, true, true, true],
      [MTP_ERROR.ErrorLocalFileRead, true, true, true, true],
      [MTP_ERROR.ErrorFilePermission, true, true, true, true],
      [MTP_ERROR.ErrorFileNotFound, true, true, true, false],
      [MTP_ERROR.ErrorListDirectory, true, true, true, true],
      [MTP_ERROR.ErrorAllowStorageAccess, true, true, false, false],
      [MTP_ERROR.ErrorMtpLockExists, true, true, true, false],
      [MTP_ERROR.ErrorDeviceLocked, true, true, false, false],
      [MTP_ERROR.ErrorGeneral, true, true, true, true],
    ];

    for (const [stderr, throwAlert, logError, mtpStatus, reportError] of cases) {
      // eslint-disable-next-line no-await-in-loop
      const result = await _processKalamMtpBuffer({ stderr });
      expect(result).toEqual({
        error: mtpErrors[stderr],
        throwAlert,
        logError,
        mtpStatus,
        reportError,
      });
    }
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

  it('shouldLogKalamErrorsExceptNoMtp_andSetReportingFlags', async () => {
    await processMtpBuffer({
      error: 'any',
      stderr: MTP_ERROR.ErrorStorageInfo,
      mtpMode: MTP_MODE.kalam,
    });

    expect(log.doLog).toHaveBeenCalledWith(
      expect.stringContaining('MTP buffer o/p logging'),
      'processKalamMtpBuffer',
      null,
      true,
      true
    );
  });

  it('shouldLogKalamDeviceChangedWithDoNotReportFlag', async () => {
    await processMtpBuffer({
      error: null,
      stderr: MTP_ERROR.ErrorDeviceChanged,
      mtpMode: MTP_MODE.kalam,
    });

    expect(log.doLog).toHaveBeenCalledWith(
      expect.stringContaining('MTP buffer o/p logging'),
      'processKalamMtpBuffer',
      null,
      false,
      false
    );
  });

  it('shouldSkipKalamErrorLogging_whenErrorIsNoMtp', async () => {
    await processMtpBuffer({
      error: null,
      stderr: MTP_ERROR.ErrorMtpDetectFailed,
      mtpMode: MTP_MODE.kalam,
    });

    expect(log.doLog).not.toHaveBeenCalled();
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

  it('shouldSkipLegacyErrorLogging_whenLegacyNoMtpIsDetected', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(false);

    await _processLegacyMtpBuffer({
      error: 'no mtp',
      stderr: null,
    });

    expect(log.doLog).not.toHaveBeenCalled();
  });

  it('shouldLogLegacyErrors_whenLegacyErrorIsNotNoMtp', async () => {
    await _processLegacyMtpBuffer({
      error: 'WritePipe failed',
      stderr: null,
    });

    expect(log.doLog).toHaveBeenCalledWith(
      expect.stringContaining('MTP buffer o/p logging'),
      'processLegacyMtpBuffer'
    );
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

  it('shouldMapLegacyNoMtpToNoDeviceMessage_whenAftIsNotRunning', async () => {
    isGoogleAndroidFileTransferActive.mockResolvedValue(false);

    const result = await _processLegacyMtpBuffer({
      error: 'no mtp',
      stderr: null,
    });

    expect(result).toEqual({
      error: 'No Phone or MTP device found.',
      throwAlert: false,
      logError: false,
      mtpStatus: false,
      reportError: false,
    });
  });

  it('shouldMapAdditionalLegacyErrorBranches_toExpectedContracts', async () => {
    const deviceLocked = await _processLegacyMtpBuffer({
      error: 'your device may be locked',
      stderr: null,
    });
    const invalidStorageId = await _processLegacyMtpBuffer({
      error: 'invalid response code InvalidStorageID',
      stderr: null,
    });
    const writePipe = await _processLegacyMtpBuffer({
      error: 'WritePipe failed',
      stderr: null,
    });
    const inaccessibleStorage = await _processLegacyMtpBuffer({
      error: 'MTP storage not accessible',
      stderr: null,
    });
    const invalidPath = await _processLegacyMtpBuffer({
      error: 'Invalid path',
      stderr: null,
    });
    const fallback = await _processLegacyMtpBuffer({
      error: 'unexpected legacy failure',
      stderr: null,
    });

    expect(deviceLocked.error).toContain('Unlock your Phone');
    expect(deviceLocked.mtpStatus).toBe(false);
    expect(invalidStorageId.error).toContain('not responding');
    expect(writePipe.error).toContain('not responding');
    expect(inaccessibleStorage.error).toContain('storage is not accessible');
    expect(invalidPath.error).toContain('Invalid path');
    expect(fallback.error).toContain('gone crazy');
    expect(fallback.reportError).toBe(true);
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

  it('shouldMapLegacyNoPermissionAndNoSuchFileBranches', async () => {
    const noPerm = await _processLegacyMtpBuffer({
      error: 'cannot open file',
      stderr: null,
    });
    const noSuch = await _processLegacyMtpBuffer({
      error: null,
      stderr: 'No such file or directory',
    });

    expect(noPerm.error).toBe('Operation not permitted.');
    expect(noPerm.reportError).toBe(true);
    expect(noSuch.error).toBe('File not found! Try again.');
    expect(noSuch.reportError).toBe(true);
  });

  it('shouldReturnLegacySuccessEnvelope_whenNoErrorOrStderrIsPresent', async () => {
    const result = await _processLegacyMtpBuffer({
      error: null,
      stderr: null,
    });

    expect(result).toEqual({
      error: null,
      throwAlert: false,
      logError: true,
      mtpStatus: true,
    });
  });

  it('shouldRouteLegacyModeThroughProcessMtpBufferContract', async () => {
    const result = await processMtpBuffer({
      error: null,
      stderr: null,
      mtpMode: MTP_MODE.legacy,
    });

    expect(result).toEqual({
      error: null,
      throwAlert: false,
      logError: true,
      mtpStatus: true,
    });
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

  it('shouldMapLocalSuccessAndResourceBusyBranches', () => {
    const ok = processLocalBuffer({
      error: null,
      stderr: null,
    });
    const busy = processLocalBuffer({
      error: 'resource busy or locked',
      stderr: '',
    });

    expect(ok).toEqual({
      error: null,
      throwAlert: false,
      logError: true,
    });
    expect(busy.error).toBe('Could not complete! Try again.');
  });
});
