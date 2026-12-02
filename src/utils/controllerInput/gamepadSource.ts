import type { InputSource } from '../../types/controller.types';

export type GamepadNavigator = Pick<Navigator, 'getGamepads'>;

export const GAMEPAD_REASONS = {
  notSeen: 'press a button on the controller',
  disconnected: 'controller disconnected',
  noApi: 'browser has no Gamepad API',
  blocked: 'gamepad access blocked',
} as const;

/**
 * An Input Source that reads the first connected controller through the
 * browser's Gamepad API. It asks the browser afresh on every read and keeps no
 * Gamepad object between calls. It has no loop of its own: the publisher calls
 * read().
 */
export function createGamepadSource(
  nav: GamepadNavigator | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): InputSource {
  let seenOnce = false;

  return {
    name: 'gamepad',
    read: () => {
      if (!nav || typeof nav.getGamepads !== 'function') {
        return { live: false, reason: GAMEPAD_REASONS.noApi };
      }

      let pads: ArrayLike<Gamepad | null>;
      try {
        pads = nav.getGamepads();
      } catch {
        return { live: false, reason: GAMEPAD_REASONS.blocked };
      }

      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (gp && gp.connected) {
          seenOnce = true;
          return {
            live: true,
            axes: Array.from(gp.axes, (a) => Number(a)),
            buttons: Array.from(gp.buttons, (b) => b.value),
          };
        }
      }

      return {
        live: false,
        reason: seenOnce ? GAMEPAD_REASONS.disconnected : GAMEPAD_REASONS.notSeen,
      };
    },
  };
}
