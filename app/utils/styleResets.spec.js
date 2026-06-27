import { resetOverFlowY } from './styleResets';

describe('styleResets utility contracts', () => {
  it('shouldResetBodyOverflowY_whenDocumentExists', () => {
    global.document = {
      body: {
        style: {},
      },
    };

    resetOverFlowY();

    expect(document.body.style.overflowY).toBe('auto');
  });

  it('shouldNoopWithoutThrowing_whenDocumentIsMissing', () => {
    global.document = undefined;
    expect(() => resetOverFlowY()).not.toThrow();
  });
});
