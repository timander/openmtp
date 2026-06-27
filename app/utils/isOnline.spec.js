const mockLookup = jest.fn();
const mockLogError = jest.fn();

jest.mock('dns', () => ({
  lookup: (...args) => mockLookup(...args),
}));

jest.mock('./log', () => ({
  log: {
    error: (...args) => mockLogError(...args),
  },
}));

import { isConnected } from './isOnline';

describe('isOnline utility contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldResolveFalseForEnotfoundAndTrueOtherwise', async () => {
    mockLookup.mockImplementationOnce((_, cb) => cb({ code: 'ENOTFOUND' }));
    await expect(isConnected()).resolves.toBe(false);

    mockLookup.mockImplementationOnce((_, cb) => cb(null));
    await expect(isConnected()).resolves.toBe(true);
  });
});
