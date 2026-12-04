import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../App';
import { DEFAULT_SIMULATOR_SCENE_ID, LESSONS } from '../../../data';
import {
  COMPLETED_LESSONS_STORAGE_KEY,
  useAppStore,
  useCameraStore,
  useKnowledgeStore,
} from '../../../store';
import { KnowledgeView } from '../KnowledgeView';

describe('Interactive Knowledge Hub', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '#knowledge');
    useAppStore.setState({ activeTab: 'knowledge' });
    useKnowledgeStore.setState({ completedLessonIds: [] });
    useCameraStore.getState().selectScene(DEFAULT_SIMULATOR_SCENE_ID);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all 5 lessons with visual cards, Do/Avoid rules, and filters by difficulty', () => {
    render(<KnowledgeView />);

    expect(LESSONS).toHaveLength(5);
    expect(screen.getByText('Showing 5 of 5 lessons')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'The Exposure Triangle' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Do' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Avoid' })).toBeInTheDocument();

    const filterGroup = screen.getByRole('group', {
      name: 'Filter lessons by level',
    });

    // Filter to Beginner (3 lessons)
    fireEvent.click(
      within(filterGroup).getByRole('button', { name: /Beginner/i }),
    );
    expect(screen.getByText('Showing 3 of 5 lessons')).toBeInTheDocument();

    // Filter to Intermediate (2 lessons) and verify active lesson updates automatically
    fireEvent.click(
      within(filterGroup).getByRole('button', { name: /Intermediate/i }),
    );
    expect(screen.getByText('Showing 2 of 5 lessons')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'White Balance & Color Temperature',
      }),
    ).toBeInTheDocument();

    // Step to next intermediate lesson
    fireEvent.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Focal Length & Perspective Compression',
      }),
    ).toBeInTheDocument();
  });

  it('tracks lesson completion and persists progress in localStorage', () => {
    render(<KnowledgeView />);

    const progress = screen.getByLabelText('Learning Progress');
    expect(progress).toHaveAttribute('value', '0');
    expect(screen.getByText('0 / 5 completed')).toBeInTheDocument();

    const completeBtn = screen.getByRole('button', {
      name: 'Mark as Complete',
    });
    fireEvent.click(completeBtn);

    expect(
      screen.getByRole('button', { name: 'Completed' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(progress).toHaveAttribute('value', '1');
    expect(screen.getByText('1 / 5 completed')).toBeInTheDocument();

    const stored = JSON.parse(
      window.localStorage.getItem(COMPLETED_LESSONS_STORAGE_KEY) ?? '[]',
    ) as string[];
    expect(stored).toContain('exposure-triangle');

    // Toggle off
    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(progress).toHaveAttribute('value', '0');
    const afterUncheck = JSON.parse(
      window.localStorage.getItem(COMPLETED_LESSONS_STORAGE_KEY) ?? '[]',
    ) as string[];
    expect(afterUncheck).toEqual([]);
  });

  it('transfers a lesson preset into Zustand and switches to the Simulator tab on Load in Simulator', () => {
    render(<App />);

    // Select "Depth of Field & Bokeh" lesson
    fireEvent.click(
      screen.getByRole('button', { name: /Depth of Field & Bokeh/i }),
    );
    expect(
      screen.getByRole('heading', { level: 2, name: 'Depth of Field & Bokeh' }),
    ).toBeInTheDocument();

    // Load preset into Simulator
    fireEvent.click(screen.getByRole('button', { name: /Load in Simulator/i }));

    // Active tab switched to Simulator with exact preset loaded in Zustand
    expect(useAppStore.getState().activeTab).toBe('simulator');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Camera Settings Simulator',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Simulator' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const cam = useCameraStore.getState();
    expect(cam.activeSceneId).toBe('night-city-bokeh');
    expect(cam.settings.aperture).toBe(1.4);
    expect(cam.settings.shutterSeconds).toBe(1 / 250);
    expect(cam.settings.iso).toBe(800);
    expect(cam.settings.focalLengthMm).toBe(85);
    expect(cam.settings.whiteBalanceK).toBe(3800);
  });
});
