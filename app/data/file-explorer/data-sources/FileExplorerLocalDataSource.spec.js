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

  it('shouldHandleListFilesFailureAndSuccessContracts_withAccessGranted', async () => {
    const source = new FileExplorerLocalDataSource();
    jest.spyOn(source, '_requestUsageAccess').mockResolvedValue(true);
    const fs = require('fs');
    const path = require('path');
    const os = require('os');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'openmtp-local-'));
    const tmpFile = path.join(tmpRoot, 'a.txt');
    fs.writeFileSync(tmpFile, 'abc');
    source.readdir = jest.fn().mockResolvedValueOnce(['a.txt']);
    jest.spyOn(source, '_getSymlinkInfo').mockResolvedValueOnce({
      isFolder: false,
      symlink: null,
    });

    const ok = await source.listFiles({
      filePath: tmpRoot,
      ignoreHidden: false,
    });
    expect(ok.error).toBeNull();
    expect(ok.data[0].name).toBe('a.txt');

    source.readdir = jest.fn().mockRejectedValueOnce(new Error('readdir failed'));
    const fail = await source.listFiles({
      filePath: '/tmp',
      ignoreHidden: false,
    });
    expect(fail.data).toBeNull();
    expect(fail.error).toBeTruthy();
    fs.unlinkSync(tmpFile);
    fs.rmdirSync(tmpRoot);
  });

  it('shouldHandleRenameDeleteAndMkdirSuccessAndErrorPaths', async () => {
    const source = new FileExplorerLocalDataSource();
    jest.spyOn(source, '_requestUsageAccess').mockResolvedValue(true);
    jest.spyOn(source, '_rename').mockResolvedValueOnce({ error: null });
    jest.spyOn(source, '_delete').mockResolvedValueOnce({ error: null });
    jest.spyOn(source, '_mkdir').mockResolvedValueOnce({ error: null });

    await expect(
      source.renameFile({ filePath: '/tmp/a', newFilename: 'b' })
    ).resolves.toEqual({ error: null, stderr: null, data: true });
    await expect(source.deleteFiles({ fileList: ['/tmp/a'] })).resolves.toEqual({
      error: null,
      stderr: null,
      data: true,
    });
    await expect(source.makeDirectory({ filePath: '/tmp/folder' })).resolves.toEqual(
      { error: null, stderr: null, data: true }
    );

    source._rename.mockResolvedValueOnce({ error: new Error('rename') });
    await expect(
      source.renameFile({ filePath: '/tmp/a', newFilename: 'b' })
    ).resolves.toEqual({
      error: expect.any(Error),
      stderr: null,
      data: false,
    });

    source._delete.mockResolvedValueOnce({ error: new Error('delete') });
    await expect(source.deleteFiles({ fileList: ['/tmp/a'] })).resolves.toEqual({
      error: expect.any(Error),
      stderr: null,
      data: false,
    });

    source._mkdir.mockResolvedValueOnce({ error: new Error('mkdir') });
    await expect(source.makeDirectory({ filePath: '/tmp/folder' })).resolves.toEqual({
      error: expect.any(Error),
      stderr: null,
      data: false,
    });
  });

  it('shouldEvaluateFilesExistAcrossPermissionAndPresenceBranches', async () => {
    const source = new FileExplorerLocalDataSource();
    const fs = require('fs');
    const path = require('path');
    const os = require('os');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'openmtp-exists-'));
    const existing = path.join(tmpRoot, 'exists.txt');
    const missing = path.join(tmpRoot, 'missing.txt');
    fs.writeFileSync(existing, 'x');

    jest
      .spyOn(source, '_requestUsageAccess')
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);

    await expect(
      source.filesExist({
        fileList: [existing],
      })
    ).resolves.toEqual({
      data: null,
      error: 'Permission denied',
    });

    await expect(
      source.filesExist({
        fileList: [existing],
      })
    ).resolves.toBe(true);

    await expect(
      source.filesExist({
        fileList: [missing],
      })
    ).resolves.toBe(false);
    fs.unlinkSync(existing);
    fs.rmdirSync(tmpRoot);
  });

  it('shouldRunPrivateFileOpsHelpers_withCurrentEnvelopes', async () => {
    const source = new FileExplorerLocalDataSource();
    const fs = require('fs');
    const path = require('path');
    const os = require('os');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'openmtp-local-ops-'));
    const src = path.join(tmpRoot, 'a.txt');
    const dst = path.join(tmpRoot, 'b.txt');
    fs.writeFileSync(src, 'abc');

    await expect(
      source._rename({
        filePath: src,
        newFilename: 'b.txt',
      })
    ).resolves.toEqual({
      data: null,
      stderr: null,
      error: null,
    });
    expect(fs.existsSync(dst)).toBe(true);

    await expect(
      source._mkdir({
        filePath: path.join(tmpRoot, 'folder'),
      })
    ).resolves.toEqual(
      expect.objectContaining({
        stderr: null,
        error: null,
      })
    );

    await expect(source._delete(dst)).resolves.toEqual({
      data: null,
      stderr: null,
      error: null,
    });

    fs.rmdirSync(path.join(tmpRoot, 'folder'));
    fs.rmdirSync(tmpRoot);
  });

  it('shouldShortCircuitUsageAccessPrompt_whenOsPermissionCheckIsUnsupported', async () => {
    const source = new FileExplorerLocalDataSource();
    const macosVersion = require('macos-version');
    const osSpy = jest
      .spyOn(macosVersion, 'isGreaterThanOrEqualTo')
      .mockReturnValueOnce(false);

    await expect(
      source._requestUsageAccess({
        filePath: '/Users/test/Documents',
      })
    ).resolves.toBe(true);
    osSpy.mockRestore();
  });

  it('shouldEvaluateMacPermissionPromptsByPath_whenOsPermissionCheckIsSupported', async () => {
    const source = new FileExplorerLocalDataSource();
    const macosVersion = require('macos-version');
    const { PATHS } = require('../../../constants/paths');
    const osSpy = jest
      .spyOn(macosVersion, 'isGreaterThanOrEqualTo')
      .mockReturnValue(true);

    jest.doMock(
      'node-mac-permissions',
      () => ({
        askForFoldersAccess: jest
          .fn()
          .mockResolvedValueOnce('authorized')
          .mockResolvedValueOnce('denied')
          .mockResolvedValueOnce('authorized'),
        askForPhotosAccess: jest.fn().mockResolvedValueOnce('authorized'),
      }),
      { virtual: true }
    );

    await expect(
      source._requestUsageAccess({
        filePath: `${PATHS.desktopDir}/a`,
      })
    ).resolves.toBe(true);
    await expect(
      source._requestUsageAccess({
        filePath: `${PATHS.downloadsDir}/a`,
      })
    ).resolves.toBe(false);
    await expect(
      source._requestUsageAccess({
        filePath: `${PATHS.documentsDir}/a`,
      })
    ).resolves.toBe(true);
    await expect(
      source._requestUsageAccess({
        filePath: `${PATHS.picturesDir}/a`,
      })
    ).resolves.toBe(true);

    osSpy.mockRestore();
  });

  it('shouldReturnTrueWhenPermissionApiDoesNotApplyToPath', async () => {
    const source = new FileExplorerLocalDataSource();
    const macosVersion = require('macos-version');
    const osSpy = jest
      .spyOn(macosVersion, 'isGreaterThanOrEqualTo')
      .mockReturnValue(true);

    jest.doMock(
      'node-mac-permissions',
      () => ({
        askForFoldersAccess: jest.fn(),
        askForPhotosAccess: jest.fn(),
      }),
      { virtual: true }
    );

    await expect(
      source._requestUsageAccess({
        filePath: '/tmp/not-a-protected-path',
      })
    ).resolves.toBe(true);

    osSpy.mockRestore();
  });

  it('shouldReturnFallbackEnvelopes_whenLocalOperationsThrow', async () => {
    const source = new FileExplorerLocalDataSource();
    const err = new Error('boom');

    jest.spyOn(source, '_requestUsageAccess').mockImplementation(() => {
      throw err;
    });

    await expect(
      source.listFiles({ filePath: '/tmp', ignoreHidden: false })
    ).resolves.toEqual({ error: err, data: null });
    await expect(
      source.renameFile({ filePath: '/tmp/a', newFilename: 'b' })
    ).resolves.toEqual({ error: err, stderr: null, data: false });
    await expect(source.deleteFiles({ fileList: ['/tmp/a'] })).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
    await expect(source.makeDirectory({ filePath: '/tmp/f' })).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
    await expect(source.filesExist({ fileList: ['/tmp/a'] })).resolves.toBe(false);
  });
});
