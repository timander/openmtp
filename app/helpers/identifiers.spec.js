const mockUuid = jest.fn(() => 'uuid-123');
const mockGetItems = jest.fn();
const mockSetItems = jest.fn();

jest.mock('uuid', () => ({
  v6: (...args) => mockUuid(...args),
}));

jest.mock('./storageHelper', () => ({
  identifierStorage: {
    getItems: (...args) => mockGetItems(...args),
    setItems: (...args) => mockSetItems(...args),
  },
}));

import { getMachineId } from './identifiers';

describe('identifiers helper contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shouldReturnPersistedMachineId_whenAvailable', () => {
    mockGetItems.mockReturnValueOnce({ machineId: 'persisted-id' });

    expect(getMachineId()).toBe('persisted-id');
    expect(mockSetItems).not.toHaveBeenCalled();
  });

  it('shouldGenerateAndPersistMachineId_whenMissing', () => {
    mockGetItems.mockReturnValueOnce({ machineId: '' });

    expect(getMachineId()).toBe('uuid-123');
    expect(mockSetItems).toHaveBeenCalledWith({
      machineId: 'uuid-123',
    });
  });
});
