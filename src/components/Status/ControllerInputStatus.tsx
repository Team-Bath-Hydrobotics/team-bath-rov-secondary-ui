import { Box, Typography } from '@mui/material';
import { useControllerInput } from '../../context/ControllerInputContext';
import type { DisarmReason } from '../../types/controller.types';

const REASON_LABELS: Record<DisarmReason, string> = {
  'source-not-live': 'Source not live',
  'invalid-reading': 'Bad reading',
  'page-hidden': 'Page hidden',
  'focus-lost': 'Window lost focus',
  pilot: 'Disarmed by pilot',
  'broker-closed': 'Broker disconnected',
};

/** Compact header line: Armed or Disarmed, plus source state and last disarm reason. */
export function ControllerInputStatus() {
  const { armed, sourceState, lastDisarmReason } = useControllerInput();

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
