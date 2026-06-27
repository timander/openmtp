jest.mock('../classes/Storage', () => {
  const mockStorageCtor = jest.fn(function MockStorage(path, encrypted) {
    this.path = path;
    this.encrypted = encrypted;
  });

  function Storage(path, encrypted) {
    return mockStorageCtor.call(this, path, encrypted);
  }

  return {
    __esModule: true,
    default: Storage,
    __mockStorageCtor: mockStorageCtor,
  };
});

jest.mock('../constants/paths', () => ({
  PATHS: {
    settingsFile: '/tmp/settings.json',
    identifierFile: '/tmp/identifier.json',
  },
}));

import * as StorageModule from '../classes/Storage';
import { identifierStorage, settingsStorage } from './storageHelper';

describe('storageHelper contracts', () => {
  it('shouldInstantiateStorageWithExpectedPathsAndEncryptionFlags', () => {
    expect(StorageModule.__mockStorageCtor).toHaveBeenCalledTimes(2);
    expect(identifierStorage.path).toBe('/tmp/identifier.json');
    expect(identifierStorage.encrypted).toBe(true);
    expect(settingsStorage.path).toBe('/tmp/settings.json');
    expect(settingsStorage.encrypted).toBe(false);
  });
});
