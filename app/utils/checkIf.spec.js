import { checkIf } from './checkIf';

describe('checkIf utility contracts', () => {
  it('shouldValidatePrimitiveAndCollectionConditions', () => {
    expect(checkIf('x', 'string')).toBeUndefined();
    expect(checkIf(true, 'boolean')).toBeUndefined();
    expect(checkIf(1, 'number')).toBeUndefined();
    expect(checkIf('1', 'numericString')).toBeUndefined();
    expect(checkIf([], 'array')).toBeUndefined();
    expect(checkIf(() => {}, 'function')).toBeUndefined();
    expect(checkIf({}, 'object')).toBeUndefined();
    expect(() => checkIf(null, 'undefinedOrNull')).toThrow();
    expect(checkIf(undefined, 'undefined')).toBeUndefined();
    expect(checkIf(null, 'null')).toBeUndefined();
  });

  it('shouldValidateMembershipChecks_andThrowOnInvalidMembership', () => {
    expect(checkIf('a', 'inArray', ['a', 'b'])).toBe(true);
    expect(checkIf('a', 'inObjectValues', { one: 'a' })).toBe(true);
    expect(() => checkIf('z', 'inArray', ['a', 'b'])).toThrow(
      `'assert' failed for condition=inArray`
    );
    expect(() => checkIf('z', 'inObjectValues', { one: 'a' })).toThrow(
      `'assert' failed for condition=inObjectValues`
    );
  });

  it('shouldThrowForInvalidCondition', () => {
    expect(() => checkIf('x', 'unknown')).toThrow(
      `invalid 'condition' provided in 'checkIf'`
    );
  });

  it('shouldBypassValidationInProdMode', () => {
    jest.isolateModules(() => {
      jest.doMock('../constants/env', () => ({
        IS_PROD: true,
      }));
      const { checkIf: checkIfInProd } = require('./checkIf');
      expect(checkIfInProd('x', 'unknown')).toBe(true);
    });
  });
});
