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

  it('shouldBuildExactDownloadCommandsForMultipleFiles_withEscapedDestination', async () => {
    const source = new FileExplorerLegacyDataSource();
    const transferSpy = jest
      .spyOn(source, '_transferFiles')
      .mockResolvedValueOnce({ data: true, error: null, stderr: null });

    await source.transferFiles({
      destination: '/tmp/Downloads Folder',
      fileList: ['/storage/emulated/0/DCIM/a photo.jpg', '/storage/emulated/0/DCIM/b.png'],
      direction: 'download',
      storageId: 5,
      onError: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(transferSpy).toHaveBeenCalledWith({
      cmdArgs: [
        '-e "storage 5" "get \\"/storage/emulated/0/DCIM/a photo.jpg\\" \\"/tmp/Downloads Folder/a photo.jpg\\""',
        '-e "storage 5" "get \\"/storage/emulated/0/DCIM/b.png\\" \\"/tmp/Downloads Folder/b.png\\""',
      ],
      onError: expect.any(Function),
      onProgress: expect.any(Function),
      onCompleted: expect.any(Function),
    });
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

  it('shouldBuildExactUploadCommandWithEscapedSourceAndDestination', async () => {
    const source = new FileExplorerLegacyDataSource();
    const transferSpy = jest
      .spyOn(source, '_transferFiles')
      .mockResolvedValueOnce({ data: true, error: null, stderr: null });

    await source.transferFiles({
      destination: '/storage/emulated/0/My Folder',
      fileList: ['/tmp/with "quote".txt'],
      direction: 'upload',
      storageId: 9,
      onError: jest.fn(),
      onProgress: jest.fn(),
      onCompleted: jest.fn(),
    });

    expect(transferSpy).toHaveBeenCalledWith({
      cmdArgs: [
        '-e "storage 9" "put \\"/tmp/with \\\\\\"quote\\\\\\".txt\\" \\"/storage/emulated/0/My Folder\\""',
      ],
      onError: expect.any(Function),
      onProgress: expect.any(Function),
      onCompleted: expect.any(Function),
    });
  });

  it('shouldEscapeShellInput_whenPathsContainQuotesAndBackslashes', () => {
    const source = new FileExplorerLegacyDataSource();
    const escaped = source._escapeShellMtp('C:\\tmp\\"x"');

    expect(escaped).toContain('\\');
    expect(escaped).toContain('\\"');
  });

  it('shouldIdentifyJunkAndSelectedStorageLines_usingLineIndexRules', () => {
    const source = new FileExplorerLegacyDataSource();

    expect(source._filterOutMtpLines('selected storage 1', 0)).toBe(true);
    expect(source._filterOutMtpLines('selected storage 1', 2)).toBe(false);
    expect(source._filterOutMtpLines('Device::Find failed', 0)).toBe(true);
    expect(source._filterOutMtpLines('normal payload line', 0)).toBe(false);
  });

  it('shouldReturnStorageErrorEnvelope_whenStorageListCommandFails', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: null,
      error: 'boom',
      stderr: 'failed',
    });

    await expect(source.listStorages()).resolves.toEqual({
      error: 'boom',
      stderr: 'failed',
      data: null,
    });
  });

  it('shouldParseStorageListOutputIntoStorageMap_whenStorageListSucceeds', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: `Storage 100: Description: Internal
Storage 200: Description: SD Card
`,
      error: null,
      stderr: null,
    });

    const result = await source.listStorages();

    expect(result.error).toBeNull();
    expect(result.stderr).toBeNull();
    expect(result.data[100].name).toBe('Internal');
    expect(result.data[200].name).toBe('SD Card');
  });

  it('shouldCurrentlyReturnEmptyStorageMap_whenStorageOutputContainsNoParseableRows', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: 'selected storage 1\n\n',
      error: null,
      stderr: null,
    });

    await expect(source.listStorages()).resolves.toEqual({
      data: {},
      error: null,
      stderr: null,
    });
  });

  it('shouldParseListFilesAndFilterHiddenEntries_whenRequested', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: `: listing
foo 123 3001 2024-01-02 03:04:05  My Folder
bar 456 3000 2024-01-02 03:04:05  .hidden
bar 456 3000 2024-01-02 03:04:05  file.txt
`,
      error: null,
      stderr: null,
    });

    const result = await source.listFiles({
      filePath: '/',
      ignoreHidden: true,
      storageId: 1,
    });

    expect(result.error).toBeNull();
    expect(result.stderr).toBeNull();
    expect(result.data.map((a) => a.name)).toEqual(
      expect.arrayContaining(['My Folder', 'file.txt'])
    );
    expect(result.data.map((a) => a.name)).not.toContain('.hidden');
  });

  it('shouldIgnoreMalformedAndDuplicateRows_whenParsingLegacyListFiles', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: `malformed output
foo 123 3000 2024-01-02 03:04:05  same.txt
foo 123 3000 2024-01-02 03:04:05  same.txt
foo 123 3001 2024-01-02 03:04:05  folder
`,
      error: null,
      stderr: null,
    });

    const result = await source.listFiles({
      filePath: '/root',
      ignoreHidden: false,
      storageId: 1,
    });

    expect(result.data).toEqual([
      {
        name: 'same.txt',
        path: '/root/same.txt',
        extension: '.txt',
        size: null,
        isFolder: false,
        dateAdded: '03:04:05 undefined',
      },
      {
        name: 'folder',
        path: '/root/folder',
        extension: null,
        size: null,
        isFolder: true,
        dateAdded: '03:04:05 undefined',
      },
    ]);
  });

  it('shouldHandleRenameDeleteAndMkdirErrorAndSuccessPaths', async () => {
    const source = new FileExplorerLegacyDataSource();
    const execSpy = jest.spyOn(source, '_exec');

    await expect(
      source.renameFile({ filePath: null, newFilename: 'x', storageId: 1 })
    ).resolves.toEqual({
      error: 'No files selected.',
      stderr: null,
      data: null,
    });

    execSpy.mockResolvedValueOnce({ error: 'x', stderr: 'y' });
    await expect(
      source.renameFile({ filePath: '/a', newFilename: 'b', storageId: 1 })
    ).resolves.toEqual({ error: 'x', stderr: 'y', data: false });

    execSpy.mockResolvedValueOnce({ error: null, stderr: null });
    await expect(
      source.renameFile({ filePath: '/a', newFilename: 'b', storageId: 1 })
    ).resolves.toEqual({ error: null, stderr: null, data: true });

    await expect(
      source.deleteFiles({ fileList: [], storageId: 1 })
    ).resolves.toEqual({
      error: 'No files selected.',
      stderr: null,
      data: null,
    });

    execSpy.mockResolvedValueOnce({ error: null, stderr: null });
    await expect(
      source.deleteFiles({ fileList: ['/a'], storageId: 1 })
    ).resolves.toEqual({ error: null, stderr: null, data: true });

    await expect(
      source.makeDirectory({ filePath: null, storageId: 1 })
    ).resolves.toEqual({
      error: 'Invalid path.',
      stderr: null,
      data: null,
    });

    execSpy.mockResolvedValueOnce({ error: 'bad', stderr: 'bad' });
    await expect(
      source.makeDirectory({ filePath: '/folder', storageId: 1 })
    ).resolves.toEqual({ error: 'bad', stderr: 'bad', data: false });
  });

  it('shouldEvaluateFileExistenceUsingCurrentLegacyRules', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_checkMtpFileExists').mockResolvedValue(false);
    await expect(source.filesExist({ fileList: null, storageId: 1 })).resolves.toBe(
      false
    );
    await expect(source.filesExist({ fileList: [], storageId: 1 })).resolves.toBe(
      false
    );

    source._checkMtpFileExists.mockResolvedValue(true);
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(true);

    source._checkMtpFileExists.mockResolvedValue(false);
    await expect(
      source.filesExist({ fileList: ['/a'], storageId: 1 })
    ).resolves.toBe(false);
  });

  it('shouldShortCircuitFilesExistAfterFirstMatch_andStopFurtherChecks', async () => {
    const source = new FileExplorerLegacyDataSource();
    const existsSpy = jest
      .spyOn(source, '_checkMtpFileExists')
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    await expect(
      source.filesExist({
        fileList: ['/a', '/b', '/c'],
        storageId: 7,
      })
    ).resolves.toBe(true);
    expect(existsSpy).toHaveBeenCalledTimes(2);
    expect(existsSpy).toHaveBeenNthCalledWith(1, '/a', 7);
    expect(existsSpy).toHaveBeenNthCalledWith(2, '/b', 7);
  });

  it('shouldEvaluateEveryInputPath_whenNoLegacyFilesExist', async () => {
    const source = new FileExplorerLegacyDataSource();
    const existsSpy = jest
      .spyOn(source, '_checkMtpFileExists')
      .mockResolvedValue(false);

    await expect(
      source.filesExist({
        fileList: ['/a', '/b', '/c'],
        storageId: 3,
      })
    ).resolves.toBe(false);

    expect(existsSpy).toHaveBeenCalledTimes(3);
    expect(existsSpy).toHaveBeenNthCalledWith(1, '/a', 3);
    expect(existsSpy).toHaveBeenNthCalledWith(2, '/b', 3);
    expect(existsSpy).toHaveBeenNthCalledWith(3, '/c', 3);
  });

  it('shouldHandleDebugReportFetchPaths_withSuccessAndErrorContracts', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_exec').mockResolvedValueOnce({
      data: 'debug',
      error: null,
      stderr: null,
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: null,
      data: 'debug',
    });

    source._exec.mockResolvedValueOnce({
      data: null,
      error: 'e',
      stderr: null,
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: 'e',
      stderr: null,
      data: null,
    });

    source._exec.mockResolvedValueOnce({
      data: null,
      error: null,
      stderr: 's',
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: 's',
      data: null,
    });
  });

  it('shouldFilterJunkBuffersAndShapeExecResponses_usingCurrentRules', async () => {
    const source = new FileExplorerLegacyDataSource();
    const cleaned = source._cleanJunkMtpError({
      error: `Device::Find failed\nerror: bad`,
      stderr: `\nerror: stderr`,
      stdout: 'ok',
    });

    expect(cleaned.filteredStdout).toBe('ok');
    expect(cleaned.filteredError.join('')).toContain('error: bad');
    expect(cleaned.filteredStderr.join('')).toContain('error: stderr');

    source.execPromise = jest.fn((_, cb) => cb(null, 'out', ''));
    await expect(source._exec('cmd')).resolves.toEqual({
      data: 'out',
      stderr: null,
      error: null,
    });

    source.execPromise = jest.fn((_, cb) => cb('x', 'out', 'y'));
    await expect(source._execNoCatch('cmd')).resolves.toEqual({
      data: 'out',
      stderr: 'y',
      error: 'x',
    });
  });

  it('shouldJoinFilteredErrorChannels_whenExecContainsNonJunkErrors', async () => {
    const source = new FileExplorerLegacyDataSource();
    source.execPromise = jest.fn((_, cb) =>
      cb(
        'Device::Find failed\nerror: boom',
        'out',
        'iocreateplugininterfaceforservice\nstderr: bad'
      )
    );

    await expect(source._exec('cmd')).resolves.toEqual({
      data: 'out',
      error: 'error: boom',
      stderr: 'stderr: bad',
    });
  });

  it('shouldHandleTransferSpawnProgressAndErrorStreams_withCurrentContracts', async () => {
    jest.useFakeTimers();
    const childProcess = require('child_process');
    const source = new FileExplorerLegacyDataSource();
    const onError = jest.fn();
    const onProgress = jest.fn();
    const onCompleted = jest.fn();
    const stdoutHandlers = {};
    const stderrHandlers = {};
    const cmdHandlers = {};

    jest.spyOn(childProcess, 'spawn').mockReturnValueOnce({
      stdout: {
        on: jest.fn((event, cb) => {
          stdoutHandlers[event] = cb;
        }),
      },
      stderr: {
        on: jest.fn((event, cb) => {
          stderrHandlers[event] = cb;
        }),
      },
      on: jest.fn((event, cb) => {
        cmdHandlers[event] = cb;
      }),
    });

    const result = await source._transferFiles({
      cmdArgs: ['-e "storage 1" "get \\"/a\\" \\"/tmp/a\\""'],
      onError,
      onProgress,
      onCompleted,
    });

    stdoutHandlers.data(':progress /storage/a.txt 5 10');
    jest.advanceTimersByTime(1000);
    stderrHandlers.data('fatal error');
    cmdHandlers.exit();
    jest.advanceTimersByTime(1000);

    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        currentFile: '/storage/a.txt',
        activeFileSize: 10,
        activeFileSizeSent: 5,
      })
    );
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        data: null,
      })
    );
    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ error: null, stderr: null, data: true });
    jest.useRealTimers();
  });

  it('shouldIgnoreJunkTransferStderrWithoutCallingOnError', async () => {
    jest.useFakeTimers();
    const childProcess = require('child_process');
    const source = new FileExplorerLegacyDataSource();
    const onError = jest.fn();
    const onProgress = jest.fn();
    const onCompleted = jest.fn();
    const stderrHandlers = {};
    const cmdHandlers = {};

    jest.spyOn(childProcess, 'spawn').mockReturnValueOnce({
      stdout: { on: jest.fn() },
      stderr: {
        on: jest.fn((event, cb) => {
          stderrHandlers[event] = cb;
        }),
      },
      on: jest.fn((event, cb) => {
        cmdHandlers[event] = cb;
      }),
    });

    await source._transferFiles({
      cmdArgs: ['-e "storage 1" "get \\"/a\\" \\"/tmp/a\\""'],
      onError,
      onProgress,
      onCompleted,
    });

    stderrHandlers.data('Device::Find failed');
    cmdHandlers.exit();
    jest.advanceTimersByTime(1000);

    expect(onError).not.toHaveBeenCalled();
    expect(onProgress).not.toHaveBeenCalled();
    expect(onCompleted).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('shouldIgnoreMalformedAndDoneTransferOutput_withoutPublishingProgress', async () => {
    jest.useFakeTimers();
    const childProcess = require('child_process');
    const source = new FileExplorerLegacyDataSource();
    const onError = jest.fn();
    const onProgress = jest.fn();
    const onCompleted = jest.fn();
    const stdoutHandlers = {};
    const cmdHandlers = {};

    jest.spyOn(childProcess, 'spawn').mockReturnValueOnce({
      stdout: {
        on: jest.fn((event, cb) => {
          stdoutHandlers[event] = cb;
        }),
      },
      stderr: {
        on: jest.fn(),
      },
      on: jest.fn((event, cb) => {
        cmdHandlers[event] = cb;
      }),
    });

    await source._transferFiles({
      cmdArgs: ['-e "storage 1" "get \\"/a\\" \\"/tmp/a\\""'],
      onError,
      onProgress,
      onCompleted,
    });

    stdoutHandlers.data(':progress missing-size-data');
    stdoutHandlers.data(':done /storage/a.txt 10 10');
    jest.advanceTimersByTime(1000);
    cmdHandlers.exit();

    expect(onProgress).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(onCompleted).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('shouldReturnTransferFailureEnvelope_whenTransferInputValidationThrows', async () => {
    const source = new FileExplorerLegacyDataSource();

    await expect(
      source._transferFiles({
        cmdArgs: null,
        onError: jest.fn(),
        onProgress: jest.fn(),
        onCompleted: jest.fn(),
      })
    ).resolves.toEqual({
      error: null,
      stderr: null,
      data: false,
    });
  });

  it('shouldReturnFallbackEnvelopes_whenLegacyMethodsThrow', async () => {
    const source = new FileExplorerLegacyDataSource();
    const err = new Error('legacy failure');
    jest.spyOn(source, '_exec').mockImplementation(() => {
      throw err;
    });

    await expect(source.renameFile({ filePath: '/a', newFilename: 'b', storageId: 1 })).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
    await expect(source.deleteFiles({ fileList: ['/a'], storageId: 1 })).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
    await expect(source.makeDirectory({ filePath: '/a', storageId: 1 })).resolves.toEqual({
      error: err,
      stderr: null,
      data: false,
    });
    await expect(source.listStorages()).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
    await expect(
      source.listFiles({ filePath: '/', ignoreHidden: false, storageId: 1 })
    ).resolves.toEqual({
      error: err,
      stderr: null,
      data: null,
    });
    await expect(source.fetchDebugReport()).resolves.toEqual({
      error: null,
      stderr: null,
      data: null,
    });
  });

  it('shouldReturnFalseForFilesExist_whenMtpExistenceCheckThrows', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest.spyOn(source, '_checkMtpFileExists').mockImplementation(() => {
      throw new Error('exists failed');
    });

    await expect(
      source.filesExist({ fileList: ['/tmp/a.txt'], storageId: 1 })
    ).resolves.toBe(false);
  });

  it('shouldReturnUndefinedForUnknownTransferDirection_withNoSpawnCall', async () => {
    const source = new FileExplorerLegacyDataSource();
    const transferSpy = jest.spyOn(source, '_transferFiles');

    await expect(
      source.transferFiles({
        destination: '/tmp',
        fileList: ['/tmp/a'],
        direction: 'sideways',
        storageId: 1,
        onError: jest.fn(),
        onProgress: jest.fn(),
        onCompleted: jest.fn(),
      })
    ).resolves.toBeUndefined();
    expect(transferSpy).not.toHaveBeenCalled();
  });

  it('shouldEvaluateMtpFileExists_usingPropertiesCommandResult', async () => {
    const source = new FileExplorerLegacyDataSource();
    jest
      .spyOn(source, '_execNoCatch')
      .mockResolvedValueOnce({ stderr: null })
      .mockResolvedValueOnce({ stderr: 'missing' });

    await expect(source._checkMtpFileExists('/a', 9)).resolves.toBe(true);
    await expect(source._checkMtpFileExists('/a', 9)).resolves.toBe(false);
  });
});
