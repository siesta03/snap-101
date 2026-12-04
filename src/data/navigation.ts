import type { AppTabId } from '../types/photography';

export interface NavTabDefinition {
  id: AppTabId;
  label: string;
  pageTitle: string;
  description: string;
}

export const NAV_TABS: readonly NavTabDefinition[] = [
  {
    id: 'simulator',
    label: 'Simulator',
    pageTitle: 'Camera Simulator | Snap 101',
    description:
      'Dial in aperture, shutter speed, ISO, white balance, and focal length with real-time visual feedback.',
  },
  {
    id: 'knowledge',
    label: 'Knowledge Hub',
    pageTitle: 'Knowledge Hub | Snap 101',
    description:
      'Bite-sized photography fundamentals with embedded interactive demos and Fix This Shot challenges.',
  },
  {
    id: 'framing',
    label: 'Framing',
    pageTitle: 'Framing & Composition | Snap 101',
    description:
      'Practice composition guides, aspect ratios, and lead room over curated scenes or your own photos.',
  },
  {
    id: 'posing',
    label: 'Posing',
    pageTitle: 'Posing Assistant | Snap 101',
    description:
      'Filterable pose silhouettes, verbal director cues, and quick-reference shot lists for live shoots.',
  },
  {
    id: 'lighting',
    label: 'Lighting',
    pageTitle: '3D Lighting Studio | Snap 101',
    description:
      'Interactive 3D studio lighting visualizer with movable Key, Fill, and Rim lights and classic presets.',
  },
] as const;

export interface KnowledgeTrackPreview {
  id: string;
  title: string;
  topics: readonly string[];
}

export const KNOWLEDGE_TRACKS: readonly KnowledgeTrackPreview[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    topics: [
      'Exposure Triangle',
      'Stops Explained',
      'Metering Modes',
      'White Balance',
    ],
  },
  {
    id: 'lenses-optics',
    title: 'Lenses & Optics',
    topics: [
      'Focal Length & Compression',
      'Aperture & Bokeh',
      'Sensor Crop Factor',
    ],
  },
  {
    id: 'seeing-light',
    title: 'Seeing Light',
    topics: [
      'Hard vs. Soft Light',
      'Inverse Square Law',
      'Golden Hour vs. Midday',
    ],
  },
  {
    id: 'composition-directing',
    title: 'Composition & Directing',
    topics: ['Visual Weight', 'Leading Lines', 'Directing Non-Models'],
  },
] as const;
