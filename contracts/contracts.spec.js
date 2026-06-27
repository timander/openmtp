import Ajv from 'ajv';
import ipcEventsSchema from './ipc-events.schema.json';
import usbHotplugPayloadSchema from './ipc-usb-hotplug.payload.schema.json';
import settingsSchema from './settings.schema.json';
import fileExplorerResponseEnvelopeSchema from './file-explorer-response-envelope.schema.json';
import { IpcEvents } from '../app/services/ipc-events/IpcEventType';
import {
  APP_THEME_MODE_TYPE,
  DEVICE_TYPE,
  FILE_EXPLORER_VIEW_TYPE,
  FILE_TRANSFER_DIRECTION,
  MTP_MODE,
  USB_HOTPLUG_EVENTS,
} from '../app/enums';

const getStaticClassMap = (ClassRef) => {
  return Object.getOwnPropertyNames(ClassRef)
    .filter((key) => !['length', 'name', 'prototype'].includes(key))
    .reduce((acc, key) => {
      return { ...acc, [key]: ClassRef[key] };
    }, {});
};

describe('contract schemas', () => {
  const ajv = new Ajv({ allErrors: true });
  const settingsExample = {
    freshInstall: 0,
    onboarding: {
      lastFiredVersion: null,
    },
    enableAutoUpdateCheck: true,
    enableBackgroundAutoUpdate: true,
    enablePrereleaseUpdates: false,
    enableAnalytics: true,
    enableStatusBar: true,
    enableUsbHotplug: false,
    hideHiddenFiles: {
      [DEVICE_TYPE.local]: true,
      [DEVICE_TYPE.mtp]: true,
    },
    fileExplorerListingType: {
      [DEVICE_TYPE.local]: FILE_EXPLORER_VIEW_TYPE.grid,
      [DEVICE_TYPE.mtp]: FILE_EXPLORER_VIEW_TYPE.grid,
    },
    appThemeMode: APP_THEME_MODE_TYPE.auto,
    showLocalPane: true,
    showLocalPaneOnLeftSide: true,
    showDirectoriesFirst: true,
    mtpMode: MTP_MODE.kalam,
    wasForcedToToggleMtpModeForMinOsRequirement: false,
    filesPreprocessingBeforeTransfer: {
      [FILE_TRANSFER_DIRECTION.upload]: true,
      [FILE_TRANSFER_DIRECTION.download]: true,
    },
  };
  const usbHotplugPayloadExample = {
    device: JSON.stringify({
      vendorId: 6353,
      productId: 5678,
      serialNumber: 'abc123',
    }),
    eventName: USB_HOTPLUG_EVENTS.attach,
  };
  const fileExplorerResponseEnvelopeExamples = [
    // local datasource listFiles success can omit stderr
    {
      data: [
        {
          name: 'DCIM',
          path: '/Volumes/DCIM',
        },
      ],
      error: null,
    },
    // storage/list response with explicit stderr
    {
      data: {
        1: {
          name: 'Internal storage',
          selected: true,
        },
      },
      error: null,
      stderr: null,
    },
    // boolean mutation response
    {
      data: true,
      error: null,
      stderr: null,
    },
    // known error shape
    {
      data: null,
      error: 'Permission denied',
    },
    // Error-object style path
    {
      data: false,
      error: {
        message: 'EACCES',
      },
      stderr: null,
    },
  ];

  it('shouldMatchIpcEventsSchema_whenValidatingCurrentIpcEventConstants', () => {
    const validate = ajv.compile(ipcEventsSchema);
    const ipcMap = getStaticClassMap(IpcEvents);
    const ok = validate(ipcMap);

    expect(ok).toBe(true);
  });

  it('shouldHaveUniqueIpcEventValues_whenEnumeratingIpcConstants', () => {
    const ipcMap = getStaticClassMap(IpcEvents);
    const values = Object.values(ipcMap);
    const uniqueValues = new Set(values);

    expect(uniqueValues.size).toBe(values.length);
  });

  it('shouldMatchSettingsSchema_whenValidatingSettingsExample', () => {
    const validate = ajv.compile(settingsSchema);
    const ok = validate(settingsExample);

    expect(ok).toBe(true);
  });

  it('shouldRejectUnknownKeys_whenValidatingPersistedSettingsSchema', () => {
    const validate = ajv.compile(settingsSchema);
    const settingsWithUnknownKey = {
      ...settingsExample,
      toggleSettings: false,
    };
    const ok = validate(settingsWithUnknownKey);

    expect(ok).toBe(false);
  });

  it('shouldMatchUsbHotplugPayloadSchema_whenValidatingAttachAndDetachPayloads', () => {
    const validate = ajv.compile(usbHotplugPayloadSchema);

    expect(validate(usbHotplugPayloadExample)).toBe(true);
    expect(
      validate({
        ...usbHotplugPayloadExample,
        eventName: USB_HOTPLUG_EVENTS.detach,
      })
    ).toBe(true);
  });

  it('shouldRejectUnknownEventName_whenValidatingUsbHotplugPayloadSchema', () => {
    const validate = ajv.compile(usbHotplugPayloadSchema);
    const ok = validate({
      ...usbHotplugPayloadExample,
      eventName: 'reattach',
    });

    expect(ok).toBe(false);
  });

  it('shouldExposeUsbDeviceAsJsonString_whenCharacterizingUsbHotplugPayload', () => {
    const device = JSON.parse(usbHotplugPayloadExample.device);

    expect(typeof device).toBe('object');
    expect(device).toHaveProperty('vendorId');
    expect(device).toHaveProperty('productId');
  });

  it('shouldMatchFileExplorerResponseEnvelopeSchema_whenValidatingCurrentSeamShapes', () => {
    const validate = ajv.compile(fileExplorerResponseEnvelopeSchema);

    fileExplorerResponseEnvelopeExamples.forEach((example) => {
      expect(validate(example)).toBe(true);
    });
  });

  it('shouldRejectUnknownKeys_whenValidatingFileExplorerResponseEnvelopeSchema', () => {
    const validate = ajv.compile(fileExplorerResponseEnvelopeSchema);
    const ok = validate({
      data: null,
      error: null,
      stderr: null,
      unknown: true,
    });

    expect(ok).toBe(false);
  });
});
