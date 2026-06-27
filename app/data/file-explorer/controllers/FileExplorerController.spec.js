jest.mock('../repositories/FileExplorerRepository', () => {
  const mockRepository = {
    initialize: jest.fn(),
    dispose: jest.fn(),
    listStorages: jest.fn(),
    listFiles: jest.fn(),
    renameFile: jest.fn(),
    deleteFiles: jest.fn(),
    makeDirectory: jest.fn(),
    filesExist: jest.fn(),
    transferFiles: jest.fn(),
    fetchDebugReport: jest.fn(),
  };

  return {
    FileExplorerRepository: jest.fn(() => mockRepository),
    __mockRepository: mockRepository,
  };
});

jest.mock('../../../services/analytics', () => {
  return {
    analyticsService: {
      sendEvent: jest.fn(),
    },
  };
});

jest.mock('../../../helpers/processBufferOutput', () => {
  return {
    processLocalBuffer: jest.fn(),
    processMtpBuffer: jest.fn(),
  };
});

jest.mock('../../../helpers/settings', () => {
  return {
    getMtpModeSetting: jest.fn(() => 'kalam'),
  };
});

jest.mock('../../../utils/date', () => {
  return {
    unixTimestampNow: jest.fn(() => 1700000000),
  };
});

import fileExplorerController from './FileExplorerController';
import { analyticsService } from '../../../services/analytics';
import {
  processLocalBuffer,
  processMtpBuffer,
} from '../../../helpers/processBufferOutput';
import { getMtpModeSetting } from '../../../helpers/settings';
import { __mockRepository as mockRepository } from '../repositories/FileExplorerRepository';

describe('FileExplorerController seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldEmitLocalSuccessEvent_whenSendingReachableLocalListFilesResult', async () => {
    processLocalBuffer.mockResolvedValueOnce({ error: null });

    await fileExplorerController._sentEvent({
      result: {
        data: [{ name: 'readme.txt' }],
        error: null,
        stderr: null,
      },
      deviceType: 'local',
      eventKey: 'LIST_FILES',
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith('LOCAL_LIST_FILES_SUCCESS', {
      time: 1700000000,
    });
  });

  it('shouldEmitUndefinedEventKeyForMissingLocalEventMapping_whenUsingListStorages', async () => {
    processLocalBuffer.mockResolvedValueOnce({ error: null });

    await fileExplorerController._sentEvent({
      result: {
        data: { one: { name: 'Phone storage' } },
        error: null,
        stderr: null,
      },
      deviceType: 'local',
      eventKey: 'LIST_STORAGES',
      attachData: true,
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith(
      'undefined',
      {
        time: 1700000000,
        data: { one: { name: 'Phone storage' } },
      }
    );
  });

  it('shouldEmitLocalErrorEvent_whenLocalBufferReportsError', async () => {
    processLocalBuffer.mockResolvedValueOnce({ error: 'Permission denied' });

    await fileExplorerController._sentEvent({
      result: {
        error: 'Permission denied',
        stderr: 'EACCES',
      },
      deviceType: 'local',
      eventKey: 'DELETE_FILE',
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith(
      'LOCAL_DELETE_FILE_ERROR',
      {
        time: 1700000000,
        stderr: 'EACCES',
        error: 'Permission denied',
      }
    );
  });

  it('shouldEmitMtpErrorEventWithModeAndStatus_whenMtpBufferReportsError', async () => {
    getMtpModeSetting.mockReturnValueOnce('legacy');
    processMtpBuffer.mockResolvedValueOnce({
      mtpStatus: false,
      error: 'No Phone',
    });

    await fileExplorerController._sentEvent({
      result: {
        error: 'No Phone',
        stderr: 'no mtp',
      },
      deviceType: 'mtp',
      eventKey: 'LIST_FILES',
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith('MTP_LIST_FILES_ERROR', {
      time: 1700000000,
      'MTP Status': false,
      'MTP Mode': 'legacy',
      stderr: 'no mtp',
      error: 'No Phone',
    });
  });

  it('shouldEmitMtpSuccessEventWithData_whenAttachDataIsTrue', async () => {
    getMtpModeSetting.mockReturnValueOnce('kalam');
    processMtpBuffer.mockResolvedValueOnce({
      mtpStatus: true,
      error: null,
    });

    await fileExplorerController._sentEvent({
      result: {
        data: [{ name: 'DCIM' }],
        error: null,
        stderr: null,
      },
      deviceType: 'mtp',
      eventKey: 'LIST_STORAGES',
      attachData: true,
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith(
      'MTP_LIST_STORAGES_SUCCESS',
      {
        time: 1700000000,
        'MTP Status': true,
        'MTP Mode': 'kalam',
        data: [{ name: 'DCIM' }],
      }
    );
  });

  it('shouldCallRepositoryAndPublishContractEvent_whenInitializing', async () => {
    const result = { data: true, error: null, stderr: null };
    const sentEventSpy = jest
      .spyOn(fileExplorerController, '_sentEvent')
      .mockResolvedValue(undefined);
    mockRepository.initialize.mockResolvedValueOnce(result);

    const output = await fileExplorerController.initialize({ deviceType: 'mtp' });

    expect(output).toBe(result);
    expect(mockRepository.initialize).toHaveBeenCalledWith({ deviceType: 'mtp' });
    expect(sentEventSpy).toHaveBeenCalledWith({
      result,
      deviceType: 'mtp',
      eventKey: 'INITIALIZE',
    });
  });

  it('shouldForwardTransferRequestToRepository_whenTransferringFiles', async () => {
    const callbacks = {
      onError: jest.fn(),
      onPreprocess: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    };
    const result = { data: true, error: null, stderr: null };
    const sentEventSpy = jest
      .spyOn(fileExplorerController, '_sentEvent')
      .mockResolvedValue(undefined);
    mockRepository.transferFiles.mockResolvedValueOnce(result);

    const output = await fileExplorerController.transferFiles({
      deviceType: 'mtp',
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 1,
      ...callbacks,
    });

    expect(output).toBe(result);
    expect(mockRepository.transferFiles).toHaveBeenCalledWith({
      deviceType: 'mtp',
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 1,
      onError: callbacks.onError,
      onProgress: callbacks.onProgress,
      onCompleted: callbacks.onCompleted,
      onPreprocess: callbacks.onPreprocess,
    });
    expect(sentEventSpy).toHaveBeenCalledWith({
      result,
      deviceType: 'mtp',
      eventKey: 'TRANSFER_FILES',
    });
  });

  it('shouldRejectAndSkipEventEmission_whenRepositoryInitializeFails', async () => {
    const repositoryError = new Error('repository initialize failed');
    const sentEventSpy = jest
      .spyOn(fileExplorerController, '_sentEvent')
      .mockResolvedValue(undefined);
    mockRepository.initialize.mockRejectedValueOnce(repositoryError);

    await expect(
      fileExplorerController.initialize({ deviceType: 'mtp' })
    ).rejects.toThrow('repository initialize failed');
    expect(sentEventSpy).not.toHaveBeenCalled();
  });
});
