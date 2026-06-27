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

  it('shouldEmitMtpSuccessWithoutDataField_whenAttachDataIsFalse', async () => {
    getMtpModeSetting.mockReturnValueOnce('kalam');
    processMtpBuffer.mockResolvedValueOnce({
      mtpStatus: true,
      error: null,
    });

    await fileExplorerController._sentEvent({
      result: {
        data: [{ name: 'hidden' }],
        error: null,
        stderr: null,
      },
      deviceType: 'mtp',
      eventKey: 'LIST_FILES',
      attachData: false,
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith('MTP_LIST_FILES_SUCCESS', {
      time: 1700000000,
      'MTP Status': true,
      'MTP Mode': 'kalam',
    });
  });

  it('shouldEmitUndefinedEventKeyForMissingMtpEventMapping_whenUsingUnknownEventKey', async () => {
    getMtpModeSetting.mockReturnValueOnce('kalam');
    processMtpBuffer.mockResolvedValueOnce({
      mtpStatus: true,
      error: null,
    });

    await fileExplorerController._sentEvent({
      result: {
        data: null,
        error: null,
        stderr: null,
      },
      deviceType: 'mtp',
      eventKey: 'NOT_MAPPED',
    });

    expect(analyticsService.sendEvent).toHaveBeenCalledWith('undefined', {
      time: 1700000000,
      'MTP Status': true,
      'MTP Mode': 'kalam',
    });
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

  it('shouldCallRepositoryAndPublishEvent_forRemainingControllerWrappers', async () => {
    const sentEventSpy = jest
      .spyOn(fileExplorerController, '_sentEvent')
      .mockResolvedValue(undefined);
    mockRepository.dispose.mockResolvedValueOnce({ data: true, error: null, stderr: null });
    mockRepository.listStorages.mockResolvedValueOnce({
      data: { 1: { name: 'storage' } },
      error: null,
      stderr: null,
    });
    mockRepository.listFiles.mockResolvedValueOnce({
      data: [{ name: 'a.txt' }],
      error: null,
      stderr: null,
    });
    mockRepository.renameFile.mockResolvedValueOnce({ data: true, error: null, stderr: null });
    mockRepository.deleteFiles.mockResolvedValueOnce({ data: true, error: null, stderr: null });
    mockRepository.makeDirectory.mockResolvedValueOnce({
      data: true,
      error: null,
      stderr: null,
    });
    mockRepository.filesExist.mockResolvedValueOnce(true);
    mockRepository.fetchDebugReport.mockResolvedValueOnce({
      data: 'report',
      error: null,
      stderr: null,
    });

    const disposeResult = await fileExplorerController.dispose({ deviceType: 'mtp' });
    const listStoragesResult = await fileExplorerController.listStorages({
      deviceType: 'mtp',
    });
    const listFilesResult = await fileExplorerController.listFiles({
      deviceType: 'mtp',
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });
    const renameResult = await fileExplorerController.renameFile({
      deviceType: 'mtp',
      filePath: '/a',
      newFilename: 'b',
      storageId: 1,
    });
    const deleteResult = await fileExplorerController.deleteFiles({
      deviceType: 'mtp',
      fileList: ['/a'],
      storageId: 1,
    });
    const mkdirResult = await fileExplorerController.makeDirectory({
      deviceType: 'mtp',
      filePath: '/folder',
      storageId: 1,
    });
    const existsResult = await fileExplorerController.filesExist({
      deviceType: 'mtp',
      fileList: ['/a'],
      storageId: 1,
    });
    const debugResult = await fileExplorerController.fetchDebugReport({
      deviceType: 'mtp',
    });

    expect(mockRepository.dispose).toHaveBeenCalledWith({
      deviceType: 'mtp',
    });
    expect(mockRepository.listStorages).toHaveBeenCalledWith({
      deviceType: 'mtp',
    });
    expect(mockRepository.listFiles).toHaveBeenCalledWith({
      deviceType: 'mtp',
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });
    expect(mockRepository.renameFile).toHaveBeenCalledWith({
      deviceType: 'mtp',
      filePath: '/a',
      newFilename: 'b',
      storageId: 1,
    });
    expect(mockRepository.deleteFiles).toHaveBeenCalledWith({
      deviceType: 'mtp',
      fileList: ['/a'],
      storageId: 1,
    });
    expect(mockRepository.makeDirectory).toHaveBeenCalledWith({
      deviceType: 'mtp',
      filePath: '/folder',
      storageId: 1,
    });
    expect(mockRepository.filesExist).toHaveBeenCalledWith({
      deviceType: 'mtp',
      fileList: ['/a'],
      storageId: 1,
    });
    expect(mockRepository.fetchDebugReport).toHaveBeenCalledWith({
      deviceType: 'mtp',
    });
    expect(disposeResult).toEqual({ data: true, error: null, stderr: null });
    expect(listStoragesResult).toEqual({
      data: { 1: { name: 'storage' } },
      error: null,
      stderr: null,
    });
    expect(listFilesResult).toEqual({
      data: [{ name: 'a.txt' }],
      error: null,
      stderr: null,
    });
    expect(renameResult).toEqual({ data: true, error: null, stderr: null });
    expect(deleteResult).toEqual({ data: true, error: null, stderr: null });
    expect(mkdirResult).toEqual({ data: true, error: null, stderr: null });
    expect(existsResult).toBe(true);
    expect(debugResult).toEqual({ data: 'report', error: null, stderr: null });

    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'DISPOSE',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'LIST_STORAGES',
        attachData: true,
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'LIST_FILES',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'RENAME_FILE',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'DELETE_FILE',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'NEW_FOLDER',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'FILES_EXIST',
      })
    );
    expect(sentEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'FETCH_DEBUG_REPORT',
      })
    );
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
