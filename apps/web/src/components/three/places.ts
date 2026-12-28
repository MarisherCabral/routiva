// The three real places in the homepage model. `listed` is the name used in the route data.
export type PlaceId = 'dau' | 'market' | 'hau';

export const PLACES: { id: PlaceId; label: string; listed: string; note: string }[] = [
  { id: 'dau', label: 'Dau Terminal', listed: 'Dau Bus Terminal', note: 'in Mabalacat, just north of Angeles City' },
  { id: 'market', label: 'Pampang Market', listed: 'Pampang Market', note: 'in Barangay Pampang' },
  { id: 'hau', label: 'Holy Angel University', listed: 'Holy Angel University', note: 'near the city center' },
];

/** The colors drawn in the model, matching the route list. */
export const COLOURS = { silver: '#C0C7D1', purple: '#7C3AED', red: '#DC2626' };
