jest.mock('../constants/paths', () => ({
  PATHS: {
    homeDir: '/Users/tim',
  },
}));

import { redactHomeDirectory } from './logs';

describe('logs helper contracts', () => {
  it('shouldRedactHomeDirectoryFromErrorText', () => {
    expect(redactHomeDirectory('path /Users/tim/file')).toBe('path /Users/user/file');
    expect(redactHomeDirectory(null)).toBe('');
  });
});
