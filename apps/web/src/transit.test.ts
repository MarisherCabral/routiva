import { describe, expect, it } from 'vitest';
import data from '../../api/data/angeles.json';
import { fareFor, findTrips, Transit } from './lib/transit';
import { distanceKm, toMapData } from './lib/osm';
import { edgeFor, groupLines, matchColour } from './lib/mapRoutes';

const { routes, tariffs } = Transit.parse(data);
const [jeep, , trike] = tariffs;

describe('fares', () => {
  it('matches the reported jeepney table', () => {
    expect([4, 5, 6, 8, 10].map((km) => fareFor(jeep, km, false))).toEqual([1400, 1600, 1800, 2200, 2600]);
    expect(fareFor(jeep, 4, true)).toBe(1125);
    expect(fareFor(jeep, 6, true)).toBe(1440);
  });
  it('prices tricycles and rejects nonsense distances', () => {
    expect(fareFor(trike, 2.5, false)).toBe(6500);
    for (const km of [0, -1, NaN, 1000]) expect(fareFor(jeep, km, false)).toBeNull();
  });
});

describe('posted tricycle matrix', () => {
  it('returns every posted row exactly, including the discount', () => {
    for (const [km, fare, less] of trike.posted!) expect([fareFor(trike, km, false), fareFor(trike, km, true)]).toEqual([fare, less]);
  });
  it('differs from its own stated rate only at 6 km', () => {
    expect(trike.posted!.filter(([km, fare]) => fareFor({ ...trike, posted: null }, km, false) !== fare).map((r) => r[0])).toEqual([6]);
  });
});

describe('OpenStreetMap data', () => {
  it('keeps way geometry, rejects unsafe colours and reads terminals', () => {
    const data = toMapData([
      { type: 'relation', id: 1, tags: { name: 'Jeepney: A', colour: 'red;x' }, members: [{ type: 'way', geometry: [{ lat: 15, lon: 120 }, { lat: 15.1, lon: 120.1 }] }, { type: 'node' }] },
      { type: 'node', id: 2, lat: 15, lon: 120, tags: { name: 'Terminal' } },
    ], '2026-12-26T00:00:00Z');
    expect(data.routes[0]).toMatchObject({ colour: '#047857', lines: [[[120, 15], [120.1, 15.1]]] });
    expect(data.terminals[0].at).toEqual([120, 15]);
    expect(distanceKm([120, 15], [120, 16])).toBeCloseTo(111.2, 0);
  });
});

describe('map colors', () => {
  const colour = (name: string) => matchColour({ name, from: '', to: '' }, routes)?.color;
  it('matches OpenStreetMap names to jeepney colors', () => {
    expect(['Jeepney: Angeles → Sapangbato', 'Jeepney: Sapangbato → Angeles', 'Jeepney: Marisol - Pampang', 'Jeepney: Hensonville - Angeles', 'Jeepney: Main Gate - Friendship'].map(colour))
      .toEqual(['Red', 'Red', 'Green', 'White', 'Beige']);
  });
  it('leaves an unclear name without a color', () => {
    expect(colour('Jeepney: Checkpoint - Holy')).toBeUndefined();
    expect(colour('Jeepney: Somewhere else')).toBeUndefined();
    expect(colour('Jeepney: Dau - Clark - San Fernando')).toBeUndefined();
  });
  it('draws both directions as one entry in the jeepney color', () => {
    const line = (id: number, name: string) => ({ id, name, from: '', to: '', colour: '#000000', lines: [[[120, 15], [121, 16]]] });
    const groups = groupLines({ fetchedAt: '', terminals: [], routes: [line(1, 'Jeepney: Angeles → Sapangbato'), line(2, 'Jeepney: Sapangbato → Angeles'), line(3, 'Jeepney: X')] }, routes);
    expect(groups.map((g) => [g.matched, g.ids.length])).toEqual([[true, 2], [false, 1]]);
    expect(groups[0].hex).toBe(routes.find((r) => r.color === 'Red')!.hex);
    expect([edgeFor('#F9FAFB'), edgeFor('#DC2626')]).toEqual(['#1F2937', '#FFFFFF']);
  });
});

describe('route finder', () => {
  it('finds a direct ride', () => {
    expect(findTrips(routes, 'Sapang Bato', 'Pampang Market').map((t) => t.map((l) => l.route.color))).toEqual([['Red']]);
  });
  it('finds a transfer through a shared place', () => {
    const [trip] = findTrips(routes, 'Sapang Bato', 'Main Gate');
    expect(trip).toHaveLength(2);
    expect(trip[0].alight).toBe(trip[1].board);
  });
  it('returns nothing instead of inventing a connection', () => {
    expect(findTrips(routes, 'Sunset Estates', 'Sapang Bato')).toEqual([]);
  });
});

import { basicAnswer, placesIn } from './lib/basicAnswer';

describe('basic mode answers', () => {
  const t = Transit.parse(data);
  it('understands Taglish with the start said last', () => {
    expect(basicAnswer('Paano pumunta sa Main Gate galing Sapang Bato?', t)).toMatch(/^Sapang Bato to Main Gate:/);
  });
  it('knows short names and matches whole words only', () => {
    expect(placesIn('HAU to jenra', t).map((p) => p.name)).toEqual(['Holy Angel University', 'Jenra Grand Mall']);
    expect(placesIn('chau minings', t)).toEqual([]);
  });
  it('gives fares and never invents a ride', () => {
    expect(basicAnswer('tricycle 6 km', t)).toContain('₱125.00');
    expect(basicAnswer('Sunset Estates to Sapang Bato', t)).toContain('no jeepney connection');
    expect(basicAnswer('hello', t)).toContain('Tell me two places');
  });
});
