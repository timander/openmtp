const mockExistsSync = jest.fn();
const mockWriteFile = jest.fn();
const mockAppendFile = jest.fn();
const mockReadFileSync = jest.fn();
const mockWriteFileSync = jest.fn();
const mockMkdirpSync = jest.fn();
const mockRimrafSync = jest.fn();

jest.mock('fs', () => {
  return {
    existsSync: (...args) => mockExistsSync(...args),
    writeFile: (...args) => mockWriteFile(...args),
    appendFile: (...args) => mockAppendFile(...args),
    readFileSync: (...args) => mockReadFileSync(...args),
    writeFileSync: (...args) => mockWriteFileSync(...args),
  };
});

jest.mock('mkdirp', () => {
  return {
    sync: (...args) => mockMkdirpSync(...args),
  };
});

jest.mock('rimraf', () => {
  return {
    sync: (...args) => mockRimrafSync(...args),
  };
});

import {
  appendFileAsync,
  createDirSync,
  deleteFilesSync,
  fileExistsSync,
  readFileSync,
  writeFileAsync,
  writeFileSync,
} from './fileOps';

describe('fileOps contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldWriteAndAppendUsingExpectedModes_whenNoErrorsOccur', () => {
    writeFileAsync('/tmp/a', 'alpha');
    appendFileAsync('/tmp/a', 'beta');

    expect(mockWriteFile).toHaveBeenCalledWith(
      '/tmp/a',
      'alpha',
      { mode: 0o755 },
      expect.any(Function)
    );
    expect(mockAppendFile).toHaveBeenCalledWith(
      '/tmp/a',
      expect.stringContaining('beta'),
      { mode: 0o755 },
      expect.any(Function)
    );
  });

  it('shouldLogConsoleErrors_whenUnderlyingFsOperationsFail', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockWriteFile.mockImplementationOnce((_, __, ___, cb) => cb(new Error('write')));
    mockAppendFile.mockImplementationOnce((_, __, ___, cb) => cb(new Error('append')));
    mockWriteFileSync.mockImplementationOnce(() => {
      throw new Error('write sync');
    });

    writeFileAsync('/tmp/a', 'alpha');
    appendFileAsync('/tmp/a', 'beta');
    writeFileSync('/tmp/a', 'alpha');

    expect(errorSpy).toHaveBeenCalledTimes(3);
    expect(errorSpy.mock.calls[0][1]).toBe('writeFileAsync');
    expect(errorSpy.mock.calls[1][1]).toBe('appendFileAsync');
    expect(errorSpy.mock.calls[2][1]).toBe('writeFileSync');
    errorSpy.mockRestore();
  });

  it('shouldExposeReadExistsAndDirectoryHelpers', async () => {
    mockReadFileSync.mockReturnValueOnce('hello');
    mockExistsSync.mockReturnValueOnce(true);

    expect(readFileSync('/tmp/a')).toBe('hello');
    expect(fileExistsSync('/tmp/a')).toBe(true);
    await createDirSync('/tmp/folder');
    deleteFilesSync('/tmp/folder');

    expect(mockMkdirpSync).toHaveBeenCalledWith('/tmp/folder');
    expect(mockRimrafSync).toHaveBeenCalledWith('/tmp/folder');
  });
});
