describe('imgsrc utility contracts', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('shouldReturnResolvedImageDefaultExport_whenAssetExists', () => {
    jest.isolateModules(() => {
      jest.doMock('../public/images/test.png', () => ({
        __esModule: true,
        default: '/assets/test.png',
      }), { virtual: true });

      const { imgsrc } = require('./imgsrc');
      expect(imgsrc('test.png')).toBe('/assets/test.png');
    });
  });

  it('shouldReturnNullOrFallbackImage_whenAssetIsMissing', () => {
    jest.isolateModules(() => {
      jest.doMock('../public/images/no-image.png', () => ({
        __esModule: true,
        default: '/assets/no-image.png',
      }));

      const { imgsrc } = require('./imgsrc');
      expect(imgsrc('missing.png', false)).toBeNull();
      expect(imgsrc('missing.png')).toBe('/assets/no-image.png');
    });
  });
});
