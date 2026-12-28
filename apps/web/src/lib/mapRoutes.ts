// Gives each OpenStreetMap line the color of the matching jeepney. OSM rarely records the color, so the route name is used.
import type { MapData } from './osm';
import type { TransitRoute } from './transit';

/** Words that identify one jeepney color. Every word in a group must be in the OSM name. */
const CLUES: Record<string, string[][]> = {
  red: [['sapangbato']], green: [['marisol']], white: [['hensonville']], blue: [['pandan']], pink: [['capaya']],
  orange: [['sunset', 'nepo']], yellow: [['villa', 'pampang']], silver: [['dau', 'clark'], ['dau', 'maingate']],
  beige: [['friendship', 'maingate']], gray: [['checkpoint', 'balibago']], purple: [['checkpoint', 'highway']],
};

type Line = MapData['routes'][number];

export function matchColour(line: Pick<Line, 'name' | 'from' | 'to'>, routes: TransitRoute[]): TransitRoute | undefined {
  const words: string[] = `${line.name} ${line.from} ${line.to}`.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  // A color written in the name wins over the place names.
  const named = routes.filter((r) => words.includes(r.color.toLowerCase()));
  if (named.length === 1) return named[0];
  const joined = words.join('');
  // Lines that leave for another town are not city jeepneys, whatever else their name says.
  if (joined.includes('sanfernando') || joined.includes('porac')) return undefined;
  const has = (w: string) => (w === 'villa' || w === 'dau' ? words.includes(w) : joined.includes(w));
  const found = routes.filter((r) => CLUES[r.color.toLowerCase()]?.some((group) => group.every(has)));
  return found.length === 1 ? found[0] : undefined; // unsure means no color, never a guess between two
}

export interface Group { key: string; label: string; detail: string; hex: string; matched: boolean; ids: number[]; lines: number[][][] }

const UNMATCHED = '#64748B';

/** One entry per jeepney color (both directions together), then the lines whose color is unknown. */
export function groupLines(data: MapData, routes: TransitRoute[]): Group[] {
  const groups = new Map<string, Group>();
  for (const line of data.routes) {
    const r = matchColour(line, routes);
    const key = r ? r.color : `osm-${line.id}`;
    const g = groups.get(key) ?? { key, label: r ? `${r.color} jeepney` : line.name.replace(/^jeepney:\s*/i, ''), detail: r ? r.name : 'Color not matched',
      hex: r ? r.hex : UNMATCHED, matched: !!r, ids: [], lines: [] };
    g.ids.push(line.id);
    g.lines.push(...line.lines);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => Number(b.matched) - Number(a.matched) || a.label.localeCompare(b.label));
}

/** A dark edge under pale colors and a white one under strong colors, so every line shows on either map. */
export function edgeFor(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 170 ? '#1F2937' : '#FFFFFF';
}

export function lineFeatures(groups: Group[], selected: string | null) {
  return { type: 'FeatureCollection' as const, features: groups.map((g, i) => ({
    type: 'Feature' as const,
    // Neighbouring colors are nudged apart so shared roads show each of them.
    properties: { key: g.key, colour: g.hex, edge: edgeFor(g.hex), matched: g.matched, dim: selected !== null && selected !== g.key,
      active: selected === g.key, offset: selected === null ? ((i % 5) - 2) * 3.5 : 0 },
    geometry: { type: 'MultiLineString' as const, coordinates: g.lines },
  })) };
}
