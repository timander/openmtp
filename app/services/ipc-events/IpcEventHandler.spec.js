jest.mock('electron', () => {
  return {
    ipcMain: {
      on: jest.fn(),
    },
  };
});

jest.mock('../../helpers/createWindows', () => {
  return {
    faqsWindow: jest.fn(),
    helpPhoneNotConnectingWindow: jest.fn(),
    privacyPolicyWindow: jest.fn(),
    reportBugsWindow: jest.fn(),
  };
});

import { ipcMain } from 'electron';
import IpcEventService from './IpcEventHandler';
import { IpcEvents } from './IpcEventType';
import {
  faqsWindow,
  helpPhoneNotConnectingWindow,
  privacyPolicyWindow,
  reportBugsWindow,
} from '../../helpers/createWindows';

describe('IpcEventService seam contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldRegisterExpectedIpcMainListeners_whenStartingService', () => {
    IpcEventService.shared.start();

    const eventNames = ipcMain.on.mock.calls.map((call) => call[0]);

    expect(eventNames).toEqual(
      expect.arrayContaining([
        IpcEvents.OPEN_FAQS_WINDOW,
        IpcEvents.OPEN_HELP_PHONE_NOT_CONNECTING_WINDOW,
        IpcEvents.OPEN_HELP_PRIVACY_POLICY_WINDOW,
        IpcEvents.REPORT_BUGS_DISPOSE_MTP_REPLY,
      ])
    );
  });

  it('shouldForwardDisposeMtpReplyPayloadToReportBugsWindow_whenHandlingReplyEvent', () => {
    const send = jest.fn();
    const payload = { data: 'report-payload', error: null, stderr: null };
    reportBugsWindow.mockReturnValueOnce({ send });
    IpcEventService.shared.start();

    const reportReplyHandler = ipcMain.on.mock.calls.find(
      ([eventName]) => eventName === IpcEvents.REPORT_BUGS_DISPOSE_MTP_REPLY
    )[1];
    reportReplyHandler({}, payload);

    expect(reportBugsWindow).toHaveBeenCalledWith(false, false);
    expect(send).toHaveBeenCalledWith(
      IpcEvents.REPORT_BUGS_DISPOSE_MTP_REPLY_FROM_MAIN,
      payload
    );
  });

  it('shouldOpenFaqAndHelpWindows_whenReceivingWindowOpenEvents', () => {
    IpcEventService.shared.start();

    const faqsHandler = ipcMain.on.mock.calls.find(
      ([eventName]) => eventName === IpcEvents.OPEN_FAQS_WINDOW
    )[1];
    const helpHandler = ipcMain.on.mock.calls.find(
      ([eventName]) =>
        eventName === IpcEvents.OPEN_HELP_PHONE_NOT_CONNECTING_WINDOW
    )[1];
    const privacyHandler = ipcMain.on.mock.calls.find(
      ([eventName]) => eventName === IpcEvents.OPEN_HELP_PRIVACY_POLICY_WINDOW
    )[1];

    faqsHandler({}, {});
    helpHandler({}, {});
    privacyHandler({}, {});

    expect(faqsWindow).toHaveBeenCalledWith(false);
    expect(helpPhoneNotConnectingWindow).toHaveBeenCalledWith(false);
    expect(privacyPolicyWindow).toHaveBeenCalledWith(false);
  });
});
