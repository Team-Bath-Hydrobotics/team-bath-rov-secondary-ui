import { describe, it, expect } from 'vitest';
import { validateReading } from './validate';

describe('validateReading', () => {
  it('passes a well-formed live reading through unchanged', () => {
    const reading = {
      live: true as const,
      axes: [0, -0.42, 1, -1],
      buttons: [0, 0, 0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };

    expect(validateReading(reading)).toEqual(reading);
  });

  it.each([
    ['3 axes', 3, 17],
    ['5 axes', 5, 17],
    ['16 buttons', 4, 16],
    ['18 buttons', 4, 18],
  ])('treats a reading with %s as not live', (_name, axisCount, buttonCount) => {
    const result = validateReading({
      live: true,
      axes: Array(axisCount).fill(0),
      buttons: Array(buttonCount).fill(0),
    });

    expect(result.live).toBe(false);
  });

  const restingAxes = () => [0, 0, 0, 0];
  const restingButtons = () => Array(17).fill(0);

  it.each([
    ['an axis above 1', 0, 1.01],
    ['an axis below -1', 3, -1.5],
    ['an axis that is NaN', 1, NaN],
    ['an axis that is Infinity', 2, Infinity],
  ])('treats a reading with %s as not live', (_name, index, value) => {
    const axes = restingAxes();
    axes[index] = value;

    expect(validateReading({ live: true, axes, buttons: restingButtons() }).live).toBe(false);
  });

  it.each([
    ['a button above 1', 7, 1.2],
    ['a button below 0', 6, -0.1],
    ['a button that is NaN', 16, NaN],
  ])('treats a reading with %s as not live', (_name, index, value) => {
    const buttons = restingButtons();
    buttons[index] = value;

    expect(validateReading({ live: true, axes: restingAxes(), buttons }).live).toBe(false);
  });

  it('passes a not-live reading through with its own reason', () => {
    const reading = { live: false as const, reason: 'No controller connected' };

    expect(validateReading(reading)).toEqual(reading);
  });
});
