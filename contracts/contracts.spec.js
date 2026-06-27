import Ajv from 'ajv';
import ipcEventsSchema from './ipc-events.schema.json';
import settingsSchema from './settings.schema.json';
import { IpcEvents } from '../app/services/ipc-events/IpcEventType';
import {
  APP_THEME_MODE_TYPE,
  DEVICE_TYPE,
  FILE_EXPLORER_VIEW_TYPE,
  FILE_TRANSFER_DIRECTION,
  MTP_MODE,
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
});
