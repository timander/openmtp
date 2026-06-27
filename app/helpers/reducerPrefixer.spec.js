import reducerPrefixer from './reducerPrefixer';

describe('reducerPrefixer helper contracts', () => {
  it('shouldPrefixActionTypesWithNamespace', () => {
    expect(reducerPrefixer('HOME', ['LOAD', 'SAVE'])).toEqual({
      LOAD: 'HOME/LOAD',
      SAVE: 'HOME/SAVE',
    });
  });
});
