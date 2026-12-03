import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  ControllerInputContext,
  type ControllerInputContextValue,
} from '../../context/ControllerInputContext';
import { ControllerInputStatus } from './ControllerInputStatus';

const renderStatus = (overrides: Partial<ControllerInputContextValue> = {}) =>
  render(
    <ControllerInputContext.Provider
      value={{
        armed: false,
        sourceState: 'ready',
        lastDisarmReason: null,
        canArm: true,
        armBlockedReason: null,
        arm: () => {},
        disarm: () => {},
        ...overrides,
      }}
    >
      <ControllerInputStatus />
    </ControllerInputContext.Provider>,
  );

describe('ControllerInputStatus', () => {
  it('shows Armed while armed', () => {
    renderStatus({ armed: true });
    expect(screen.getByText('Armed')).toBeInTheDocument();
  });

  it('shows Disarmed while disarmed', () => {
    renderStatus({ armed: false });
    expect(screen.getByText('Disarmed')).toBeInTheDocument();
  });

  it('shows ready while disarmed with a live source', () => {
    renderStatus({ sourceState: 'ready' });
    expect(screen.getByText(/Source: ready/)).toBeInTheDocument();
  });

  it("shows the source's reason while disarmed with a source that is not live", () => {
    renderStatus({ sourceState: 'No controller connected' });
    expect(screen.getByText(/Source: No controller connected/)).toBeInTheDocument();
  });

  it('shows no arm-blocked reason when arming is allowed', () => {
    renderStatus({ canArm: true, armBlockedReason: null });
    expect(screen.queryByText(/Can't arm/)).not.toBeInTheDocument();
  });

  it.each([
    ['broker-disconnected', 'Broker not connected'],
    ['page-inactive', 'Window not focused'],
  ] as const)('shows why arming is blocked for %s', (reason, label) => {
    renderStatus({ canArm: false, armBlockedReason: reason });
    expect(screen.getByText(`Can't arm: ${label}`)).toBeInTheDocument();
  });

  it('does not repeat the source reason as an arm-blocked reason', () => {
    renderStatus({
      sourceState: 'No controller connected',
      canArm: false,
      armBlockedReason: 'source-not-ready',
    });
    expect(screen.queryByText(/Can't arm/)).not.toBeInTheDocument();
  });

  it('hides the arm-blocked reason while armed', () => {
    renderStatus({ armed: true, canArm: false, armBlockedReason: 'broker-disconnected' });
    expect(screen.queryByText(/Can't arm/)).not.toBeInTheDocument();
  });

  it('shows no last-disarm reason before the first disarm', () => {
    renderStatus({ lastDisarmReason: null });
    expect(screen.queryByText(/Last disarm/)).not.toBeInTheDocument();
  });

  it.each([
    ['source-not-live', 'Source not live'],
    ['invalid-reading', 'Bad reading'],
    ['page-hidden', 'Page hidden'],
    ['focus-lost', 'Window lost focus'],
    ['pilot', 'Disarmed by pilot'],
    ['broker-closed', 'Broker disconnected'],
  ] as const)('shows the label for last disarm reason %s', (reason, label) => {
    renderStatus({ lastDisarmReason: reason });
    expect(screen.getByText(`Last disarm: ${label}`)).toBeInTheDocument();
  });
});
