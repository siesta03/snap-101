import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POSE_LIBRARY } from '../../../data';
import { SHOT_LIST_STORAGE_KEY, usePosingStore } from '../../../store';
import type { PoseReference } from '../../../types/photography';
import { PoseMediaFrame } from '../PoseMediaFrame';
import { PosingView } from '../PosingView';

describe('Posing Assistant — Studio/Outdoor & Photo-Ready Upgrade', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePosingStore.setState({ savedPoseIds: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders 16 balanced Studio and Outdoor poses with photo-ready metadata and 3 verbal cues each', () => {
    render(<PosingView />);

    expect(POSE_LIBRARY).toHaveLength(16);
    const studioCount = POSE_LIBRARY.filter(
      (p) => p.environment === 'studio',
    ).length;
    const outdoorCount = POSE_LIBRARY.filter(
      (p) => p.environment === 'outdoor',
    ).length;
    expect(studioCount).toBe(8);
    expect(outdoorCount).toBe(8);

    expect(screen.getByText('Showing 16 of 16 poses')).toBeInTheDocument();

    for (const pose of POSE_LIBRARY) {
      expect(pose.directorCues).toHaveLength(3);
      expect(pose.environmentTips.length).toBeGreaterThanOrEqual(2);
      expect(pose.recommendedLens.length).toBeGreaterThan(0);
      expect(pose.cameraAngle.length).toBeGreaterThan(0);
      expect(pose.photoFocalPoint).toBeTruthy();
    }

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: '45° Back-Foot Weight Shift',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Say To Subject').length).toBe(16);
  });

  it('combines Environment, Subject Category, and Difficulty filters cleanly', () => {
    render(<PosingView />);

    const envGroup = screen.getByRole('group', {
      name: 'Filter poses by environment',
    });
    const catGroup = screen.getByRole('group', {
      name: 'Filter poses by category',
    });
    const diffGroup = screen.getByRole('group', {
      name: 'Filter poses by difficulty',
    });

    // Studio (Indoor) only => 8 poses
    fireEvent.click(
      within(envGroup).getByRole('button', { name: /Studio \(Indoor\)/i }),
    );
    expect(screen.getByText('Showing 8 of 16 poses')).toBeInTheDocument();

    // Combine Studio + Graduation / Convocation => 2 poses
    fireEvent.click(
      within(catGroup).getByRole('button', {
        name: /Graduation \/ Convocation/i,
      }),
    );
    expect(screen.getByText('Showing 2 of 16 poses')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Classic Studio Seated Regalia Portrait',
      }),
    ).toBeInTheDocument();

    // Switch environment to Outdoor while keeping Graduation => 2 outdoor grad poses
    fireEvent.click(
      within(envGroup).getByRole('button', { name: /Outdoor/i }),
    );
    expect(screen.getByText('Showing 2 of 16 poses')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Hero Low-Angle Cap Toss',
      }),
    ).toBeInTheDocument();

    // Combine with Difficulty = Intermediate => 1 pose
    fireEvent.click(
      within(diffGroup).getByRole('button', { name: 'Intermediate' }),
    );
    expect(screen.getByText('Showing 1 of 16 poses')).toBeInTheDocument();
  });

  it('switches Display Mode (Photo Reference, Silhouette Guide, Overlay) and opens the Pose Detail Modal', () => {
    render(<PosingView />);

    const posesWithPhoto = POSE_LIBRARY.filter((p) => Boolean(p.photoUrl)).length;
    expect(posesWithPhoto).toBe(16);

    const modeGroup = screen.getByRole('group', { name: 'Pose display mode' });
    const silhouetteBtn = within(modeGroup).getByRole('button', {
      name: 'Silhouette Guide',
    });
    const photoBtn = within(modeGroup).getByRole('button', {
      name: 'Photo Reference',
    });
    const overlayBtn = within(modeGroup).getByRole('button', {
      name: 'Overlay',
    });

    // Default Photo Reference mode renders all 16 reference artworks with zero empty slots
    expect(photoBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('img')).toHaveLength(16);
    expect(screen.queryByText('Photo slot ready')).not.toBeInTheDocument();

    // Silhouette Guide mode hides photos and "Photo slot ready" badges
    fireEvent.click(silhouetteBtn);
    expect(silhouetteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('img')).toHaveLength(0);
    expect(screen.queryByText(/Photo slot ready/i)).not.toBeInTheDocument();

    // Overlay mode renders all 16 reference artworks with translucent SVG overlay layers on top
    fireEvent.click(overlayBtn);
    expect(overlayBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('img')).toHaveLength(16);
    expect(screen.getAllByTestId('pose-overlay-layer')).toHaveLength(16);

    // Open Pose Detail Modal for a Studio pose and verify its artwork & tips render
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Open full guide for 45° Back-Foot Weight Shift',
      }),
    );
    expect(screen.getByText('Studio Setup & Prop Tips')).toBeInTheDocument();
    expect(
      screen.getAllByRole('img', {
        name: /45° Back-Foot Weight Shift/i,
      }).length,
    ).toBeGreaterThanOrEqual(2);

    // Step to next pose inside modal and close cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Next pose' }));
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Over-the-Shoulder Studio Glance',
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close pose detail' }));
    expect(
      screen.queryByText('Studio Setup & Prop Tips'),
    ).not.toBeInTheDocument();
  });

  it('renders real photo + translucent overlay when photoUrl is set and falls back gracefully when missing or on load error', () => {
    const poseWithoutPhoto: PoseReference = {
      ...POSE_LIBRARY[0],
      photoUrl: undefined,
    };

    const { rerender } = render(
      <PoseMediaFrame
        pose={poseWithoutPhoto}
        displayMode="photo"
        showSlotPathHint
      />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/Photo slot ready/i)).toBeInTheDocument();
    expect(
      screen.getByText(/\/images\/poses\/solo-weight-shift\.jpg/i),
    ).toBeInTheDocument();

    const poseWithPhoto: PoseReference = {
      ...POSE_LIBRARY[0],
      photoUrl: '/images/poses/solo-weight-shift.svg',
      photoFocalPoint: 'center 20%',
    };

    rerender(<PoseMediaFrame pose={poseWithPhoto} displayMode="photo" />);
    const img = screen.getByRole('img', {
      name: /45° Back-Foot Weight Shift/i,
    });
    expect(img).toHaveAttribute('src', '/images/poses/solo-weight-shift.svg');
    expect(img).toHaveStyle({ objectPosition: 'center 20%' });

    // Overlay mode renders both photo and translucent SVG overlay layer
    rerender(<PoseMediaFrame pose={poseWithPhoto} displayMode="overlay" />);
    expect(screen.getByTestId('pose-overlay-layer')).toBeInTheDocument();

    // If the photo fails to load (404), gracefully falls back to silhouette + "Photo slot ready" badge
    fireEvent.error(
      screen.getByRole('img', { name: /45° Back-Foot Weight Shift/i }),
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Photo slot ready')).toBeInTheDocument();
  });

  it('bookmarks poses to localStorage Shot List and filters saved items', () => {
    render(<PosingView />);

    const saveBtn = screen.getByRole('button', {
      name: 'Save 45° Back-Foot Weight Shift to Shot List',
    });
    fireEvent.click(saveBtn);

    expect(
      screen.getByRole('button', { name: 'Shot List (1)' }),
    ).toBeInTheDocument();

    const stored = JSON.parse(
      window.localStorage.getItem(SHOT_LIST_STORAGE_KEY) ?? '[]',
    ) as string[];
    expect(stored).toContain('solo-weight-shift');

    fireEvent.click(screen.getByRole('button', { name: 'Shot List (1)' }));
    expect(screen.getByText('Showing 1 of 16 poses')).toBeInTheDocument();
  });
});
