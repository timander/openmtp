const mockClp = jest.fn();
const mockAppendFileAsync = jest.fn();
const mockDate = jest.fn(() => '2026-Jun-27 12:00:00 (1700000000)');
const mockReport = jest.fn(() => Promise.resolve());
const mockGetDeviceInfo = jest.fn(() => ({ model: 'X' }));
const mockIsEmpty = jest.fn((v) => v === '' || v === null || typeof v === 'undefined');
const mockMtpMode = jest.fn(() => 'kalam');
const mockRedact = jest.fn((s) => (s ? s.toString().replace('/Users/tim', '/Users/user') : ''));
const mockIsConsoleError = jest.fn((e) => !!(e && e.stack));
const mockMachineId = jest.fn(() => 'machine-123');

jest.mock('console-log-plus', () => (...args) => mockClp(...args));
jest.mock('../helpers/fileOps', () => ({
  appendFileAsync: (...args) => mockAppendFileAsync(...args),
}));
jest.mock('./date', () => ({
  dateTimeUnixTimestampNow: (...args) => mockDate(...args),
}));
jest.mock('../services/sentry', () => ({
  sentryService: {
    report: (...args) => mockReport(...args),
  },
}));
jest.mock('../helpers/deviceInfo', () => ({
  getDeviceInfo: (...args) => mockGetDeviceInfo(...args),
}));
jest.mock('./funcs', () => ({
  isEmpty: (...args) => mockIsEmpty(...args),
}));
jest.mock('../helpers/settings', () => ({
  getMtpModeSetting: (...args) => mockMtpMode(...args),
}));
jest.mock('../helpers/logs', () => ({
  redactHomeDirectory: (...args) => mockRedact(...args),
}));
jest.mock('./errors', () => ({
  isConsoleError: (...args) => mockIsConsoleError(...args),
}));
jest.mock('../helpers/identifiers', () => ({
  getMachineId: (...args) => mockMachineId(...args),
}));
jest.mock('../constants/env', () => ({
  IS_PROD: false,
}));
jest.mock('../constants/meta', () => ({
  APP_NAME: 'OpenMTP',
  APP_VERSION: '3.2.25',
}));
jest.mock('../constants/paths', () => ({
  PATHS: {
    logFile: '/tmp/openmtp.log',
  },
}));

import { log } from './log';

describe('log utility contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldPrintBoundaryAndStyledInfoAndErrorMessages', () => {
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    log.printBoundary('-', 3);
    log.info('hello', 'title', false, false, false);
    log.error('boom', 'title', true, false, false);

    expect(infoSpy).toHaveBeenCalled();
    expect(mockClp).toHaveBeenCalled();
    infoSpy.mockRestore();
  });

  it('shouldAppendRedactedLogAndReportToSentry_whenDoLogRuns', async () => {
    await log.doLog(
      new Error('from /Users/tim/path'),
      'Log title',
      'custom message',
      true,
      true,
      true
    );

    expect(mockAppendFileAsync).toHaveBeenCalledWith(
      '/tmp/openmtp.log',
      expect.stringContaining('/Users/user')
    );
    expect(mockReport).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Log title',
        mtpMode: 'kalam',
      })
    );
  });

  it('shouldSkipWritingAndReporting_whenLogErrorFlagIsFalse', async () => {
    const result = await log.doLog('x', 'title', null, false, true, false);

    expect(result).toBeNull();
    expect(mockAppendFileAsync).not.toHaveBeenCalled();
    expect(mockReport).not.toHaveBeenCalled();
  });
});
