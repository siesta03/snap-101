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

  it('renders 3D studio stage, synchronized 2D top-down floorplan, presets, backdrop panel, and light controls', () => {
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
    expect(screen.getByTestId('floorplan-backdrop-arc')).toBeInTheDocument();
    expect(screen.getByTestId('floorplan-subject-bust')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Rembrandt');
  });

  it('switches all 3 studio subjects and updates the synchronized 2D floorplan icon', () => {
    render(<LightingView />);

    const subjectGroup = screen.getByRole('group', {
      name: 'Studio 3D subject',
    });

    fireEvent.click(
      within(subjectGroup).getByRole('button', { name: 'Product Bottle' }),
    );
    expect(useLightingStore.getState().subjectId).toBe('product');
    expect(screen.getByTestId('floorplan-subject-product')).toBeInTheDocument();

    fireEvent.click(
      within(subjectGroup).getByRole('button', { name: 'Chrome & Glass' }),
    );
    expect(useLightingStore.getState().subjectId).toBe('reflective');
    expect(
      screen.getByTestId('floorplan-subject-reflective'),
    ).toBeInTheDocument();

    fireEvent.click(
      within(subjectGroup).getByRole('button', { name: 'Portrait Bust' }),
    );
    expect(useLightingStore.getState().subjectId).toBe('bust');
    expect(screen.getByTestId('floorplan-subject-bust')).toBeInTheDocument();
  });

  it('switches classic & expanded presets, controls backdrop swatches/brightness, and toggles Silhouette mode', () => {
    render(<LightingView />);

    const presetsGroup = screen.getByRole('group', {
      name: 'Studio lighting presets',
    });

    // Classic presets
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

    // New expanded presets update both lights & backdrop
    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'High-Key Silhouette' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('High-Key Silhouette');
    expect(useLightingStore.getState().backdrop.colorHex).toBe('#FFFFFF');
    expect(useLightingStore.getState().backdrop.brightness).toBe(2.2);
    expect(useLightingStore.getState().lights[0].enabled).toBe(false);

    fireEvent.click(
      within(presetsGroup).getByRole('button', {
        name: 'High-Key Bright Studio',
      }),
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'High-Key Bright Studio',
    );

    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'Clamshell Beauty' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Clamshell Beauty');

    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'Low-Key Dramatic' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Low-Key Dramatic');

    fireEvent.click(
      within(presetsGroup).getByRole('button', { name: 'Dual-Gel Editorial' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Dual-Gel Editorial');

    // Backdrop Studio swatches, custom color picker & brightness slider
    const backdropSwatches = screen.getByRole('group', {
      name: 'Backdrop color swatches',
    });
    fireEvent.click(
      within(backdropSwatches).getByRole('button', { name: 'Coral Pink' }),
    );
    expect(useLightingStore.getState().backdrop.colorHex).toBe('#FDA4AF');

    fireEvent.change(screen.getByLabelText('Custom backdrop color'), {
      target: { value: '#ff8800' },
    });
    expect(useLightingStore.getState().backdrop.colorHex).toBe('#FF8800');

    fireEvent.change(screen.getByLabelText('Backdrop Brightness'), {
      target: { value: '2.4' },
    });
    expect(useLightingStore.getState().backdrop.brightness).toBe(2.4);

    // 1-click Silhouette Quick Toggle dims front lights & preserves colored backdrop, then restores cleanly
    fireEvent.click(
      screen.getByRole('button', { name: /Silhouette Quick Toggle/i }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('High-Key Silhouette');
    expect(useLightingStore.getState().backdrop.colorHex).toBe('#FF8800');
    expect(useLightingStore.getState().lights[0].enabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Exit Silhouette/i }));
    expect(useLightingStore.getState().lights[0].enabled).toBe(true);

    // Reset studio back to Rembrandt + Portrait Bust
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('status')).toHaveTextContent('Rembrandt');
    expect(useLightingStore.getState().subjectId).toBe('bust');
  });
});
