import { z } from 'zod';

export const Transit = z.object({
  sources: z.array(z.object({ id: z.string(), title: z.string(), url: z.string().nullable() })),
  routes: z.array(z.object({ id: z.string(), name: z.string(), color: z.string(), hex: z.string(), status: z.string(), sourceId: z.string().nullable(), places: z.array(z.string()) })),
  tariffs: z.array(z.object({ id: z.string(), label: z.string(), baseCentavos: z.number(), baseKm: z.number(), perKmCentavos: z.number(),
    discountedBaseCentavos: z.number().nullable(), discountPercent: z.number(), maxPassengers: z.number(), sourceId: z.string(), effectiveFrom: z.string() })),
  zones: z.array(z.object({ code: z.string(), color: z.string(), hex: z.string(), barangays: z.array(z.string()), sourceId: z.string() })),
});
export type Transit = z.infer<typeof Transit>;
export type TransitRoute = Transit['routes'][number];
export type Tariff = Transit['tariffs'][number];

/** Estimate: every started kilometre past the base distance is charged in full. */
export function fareFor(t: Tariff, km: number, discounted: boolean) {
  if (!Number.isFinite(km) || km <= 0 || km > 100) return null;
  const regular = t.baseCentavos + Math.max(0, Math.ceil(km - t.baseKm)) * t.perKmCentavos;
  if (!discounted) return regular;
  if (regular === t.baseCentavos && t.discountedBaseCentavos !== null) return t.discountedBaseCentavos;
  return Math.round((regular * (100 - t.discountPercent)) / 100);
}

export interface Leg { route: TransitRoute; board: string; alight: string }

/** Direct rides first. If there are none, pairs of rides that share a listed place. */
export function findTrips(routes: TransitRoute[], from: string, to: string): Leg[][] {
  if (from === to) return [];
  const starts = routes.filter((r) => r.places.includes(from));
  const direct = starts.filter((r) => r.places.includes(to)).map((route) => [{ route, board: from, alight: to }]);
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

export const matchPlace = (routes: TransitRoute[], text: string) =>
  routes.flatMap((r) => r.places).find((p) => p.toLowerCase() === text.trim().toLowerCase()) ?? null;
