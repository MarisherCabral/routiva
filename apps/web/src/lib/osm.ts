// Jeepney route lines and terminals from OpenStreetMap (ODbL). No imports: also run directly by Node.
export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const BOX = '15.10,120.50,15.21,120.64'; // Angeles City and Clark
export const QUERY = `[out:json][timeout:60];(relation["type"="route"]["route"~"^(share_taxi|bus|jeepney)$"]["name"~"^Jeepney",i](${BOX});node["amenity"="bus_station"](${BOX}););out geom;`;

interface Point { lat: number; lon: number }
export interface OsmElement { type: string; id: number; lat?: number; lon?: number; tags?: Record<string, string>;
  members?: { type: string; role?: string; geometry?: (Point | null)[] }[] }
export interface MapData {
  fetchedAt: string;
  routes: { id: number; name: string; from: string; to: string; colour: string; lines: number[][][] }[];
  terminals: { id: number; name: string; at: number[] }[];
}

export function toMapData(elements: OsmElement[], fetchedAt: string): MapData {
  const data: MapData = { fetchedAt, routes: [], terminals: [] };
  for (const e of elements) {
    const t = e.tags ?? {};
    if (e.type === 'node' && e.lat !== undefined && e.lon !== undefined) data.terminals.push({ id: e.id, name: t.name ?? 'Unnamed terminal', at: [e.lon, e.lat] });
    if (e.type !== 'relation') continue;
    const lines = (e.members ?? []).filter((m) => m.type === 'way')
      .map((m) => (m.geometry ?? []).filter((p): p is Point => !!p).map((p) => [p.lon, p.lat])).filter((l) => l.length > 1);
    if (lines.length) data.routes.push({ id: e.id, name: t.name ?? `Route ${e.id}`, from: t.from ?? '', to: t.to ?? '',
      colour: /^#[0-9a-f]{6}$/i.test(t.colour ?? '') ? t.colour! : '#047857', lines });
  }
  data.routes.sort((a, b) => a.name.localeCompare(b.name));
  return data;
}

export async function fetchMapData(): Promise<MapData> {
  const res = await fetch(OVERPASS_URL, { method: 'POST', body: new URLSearchParams({ data: QUERY }),
    // Outside a browser the service expects the caller to identify itself.
    headers: typeof document === 'undefined' ? { 'User-Agent': 'Routiva route importer' } : {}, signal: AbortSignal.timeout(70_000) });
  if (!res.ok) throw new Error('OpenStreetMap is busy. Try again in a minute.');
  const body = (await res.json()) as { elements: OsmElement[] };
  return toMapData(body.elements, new Date().toISOString());
}

/** Straight-line distance in kilometres between [lon, lat] points. */
export function distanceKm(a: number[], b: number[]) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[1] - a[1]) * r) / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
