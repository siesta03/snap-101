import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { useAppStore } from './store';

describe('Snap 101 landing shell', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#simulator');
    useAppStore.setState({ activeTab: 'simulator' });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the primary navigation tabs and defaults to Simulator', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).toBeInTheDocument();

    const simulatorLink = screen.getByRole('link', { name: 'Simulator' });
    const knowledgeLink = screen.getByRole('link', { name: 'Knowledge Hub' });
    const framingLink = screen.getByRole('link', { name: 'Framing' });
    const posingLink = screen.getByRole('link', { name: 'Posing' });
    const lightingLink = screen.getByRole('link', { name: 'Lighting' });

    expect(simulatorLink).toHaveAttribute('aria-current', 'page');
    expect(knowledgeLink).not.toHaveAttribute('aria-current');
    expect(framingLink).not.toHaveAttribute('aria-current');
    expect(posingLink).not.toHaveAttribute('aria-current');
    expect(lightingLink).not.toHaveAttribute('aria-current');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Camera Settings Simulator' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Camera Simulator | Snap 101');

    // Brand logo, developer credit, and Lazy Sleep copyright footer
    const brandLogo = screen.getByTestId('brand-logo');
    expect(brandLogo).toHaveAttribute(
      'src',
      expect.stringContaining('images/snap101-logo.png'),
    );
    expect(screen.getByText('Photography Sandbox')).toBeInTheDocument();
    expect(screen.getByText('by Lazy Sleep')).toBeInTheDocument();

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(/© \d{4} Lazy Sleep\. All rights reserved\./);
  });

  it('switches views, current-page indicator, and document title across all tabs', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: 'Knowledge Hub' }));
    expect(screen.getByRole('link', { name: 'Knowledge Hub' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Knowledge Hub' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Knowledge Hub | Snap 101');

    fireEvent.click(screen.getByRole('link', { name: 'Framing' }));
    expect(screen.getByRole('link', { name: 'Framing' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Framing & Composition',
      }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Framing & Composition | Snap 101');

    fireEvent.click(screen.getByRole('link', { name: 'Posing' }));
    expect(screen.getByRole('link', { name: 'Posing' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Posing Assistant',
      }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Posing Assistant | Snap 101');
  });
});
