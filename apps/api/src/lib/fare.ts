// Pure fare and route logic, shared by the API (assistant tools) and the web app. No imports.
export interface Tariff { id: string; label: string; baseCentavos: number; baseKm: number; perKmCentavos: number;
  discountedBaseCentavos: number | null; discountPercent: number; maxPassengers: number; posted?: number[][] | null }
export interface RouteLike { id: string; color: string; name: string; places: string[] }

/** The posted matrix wins when it lists the distance; otherwise every started kilometre past the base is charged. */
export function fareFor(t: Tariff, km: number, discounted: boolean) {
  if (!Number.isFinite(km) || km <= 0 || km > 100) return null;
  const row = t.posted?.find((r) => r[0] === km);
  if (row) return row[discounted ? 2 : 1];
  const regular = t.baseCentavos + Math.max(0, Math.ceil(km - t.baseKm)) * t.perKmCentavos;
  if (!discounted) return regular;
  if (regular === t.baseCentavos && t.discountedBaseCentavos !== null) return t.discountedBaseCentavos;
  return Math.round((regular * (100 - t.discountPercent)) / 100);
}

/** Direct rides first. If there are none, pairs of rides that share a listed place. */
export function findTrips<R extends RouteLike>(routes: R[], from: string, to: string) {
  type Leg = { route: R; board: string; alight: string };
  if (from === to) return [] as Leg[][];
  const starts = routes.filter((r) => r.places.includes(from));
  const direct: Leg[][] = starts.filter((r) => r.places.includes(to)).map((route) => [{ route, board: from, alight: to }]);
  if (direct.length) return direct;
  const trips: Leg[][] = [];
  for (const a of starts) {
    for (const b of routes) {
      if (a.id === b.id || !b.places.includes(to)) continue;
      const shared = a.places.filter((p) => b.places.includes(p));
      if (shared.length) trips.push([{ route: a, board: from, alight: shared[0] }, { route: b, board: shared[0], alight: to }]);
    }
  }
  return trips.slice(0, 6);
}
