import { createContext, useContext } from 'react';
import type { DisarmReason } from '../types/controller.types';

export interface ControllerInputContextValue {
  /** True while Controller Input is being published. */
  armed: boolean;
  /** `"ready"` when the source gives a valid live reading, otherwise its reason. */
  sourceState: string;
  /** Why the publisher last disarmed; `null` before the first disarm. */
  lastDisarmReason: DisarmReason | null;
  /** Whether `arm()` would arm right now. */
  canArm: boolean;
  arm: () => void;
  /** Disarm by the pilot's choice. */
  disarm: () => void;
}

export const ControllerInputContext = createContext<ControllerInputContextValue | undefined>(
  undefined,
);

export const useControllerInput = () => {
  const context = useContext(ControllerInputContext);
  if (!context) {
    throw new Error('useControllerInput must be used within ControllerInputProvider');
  }
  return context;
};
