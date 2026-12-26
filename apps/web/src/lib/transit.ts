import { z } from 'zod';

export { fareFor, findTrips } from '../../../api/src/lib/fare';

export const Transit = z.object({
  savedAt: z.string().optional(), // set when this is a copy saved on the device
  sources: z.array(z.object({ id: z.string(), title: z.string(), url: z.string().nullable(), official: z.boolean().optional() })),
  routes: z.array(z.object({ id: z.string(), name: z.string(), color: z.string(), hex: z.string(), status: z.string(), sourceId: z.string().nullable(), places: z.array(z.string()) })),
  tariffs: z.array(z.object({ id: z.string(), label: z.string(), baseCentavos: z.number(), baseKm: z.number(), perKmCentavos: z.number(),
    discountedBaseCentavos: z.number().nullable(), discountPercent: z.number(), maxPassengers: z.number(), sourceId: z.string(), effectiveFrom: z.string(),
    posted: z.array(z.array(z.number())).nullable().optional() })),
  zones: z.array(z.object({ code: z.string(), color: z.string(), hex: z.string(), barangays: z.array(z.string()), sourceId: z.string() })),
});
export type Transit = z.infer<typeof Transit>;
export type TransitRoute = Transit['routes'][number];

export const matchPlace = (routes: TransitRoute[], text: string) =>
  routes.flatMap((r) => r.places).find((p) => p.toLowerCase() === text.trim().toLowerCase()) ?? null;
