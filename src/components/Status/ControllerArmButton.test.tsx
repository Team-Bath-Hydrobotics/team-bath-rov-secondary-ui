import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { InputSource, Reading } from '../../types/controller.types';

const { fakeClient } = vi.hoisted(() => ({
  fakeClient: {
    connected: true,
    on: vi.fn(),
    off: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    publish: vi.fn(),
  },
}));

vi.mock('mqtt', () => ({
  default: { connect: vi.fn(() => fakeClient) },
}));

import { MqttContext } from '../../context/MqttContext';
import { ControllerInputProvider } from '../../providers/ControllerInputProvider';
import { MainContentLayout } from '../../layouts/MainContentLayout';
import { ThemeProvider } from '../../theme/ThemeProvider';

const liveReading = (): Reading => ({
  live: true,
  axes: [0, 0, 0, 0],
  buttons: Array(17).fill(0),
});

// Renders a page through the real shared layout, so the header is under test.
const renderPage = (read: () => Reading = liveReading) => {
  const source: InputSource = { name: 'fake', read };
  return render(
    <ThemeProvider>
      <MqttContext.Provider value={{ connected: true }}>
        <ControllerInputProvider source={source}>
          <MainContentLayout name="Test page">page body</MainContentLayout>
        </ControllerInputProvider>
      </MqttContext.Provider>
    </ThemeProvider>,
  );
};

describe('ControllerArmButton in the page header', () => {
  beforeEach(() => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    vi.useFakeTimers();
    fakeClient.publish.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (document as { visibilityState?: unknown }).visibilityState;
    vi.useRealTimers();
  });

  it('arms publishing when clicked, and disarms when clicked again', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Arm' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(fakeClient.publish).toHaveBeenCalledTimes(5);

    fireEvent.click(screen.getByRole('button', { name: 'Disarm' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    // 5 while armed, then the one zero message.
    expect(fakeClient.publish).toHaveBeenCalledTimes(6);
    expect(screen.getByRole('button', { name: 'Arm' })).toBeInTheDocument();
  });

  it('is disabled while the source is not live', () => {
    renderPage(() => ({ live: false, reason: 'No controller connected' }));

    expect(screen.getByRole('button', { name: 'Arm' })).toBeDisabled();
  });
});
