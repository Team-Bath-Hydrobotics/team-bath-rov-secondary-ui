import type { InputSource } from '../../types/controller.types';
import { AXIS_COUNT, BUTTON_COUNT } from './validate';

const CHANNEL_MS = 1000;
const CHANNEL_COUNT = AXIS_COUNT + BUTTON_COUNT;
/** One full sweep: each axis, then each button, gets one second in turn. */
export const FAKE_SWEEP_MS = CHANNEL_COUNT * CHANNEL_MS;

/**
 * A stand-in Input Source for tests and development. It moves one control at
 * a time, slowly: each axis swings to +1 and -1 and back, then each button
 * presses to 1 and releases. Everything else rests at 0.
 */
export function createFakeSource(now: () => number = () => Date.now()): InputSource {
  const start = now();

  return {
    name: 'fake',
    read: () => {
      const elapsed = (now() - start) % FAKE_SWEEP_MS;
      const channel = Math.floor(elapsed / CHANNEL_MS);
      const phase = (elapsed % CHANNEL_MS) / CHANNEL_MS;

      const axes: number[] = Array(AXIS_COUNT).fill(0);
      const buttons: number[] = Array(BUTTON_COUNT).fill(0);
      if (channel < AXIS_COUNT) {
        axes[channel] = Math.sin(2 * Math.PI * phase);
      } else {
        buttons[channel - AXIS_COUNT] = Math.sin(Math.PI * phase);
      }
      return { live: true, axes, buttons };
    },
  };
}
