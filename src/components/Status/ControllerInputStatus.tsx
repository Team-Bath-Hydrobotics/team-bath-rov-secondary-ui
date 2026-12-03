import { Box, Typography } from '@mui/material';
import { useControllerInput } from '../../context/ControllerInputContext';
import type { ArmBlockedReason, DisarmReason } from '../../types/controller.types';

const REASON_LABELS: Record<DisarmReason, string> = {
  'source-not-live': 'Source not live',
  'invalid-reading': 'Bad reading',
  'page-hidden': 'Page hidden',
  'focus-lost': 'Window lost focus',
  pilot: 'Disarmed by pilot',
  'broker-closed': 'Broker disconnected',
};

// 'source-not-ready' has no label: the source's own reason is already shown.
const ARM_BLOCKED_LABELS: Partial<Record<ArmBlockedReason, string>> = {
  'broker-disconnected': 'Broker not connected',
  'page-inactive': 'Window not focused',
};

/**
 * Compact header line: Armed or Disarmed, plus source state, why arming is
 * blocked (when it is not the source) and last disarm reason.
 */
export function ControllerInputStatus() {
  const { armed, sourceState, lastDisarmReason, armBlockedReason } = useControllerInput();
  const blockedLabel = armBlockedReason ? ARM_BLOCKED_LABELS[armBlockedReason] : undefined;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 2, whiteSpace: 'nowrap' }}>
      <Typography
        variant="body2"
        component="span"
        sx={{ fontWeight: 'bold', color: armed ? 'success.light' : 'warning.light' }}
      >
        {armed ? 'Armed' : 'Disarmed'}
      </Typography>
      {!armed && (
        <>
          <Typography variant="caption" component="span">
            Source: {sourceState}
          </Typography>
          {blockedLabel && (
            <Typography variant="caption" component="span" sx={{ color: 'warning.light' }}>
              Can't arm: {blockedLabel}
            </Typography>
          )}
          {lastDisarmReason && (
            <Typography variant="caption" component="span">
              Last disarm: {REASON_LABELS[lastDisarmReason]}
            </Typography>
          )}
        </>
      )}
    </Box>
  );
}
