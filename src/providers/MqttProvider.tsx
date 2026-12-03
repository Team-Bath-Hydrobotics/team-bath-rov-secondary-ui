// src/providers/MqttProvider.tsx
import { type ReactNode, useEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import { MqttContext } from '../context/MqttContext';
import { mqttClient } from '../utils/mqttClient';
import { useAppStateContext } from '../context/AppStateContext';
import type { TelemetryPayload } from '../types';
import { isValidTelemetry } from '../utils/mqttClient';

interface MqttProviderProps {
  children: ReactNode;
}

// The client connects at import time, so it can already be connected before
// this provider mounts (e.g. after a hot reload). Reading `mqttClient.connected`
// directly means a 'connect' event that fired before mount is never missed.
// mqtt.js updates `connected` before it emits 'connect' or 'close'.
const subscribeToConnection = (onChange: () => void) => {
  mqttClient.on('connect', onChange);
  mqttClient.on('close', onChange);
  return () => {
    mqttClient.off('connect', onChange);
    mqttClient.off('close', onChange);
  };
};
const getConnected = () => mqttClient.connected;

/**
 * Provides MQTT connectivity and telemetry updates to the app.
 * - Dispatches telemetry updates into AppStateProvider at frame rate
 * - Exposes connection status in context
 */
export const MqttProvider = ({ children }: MqttProviderProps) => {
  const { updateTelemetry } = useAppStateContext(); // Use action instead of raw dispatch
  const latestTelemetry = useRef<TelemetryPayload | null>(null);
  const scheduled = useRef(false);

  const connected = useSyncExternalStore(subscribeToConnection, getConnected);

  useEffect(() => {
    // Send a telemetry update at most once per animation frame
    const handleMessage = (_: string, payload: Uint8Array) => {
      const parsedData = JSON.parse(payload.toString()) as TelemetryPayload;
      // Skip malformed packets
      if (!isValidTelemetry(parsedData)) {
        console.warn('[MqttProvider] Received invalid telemetry payload:', parsedData);
        return;
      }
      latestTelemetry.current = parsedData;

      if (!scheduled.current) {
        scheduled.current = true;
        requestAnimationFrame(() => {
          if (latestTelemetry.current) {
            updateTelemetry(latestTelemetry.current);
          }
          scheduled.current = false;
        });
      }
    };

    mqttClient.subscribe('hydrobotics/rov/<rov_id>/telemetry');

    mqttClient.on('message', handleMessage);

    return () => {
      mqttClient.off('message', handleMessage);
      mqttClient.unsubscribe('rov/telemetry');
    };
  }, [updateTelemetry]);

  const contextValue = useMemo(() => ({ connected }), [connected]);

  return <MqttContext.Provider value={contextValue}>{children}</MqttContext.Provider>;
};
