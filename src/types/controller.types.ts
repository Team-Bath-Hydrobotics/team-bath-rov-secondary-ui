/**
 * Controller Input: the raw state of a controller (axes and buttons) in the
 * standard gamepad layout, with no meaning attached. Not an ROV Command.
 */

/** What an Input Source returns each time it is read. */
export type Reading =
  | { live: true; axes: number[]; buttons: number[] }
  | { live: false; reason: string };

/** Anything that supplies Controller Input: a physical gamepad, or a fake. */
export interface InputSource {
  name: 'gamepad' | 'fake';
  read(): Reading;
}

/** Payload published to `rov/controller/input`. */
export interface ControllerInputMessage {
  /** Send time, Unix epoch seconds. */
  timestamp: number;
  seq: number;
  session_id: string;
  source: InputSource['name'];
  axes: number[];
  buttons: number[];
}

/** Why the publisher last disarmed: one value per row of the disarm table. */
export type DisarmReason =
  | 'source-not-live'
  | 'invalid-reading'
  | 'page-hidden'
  | 'focus-lost'
  | 'pilot'
  | 'broker-closed';

/** Why `arm()` would be refused right now; checked in this order. */
export type ArmBlockedReason = 'source-not-ready' | 'broker-disconnected' | 'page-inactive';
