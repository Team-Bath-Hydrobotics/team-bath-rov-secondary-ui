import { describe, it, expect } from 'vitest';
import { createGamepadSource, GAMEPAD_REASONS, type GamepadNavigator } from './gamepadSource';

type FakePad = { connected: boolean; axes: number[]; buttons: { value: number }[] };

const makePad = (over: Partial<FakePad> = {}): FakePad => ({
  connected: true,
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ value: 0 })),
  ...over,
});

const navWith = (get: () => (FakePad | null)[]): GamepadNavigator =>
  ({ getGamepads: get }) as unknown as GamepadNavigator;

describe('gamepad source', () => {
  it('is named gamepad', () => {
    expect(createGamepadSource(navWith(() => [])).name).toBe('gamepad');
  });

  it('is not live before any controller is seen', () => {
    const source = createGamepadSource(navWith(() => [null, null]));
    expect(source.read()).toEqual({ live: false, reason: GAMEPAD_REASONS.notSeen });
  });

  it('reports a controller that was seen and is now gone as disconnected', () => {
    let pads: (FakePad | null)[] = [makePad()];
    const source = createGamepadSource(navWith(() => pads));
    expect(source.read().live).toBe(true);
    pads = [null];
    expect(source.read()).toEqual({ live: false, reason: GAMEPAD_REASONS.disconnected });
  });

  it('is not live when the browser has no Gamepad API', () => {
    const expected = { live: false, reason: GAMEPAD_REASONS.noApi };
    expect(createGamepadSource(undefined).read()).toEqual(expected);
    expect(createGamepadSource({} as unknown as GamepadNavigator).read()).toEqual(expected);
  });

  it('is not live when getGamepads throws', () => {
    const source = createGamepadSource(
      navWith(() => {
        throw new Error('SecurityError');
      }),
    );
    expect(source.read()).toEqual({ live: false, reason: GAMEPAD_REASONS.blocked });
  });

  it('is live with copied axes and button values', () => {
    const pad = makePad({ axes: [0.5, -1, 0.25, 0] });
    pad.buttons[0] = { value: 1 };
    const reading = createGamepadSource(navWith(() => [pad])).read();
    expect(reading).toEqual({
      live: true,
      axes: [0.5, -1, 0.25, 0],
      buttons: [1, ...Array(16).fill(0)],
    });
  });

  it('skips null slots', () => {
    const pad = makePad({ axes: [1, 0, 0, 0] });
    const reading = createGamepadSource(navWith(() => [null, pad])).read();
    expect(reading.live && reading.axes[0]).toBe(1);
  });

  it('skips entries that are not connected', () => {
    const gone = makePad({ connected: false, axes: [-1, 0, 0, 0] });
    const here = makePad({ axes: [0.5, 0, 0, 0] });
    const reading = createGamepadSource(navWith(() => [gone, here])).read();
    expect(reading.live && reading.axes[0]).toBe(0.5);
  });

  it('is not live when the only entry is disconnected', () => {
    const source = createGamepadSource(navWith(() => [makePad({ connected: false })]));
    expect(source.read()).toEqual({ live: false, reason: GAMEPAD_REASONS.notSeen });
  });

  it('returns fresh values when the pad changes between calls', () => {
    const pad = makePad();
    const source = createGamepadSource(navWith(() => [pad]));

    const first = source.read();
    pad.axes = [0, 0.75, 0, 0];
    pad.buttons[3] = { value: 1 };
    const second = source.read();

    expect(first.live && first.axes[1]).toBe(0);
    expect(first.live && first.buttons[3]).toBe(0);
    expect(second.live && second.axes[1]).toBe(0.75);
    expect(second.live && second.buttons[3]).toBe(1);
  });

  it('passes triggers through as values between 0 and 1', () => {
    const pad = makePad();
    pad.buttons[6] = { value: 0.3 };
    pad.buttons[7] = { value: 0.9 };
    const reading = createGamepadSource(navWith(() => [pad])).read();
    expect(reading.live && reading.buttons[6]).toBe(0.3);
    expect(reading.live && reading.buttons[7]).toBe(0.9);
  });
});
