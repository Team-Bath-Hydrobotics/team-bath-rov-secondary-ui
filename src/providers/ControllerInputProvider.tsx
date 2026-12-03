import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControllerInputContext } from '../context/ControllerInputContext';
import { useMqttContext } from '../context/MqttContext';
import type {
  ArmBlockedReason,
  ControllerInputMessage,
  DisarmReason,
  InputSource,
  Reading,
} from '../types/controller.types';
import { mqttClient } from '../utils/mqttClient';
import { AXIS_COUNT, BUTTON_COUNT, validateReading } from '../utils/controllerInput/validate';

export const CONTROLLER_INPUT_TOPIC = 'rov/controller/input';
export const PUBLISH_PERIOD_MS = 20;

/** Random per page load. `crypto.randomUUID` needs https, so it is not used. */
const SESSION_ID = Math.random().toString(36).slice(2, 10);

const ZERO_AXES: number[] = Array(AXIS_COUNT).fill(0);
const ZERO_BUTTONS: number[] = Array(BUTTON_COUNT).fill(0);

const READY = 'ready';

const isPageActive = () => document.visibilityState === 'visible' && document.hasFocus();

const describeReading = (reading: Reading) => (reading.live ? READY : reading.reason);

interface ControllerInputProviderProps {
  source: InputSource;
  children: ReactNode;
}

/**
 * Reads the Input Source every 20 ms and, while armed, publishes it to
 * `rov/controller/input`. Disarmed on every page load.
 */
export const ControllerInputProvider = ({ source, children }: ControllerInputProviderProps) => {
  const [armed, setArmed] = useState(false);
  const [lastDisarmReason, setLastDisarmReason] = useState<DisarmReason | null>(null);
  const [sourceState, setSourceState] = useState(() =>
    describeReading(validateReading(source.read())),
  );
  const { connected } = useMqttContext();
  const [pageActive, setPageActive] = useState(isPageActive);
  if (armed && !connected) {
    // The connection is gone: a zero message cannot be sent, so none is attempted.
    setArmed(false);
    setLastDisarmReason('broker-closed');
  }
  const armBlockedReason: ArmBlockedReason | null =
    sourceState !== READY
      ? 'source-not-ready'
      : !connected
        ? 'broker-disconnected'
        : !pageActive
          ? 'page-inactive'
          : null;
  const canArm = armBlockedReason === null;
  const armedRef = useRef(false);
  const seqRef = useRef(0);

  const send = useCallback(
    (axes: number[], buttons: number[]) => {
      // Never publish offline: nothing may be queued and replayed on reconnect.
      if (!mqttClient.connected) return;
      const message: ControllerInputMessage = {
        timestamp: Date.now() / 1000,
        seq: seqRef.current++,
        session_id: SESSION_ID,
        source: source.name,
        axes,
        buttons,
      };
      mqttClient.publish(CONTROLLER_INPUT_TOPIC, JSON.stringify(message), {
        qos: 0,
        retain: false,
      });
    },
    [source],
  );

  const disarmBecause = useCallback(
    (reason: DisarmReason) => {
      if (!armedRef.current) return;
      armedRef.current = false;
      send(ZERO_AXES, ZERO_BUTTONS);
      setArmed(false);
      setLastDisarmReason(reason);
    },
    [send],
  );

  useEffect(() => {
    const tick = () => {
      setPageActive(isPageActive());
      if (document.visibilityState !== 'visible') disarmBecause('page-hidden');
      else if (!document.hasFocus()) disarmBecause('focus-lost');
      const raw = source.read();
      const reading = validateReading(raw);
      setSourceState(describeReading(reading));
      if (!reading.live) disarmBecause(raw.live ? 'invalid-reading' : 'source-not-live');
      if (armedRef.current && reading.live) {
        send(reading.axes, reading.buttons);
      }
    };

    const id = setInterval(tick, PUBLISH_PERIOD_MS);
    return () => clearInterval(id);
  }, [source, send, disarmBecause]);

  useEffect(() => {
    armedRef.current = armed;
  }, [armed]);

  useEffect(() => {
    const onVisibilityChange = () => {
      setPageActive(isPageActive());
      if (document.visibilityState !== 'visible') disarmBecause('page-hidden');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [disarmBecause]);

  const arm = useCallback(() => {
    if (!canArm) return;
    armedRef.current = true;
    setArmed(true);
  }, [canArm]);

  const disarm = useCallback(() => disarmBecause('pilot'), [disarmBecause]);

  const value = useMemo(
    () => ({
      armed,
      sourceState,
      lastDisarmReason,
      canArm,
      armBlockedReason,
      arm,
      disarm,
    }),
    [armed, sourceState, lastDisarmReason, canArm, armBlockedReason, arm, disarm],
  );

  return (
    <ControllerInputContext.Provider value={value}>{children}</ControllerInputContext.Provider>
  );
};
