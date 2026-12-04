import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FramingView } from '../FramingView';

describe('Phase 2 Framing & Composition Sandbox', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders interactive viewfinder, toggles overlays and aspect ratios, and updates live challenge score', () => {
    render(<FramingView />);

    const viewfinder = screen.getByRole('application', {
      name: /Interactive framing viewfinder/i,
    });
    expect(viewfinder).toBeInTheDocument();

    const overlaysGroup = screen.getByRole('group', {
      name: 'Composition guide overlays',
    });
    const spiralBtn = within(overlaysGroup).getByRole('button', {
      name: 'Golden Spiral',
    });
    fireEvent.click(spiralBtn);
    expect(spiralBtn).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Flip Horizontal' }),
    ).toBeInTheDocument();

    fireEvent.click(
      within(overlaysGroup).getByRole('button', { name: 'Portrait Headroom' }),
    );
    fireEvent.click(
      within(overlaysGroup).getByRole('button', { name: 'Center Symmetry' }),
    );

    const ratioGroup = screen.getByRole('group', {
      name: 'Aspect ratio presets',
    });
    fireEvent.click(within(ratioGroup).getByRole('button', { name: '4:5' }));
    expect(screen.getByText('Aspect 4:5')).toBeInTheDocument();

    // Switch to Architectural Symmetry challenge and pan with keyboard arrows
    fireEvent.click(
      screen.getByRole('button', { name: /Symmetry & Vanishing Point/i }),
    );
    const initialScoreText = screen.getByRole('status').textContent;
    fireEvent.keyDown(viewfinder, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(viewfinder, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(viewfinder, { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(viewfinder, { key: 'ArrowDown', shiftKey: true });
    const updatedScoreText = screen.getByRole('status').textContent;
    expect(updatedScoreText).not.toBe(initialScoreText);
  });

  it('previews local user photos via URL.createObjectURL and revokes URLs cleanly on removal', () => {
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:local-test-photo');
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    render(<FramingView />);

    const fileInput = screen.getByLabelText(
      'Upload local photo for framing practice',
    );
    const mockFile = new File(['pixels'], 'street-shot.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    expect(createSpy).toHaveBeenCalledWith(mockFile);
    expect(screen.getByAltText('street-shot.jpg')).toHaveAttribute(
      'src',
      'blob:local-test-photo',
    );
    expect(
      screen.getByText(/never uploaded to any server/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(revokeSpy).toHaveBeenCalledWith('blob:local-test-photo');
  });

  it('runs client-side AI Best Framing Analysis, toggles dashed overlays, applies crop, and supports Before/After compare', async () => {
    render(<FramingView />);

    // Privacy badge is displayed prominently
    expect(
      screen.getByText(
        /Runs 100% in your browser — your photos never leave your device\./i,
      ),
    ).toBeInTheDocument();

    // Aspect ratio selector inside AI Framing Assistant supports Original & standard crops
    const aiRatioGroup = screen.getByRole('group', {
      name: 'AI framing aspect ratio',
    });
    fireEvent.click(
      within(aiRatioGroup).getByRole('button', { name: 'Original' }),
    );
    expect(screen.getByText('Aspect Original')).toBeInTheDocument();

    // Trigger AI Best Framing Analysis
    fireEvent.click(
      screen.getByRole('button', { name: /Analyze Best Framing/i }),
    );

    await waitFor(() => {
      expect(screen.getByText('AI Suggestion')).toBeInTheDocument();
    });

    // Dashed subject box + suggested crop overlay appear and can be toggled
    expect(screen.getByTestId('ai-framing-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hide AI Guides/i }));
    expect(screen.queryByTestId('ai-framing-overlay')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show AI Guides/i }));
    expect(screen.getByTestId('ai-framing-overlay')).toBeInTheDocument();

    // Before/After compare button starts disabled until Apply AI Framing is clicked
    const compareBtn = screen.getByRole('button', {
      name: /Hold: Before \/ After/i,
    });
    expect(compareBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Apply AI Framing/i }));
    expect(compareBtn).toBeEnabled();

    // Hold Before/After reveals BEFORE badge and releases cleanly
    fireEvent.pointerDown(compareBtn);
    expect(
      screen.getByText(/BEFORE · Original Framing/i),
    ).toBeInTheDocument();
    fireEvent.pointerUp(compareBtn);
    expect(
      screen.queryByText(/BEFORE · Original Framing/i),
    ).not.toBeInTheDocument();
  });
});
