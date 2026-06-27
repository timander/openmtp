jest.mock('../../../utils/log', () => {
  return {
    log: {
      doLog: jest.fn(),
      error: jest.fn(),
    },
  };
});

import { FileExplorerLocalDataSource } from './FileExplorerLocalDataSource';

describe('FileExplorerLocalDataSource seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldReturnPermissionDeniedForListFiles_whenAccessIsNotGranted', async () => {
    const source = new FileExplorerLocalDataSource();
    jest.spyOn(source, '_requestUsageAccess').mockResolvedValueOnce(false);

    const result = await source.listFiles({
      filePath: '/Users/test/Documents',
      ignoreHidden: true,
    });

    expect(result).toEqual({
      data: null,
      error: 'Permission denied',
    });
  });

  it('shouldReturnPermissionDeniedForRename_whenAccessIsNotGranted', async () => {
    const source = new FileExplorerLocalDataSource();
    jest.spyOn(source, '_requestUsageAccess').mockResolvedValueOnce(false);

    const result = await source.renameFile({
      filePath: '/Users/test/a.txt',
      newFilename: 'b.txt',
    });

    expect(result).toEqual({
      data: null,
      error: 'Permission denied',
    });
  });

  it('shouldReturnNoFilesSelectedForDelete_whenInputListIsEmpty', async () => {
    const source = new FileExplorerLocalDataSource();

    const result = await source.deleteFiles({
      fileList: [],
    });

    expect(result).toEqual({
      error: 'No files selected.',
      stderr: null,
      data: null,
    });
  });

  it('shouldReturnFalseForFilesExist_whenInputListIsInvalidOrEmpty', async () => {
    const source = new FileExplorerLocalDataSource();

    await expect(
      source.filesExist({
        fileList: null,
      })
    ).resolves.toBe(false);
    await expect(
      source.filesExist({
        fileList: [],
      })
    ).resolves.toBe(false);
  });

  it('shouldReturnInvalidPathForMakeDirectory_whenPathIsMissing', async () => {
    const source = new FileExplorerLocalDataSource();

    const result = await source.makeDirectory({
      filePath: null,
    });

    expect(result).toEqual({
      error: 'Invalid path.',
      stderr: null,
      data: null,
    });
  });
});
