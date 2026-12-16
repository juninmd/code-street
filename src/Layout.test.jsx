import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Layout from './Layout';

jest.mock('./components/LiveTicker', () => () => <div data-testid="ticker" />);
jest.mock('./components/IPOAlert', () => () => null);

const renderAt = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<p>board</p>} />
        <Route path="luxury" element={<p>luxury page</p>} />
      </Route>
    </Routes>
  </MemoryRouter>,
);

describe('Layout navigation', () => {
  it('lists every secondary section in the desktop "More" menu', () => {
    renderAt('/');
    const [desktopMore] = screen.getAllByRole('button', { name: /more/i });
    expect(desktopMore).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(desktopMore);
    expect(desktopMore).toHaveAttribute('aria-expanded', 'true');
    const menu = document.getElementById('nav-more-menu');
    ['Luxury', 'Foundry', 'B2B SaaS', 'AI Agency', 'Shark Pitch', 'ICO', 'Crash', 'Empire'].forEach((label) => {
      expect(within(menu).getByRole('link', { name: label })).toBeInTheDocument();
    });
  });

  it('opens the mobile sheet and closes it with Escape', () => {
    renderAt('/');
    const mobileMore = screen.getAllByRole('button', { name: /more/i })[1];
    fireEvent.click(mobileMore);
    const sheet = screen.getByRole('dialog', { name: 'All sections' });
    expect(within(sheet).getByRole('link', { name: 'Talent' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('highlights "More" when the current page lives in it', () => {
    renderAt('/luxury');
    expect(screen.getByText('luxury page')).toBeInTheDocument();
    const [desktopMore] = screen.getAllByRole('button', { name: /more/i });
    expect(desktopMore.className).toContain('text-brand-strong');
  });
});
