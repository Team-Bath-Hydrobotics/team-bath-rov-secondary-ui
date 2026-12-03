import type { Reading } from '../../types/controller.types';

export const AXIS_COUNT = 4;
export const BUTTON_COUNT = 17;

/**
 * The reading check: a live reading must have exactly 4 axes and 17 buttons.
 * A bad reading is treated as not live. Nothing is trimmed or padded.
 */
export function validateReading(reading: Reading): Reading {
  if (!reading.live) return reading;

  if (reading.axes.length !== AXIS_COUNT) {
    return { live: false, reason: `Expected ${AXIS_COUNT} axes, got ${reading.axes.length}` };
  }
  if (reading.buttons.length !== BUTTON_COUNT) {
    return {
      live: false,
      reason: `Expected ${BUTTON_COUNT} buttons, got ${reading.buttons.length}`,
    };
  }
  if (!reading.axes.every((v) => inRange(v, -1, 1))) {
    return { live: false, reason: 'An axis is outside -1..1' };
  }
  if (!reading.buttons.every((v) => inRange(v, 0, 1))) {
    return { live: false, reason: 'A button is outside 0..1' };
  }
  return reading;
}

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max;
