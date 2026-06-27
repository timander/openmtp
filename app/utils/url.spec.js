const mockOpenExternal = jest.fn();

jest.mock('electron', () => ({
  shell: {
    openExternal: (...args) => mockOpenExternal(...args),
  },
}));

import { openExternalUrl } from './url';

describe('url utility contracts', () => {
  it('shouldOpenExternalUrlAndOptionallyPreventDefault', () => {
    const events = {
      preventDefault: jest.fn(),
    };

    openExternalUrl('https://example.com', events);
    openExternalUrl('https://example.org');

    expect(events.preventDefault).toHaveBeenCalledTimes(1);
    expect(mockOpenExternal).toHaveBeenCalledTimes(2);
  });
});
