import { setStyle } from './styles';

describe('styles utility contracts', () => {
  it('shouldSetInlineStyles_whenSelectorStringMatchesElement', () => {
    const elem = {
      setAttribute: jest.fn(),
    };
    global.document = {
      querySelector: jest.fn(() => elem),
    };

    setStyle('#x', { color: 'red', width: '10px' });

    expect(document.querySelector).toHaveBeenCalledWith('#x');
    expect(elem.setAttribute).toHaveBeenCalledWith(
      'style',
      expect.stringContaining('color:red;')
    );
  });

  it('shouldSetInlineStyles_whenElementObjectIsProvidedDirectly', () => {
    const elem = {
      setAttribute: jest.fn(),
    };

    setStyle(elem, { display: 'none' });

    expect(elem.setAttribute).toHaveBeenCalledWith('style', 'display:none;');
  });

  it('shouldNoop_whenSelectorDoesNotResolveElement', () => {
    global.document = {
      querySelector: jest.fn(() => null),
    };

    expect(() => setStyle('#missing', { color: 'red' })).not.toThrow();
  });
});
