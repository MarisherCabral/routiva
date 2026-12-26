// Free "basic mode": answers from the route data with simple matching, no AI service involved.
import { fareFor, findTrips, type Transit } from './transit';

const ALIASES: Record<string, string> = { hau: 'Holy Angel University', auf: 'Angeles University Foundation', jenra: 'Jenra Grand Mall',
  'sm clark': 'SM City Clark', 'sm telabastagan': 'SM City Telabastagan', dau: 'Dau Bus Terminal', pampang: 'Pampang Market', marquee: 'Marquee Mall',
  'city hall': 'Angeles City Hall', friendship: 'Friendship Highway', 'check point': 'Checkpoint', sapangbato: 'Sapang Bato', robinsons: 'Robinsons Angeles' };

/** Places named in the text, in the order they appear. Longer names win over shorter ones inside them. */
export function placesIn(text: string, data: Transit) {
  const names = new Map<string, string>(data.routes.flatMap((r) => r.places).map((p) => [p.toLowerCase(), p]));
  for (const [alias, name] of Object.entries(ALIASES)) if (names.has(name.toLowerCase())) names.set(alias, name);
  let rest = text.toLowerCase();
  const found: { name: string; at: number }[] = [];
  for (const key of [...names.keys()].sort((a, b) => b.length - a.length)) {
    const match = new RegExp(`(^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`).exec(rest);
    if (!match) continue;
    const at = match.index + match[1].length;
    found.push({ name: names.get(key)!, at });
    rest = rest.slice(0, at) + ' '.repeat(key.length) + rest.slice(at + key.length);
  }
  return found.sort((a, b) => a.at - b.at).filter((p, i, all) => all.findIndex((o) => o.name === p.name) === i);
}

const pesos = (centavos: number) => `₱${(centavos / 100).toFixed(2)}`;

export function basicAnswer(text: string, data: Transit): string {
  const lower = text.toLowerCase();
  const km = /(\d+(?:\.\d+)?)\s*(?:km|kilomet)/.exec(lower);
  if (km) {
    const trike = /trike|tricycle|traysikel|toda/.test(lower);
    const tariff = data.tariffs.find((t) => t.id === (trike ? 'tricycle' : 'jeepney'));
    const discounted = /student|estudyante|senior|pwd|discount|solo parent/.test(lower);
    const fare = tariff && fareFor(tariff, Number(km[1]), discounted);
    if (tariff && fare) return `${tariff.label}, ${km[1]} km${discounted ? ', discounted' : ''}: about ${pesos(fare)}. Check the posted fare matrix.`;
  }
  const places = placesIn(text, data);
  if (places.length < 2) {
    return places.length
      ? `I found "${places[0].name}". Where are you coming from or going to? Example: "from Sapang Bato to ${places[0].name}".`
      : 'Tell me two places, for example "Sapang Bato to Main Gate". For a fare, say something like "tricycle 3 km".';
  }
  // "galing X" or "from X" marks the start, even when it is said second.
  const startsAt = places.findIndex((p) => /(galing|mula|from)\s+(sa\s+|ng\s+)?$/.test(lower.slice(0, p.at)));
  const from = places[startsAt < 0 ? 0 : startsAt].name;
  const to = places.find((p) => p.name !== from)!.name;
  const trips = findTrips(data.routes, from, to);
  if (!trips.length) return `I have no jeepney connection from ${from} to ${to} with up to one transfer. That does not mean there is none. Ask a driver or try a tricycle.`;
  const minimum = data.tariffs.find((t) => t.id === 'jeepney')?.baseCentavos ?? 0;
  const options = trips.slice(0, 2).map((legs) => legs.map((l) => `${l.route.color} jeepney from ${l.board} to ${l.alight}`).join(', then ') + ` (from ${pesos(minimum * legs.length)})`);
  return `${from} to ${to}:\n• ${options.join('\n• ')}\nRoutes are unverified, so confirm the direction with the driver.`;
}
