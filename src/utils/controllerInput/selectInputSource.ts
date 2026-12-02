import type { InputSource } from '../../types/controller.types';
import { createFakeSource } from './fakeSource';

interface SourceEnv {
  DEV: boolean;
  VITE_CONTROLLER_SOURCE?: string;
}

/** Stands in for the gamepad until the gamepad listener exists: never live. */
const unavailableGamepad: InputSource = {
  name: 'gamepad',
  read: () => ({ live: false, reason: 'Gamepad listener not built yet' }),
};

/**
 * Chooses the one Input Source for this page load. The fake source is only
 * reachable in a development build with VITE_CONTROLLER_SOURCE=fake.
 */
export function selectInputSource(env: SourceEnv): InputSource {
  if (env.DEV && env.VITE_CONTROLLER_SOURCE === 'fake') {
    return createFakeSource();
  }
  return unavailableGamepad;
}
