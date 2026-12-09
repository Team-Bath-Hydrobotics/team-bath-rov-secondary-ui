import type { InputSource } from '../../types/controller.types';
import { createFakeSource } from './fakeSource';
import { createGamepadSource } from './gamepadSource';

interface SourceEnv {
  DEV: boolean;
  VITE_CONTROLLER_SOURCE?: string;
}

/**
 * Chooses the one Input Source for this page load. The gamepad is the normal
 * source; the fake source is only reachable in a development build with
 * VITE_CONTROLLER_SOURCE=fake.
 */
export function selectInputSource(env: SourceEnv): InputSource {
  if (env.DEV && env.VITE_CONTROLLER_SOURCE === 'fake') {
    return createFakeSource();
  }
  return createGamepadSource();
}
