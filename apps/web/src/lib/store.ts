// Data kept on this device (IndexedDB). Every call tolerates storage being unavailable.
import { get, set } from 'idb-keyval';

export async function read<T>(key: string, fallback: T): Promise<T> {
  try { return (await get<T>(key)) ?? fallback; } catch { return fallback; }
}
export async function write(key: string, value: unknown) {
  try { await set(key, value); return true; } catch { return false; }
}

export interface SavedTrip { from: string; to: string; savedAt: string }
export const savedTrips = () => read<SavedTrip[]>('trips', []);
export async function toggleTrip(from: string, to: string) {
  const trips = await savedTrips();
  const rest = trips.filter((t) => t.from !== from || t.to !== to);
  const next = rest.length === trips.length ? [{ from, to, savedAt: new Date().toISOString() }, ...trips] : rest;
  if (!(await write('trips', next.slice(0, 30)))) throw new Error('This browser does not allow saving trips.');
}

export interface NewReport { category: string; placeLabel: string; description: string }
export interface QueuedReport extends NewReport { owner: string }
export const queuedReports = () => read<QueuedReport[]>('report-queue', []);
export async function queueReport(report: QueuedReport) {
  if (!(await write('report-queue', [...(await queuedReports()), report].slice(-10)))) throw new Error('You are offline and this browser cannot keep the report.');
}
