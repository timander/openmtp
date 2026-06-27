import {
  arrayAverage,
  arrayEquality,
  arrayIntersection,
  asserts,
  capitalize,
  diffObj,
  getPluralText,
  inArray,
  isArray,
  isArraysEqual,
  isEmpty,
  isFileExplorerOnFocus,
  isFloat,
  isInt,
  isNumber,
  isPrereleaseVersion,
  isString,
  keymapSearch,
  niceBytes,
  percentage,
  quickHash,
  removeArrayDuplicates,
  replaceBulk,
  splitIntoLines,
  springTruncate,
  stripRootSlash,
  toggleFileExplorerDeviceType,
  truncate,
  undefinedOrNull,
} from './funcs';

describe('funcs contract characterization', () => {
  it('shouldHandlePrimitiveTypeChecksAndCollectionChecks', () => {
    expect(isInt(4)).toBe(true);
    expect(isInt('4')).toBe(false);
    expect(isFloat(4.2)).toBe(true);
    expect(isFloat(4)).toBe(false);
    expect(isNumber(1)).toBe(true);
    expect(isArray([1])).toBe(true);
    expect(inArray(['a', 'b'], 'a')).toBe(true);
  });

  it('shouldCompareArraysAndCollectionsUsingCurrentSemantics', () => {
    expect(isArraysEqual([1, 2], [1, 2])).toBe(true);
    expect(isArraysEqual([1, 2], [2, 1])).toBe(false);
    expect(arrayEquality([2, 1], [1, 2])).toBe(true);
    expect(arrayIntersection([1, 2, 3], [2, 4])).toEqual([2]);
    expect(removeArrayDuplicates([1, 1, 2, 2, 3])).toEqual([1, 2, 3]);
  });

  it('shouldFormatAndTransformStringsForUiContracts', () => {
    expect(niceBytes(0)).toBe('0 Bytes');
    expect(niceBytes(1024)).toContain('KB');
    expect(replaceBulk('a+b*c', ['+', '*'], [' plus ', ' times '])).toBe(
      'a plus b times c'
    );
    expect(splitIntoLines('a\nb')).toContain('\n');
    expect(splitIntoLines(null)).toBeNull();
    expect(truncate('abcdef', 3)).toBe('abc...');
    expect(stripRootSlash('/tmp/a')).toBe('tmp/a');
    expect(isString('x')).toBe(true);
    expect(isString(1)).toBe(false);
    expect(capitalize('openmtp')).toBe('Openmtp');
    expect(capitalize('')).toBe('');
    expect(capitalize(12)).toBe('');
    expect(getPluralText('file', 1)).toBe('file');
    expect(getPluralText('file', 2)).toBe('files');
    expect(getPluralText('file', 2, 'files-custom')).toBe('files-custom');
  });

  it('shouldApplyTruncationRules_whenUsingSpringTruncate', () => {
    const short = springTruncate('short', 10);
    const longDefault = springTruncate('abcdefghijklmnopqrstuvwxyz', 10);
    const longWithLargeEllipsis = springTruncate('abcdefghijklmnopqrstuvwxyz', 4, '......');

    expect(short).toEqual({
      text: 'short',
      truncatedText: 'short',
      isTruncated: false,
    });
    expect(longDefault.isTruncated).toBe(true);
    expect(longDefault.truncatedText).toContain('...');
    expect(longWithLargeEllipsis.isTruncated).toBe(true);
  });

  it('shouldCharacterizeCurrentDiffObjDefect_alongsideNullabilityAndEmptinessContracts', () => {
    expect(undefinedOrNull(undefined)).toBe(true);
    expect(undefinedOrNull(null)).toBe(true);
    expect(undefinedOrNull('x')).toBe(false);
    expect(isEmpty(null)).toBe(true);
    expect(isEmpty({})).toBe(true);
    expect(isEmpty([])).toBe(true);
    expect(isEmpty([1])).toBe(false);
    // Characterization: current implementation returns false even for equal shallow objects.
    expect(diffObj({ a: 1 }, { a: 1 })).toBe(false);
    expect(diffObj({ a: 1 }, { a: 2 })).toBe(false);
  });

  it('shouldProvideHashMathAndAssertionContracts', () => {
    expect(quickHash('abc')).toBe(96354);
    expect(quickHash('')).toBe(0);
    expect(percentage(1, 4)).toBe(25);
    expect(arrayAverage([])).toBe(0);
    expect(arrayAverage([1, 2, 3])).toBe(2);
    expect(() => asserts(false, 'boom')).toThrow('boom');
    expect(() => asserts(true, 'boom')).not.toThrow();
  });

  it('shouldResolveKeymapAndDeviceToggleContracts', () => {
    const DEVICE_TYPE = { local: 'local', mtp: 'mtp' };
    const keymap = {
      refresh: ['ctrl', 'r'],
      delete: ['del'],
    };

    expect(keymapSearch(keymap, ['r', 'ctrl'])).toBe('refresh');
    expect(keymapSearch(keymap, ['esc'])).toBeNull();
    expect(toggleFileExplorerDeviceType('local', DEVICE_TYPE)).toBe('mtp');
    expect(toggleFileExplorerDeviceType('mtp', DEVICE_TYPE)).toBe('local');
  });

  it('shouldDetectFileExplorerFocusUsingDomContract', () => {
    global.document = {
      elementFromPoint: jest.fn(() => ({ id: 'app-main-titlebar' })),
    };

    expect(isFileExplorerOnFocus()).toBe(true);
    document.elementFromPoint.mockReturnValueOnce({ id: 'other' });
    expect(isFileExplorerOnFocus()).toBe(false);
  });

  it('shouldExposeCurrentPrereleaseFlagContract', () => {
    expect(typeof isPrereleaseVersion()).toBe('boolean');
  });
});
