import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { InputSource, Reading } from '../types/controller.types';

// mqttClient.ts calls mqtt.connect() at import time, so the module is mocked
// before anything imports it. `connected` mirrors the real mqtt.js property.
const { fakeClient } = vi.hoisted(() => ({
  fakeClient: {
    connected: true,
    on: vi.fn(),
    off: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    publish: vi.fn(),
  },
}));

vi.mock('mqtt', () => ({
  default: { connect: vi.fn(() => fakeClient) },
}));

import { MqttContext } from '../context/MqttContext';
import { useControllerInput } from '../context/ControllerInputContext';
import { ControllerInputProvider } from './ControllerInputProvider';
import { createGamepadSource, type GamepadNavigator } from '../utils/controllerInput/gamepadSource';

const liveReading = (): Reading => ({
  live: true,
  axes: [0, -0.42, 0, 0],
  buttons: [0, 0, 0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
});

const sourceReturning = (reading: () => Reading): InputSource => ({
  name: 'fake',
  read: reading,
});

const renderPublisher = (source: InputSource = sourceReturning(liveReading)) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MqttContext.Provider value={{ connected: fakeClient.connected }}>
      <ControllerInputProvider source={source}>{children}</ControllerInputProvider>
    </MqttContext.Provider>
  );
  return renderHook(() => useControllerInput(), { wrapper });
};

// jsdom's focus and visibility defaults are not relied on: tests drive these.
let pageFocused = true;
let pageVisibility: 'visible' | 'hidden' = 'visible';

