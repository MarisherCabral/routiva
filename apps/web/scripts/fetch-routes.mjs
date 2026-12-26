// Saves OpenStreetMap jeepney lines to public/route-lines.json so the site does not query OSM on every visit.
// Run: npm run fetch:routes
import { writeFileSync } from 'node:fs';
import { fetchMapData } from '../src/lib/osm.ts';

const data = await fetchMapData();
if (!data.routes.length) throw new Error('No routes returned; keeping the previous file.');
writeFileSync(new URL('../public/route-lines.json', import.meta.url), JSON.stringify(data));
console.log(`Saved ${data.routes.length} route lines and ${data.terminals.length} terminals.`);
