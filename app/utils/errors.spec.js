import { getError, isConsoleError } from './errors';

describe('errors utility contracts', () => {
  it('shouldDetectConsoleErrorsAndReturnMessages', () => {
    const err = new Error('boom');

    expect(Boolean(isConsoleError(err))).toBe(true);
    expect(Boolean(isConsoleError('x'))).toBe(false);
    expect(getError(err)).toBe('boom');
    expect(getError('plain')).toBe('plain');
  });
});
