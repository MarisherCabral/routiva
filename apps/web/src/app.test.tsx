import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteSearchForm } from './components/home/RouteSearchForm';
import { peso } from './lib/format';
import { useTheme } from './lib/theme';

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('web', () => {
  it('never invents a fare when none is on record', () => {
    expect(peso(null)).toBe('No fare on record');
    expect(peso(1350)).toContain('13.50');
  });
  it('asks for both ends of the trip', () => {
    wrap(<RouteSearchForm />);
    fireEvent.click(screen.getByRole('button', { name: /find my route/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/both/);
  });
  it('lets a keyboard user pick a suggestion', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ items: [{ id: '1', name: 'Sample University', kind: 'landmark', area: 'Sample City', isSample: true }] }))));
    wrap(<RouteSearchForm />);
    const input = screen.getByRole('combobox', { name: 'From' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'sam' } });
    await screen.findByRole('option');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('Sample University');
  });
  it('saves the theme choice', () => {
    useTheme.getState().toggle();
    expect(localStorage.getItem('routiva-theme')).toBe(useTheme.getState().theme);
  });
});
