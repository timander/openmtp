import { baseName, getExtension, pathUp, sanitizePath } from './files';

describe('files utils', () => {
  it('shouldReturnParentPath_whenFilePathHasNestedDirectories', () => {
    expect(pathUp('/foo/bar/baz')).toBe('/foo/bar');
    expect(pathUp('/foo/bar/')).toBe('/foo');
  });

  it('shouldNormalizeMultipleSlashes_whenSanitizingPath', () => {
    expect(sanitizePath('/foo//bar///baz')).toBe('/foo/bar/baz');
  });

  it('shouldReturnBaseNameAndExtension_whenFilePathIsValid', () => {
    expect(baseName('/tmp/example.tar.gz')).toBe('example.tar.gz');
    expect(getExtension('example.tar.gz', false)).toBe('.gz');
  });

  it('shouldReturnNullExtension_whenItemIsFolder', () => {
    expect(getExtension('folderName', true)).toBeNull();
  });
});
