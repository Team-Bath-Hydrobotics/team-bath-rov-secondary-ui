import { describe, it, expect } from 'vitest';
import { selectInputSource } from './selectInputSource';
import { GAMEPAD_REASONS } from './gamepadSource';

describe('selectInputSource', () => {
  it('uses the fake source in a development build with VITE_CONTROLLER_SOURCE=fake', () => {
    const source = selectInputSource({ DEV: true, VITE_CONTROLLER_SOURCE: 'fake' });

    expect(source.name).toBe('fake');
    expect(source.read().live).toBe(true);
  });

  it.each([
    ['a production build asks for fake', { DEV: false, VITE_CONTROLLER_SOURCE: 'fake' }],
    ['a development build sets nothing', { DEV: true, VITE_CONTROLLER_SOURCE: undefined }],
    ['a production build sets nothing', { DEV: false, VITE_CONTROLLER_SOURCE: undefined }],
  ])('uses the gamepad source, not live without a Gamepad API, when %s', (_name, env) => {
    const source = selectInputSource(env);

    expect(source.name).toBe('gamepad');
    expect(source.read()).toEqual({ live: false, reason: GAMEPAD_REASONS.noApi });
  });
});
