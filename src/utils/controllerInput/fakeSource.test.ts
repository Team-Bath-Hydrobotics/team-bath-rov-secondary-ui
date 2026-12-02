import { describe, it, expect } from 'vitest';
import { createFakeSource, FAKE_SWEEP_MS } from './fakeSource';
import { validateReading } from './validate';

// Read the fake every 20 ms (the publish period) across one whole sweep.
const sampleSweep = () => {
  let now = 0;
  const source = createFakeSource(() => now);
  const readings = [];
  for (now = 0; now < FAKE_SWEEP_MS; now += 20) {
    readings.push(source.read());
  }
  return readings;
};

describe('fake source', () => {
  it('is named fake', () => {
    expect(createFakeSource().name).toBe('fake');
  });

  it('only ever gives readings that pass the check', () => {
    for (const reading of sampleSweep()) {
      expect(validateReading(reading)).toEqual(reading);
    }
  });

  it('moves every axis to both ends and presses every button fully during one sweep', () => {
    const readings = sampleSweep().flatMap((r) => (r.live ? [r] : []));

    for (let axis = 0; axis < 4; axis++) {
      const values = readings.map((r) => r.axes[axis]);
      expect(Math.max(...values)).toBeGreaterThan(0.95);
      expect(Math.min(...values)).toBeLessThan(-0.95);
    }
    for (let button = 0; button < 17; button++) {
      const values = readings.map((r) => r.buttons[button]);
      expect(Math.max(...values)).toBeGreaterThan(0.95);
    }
  });
});
