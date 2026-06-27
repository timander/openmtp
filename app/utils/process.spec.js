const mockSpawn = jest.fn();
const mockCheckIf = jest.fn();
const mockLogError = jest.fn();

jest.mock('child_process', () => {
  return {
    spawn: (...args) => mockSpawn(...args),
  };
});

jest.mock('./checkIf', () => {
  return {
    checkIf: (...args) => mockCheckIf(...args),
  };
});

jest.mock('./log', () => {
  return {
    log: {
      error: (...args) => mockLogError(...args),
    },
  };
});

import { isProcessRunning } from './process';

const createSpawnProcess = () => {
  const handlers = {};
  const stdoutHandlers = {};
  const stderrHandlers = {};

  return {
    stdin: {},
    stdout: {
      pipe: jest.fn(),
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
      handlers[event] = cb;
    }),
    _handlers: handlers,
    _stdoutHandlers: stdoutHandlers,
    _stderrHandlers: stderrHandlers,
  };
};

describe('process utility contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldResolveTrue_whenQueryExistsInProcessListOutput', async () => {
    const psProcess = createSpawnProcess();
    const grepProcess = createSpawnProcess();
    mockSpawn
      .mockImplementationOnce(() => psProcess)
      .mockImplementationOnce(() => grepProcess);
    const pending = isProcessRunning('adb');

    psProcess._stdoutHandlers.data('some adb daemon output');
    psProcess._handlers.exit(0);
    const result = await pending;

    expect(result).toBe(true);
    expect(mockCheckIf).toHaveBeenCalledWith('adb', 'string');
    expect(mockSpawn).toHaveBeenNthCalledWith(1, 'ps', ['aux']);
    expect(mockSpawn).toHaveBeenNthCalledWith(2, 'grep', ['"undefined"']);
  });

  it('shouldResolveFalseAndLog_whenProcessScanFailsWithErrorOutput', async () => {
    const psProcess = createSpawnProcess();
    const grepProcess = createSpawnProcess();
    mockSpawn
      .mockImplementationOnce(() => psProcess)
      .mockImplementationOnce(() => grepProcess);
    const pending = isProcessRunning('adb');

    psProcess._stderrHandlers.data('permission denied');
    psProcess._handlers.exit(2);
    const result = await pending;

    expect(result).toBe(false);
    expect(mockLogError).toHaveBeenCalled();
  });

  it('shouldResolveFalse_whenQueryIsMissingFromProcessOutput', async () => {
    const psProcess = createSpawnProcess();
    const grepProcess = createSpawnProcess();
    mockSpawn
      .mockImplementationOnce(() => psProcess)
      .mockImplementationOnce(() => grepProcess);
    const pending = isProcessRunning('adb');

    psProcess._stdoutHandlers.data('other daemon output');
    psProcess._handlers.exit(0);
    const result = await pending;

    expect(result).toBe(false);
  });
});
