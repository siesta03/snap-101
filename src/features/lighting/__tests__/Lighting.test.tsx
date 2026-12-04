import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLightingStore } from '../../../store';
import { LightingView } from '../LightingView';

vi.mock('../StudioScene3D', () => ({
  StudioScene3D: ({
    patternName,
    onResetCamera,
  }: {
    patternName: string;
    onResetCamera: () => void;
  }) => (
    <div data-testid="mock-studio-3d">
      <span>Pattern: {patternName}</span>
      <button type="button" onClick={onResetCamera}>
        Reset Camera
      </button>
    </div>
  ),
}));

describe('Phase 3 3D Studio Lighting Visualizer UI', () => {
  beforeEach(() => {
    useLightingStore.getState().resetStudio();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders 3D studio stage, synchronized 2D top-down floorplan, presets, and light controls', () => {
    render(<LightingView />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: '3D Studio Lighting Visualizer',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('mock-studio-3d')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Top-down 2D studio floorplan/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Rembrandt');
  });

  it('switches one-click lighting presets and updates light parameters live', () => {
    render(<LightingView />);

    const presetsGroup = screen.getByRole('group', {
      name: 'Studio lighting presets',
    });

    fireEvent.click(
      within(presetsGroup).getByRole('button', {
        name: 'Butterfly / Paramount',
      }),
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Butterfly / Paramount',
    );
    expect(useLightingStore.getState().lights[0].angleDeg).toBe(0);

    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'Split' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Split');
    expect(useLightingStore.getState().lights[0].angleDeg).toBe(90);

    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'Rim Backlight' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Rim Backlight');

    // Select Rim light and adjust Kelvin + color gel
    const lightsGroup = screen.getByRole('group', { name: 'Studio lights' });
    fireEvent.click(
      within(lightsGroup).getByRole('button', { name: /Rim \/ Hair/i }),
    );
    expect(useLightingStore.getState().selectedLightId).toBe('rim');

    fireEvent.change(screen.getByLabelText('Orbit Angle'), {
      target: { value: '160' },
    });
    expect(
      useLightingStore.getState().lights.find((l) => l.id === 'rim')?.angleDeg,
    ).toBe(160);

    // Reset studio back to Rembrandt
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('status')).toHaveTextContent('Rembrandt');
  });
});
