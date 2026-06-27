jest.mock('../../../utils/log', () => {
  return {
    log: {
      doLog: jest.fn(),
      error: jest.fn(),
    },
  };
});

import { FileExplorerLegacyDataSource } from './FileExplorerLegacyDataSource';

describe('FileExplorerLegacyDataSource seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldRejectTransferWithInvalidDestination_beforeBuildingCommands', async () => {
    const source = new FileExplorerLegacyDataSource();
    const onError = jest.fn();
    const transferSpy = jest.spyOn(source, '_transferFiles');

    await source.transferFiles({
      destination: null,
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 3,
      onError,
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(onError).toHaveBeenCalledWith({
      error: 'Invalid path',
      stderr: null,
      data: null,
    });
    expect(transferSpy).not.toHaveBeenCalled();
  });

  it('shouldRejectTransferWithEmptyFileList_beforeBuildingCommands', async () => {
    const source = new FileExplorerLegacyDataSource();
    const onError = jest.fn();
    const transferSpy = jest.spyOn(source, '_transferFiles');

    await source.transferFiles({
      destination: '/tmp',
      fileList: [],
      direction: 'upload',
      storageId: 3,
      onError,
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(onError).toHaveBeenCalledWith({
      error: 'No files selected',
      stderr: null,
      data: null,
    });
    expect(transferSpy).not.toHaveBeenCalled();
  });

  it('shouldBuildDownloadCommandsFromContractInputs_whenDirectionIsDownload', async () => {
    const source = new FileExplorerLegacyDataSource();
    const transferSpy = jest
      .spyOn(source, '_transferFiles')
      .mockResolvedValueOnce({ data: true, error: null, stderr: null });

    const result = await source.transferFiles({
      destination: '/tmp/downloads',
      fileList: ['/storage/emulated/0/DCIM/a.jpg'],
      direction: 'download',
      storageId: 42,
      onError: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    const cmd = transferSpy.mock.calls[0][0].cmdArgs[0];

    expect(cmd).toContain('storage 42');
    expect(cmd).toContain('get');
    expect(cmd).toContain('a.jpg');
    expect(result).toEqual({ data: true, error: null, stderr: null });
  });

  it('shouldBuildUploadCommandsFromContractInputs_whenDirectionIsUpload', async () => {
    const source = new FileExplorerLegacyDataSource();
    const transferSpy = jest
      .spyOn(source, '_transferFiles')
      .mockResolvedValueOnce({ data: true, error: null, stderr: null });

    const result = await source.transferFiles({
      destination: '/storage/emulated/0/Download',
      fileList: ['/tmp/a.txt'],
      direction: 'upload',
      storageId: 7,
      onError: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    const cmd = transferSpy.mock.calls[0][0].cmdArgs[0];

    expect(cmd).toContain('storage 7');
    expect(cmd).toContain('put');
    expect(cmd).toContain('a.txt');
    expect(result).toEqual({ data: true, error: null, stderr: null });
  });
});
