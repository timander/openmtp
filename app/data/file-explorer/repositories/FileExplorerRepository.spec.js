const mockLegacyDataSource = {
  listFiles: jest.fn(),
  transferFiles: jest.fn(),
};
const mockKalamDataSource = {
  listFiles: jest.fn(),
  transferFiles: jest.fn(),
};
const mockLocalDataSource = {
  listFiles: jest.fn(),
  transferFiles: jest.fn(),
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

  it('shouldRouteMtpListFilesToKalamDataSource_whenMtpModeIsKalam', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.kalam);
    const expected = { data: ['a'], error: null, stderr: null };
    mockKalamDataSource.listFiles.mockResolvedValueOnce(expected);
    const repository = new FileExplorerRepository();

    const result = await repository.listFiles({
      deviceType: DEVICE_TYPE.mtp,
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });

    expect(mockKalamDataSource.listFiles).toHaveBeenCalledWith({
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });
    expect(result).toBe(expected);
  });

  it('shouldRouteMtpListFilesToLegacyDataSource_whenMtpModeIsLegacy', async () => {
    getMtpModeSetting.mockReturnValueOnce(MTP_MODE.legacy);
    const expected = { data: ['b'], error: null, stderr: null };
    mockLegacyDataSource.listFiles.mockResolvedValueOnce(expected);
    const repository = new FileExplorerRepository();

    const result = await repository.listFiles({
      deviceType: DEVICE_TYPE.mtp,
      filePath: '/DCIM',
      ignoreHidden: false,
      storageId: 2,
    });

    expect(mockLegacyDataSource.listFiles).toHaveBeenCalledWith({
      filePath: '/DCIM',
      ignoreHidden: false,
      storageId: 2,
    });
    expect(result).toBe(expected);
  });

  it('shouldRouteLocalListFilesToLocalDataSource_whenDeviceTypeIsLocal', async () => {
    const expected = { data: [], error: null };
    mockLocalDataSource.listFiles.mockResolvedValueOnce(expected);
    const repository = new FileExplorerRepository();

    const result = await repository.listFiles({
      deviceType: DEVICE_TYPE.local,
      filePath: '/Users/test',
      ignoreHidden: true,
    });

    expect(mockLocalDataSource.listFiles).toHaveBeenCalledWith({
      filePath: '/Users/test',
      ignoreHidden: true,
    });
    expect(result).toBe(expected);
  });

  it('shouldThrowForLocalTransferFiles_whenOperationIsUnimplemented', () => {
    const repository = new FileExplorerRepository();

    expect(() =>
      repository.transferFiles({
        deviceType: DEVICE_TYPE.local,
        destination: '/tmp',
        fileList: [],
        direction: 'upload',
        onError: () => {},
        onPreprocess: () => {},
        onProgress: () => {},
        onCompleted: () => {},
      })
    ).toThrow('transferFiles for deviceType=DEVICE_TYPE.local is unimplemented');
  });
});
