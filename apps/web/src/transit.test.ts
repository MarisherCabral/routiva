import { describe, expect, it } from 'vitest';
import data from './lib/angeles.json';
import { fareFor, findTrips, Transit } from './lib/transit';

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
