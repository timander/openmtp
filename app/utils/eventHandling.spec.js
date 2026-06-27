import EmitAppEvents, { appEvents } from './eventHandling';

describe('eventHandling utility contracts', () => {
  it('shouldCreateEmitterInstancesCapableOfEmitAndListen', () => {
    const emitter = new EmitAppEvents();
    const listener = jest.fn();

    emitter.on('x', listener);
    emitter.emit('x', 1);

    expect(listener).toHaveBeenCalledWith(1);
  });

  it('shouldExposeSharedAppEventsEmitterInstance', () => {
    const listener = jest.fn();
    appEvents.on('shared', listener);
    appEvents.emit('shared', 'ok');

    expect(listener).toHaveBeenCalledWith('ok');
  });
});
