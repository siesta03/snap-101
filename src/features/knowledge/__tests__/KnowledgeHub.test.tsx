import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../App';
import { DEFAULT_SIMULATOR_SCENE_ID, LESSONS } from '../../../data';
import {
  COMPLETED_LESSONS_STORAGE_KEY,
  useAppStore,
  useCameraStore,
  useKnowledgeStore,
  useLightingStore,
} from '../../../store';
import { KnowledgeView } from '../KnowledgeView';
import { LessonMediaEmbed, parseLessonVideoUrl } from '../visuals';

describe('Interactive Knowledge Hub', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '#knowledge');
    useAppStore.setState({ activeTab: 'knowledge' });
    useKnowledgeStore.setState({ completedLessonIds: [] });
    useCameraStore.getState().selectScene(DEFAULT_SIMULATOR_SCENE_ID);
    useLightingStore.getState().applyPreset('split');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all 10 lessons with motion visuals, Do/Avoid rules, and filters by difficulty', () => {
    render(<KnowledgeView />);

    expect(LESSONS).toHaveLength(10);
    expect(screen.getByText('Showing 10 of 10 lessons')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'The Exposure Triangle' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Do' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Avoid' }),
    ).toBeInTheDocument();

    // Motion visual Play/Pause toggle must not set aria-pressed when switching Pause <-> Play
    const pauseBtn = screen.getByRole('button', { name: 'Pause animation' });
    expect(pauseBtn).not.toHaveAttribute('aria-pressed');
    fireEvent.click(pauseBtn);
    expect(
      screen.getByRole('button', { name: 'Play animation' }),
    ).not.toHaveAttribute('aria-pressed');

    const filterGroup = screen.getByRole('group', {
      name: 'Filter lessons by level',
    });

    // Filter to Beginner (5 lessons)
    fireEvent.click(
      within(filterGroup).getByRole('button', { name: /Beginner/i }),
    );
    expect(screen.getByText('Showing 5 of 10 lessons')).toBeInTheDocument();

    // Filter to Intermediate (5 lessons)
    fireEvent.click(
      within(filterGroup).getByRole('button', { name: /Intermediate/i }),
    );
    expect(screen.getByText('Showing 5 of 10 lessons')).toBeInTheDocument();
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

  it('filters lessons by keyword search and supports empty-state reset', () => {
    render(<KnowledgeView />);

    const searchInput = screen.getByRole('searchbox', {
      name: 'Search lessons by topic or keyword',
    });

    // Search for Astrophotography 500 Rule
    fireEvent.change(searchInput, { target: { value: '500 Rule' } });
    expect(screen.getByText('Showing 1 of 10 lessons')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Astrophotography & The 500 Rule',
      }),
    ).toBeInTheDocument();

    // Interactive focal length button inside Astrophotography motion visual updates limit
    fireEvent.click(screen.getByRole('button', { name: '35mm' }));
    expect(
      screen.getByText(/500 Rule Limit at 35mm: ≤ 14\.3s/i),
    ).toBeInTheDocument();

    // Search for unmatched term shows empty state
    fireEvent.change(searchInput, { target: { value: 'xyznonexistent' } });
    expect(screen.getByText('Showing 0 of 10 lessons')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'No lessons match your filter',
      }),
    ).toBeInTheDocument();

    // Reset Search & Filters restores all 10 lessons
    fireEvent.click(
      screen.getByRole('button', { name: /Reset Search & Filters/i }),
    );
    expect(screen.getByText('Showing 10 of 10 lessons')).toBeInTheDocument();
  });

  it('grades the 1-question self-check quiz with accessible feedback and Try Again reset', () => {
    render(<KnowledgeView />);

    // Submit without selecting an option shows polite prompt
    fireEvent.click(screen.getByRole('button', { name: 'Check Answer' }));
    expect(
      screen.getByText('Select an option first to check your answer.'),
    ).toBeInTheDocument();

    // Pick wrong answer first
    fireEvent.click(
      screen.getByRole('radio', {
        name: /Close aperture by 1 stop from f\/2\.8 to f\/4\.0/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check Answer' }));
    expect(screen.getByText('Not quite — here is why:')).toBeInTheDocument();

    // Reset and pick correct answer
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    fireEvent.click(
      screen.getByRole('radio', {
        name: /Raise ISO by 1 stop from ISO 200 to ISO 400/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check Answer' }));
    expect(screen.getByText('Spot on!')).toBeInTheDocument();
  });

  it('tracks lesson completion out of 10 and persists progress in localStorage', () => {
    render(<KnowledgeView />);

    const progress = screen.getByLabelText('Learning Progress');
    expect(progress).toHaveAttribute('value', '0');
    expect(progress).toHaveAttribute('max', '10');
    expect(screen.getByText('0 / 10 completed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Mark as Complete' }));
    expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(progress).toHaveAttribute('value', '1');
    expect(screen.getByText('1 / 10 completed')).toBeInTheDocument();

    const stored = JSON.parse(
      window.localStorage.getItem(COMPLETED_LESSONS_STORAGE_KEY) ?? '[]',
    ) as string[];
    expect(stored).toContain('exposure-triangle');

    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(progress).toHaveAttribute('value', '0');
    expect(screen.getByText('0 / 10 completed')).toBeInTheDocument();
  });

  it('deep-links Astrophotography lesson to Night Sky scene on Tripod with background focus', async () => {
    render(<App />);

    fireEvent.click(
      await screen.findByRole('button', {
        name: /Astrophotography & The 500 Rule/i,
      }),
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Astrophotography & The 500 Rule',
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Try This in Simulator/i }),
    );

    expect(useAppStore.getState().activeTab).toBe('simulator');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Camera Settings Simulator',
      }),
    ).toBeInTheDocument();

    const cam = useCameraStore.getState();
    expect(cam.activeSceneId).toBe('night-sky-astro');
    expect(cam.stabilization).toBe('tripod');
    expect(cam.focusPlane).toBe('background');
    expect(cam.settings.focalLengthMm).toBe(18);
    expect(cam.settings.aperture).toBe(2.0);
    expect(cam.settings.shutterSeconds).toBe(15);
    expect(cam.settings.iso).toBe(3200);
  });

  it('deep-links Handheld Stability and Selective Focus presets with exact stabilization and focusPlane', () => {
    render(<KnowledgeView />);

    // Handheld Stability preset
    fireEvent.click(
      screen.getByRole('button', {
        name: /Handheld Stability & Reciprocal Rule/i,
      }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Try This in Simulator/i }),
    );
    let cam = useCameraStore.getState();
    expect(cam.activeSceneId).toBe('night-city-bokeh');
    expect(cam.stabilization).toBe('handheld');
    expect(cam.settings.shutterSeconds).toBe(1 / 15);
    expect(cam.settings.focalLengthMm).toBe(85);

    // Focus Planes preset
    fireEvent.click(
      screen.getByRole('button', {
        name: /Mastering Focus Planes & Selective Focus/i,
      }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Try This in Simulator/i }),
    );
    cam = useCameraStore.getState();
    expect(cam.activeSceneId).toBe('golden-hour-street');
    expect(cam.focusPlane).toBe('foreground');
    expect(cam.settings.aperture).toBe(1.4);
  });

  it('deep-links Reading Light lesson directly into Lighting Studio with Rembrandt preset', () => {
    render(<KnowledgeView />);

    fireEvent.click(
      screen.getByRole('button', {
        name: /Reading Light: Hard vs\. Soft & Studio Patterns/i,
      }),
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Reading Light: Hard vs. Soft & Studio Patterns',
      }),
    ).toBeInTheDocument();

    // Toggle hard vs soft light inside motion visual
    fireEvent.click(screen.getByRole('button', { name: 'Hard Bare' }));
    expect(
      screen.getByText(/Crisp Hard Terminator \(Small Bare Source\)/i),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Try This in Lighting Studio/i }),
    );

    expect(useAppStore.getState().activeTab).toBe('lighting');
    expect(useLightingStore.getState().activePresetId).toBe('rembrandt');
  });

  it('safely parses and renders optional videoUrl embeds for YouTube and WebM clips', () => {
    expect(
      parseLessonVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).toEqual({
      kind: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    });
    expect(parseLessonVideoUrl('/media/shutter-demo.webm')).toEqual({
      kind: 'native',
      src: '/media/shutter-demo.webm',
      mimeType: 'video/webm',
    });
    expect(parseLessonVideoUrl('javascript:alert(1)')).toBeNull();

    const { rerender, container } = render(
      <LessonMediaEmbed
        videoUrl="/media/shutter-demo.webm"
        lessonTitle="Shutter Demo"
      />,
    );
    const videoEl = container.querySelector('video');
    expect(videoEl).not.toBeNull();
    expect(videoEl).toHaveAttribute('width', '800');
    expect(videoEl).toHaveAttribute('height', '450');
    expect(videoEl).toHaveAttribute('loading', 'lazy');

    rerender(
      <LessonMediaEmbed
        videoUrl="https://youtu.be/dQw4w9WgXcQ"
        lessonTitle="Shutter Demo"
      />,
    );
    const iframeEl = screen.getByTitle('Shutter Demo video guide');
    expect(iframeEl).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(iframeEl).toHaveAttribute('loading', 'lazy');
  });
});
