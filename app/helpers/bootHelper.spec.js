jest.mock('../classes/Boot', () => {
  const mockBootCtor = jest.fn();

  function Boot() {
    mockBootCtor();
    this.kind = 'boot';
  }

  return {
    __esModule: true,
    default: Boot,
    __mockBootCtor: mockBootCtor,
  };
});

import * as BootModule from '../classes/Boot';
import { bootLoader } from './bootHelper';

describe('bootHelper contracts', () => {
  it('shouldInstantiateBootLoaderSingleton', () => {
    expect(BootModule.__mockBootCtor).toHaveBeenCalledTimes(1);
    expect(bootLoader.kind).toBe('boot');
  });
});
