const mockKalamFfi = {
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
});
