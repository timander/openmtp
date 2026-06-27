const mockLegacyDataSource = {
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
const mockKalamDataSource = {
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
const mockLocalDataSource = {
  listFiles: jest.fn(),
  renameFile: jest.fn(),
  deleteFiles: jest.fn(),
  makeDirectory: jest.fn(),
  filesExist: jest.fn(),
};

jest.mock('../data-sources/FileExplorerLegacyDataSource', () => {
  return {
    FileExplorerLegacyDataSource: jest.fn(() => mockLegacyDataSource),
  };
});

jest.mock('../data-sources/FileExplorerKalamDataSource', () => {
  return {
    FileExplorerKalamDataSource: jest.fn(() => mockKalamDataSource),
  };
});

jest.mock('../data-sources/FileExplorerLocalDataSource', () => {
  return {
    FileExplorerLocalDataSource: jest.fn(() => mockLocalDataSource),
  };
});

jest.mock('../../../helpers/settings', () => {
  return {
    getMtpModeSetting: jest.fn(() => 'kalam'),
  };
});

import { DEVICE_TYPE, MTP_MODE } from '../../../enums';
import { getMtpModeSetting } from '../../../helpers/settings';
import { FileExplorerRepository } from './FileExplorerRepository';

describe('FileExplorerRepository seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldRouteInitializeToKalamDataSource_whenMtpModeIsKalam', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    const expected = { data: true, error: null, stderr: null };
    mockKalamDataSource.initialize.mockResolvedValueOnce(expected);
    const repository = new FileExplorerRepository();

    const result = await repository.initialize({ deviceType: DEVICE_TYPE.mtp });

    expect(result).toBe(expected);
    expect(mockKalamDataSource.initialize).toHaveBeenCalledTimes(1);
  });

  it('shouldThrowForMtpInitialize_whenMtpModeIsLegacy', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    const repository = new FileExplorerRepository();

    await expect(
      repository.initialize({ deviceType: DEVICE_TYPE.mtp })
    ).rejects.toBe('initialize for MTP_MODE.legacy is unimplemented');
  });

  it('shouldRouteDisposeToKalamDataSource_whenMtpModeIsKalam', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    const expected = { data: true, error: null, stderr: null };
    mockKalamDataSource.dispose.mockResolvedValueOnce(expected);
    const repository = new FileExplorerRepository();

    const result = await repository.dispose({ deviceType: DEVICE_TYPE.mtp });

    expect(result).toBe(expected);
    expect(mockKalamDataSource.dispose).toHaveBeenCalledTimes(1);
  });

  it('shouldReturnUndefinedForLegacyDispose_whenMtpModeIsLegacy', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    const repository = new FileExplorerRepository();

    const result = await repository.dispose({ deviceType: DEVICE_TYPE.mtp });

    expect(result).toBeUndefined();
  });

  it('shouldRouteListStoragesBasedOnMode_whenListingMtpStorages', async () => {
    const repository = new FileExplorerRepository();
    const legacyResult = { data: { 1: { name: 'Legacy' } }, error: null, stderr: null };
    const kalamResult = { data: { 2: { name: 'Kalam' } }, error: null, stderr: null };
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.listStorages.mockResolvedValueOnce(legacyResult);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.listStorages.mockResolvedValueOnce(kalamResult);

    const resultLegacy = await repository.listStorages({
      deviceType: DEVICE_TYPE.mtp,
    });
    const resultKalam = await repository.listStorages({
      deviceType: DEVICE_TYPE.mtp,
    });

    expect(resultLegacy).toBe(legacyResult);
    expect(resultKalam).toBe(kalamResult);
  });

  it('shouldRouteListFilesBasedOnDeviceAndMode_whenListingFiles', async () => {
    const repository = new FileExplorerRepository();
    const mtpLegacyResult = { data: ['legacy-file'], error: null, stderr: null };
    const mtpKalamResult = { data: ['kalam-file'], error: null, stderr: null };
    const localResult = { data: ['local-file'], error: null };
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.listFiles.mockResolvedValueOnce(mtpLegacyResult);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.listFiles.mockResolvedValueOnce(mtpKalamResult);
    mockLocalDataSource.listFiles.mockResolvedValueOnce(localResult);

    const legacy = await repository.listFiles({
      deviceType: DEVICE_TYPE.mtp,
      filePath: '/',
      ignoreHidden: false,
      storageId: 1,
    });
    const kalam = await repository.listFiles({
      deviceType: DEVICE_TYPE.mtp,
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });
    const local = await repository.listFiles({
      deviceType: DEVICE_TYPE.local,
      filePath: '/Users/test',
      ignoreHidden: true,
    });

    expect(legacy).toBe(mtpLegacyResult);
    expect(kalam).toBe(mtpKalamResult);
    expect(local).toBe(localResult);
  });

  it('shouldRouteMutatingOperationsToExpectedDataSources', async () => {
    const repository = new FileExplorerRepository();
    const ok = { data: true, error: null, stderr: null };
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.renameFile.mockResolvedValueOnce(ok);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.deleteFiles.mockResolvedValueOnce(ok);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.makeDirectory.mockResolvedValueOnce(ok);
    mockLocalDataSource.renameFile.mockResolvedValueOnce(ok);
    mockLocalDataSource.deleteFiles.mockResolvedValueOnce(ok);
    mockLocalDataSource.makeDirectory.mockResolvedValueOnce(ok);

    await expect(
      repository.renameFile({
        deviceType: DEVICE_TYPE.mtp,
        filePath: '/a',
        newFilename: 'b',
        storageId: 1,
      })
    ).resolves.toBe(ok);
    await expect(
      repository.deleteFiles({
        deviceType: DEVICE_TYPE.mtp,
        fileList: ['/a'],
        storageId: 1,
      })
    ).resolves.toBe(ok);
    await expect(
      repository.makeDirectory({
        deviceType: DEVICE_TYPE.mtp,
        filePath: '/folder',
        storageId: 1,
      })
    ).resolves.toBe(ok);
    await expect(
      repository.renameFile({
        deviceType: DEVICE_TYPE.local,
        filePath: '/a',
        newFilename: 'b',
      })
    ).resolves.toBe(ok);
    await expect(
      repository.deleteFiles({
        deviceType: DEVICE_TYPE.local,
        fileList: ['/a'],
      })
    ).resolves.toBe(ok);
    await expect(
      repository.makeDirectory({
        deviceType: DEVICE_TYPE.local,
        filePath: '/folder',
      })
    ).resolves.toBe(ok);
  });

  it('shouldRouteFilesExistBasedOnDeviceAndMode_whenCheckingExistence', async () => {
    const repository = new FileExplorerRepository();
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.filesExist.mockResolvedValueOnce(true);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.filesExist.mockResolvedValueOnce(false);
    mockLocalDataSource.filesExist.mockResolvedValueOnce(true);

    await expect(
      repository.filesExist({
        deviceType: DEVICE_TYPE.mtp,
        fileList: ['/a'],
        storageId: 1,
      })
    ).resolves.toBe(true);
    await expect(
      repository.filesExist({
        deviceType: DEVICE_TYPE.mtp,
        fileList: ['/a'],
        storageId: 1,
      })
    ).resolves.toBe(false);
    await expect(
      repository.filesExist({
        deviceType: DEVICE_TYPE.local,
        fileList: ['/a'],
      })
    ).resolves.toBe(true);
  });

  it('shouldRouteTransferFilesByMtpMode_andThrowForLocalTransfer', () => {
    const repository = new FileExplorerRepository();
    const callbacks = {
      onError: jest.fn(),
      onPreprocess: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    };
    const transferResult = Promise.resolve({
      data: true,
      error: null,
      stderr: null,
    });
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.transferFiles.mockReturnValueOnce(transferResult);

    const result = repository.transferFiles({
      deviceType: DEVICE_TYPE.mtp,
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 1,
      ...callbacks,
    });

    expect(result).toBe(transferResult);
    expect(() =>
      repository.transferFiles({
        deviceType: DEVICE_TYPE.local,
        destination: '/tmp',
        fileList: [],
        direction: 'upload',
        ...callbacks,
      })
    ).toThrow('transferFiles for deviceType=DEVICE_TYPE.local is unimplemented');
  });

  it('shouldRouteTransferFilesToKalam_whenMtpModeIsUnknownFallback', () => {
    const repository = new FileExplorerRepository();
    const callbacks = {
      onError: jest.fn(),
      onPreprocess: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    };
    const transferResult = Promise.resolve({
      data: true,
      error: null,
      stderr: null,
    });
    getMtpModeSetting.mockReturnValueOnce('mystery-mode');
    mockKalamDataSource.transferFiles.mockReturnValueOnce(transferResult);

    const result = repository.transferFiles({
      deviceType: DEVICE_TYPE.mtp,
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 11,
      ...callbacks,
    });

    expect(result).toBe(transferResult);
    expect(mockKalamDataSource.transferFiles).toHaveBeenCalledWith({
      deviceType: DEVICE_TYPE.mtp,
      destination: '/tmp',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 11,
      onError: callbacks.onError,
      onProgress: callbacks.onProgress,
      onCompleted: callbacks.onCompleted,
      onPreprocess: callbacks.onPreprocess,
    });
  });

  it('shouldRouteFetchDebugReportBasedOnMtpMode_andThrowForLocal', async () => {
    const repository = new FileExplorerRepository();
    const legacyResult = { data: 'legacy-debug', error: null, stderr: null };
    const kalamResult = { data: 'kalam-debug', error: null, stderr: null };
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    mockLegacyDataSource.fetchDebugReport.mockResolvedValueOnce(legacyResult);
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    mockKalamDataSource.fetchDebugReport.mockResolvedValueOnce(kalamResult);

    await expect(
      repository.fetchDebugReport({ deviceType: DEVICE_TYPE.mtp })
    ).resolves.toBe(legacyResult);
    await expect(
      repository.fetchDebugReport({ deviceType: DEVICE_TYPE.mtp })
    ).resolves.toBe(kalamResult);
    await expect(
      repository.fetchDebugReport({ deviceType: DEVICE_TYPE.local })
    ).rejects.toBe('fetchDebugReport for deviceType=DEVICE_TYPE.local is unimplemented');
  });

  it('shouldThrowBeforeDatasourceCall_whenMtpStorageIdIsInvalid', async () => {
    getMtpModeSetting.mockReturnValue(MTP_MODE.kalam);
    const repository = new FileExplorerRepository();

    await expect(
      repository.listFiles({
        deviceType: DEVICE_TYPE.mtp,
        filePath: '/',
        ignoreHidden: true,
        storageId: '1',
      })
    ).rejects.toThrow();

    expect(mockKalamDataSource.listFiles).not.toHaveBeenCalled();
    expect(mockLegacyDataSource.listFiles).not.toHaveBeenCalled();
  });
});
