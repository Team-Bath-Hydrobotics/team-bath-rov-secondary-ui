import { Button } from '@mui/material';
import { useControllerInput } from '../../context/ControllerInputContext';

/**
 * Header control that arms and disarms Controller Input publishing.
 * The two buttons have separate keys so React never reuses the red Disarm
 * element as the Arm button (its background would fade out instead of going).
 */
export function ControllerArmButton() {
  const { armed, canArm, arm, disarm } = useControllerInput();

  return armed ? (
    <Button
      key="disarm"
      size="small"
      variant="contained"
      color="error"
      onClick={disarm}
      sx={{ mr: 2, backgroundColor: 'error.main', color: 'common.white', fontWeight: 'bold' }}
    >
      Disarm
    </Button>
  ) : (
    <Button
      key="arm"
      size="small"
      variant="outlined"
      color="inherit"
      onClick={arm}
      disabled={!canArm}
      sx={{
        mr: 2,
        color: 'text.primary',
        // MUI's default disabled colour is near-invisible on the dark header.
        '&.Mui-disabled': { color: 'text.primary', borderColor: 'currentColor', opacity: 0.5 },
      }}
    >
      Arm
    </Button>
  );
}
