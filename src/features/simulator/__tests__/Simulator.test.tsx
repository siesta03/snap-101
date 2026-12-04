import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SIMULATOR_SCENE_ID } from '../../../data';
import { useCameraStore } from '../../../store';
import { SimulatorView } from '../SimulatorView';

describe('Phase 1 Camera Settings Simulator UI', () => {
  beforeEach(() => {
    useCameraStore.getState().selectScene(DEFAULT_SIMULATOR_SCENE_ID);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the viewfinder canvas, HUD meter, diagnostic card, and control deck', () => {
    render(<SimulatorView />);

    expect(
      screen.getByRole('img', { name: 'Live simulated camera viewfinder' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('meter', { name: 'Exposure meter' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Balanced exposure');
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('toggles Rule-of-Thirds grid overlay and switches procedural scenes', () => {
    render(<SimulatorView />);

    const gridBtn = screen.getByRole('button', { name: 'Grid' });
    fireEvent.click(gridBtn);
    expect(gridBtn).toHaveAttribute('aria-pressed', 'false');

    const nightSceneBtn = screen.getByRole('button', {
      name: /Night City Bokeh/i,
    });
    fireEvent.click(nightSceneBtn);

    expect(nightSceneBtn).toHaveAttribute('aria-pressed', 'true');
    expect(useCameraStore.getState().activeSceneId).toBe('night-city-bokeh');
    expect(useCameraStore.getState().ambientEv).toBe(6);
  });

  it('updates live settings, EV meter, and coaching diagnostics via controls and resets cleanly', () => {
    render(<SimulatorView />);

    // Open aperture to f/1.4 using step buttons
    const decAperture = screen.getByRole('button', {
      name: 'Decrease Aperture',
    });
    fireEvent.click(decAperture); // 2.8 -> 2.0
    fireEvent.click(decAperture); // 2.0 -> 1.8
    fireEvent.click(decAperture); // 1.8 -> 1.4
    expect(useCameraStore.getState().settings.aperture).toBe(1.4);

    // Raise ISO using slider
    const isoSlider = screen.getByLabelText('ISO');
    fireEvent.change(isoSlider, { target: { value: '7' } }); // ISO 12800
    expect(useCameraStore.getState().settings.iso).toBe(12800);

    // Diagnostic card should now warn of overexposure & heavy noise
    expect(screen.getByRole('status')).toHaveTextContent('Overexposed');
    expect(screen.getByRole('status')).toHaveTextContent('Heavy noise');

    // Switch White Balance preset to Tungsten and focal length to 135mm
    fireEvent.click(screen.getByRole('button', { name: 'Tungsten' }));
    expect(useCameraStore.getState().settings.whiteBalanceK).toBe(3200);

    fireEvent.click(screen.getByRole('button', { name: '135mm' }));
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(135);

    // Reset restores balanced exposure
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(useCameraStore.getState().settings.aperture).toBe(2.8);
    expect(useCameraStore.getState().settings.iso).toBe(200);
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(50);
    expect(screen.getByRole('status')).toHaveTextContent('Balanced exposure');
  });
});
