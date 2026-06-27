const mockKalamFfi = {
  initialize: jest.fn(),
  dispose: jest.fn(),
  listStorages: jest.fn(),
  walk: jest.fn(),
  renameFile: jest.fn(),
  fileExist: jest.fn(),
  makeDirectory: jest.fn(),
  deleteFile: jest.fn(),
  transferFiles: jest.fn(),
};

jest.mock('../../../../ffi/kalam/src/Kalam', () => {
  return {
    Kalam: jest.fn(() => mockKalamFfi),
  };
});

jest.mock('../../../helpers/settings', () => {
  return {
    getFilesPreprocessingBeforeTransferSetting: jest.fn(() => true),
  };
});

jest.mock('../../../utils/log', () => {
  return {
    log: {
      doLog: jest.fn(),
      error: jest.fn(),
    },
  };
});

jest.mock('../../../utils/date', () => {
  return {
    msToTime: jest.fn(() => '00:00:01'),
    yearMonthNow: jest.fn(() => '2026-06'),
    unixTimestampNow: jest.fn(() => 1700000000),
  };
});

import { FileExplorerKalamDataSource } from './FileExplorerKalamDataSource';
import { getFilesPreprocessingBeforeTransferSetting } from '../../../helpers/settings';

describe('FileExplorerKalamDataSource seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldRejectTransferWithInvalidDestination_beforeCallingFfi', async () => {
    const source = new FileExplorerKalamDataSource();
    const onError = jest.fn();

    await source.transferFiles({
      deviceType: 'mtp',
      destination: '',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 1,
      onError,
      onPreprocess: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(onError).toHaveBeenCalledWith({
      error: 'Invalid path',
      stderr: null,
      data: null,
    });
    expect(mockKalamFfi.transferFiles).not.toHaveBeenCalled();
  });

  it('shouldRejectTransferWithEmptyFileList_beforeCallingFfi', async () => {
    const source = new FileExplorerKalamDataSource();
    const onError = jest.fn();

    await source.transferFiles({
      deviceType: 'mtp',
      destination: '/tmp',
      fileList: [],
      direction: 'upload',
      storageId: 1,
      onError,
      onPreprocess: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(onError).toHaveBeenCalledWith({
      error: 'No files selected',
      stderr: null,
      data: null,
    });
    expect(mockKalamFfi.transferFiles).not.toHaveBeenCalled();
  });

  it('shouldMapProgressPayloadFromFfiToTransferContract', async () => {
    const source = new FileExplorerKalamDataSource();
    const onError = jest.fn();
    const onPreprocess = jest.fn();
    const onProgress = jest.fn();
    const onCompleted = jest.fn();
    mockKalamFfi.transferFiles.mockImplementationOnce(
      ({ onProgress: ffiOnProgress, onCompleted: ffiOnCompleted }) => {
        ffiOnProgress({
          fullPath: '/tmp/a.txt',
          elapsedTime: 1000,
          speed: 12,
          totalFiles: 1,
          filesSent: 1,
          filesSentProgress: 100,
          activeFileSize: {
            total: 10,
            sent: 10,
            progress: 100,
          },
          bulkFileSize: {
            total: 10,
            sent: 10,
            progress: 100,
          },
        });
        ffiOnCompleted();

        return Promise.resolve({ data: true, error: null, stderr: null });
      }
    );

    const result = await source.transferFiles({
      deviceType: 'mtp',
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 9,
      onError,
      onPreprocess,
      onProgress,
      onCompleted,
    });

    expect(getFilesPreprocessingBeforeTransferSetting).toHaveBeenCalledWith({
      direction: 'upload',
    });
    expect(mockKalamFfi.transferFiles).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'upload',
        storageId: 9,
        destination: '/tmp',
        preprocessFiles: true,
        sources: ['/tmp/a.txt'],
        onPreprocess,
      })
    );
    expect(onProgress).toHaveBeenCalledWith({
      currentFile: '/tmp/a.txt',
      elapsedTime: '00:00:01',
      speed: 12,
      totalFiles: 1,
      filesSent: 1,
      filesSentProgress: 100,
      totalFileSize: 10,
      totalFileSizeSent: 10,
      totalFileProgress: 100,
      activeFileSize: 10,
      activeFileSizeSent: 10,
      activeFileProgress: 100,
      direction: 'upload',
    });
    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(result).toEqual({ data: true, error: null, stderr: null });
  });

  it('shouldInitializeAndDisposeThroughFfi_whenKalamCallsSucceed', async () => {
    const source = new FileExplorerKalamDataSource();
    const initResult = { data: true, error: null, stderr: null };
    const disposeResult = { data: true, error: null, stderr: null };
    mockKalamFfi.initialize.mockResolvedValueOnce(initResult);
    mockKalamFfi.dispose.mockResolvedValueOnce(disposeResult);

    await expect(source.initialize()).resolves.toBe(initResult);
    await expect(source.dispose()).resolves.toBe(disposeResult);
  });

  it('shouldReturnFallbackEnvelope_whenInitializeThrows', async () => {
    const source = new FileExplorerKalamDataSource();
    const err = new Error('init failed');
    mockKalamFfi.initialize.mockImplementationOnce(() => {
      throw err;
    });

    const result = await source.initialize();

    expect(result).toEqual({
      error: err,
      stderr: null,
      data: null,
    });
  });

  it('shouldReturnFallbackEnvelope_whenDisposeThrows', async () => {
    const source = new FileExplorerKalamDataSource();
    const err = new Error('dispose failed');
    mockKalamFfi.dispose.mockImplementationOnce(() => {
      throw err;
    });

    await expect(source.dispose()).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
  });

  it('shouldTransformStorages_whenKalamListStoragesReturnsArrayData', async () => {
    const source = new FileExplorerKalamDataSource();
    mockKalamFfi.listStorages.mockResolvedValueOnce({
      error: null,
      stderr: null,
      data: [
        {
          Sid: 100,
          Info: { StorageDescription: 'Internal' },
        },
        {
          Sid: 200,
          Info: { StorageDescription: 'SD Card' },
        },
      ],
    });

    const result = await source.listStorages();

    expect(result).toEqual({
      error: null,
      stderr: null,
      data: {
        100: {
          name: 'Internal',
          selected: true,
          info: { StorageDescription: 'Internal' },
        },
        200: {
          name: 'SD Card',
          selected: false,
          info: { StorageDescription: 'SD Card' },
        },
      },
    });
  });

  it('shouldReturnRawStorageResponse_whenKalamListStoragesReturnsErrorOrNoData', async () => {
    const source = new FileExplorerKalamDataSource();
    const errored = { error: 'x', stderr: null, data: null };
    mockKalamFfi.listStorages.mockResolvedValueOnce(errored);

    await expect(source.listStorages()).resolves.toEqual(errored);
  });

  it('shouldReturnFallbackEnvelope_whenKalamListStoragesThrows', async () => {
    const source = new FileExplorerKalamDataSource();
    const err = new Error('list storages exploded');
    mockKalamFfi.listStorages.mockImplementationOnce(() => {
      throw err;
    });

    await expect(source.listStorages()).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
  });

  it('shouldProxyWalkRenameDirectoryAndDeleteCalls_withContractShape', async () => {
    const source = new FileExplorerKalamDataSource();
    const ok = { data: true, error: null, stderr: null };
    mockKalamFfi.walk.mockResolvedValueOnce(ok);
    mockKalamFfi.renameFile.mockResolvedValueOnce(ok);
    mockKalamFfi.makeDirectory.mockResolvedValueOnce(ok);
    mockKalamFfi.deleteFile.mockResolvedValueOnce(ok);

    await expect(
      source.listFiles({ filePath: '/', ignoreHidden: true, storageId: 1 })
    ).resolves.toBe(ok);
    await expect(
      source.renameFile({
        filePath: '/a.txt',
        newFilename: 'b.txt',
        storageId: 1,
      })
    ).resolves.toBe(ok);
    await expect(
      source.makeDirectory({ filePath: '/folder', storageId: 1 })
    ).resolves.toBe(ok);
    await expect(
      source.deleteFiles({ fileList: ['/a.txt'], storageId: 1 })
    ).resolves.toBe(ok);
  });

  it('shouldReturnFallbackEnvelopes_whenKalamProxyMethodsThrow', async () => {
    const source = new FileExplorerKalamDataSource();
    const err = new Error('ffi failed');
    mockKalamFfi.walk.mockImplementationOnce(() => {
      throw err;
    });
    mockKalamFfi.renameFile.mockImplementationOnce(() => {
      throw err;
    });
    mockKalamFfi.makeDirectory.mockImplementationOnce(() => {
      throw err;
    });

    await expect(
      source.listFiles({ filePath: '/', ignoreHidden: true, storageId: 1 })
    ).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
    await expect(
      source.renameFile({ filePath: '/a', newFilename: 'b', storageId: 1 })
    ).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
    await expect(
      source.makeDirectory({ filePath: '/a', storageId: 1 })
    ).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
  });

  it('shouldResolveFilesExistUsingCurrentKalamRules', async () => {
    const source = new FileExplorerKalamDataSource();
    mockKalamFfi.fileExist.mockResolvedValueOnce({
      error: 'err',
      stderr: null,
      data: null,
    });
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(true);

    mockKalamFfi.fileExist.mockResolvedValueOnce({
      error: null,
      stderr: null,
      data: [],
    });
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(true);

    mockKalamFfi.fileExist.mockResolvedValueOnce({
      error: null,
      stderr: null,
      data: [{ exists: false }, { exists: true }],
    });
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(true);

    mockKalamFfi.fileExist.mockResolvedValueOnce({
      error: null,
      stderr: null,
      data: [{ exists: false }],
    });
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(false);
  });

  it('shouldReturnFallbackEnvelope_whenFilesExistThrows', async () => {
    const source = new FileExplorerKalamDataSource();
    const err = new Error('exist check failed');
    mockKalamFfi.fileExist.mockImplementationOnce(() => {
      throw err;
    });

    await expect(source.filesExist({ fileList: ['/a'], storageId: 1 })).resolves.toEqual(
      {
        error: err,
        stderr: null,
        data: null,
      }
    );
  });

  it('shouldHandleDebugReportPaths_usingExecContract', async () => {
    const source = new FileExplorerKalamDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: 'debug-data',
      error: null,
      stderr: null,
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: null,
      data: 'debug-data',
    });

    source._exec.mockResolvedValueOnce({
      data: null,
      error: 'oops',
      stderr: null,
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: 'oops',
      stderr: null,
      data: null,
    });

    source._exec.mockResolvedValueOnce({
      data: null,
      error: null,
      stderr: 'bad',
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: 'bad',
      data: null,
    });
  });

  it('shouldReturnNullDataEnvelope_whenDebugReportThrows', async () => {
    const source = new FileExplorerKalamDataSource();
    jest.spyOn(source, '_exec').mockRejectedValueOnce(new Error('exec failed'));

    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: null,
      data: null,
    });
  });
});
