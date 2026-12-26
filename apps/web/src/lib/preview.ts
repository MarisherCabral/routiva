// Used only by the standalone preview build: the same sourced dataset the server imports.
import data from '../../../api/data/angeles.json';

const places = [...new Set(data.routes.flatMap((r) => r.places))].sort();

export function previewData(path: string): unknown {
  const url = new URL(path, 'http://preview');
  if (url.pathname === '/locations') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    return { items: places.filter((p) => p.toLowerCase().includes(q)).slice(0, 8).map((name) => ({ id: name, name, kind: 'landmark', area: data.city, isSample: false })) };
  }
  if (url.pathname === '/transit') return data;
  if (url.pathname === '/reports/recent' || url.pathname === '/community/reports') return { items: [] };
  if (url.pathname === '/auth/me') return { user: null };
  throw new Error('Accounts need the Routiva server, which this preview does not include.');
}
