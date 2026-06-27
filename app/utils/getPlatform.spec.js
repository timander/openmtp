const mockPlatform = jest.fn(() => 'darwin');
const mockRelease = jest.fn(() => '1.0.0');
const mockMacosVersionFn = jest.fn(() => '14.0.0');

jest.mock('os', () => {
  return {
    platform: (...args) => mockPlatform(...args),
    release: (...args) => mockRelease(...args),
    homedir: () => '/Users/test',
  };
});

jest.mock('macos-version', () => {
  return Object.assign(
    (...args) => mockMacosVersionFn(...args),
    {
      isMacOS: true,
    }
  );
});

import macosVersion from 'macos-version';
import {
  getBinariesSupportedSystemArchitecture,
  getOsVersion,
  getPlatform,
} from './getPlatform';

describe('getPlatform contracts', () => {
  it('shouldMapPlatformFamiliesToSupportedRuntimeTargets', () => {
    mockPlatform.mockReturnValueOnce('linux');
    expect(getPlatform()).toBe('linux');
    mockPlatform.mockReturnValueOnce('darwin');
    expect(getPlatform()).toBe('mac');
    mockPlatform.mockReturnValueOnce('win32');
    expect(getPlatform()).toBe('win');
    mockPlatform.mockReturnValueOnce('unknown');
    expect(getPlatform()).toBeNull();
  });

  it('shouldResolveArchitectureAndOsVersionContracts', () => {
    expect(['amd64', 'arm64']).toContain(getBinariesSupportedSystemArchitecture());
    macosVersion.isMacOS = true;
    expect(getOsVersion()).toBe('14.0.0');
    macosVersion.isMacOS = false;
    expect(getOsVersion()).toBe('1.0.0');
  });
});
