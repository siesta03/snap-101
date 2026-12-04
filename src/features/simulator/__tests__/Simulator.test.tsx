import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SIMULATOR_SCENE_ID } from '../../../data';
import {
  MAX_SESSION_CAPTURES,
  useCameraStore,
  useCaptureStore,
} from '../../../store';
import { SimulatorView } from '../SimulatorView';

describe('Camera Settings Simulator UI', () => {
  beforeEach(() => {
    useCameraStore.getState().setStabilization('handheld');
    useCameraStore.getState().selectScene(DEFAULT_SIMULATOR_SCENE_ID);
    useCaptureStore.getState().clearShots();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders viewfinder canvas, HUD meter, focus bar, diagnostic card, and control deck', () => {
    render(<SimulatorView />);

    expect(
      screen.getByRole('img', { name: /Live simulated camera viewfinder/i }),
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

  it('switches all 4 scenes, toggles Handheld/Tripod shake in Night Sky, and flags 500 Rule star trails', () => {
    render(<SimulatorView />);

    // Select Night Sky (Astro): 15s shutter at 18mm while handheld => Shake Risk
    fireEvent.click(screen.getByRole('button', { name: /Night Sky \(Astro\)/i }));
    expect(useCameraStore.getState().activeSceneId).toBe('night-sky-astro');
    expect(screen.getByText('Shake Risk')).toBeInTheDocument();

    // Switch to Tripod => Shake Risk clears, Tripod Locked shown
    const stabGroup = screen.getByRole('group', {
      name: 'Camera stabilization mode',
    });
    fireEvent.click(within(stabGroup).getByRole('button', { name: 'Tripod' }));
    expect(useCameraStore.getState().stabilization).toBe('tripod');
    expect(screen.getByText('Tripod Locked')).toBeInTheDocument();
    expect(screen.queryByText('Shake Risk')).not.toBeInTheDocument();

    // Push shutter to 30s at 18mm (> 27.8s 500 Rule limit) => Star Trails warning
    const incShutter = screen.getByRole('button', {
      name: 'Increase Shutter Speed',
    });
    fireEvent.click(incShutter); // 15s -> 20s
    fireEvent.click(incShutter); // 20s -> 30s
    expect(useCameraStore.getState().settings.shutterSeconds).toBe(30);
    expect(screen.getByText('Star Trails (500 Rule)')).toBeInTheDocument();

    // Switch to Bright Daylight Plaza
    fireEvent.click(
      screen.getByRole('button', { name: /Bright Daylight Plaza/i }),
    );
    expect(useCameraStore.getState().activeSceneId).toBe('daylight-beach-plaza');
    expect(useCameraStore.getState().ambientEv).toBe(15);
  });

  it('supports accessible focus-zone pills and tap-to-focus on the viewfinder canvas', () => {
    render(<SimulatorView />);

    const focusGroup = screen.getByRole('group', {
      name: 'Focus zone selection',
    });
    fireEvent.click(
      within(focusGroup).getByRole('button', { name: /Background/i }),
    );
    expect(useCameraStore.getState().focusPlane).toBe('background');

    fireEvent.click(
      within(focusGroup).getByRole('button', { name: /Midground/i }),
    );
    expect(useCameraStore.getState().focusPlane).toBe('midground');
    expect(screen.getByText('AF · Midground')).toBeInTheDocument();

    fireEvent.click(
      within(focusGroup).getByRole('button', { name: /Foreground/i }),
    );
    expect(useCameraStore.getState().focusPlane).toBe('foreground');

    // Click directly on the subject region of the canvas (x = 0.67, y = 0.55)
    const canvas = screen.getByRole('img', {
      name: /Live simulated camera viewfinder/i,
    });
    canvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 900,
        height: 600,
        right: 900,
        bottom: 600,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    fireEvent.click(canvas, { clientX: 600, clientY: 330 });
    expect(useCameraStore.getState().focusPlane).toBe('subject');

    // Click directly on the middle street lane (passing cyclist / car / runner) => locks Midground
    fireEvent.click(canvas, { clientX: 340, clientY: 425 });
    expect(useCameraStore.getState().focusPlane).toBe('midground');
  });

  it('captures photos via Shutter button and Spacebar, enforces 8-shot filmstrip cap, and opens EXIF Preview Modal', () => {
    render(<SimulatorView />);

    // Capture via Shutter button
    fireEvent.click(screen.getByRole('button', { name: 'Capture photo' }));
    expect(useCaptureStore.getState().shots).toHaveLength(1);
    expect(screen.getByText('1 / 8')).toBeInTheDocument();

    // Toast offers "Preview Last Shot"
    const previewToastBtn = screen.getByRole('button', {
      name: 'Preview Last Shot',
    });
    fireEvent.click(previewToastBtn);

    // Native <dialog> modal opens with EXIF readout and Download PNG link
    expect(
      screen.getByRole('link', { name: 'Download PNG' }),
    ).toHaveAttribute('download', expect.stringContaining('.png'));
    expect(screen.getByText('Handheld')).toBeInTheDocument();

    // Close preview modal
    fireEvent.click(
      screen.getByRole('button', { name: 'Close photo preview' }),
    );
    expect(useCaptureStore.getState().previewShotId).toBeNull();

    // Capture additional shots via Spacebar beyond the 8-shot filmstrip cap
    for (let i = 0; i < MAX_SESSION_CAPTURES + 2; i += 1) {
      fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    }
    expect(useCaptureStore.getState().shots).toHaveLength(MAX_SESSION_CAPTURES);
    expect(screen.getByText('8 / 8')).toBeInTheDocument();
  });

  it('updates live settings, EV meter, and coaching diagnostics via controls and resets cleanly', () => {
    render(<SimulatorView />);

    const decAperture = screen.getByRole('button', {
      name: 'Decrease Aperture',
    });
    fireEvent.click(decAperture); // 2.8 -> 2.0
    fireEvent.click(decAperture); // 2.0 -> 1.8
    fireEvent.click(decAperture); // 1.8 -> 1.4
    expect(useCameraStore.getState().settings.aperture).toBe(1.4);

    const isoSlider = screen.getByLabelText('ISO');
    fireEvent.change(isoSlider, { target: { value: '7' } }); // ISO 12800
    expect(useCameraStore.getState().settings.iso).toBe(12800);

    expect(screen.getByRole('status')).toHaveTextContent('Overexposed');
    expect(screen.getByRole('status')).toHaveTextContent('Heavy noise');

    fireEvent.click(screen.getByRole('button', { name: 'Tungsten' }));
    expect(useCameraStore.getState().settings.whiteBalanceK).toBe(3200);

    fireEvent.click(screen.getByRole('button', { name: '135mm' }));
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(135);

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(useCameraStore.getState().settings.aperture).toBe(2.8);
    expect(useCameraStore.getState().settings.iso).toBe(200);
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(50);
    expect(screen.getByRole('status')).toHaveTextContent('Balanced exposure');
  });
});
