import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POSE_LIBRARY } from '../../../data';
import { SHOT_LIST_STORAGE_KEY, usePosingStore } from '../../../store';
import { PosingView } from '../PosingView';

describe('Phase 2 Posing Assistant', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePosingStore.setState({ savedPoseIds: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the full curated pose library with camera specs and 3 verbal cues per pose', () => {
    render(<PosingView />);

    expect(POSE_LIBRARY.length).toBeGreaterThanOrEqual(12);
    expect(
      screen.getByText(`Showing ${POSE_LIBRARY.length} of ${POSE_LIBRARY.length} poses`),
    ).toBeInTheDocument();

    // Every pose in data has exactly 3 director cues
    for (const pose of POSE_LIBRARY) {
      expect(pose.directorCues).toHaveLength(3);
    }

    expect(
      screen.getByRole('heading', { level: 2, name: '45° Back-Foot Weight Shift' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Say To Subject').length).toBe(
      POSE_LIBRARY.length,
    );
  });

  it('filters poses by category and difficulty', () => {
    render(<PosingView />);

    const catGroup = screen.getByRole('group', {
      name: 'Filter poses by category',
    });
    const diffGroup = screen.getByRole('group', {
      name: 'Filter poses by difficulty',
    });

    fireEvent.click(
      within(catGroup).getByRole('button', { name: /Graduation \/ Convocation/i }),
    );
    expect(screen.getByText('Showing 3 of 12 poses')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Hero Low-Angle Cap Toss' }),
    ).toBeInTheDocument();

    fireEvent.click(
      within(diffGroup).getByRole('button', { name: 'Intermediate' }),
    );
    expect(screen.getByText('Showing 1 of 12 poses')).toBeInTheDocument();

    fireEvent.click(
      within(catGroup).getByRole('button', { name: /Editorial \/ Fashion/i }),
    );
    fireEvent.click(
      within(diffGroup).getByRole('button', { name: 'Advanced' }),
    );
    expect(screen.getByText('Showing 2 of 12 poses')).toBeInTheDocument();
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
    expect(screen.getByText('Showing 1 of 12 poses')).toBeInTheDocument();
  });
});