describe('ControllerInputProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fakeClient.connected = true;
    fakeClient.publish.mockReset();
    pageFocused = true;
    pageVisibility = 'visible';
    vi.spyOn(document, 'hasFocus').mockImplementation(() => pageFocused);
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => pageVisibility,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (document as unknown as Record<string, unknown>).visibilityState;
  });

  it('publishes nothing before the pilot arms it', () => {
    const { result } = renderPublisher();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(fakeClient.publish).not.toHaveBeenCalled();
  });

  it('once armed, publishes the reading every 20 ms at QoS 0, not retained', () => {
    vi.setSystemTime(new Date('2026-11-29T12:00:00.123Z'));
    const { result } = renderPublisher();

    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current.armed).toBe(true);
    expect(fakeClient.publish).toHaveBeenCalledTimes(5);
    const [topic, payload, opts] = fakeClient.publish.mock.calls[0];
    expect(topic).toBe('rov/controller/input');
    expect(opts).toEqual({ qos: 0, retain: false });
    expect(JSON.parse(payload)).toEqual({
      timestamp: expect.closeTo(1795953600.143, 2),
      seq: expect.any(Number),
      session_id: expect.any(String),
      source: 'fake',
      axes: [0, -0.42, 0, 0],
      buttons: [0, 0, 0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    });
  });

  const sentMessages = () =>
    fakeClient.publish.mock.calls.map(([, payload]) => JSON.parse(payload as string));

  it('numbers each message one higher than the last', () => {
    const { result } = renderPublisher();

    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(60);
    });

    const seqs = sentMessages().map((m) => m.seq);
    expect(seqs).toHaveLength(3);
    expect(seqs[1]).toBe(seqs[0] + 1);
    expect(seqs[2]).toBe(seqs[1] + 1);
  });

  it('on pilot disarm, sends one all-zero message with the next seq, then nothing', () => {
    const { result } = renderPublisher();
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    act(() => result.current.disarm());
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    const messages = sentMessages();
    expect(messages).toHaveLength(3);
    const [, last, zero] = messages;
    expect(zero.axes).toEqual([0, 0, 0, 0]);
    expect(zero.buttons).toEqual(Array(17).fill(0));
    expect(zero.seq).toBe(last.seq + 1);
    expect(fakeClient.publish.mock.calls[2][2]).toEqual({ qos: 0, retain: false });
    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('pilot');
  });

  it('can be armed when the source is live and the broker is connected', () => {
    const { result } = renderPublisher();

    expect(result.current.sourceState).toBe('ready');
    expect(result.current.canArm).toBe(true);
    expect(result.current.armBlockedReason).toBeNull();
  });

  it.each<[string, Reading, string]>([
    [
      'the source is not live',
      { live: false, reason: 'No controller connected' },
      'No controller connected',
    ],
    [
      'the reading fails the check',
      { live: true, axes: [0, 0, 0, 0], buttons: Array(16).fill(0) },
      'Expected 17 buttons, got 16',
    ],
  ])('refuses to arm when %s, and shows why', (_name, reading, shownState) => {
    const { result } = renderPublisher(sourceReturning(() => reading));

    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current.sourceState).toBe(shownState);
    expect(result.current.canArm).toBe(false);
    expect(result.current.armBlockedReason).toBe('source-not-ready');
    expect(result.current.armed).toBe(false);
    expect(fakeClient.publish).not.toHaveBeenCalled();
  });

  it('refuses to arm while the broker is not connected', () => {
    fakeClient.connected = false;
    const { result } = renderPublisher();

    act(() => result.current.arm());

    expect(result.current.canArm).toBe(false);
    expect(result.current.armBlockedReason).toBe('broker-disconnected');
    expect(result.current.armed).toBe(false);
  });

  it('starts reporting a source that comes alive while disarmed', () => {
    let reading: Reading = { live: false, reason: 'No controller connected' };
    const { result } = renderPublisher(sourceReturning(() => reading));
    expect(result.current.canArm).toBe(false);

    reading = liveReading();
    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(result.current.sourceState).toBe('ready');
    expect(result.current.canArm).toBe(true);
  });

  it('never calls publish while the client is not connected, even to send the zero message', () => {
    const { result } = renderPublisher();
    act(() => result.current.arm());

    fakeClient.connected = false;
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => result.current.disarm());

    expect(fakeClient.publish).not.toHaveBeenCalled();
  });

  it('never sends a reading that fails the check while armed, only the zero message', () => {
    let reading = liveReading();
    const { result } = renderPublisher(sourceReturning(() => reading));
    act(() => result.current.arm());

    reading = { live: true, axes: [0, NaN, 0, 0], buttons: Array(17).fill(0) };
    act(() => {
      vi.advanceTimersByTime(100);
    });

    const messages = sentMessages();
    expect(messages).toHaveLength(1);
    expect(messages[0].axes).toEqual([0, 0, 0, 0]);
  });

  const expectOneZeroMessageThenNothing = (armedMessages: number) => {
    const messages = sentMessages();
    expect(messages).toHaveLength(armedMessages + 1);
    const zero = messages[armedMessages];
    expect(zero.axes).toEqual([0, 0, 0, 0]);
    expect(zero.buttons).toEqual(Array(17).fill(0));
    expect(zero.seq).toBe(messages[armedMessages - 1].seq + 1);
  };

  it('disarms with a zero message when the source stops being live', () => {
    let reading: Reading = liveReading();
    const { result } = renderPublisher(sourceReturning(() => reading));
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    reading = { live: false, reason: 'No controller connected' };
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('source-not-live');
    expectOneZeroMessageThenNothing(2);
  });

  it('disarms with a zero message when the controller is unplugged while armed', () => {
    const pad = {
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false, touched: false })),
    };
    let pads: unknown[] = [pad];
    const fakeNav = { getGamepads: () => pads } as unknown as GamepadNavigator;
    const { result } = renderPublisher(createGamepadSource(fakeNav));
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    pads = [null];
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('source-not-live');
    expectOneZeroMessageThenNothing(2);
    expect(sentMessages()[0].source).toBe('gamepad');
  });

  it('disarms with a zero message when a live reading fails the check', () => {
    let reading: Reading = liveReading();
    const { result } = renderPublisher(sourceReturning(() => reading));
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    reading = { live: true, axes: [0, NaN, 0, 0], buttons: Array(17).fill(0) };
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('invalid-reading');
    expectOneZeroMessageThenNothing(2);
  });

  it('disarms with a zero message on the next tick when the document loses focus', () => {
    const { result } = renderPublisher();
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    pageFocused = false;
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('focus-lost');
    expectOneZeroMessageThenNothing(2);
  });

  it('disarms with a zero message on the next tick when the page is hidden', () => {
    const { result } = renderPublisher();
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    pageVisibility = 'hidden';
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('page-hidden');
    expectOneZeroMessageThenNothing(2);
  });

  it('disarms at once on visibilitychange, without waiting for a tick', () => {
    const { result } = renderPublisher();
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });

    pageVisibility = 'hidden';
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('page-hidden');
    expectOneZeroMessageThenNothing(2);
  });

  it('disarms without any publish attempt when the broker connection closes', () => {
    const { result, rerender } = renderPublisher();
    act(() => result.current.arm());
    act(() => {
      vi.advanceTimersByTime(40);
    });
    fakeClient.publish.mockClear();

    // The client still claims to be connected: no publish may be attempted anyway.
    fakeClient.connected = true;
    const wrapperConnected = fakeClient.connected;
    fakeClient.connected = false;
    rerender();
    fakeClient.connected = wrapperConnected;
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(result.current.lastDisarmReason).toBe('broker-closed');
    expect(fakeClient.publish).not.toHaveBeenCalled();
  });

  it('does not re-arm when the broker reconnects, or the page is visible and focused again', () => {
    const { result, rerender } = renderPublisher();
    act(() => result.current.arm());
    pageFocused = false;
    act(() => {
      vi.advanceTimersByTime(40);
    });
    expect(result.current.armed).toBe(false);
    fakeClient.publish.mockClear();

    pageFocused = true;
    fakeClient.connected = false;
    rerender();
    fakeClient.connected = true;
    rerender();
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.armed).toBe(false);
    expect(fakeClient.publish).not.toHaveBeenCalled();
  });

  it.each([
    ['hidden', () => (pageVisibility = 'hidden')],
    ['unfocused', () => (pageFocused = false)],
  ])('cannot be armed while the page is %s, and can again once it is back', (_name, leave) => {
    const { result } = renderPublisher();

    leave();
    act(() => {
      vi.advanceTimersByTime(20);
    });
    act(() => result.current.arm());

    expect(result.current.canArm).toBe(false);
    expect(result.current.armBlockedReason).toBe('page-inactive');
    expect(result.current.armed).toBe(false);

    pageFocused = true;
    pageVisibility = 'visible';
    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(result.current.canArm).toBe(true);
  });
});
