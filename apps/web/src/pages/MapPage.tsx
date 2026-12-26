import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import maplibregl, { type Map as MapInstance, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { distanceKm, fetchMapData, type MapData } from '../lib/osm';
import { read, write } from '../lib/store';
import { PREVIEW } from '../lib/api';
import { date } from '../lib/format';
import { PageHeader } from '../components/ui/PageHeader';
import { useTheme } from '../lib/theme';

const STYLE = { light: 'https://tiles.openfreemap.org/styles/liberty', dark: 'https://tiles.openfreemap.org/styles/dark' };
const CENTER: [number, number] = [120.5887, 15.145];

/** The file saved by `npm run fetch:routes`, or the copy kept on this device. */
async function storedMapData() {
  if (!PREVIEW) {
    try {
      const res = await fetch('/route-lines.json');
      if (res.ok && res.headers.get('content-type')?.includes('json')) return (await res.json()) as MapData;
    } catch { /* offline */ }
  }
  return read<MapData | null>('map', null);
}

const lines = (data: MapData, selected: number | null) => ({ type: 'FeatureCollection' as const, features: data.routes
  .filter((r) => selected === null || r.id === selected)
  .map((r) => ({ type: 'Feature' as const, properties: { colour: r.colour }, geometry: { type: 'MultiLineString' as const, coordinates: r.lines } })) });

export default function MapPage() {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const dark = useTheme((s) => s.theme === 'dark');
  const stored = useQuery({ queryKey: ['map-data'], queryFn: storedMapData });
  const [fetched, setFetched] = useState<MapData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [tilted, setTilted] = useState(false);
  const [ready, setReady] = useState(0); // bumps each time a style finishes loading
  const [here, setHere] = useState<number[] | null>(null);
  const data = fetched ?? stored.data ?? null;

  useEffect(() => {
    if (!box.current) return;
    let m: MapInstance;
    try { m = new maplibregl.Map({ container: box.current, style: STYLE[dark ? 'dark' : 'light'], center: CENTER, zoom: 13 }); }
    catch { setError('This device cannot show the map. The route list in Explore has the same routes.'); return; }
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
    m.on('style.load', () => setReady((n) => n + 1));
    m.on('error', (e) => { if (!m.isStyleLoaded() && 'status' in e.error) setError('The background map could not load. Check your connection.'); });
    map.current = m;
    return () => { map.current = null; setReady(0); m.remove(); };
  }, [dark]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !data) return;
    const source = m.getSource<GeoJSONSource>('jeepneys');
    if (source) source.setData(lines(data, selected));
    else {
      m.addSource('jeepneys', { type: 'geojson', data: lines(data, selected), attribution: 'Routes © OpenStreetMap contributors' });
      m.addLayer({ id: 'casing', type: 'line', source: 'jeepneys', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 7 } });
      m.addLayer({ id: 'route', type: 'line', source: 'jeepneys', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-width': 4 } });
    }
    const picked = data.routes.find((r) => r.id === selected);
    if (picked) {
      const bounds = new maplibregl.LngLatBounds();
      picked.lines.flat().forEach(([x, y]) => bounds.extend([x, y]));
      m.fitBounds(bounds, { padding: 40, pitch: tilted ? 55 : 0 });
    }
  }, [ready, data, selected, tilted]);

  useEffect(() => {
    const m = map.current;
    if (!m || !data) return;
    const markers = data.terminals.map((t) => new maplibregl.Marker({ color: '#047857', scale: 0.8 }).setLngLat([t.at[0], t.at[1]])
      .setPopup(new maplibregl.Popup({ offset: 24 }).setText(t.name)).addTo(m));
    if (here) markers.push(new maplibregl.Marker({ color: '#FBBF24' }).setLngLat([here[0], here[1]]).setPopup(new maplibregl.Popup().setText('You are here')).addTo(m));
    return () => markers.forEach((x) => x.remove());
  }, [data, here, ready]);

  useEffect(() => { map.current?.easeTo({ pitch: tilted ? 55 : 0 }); }, [tilted]);

  const load = async () => {
    setBusy(true); setError('');
    try {
      const next = await fetchMapData();
      if (!next.routes.length) throw new Error('OpenStreetMap returned no jeepney routes.');
      setFetched(next); void write('map', next);
    } catch (e) { setError(e instanceof Error && e.name !== 'TypeError' ? e.message : 'OpenStreetMap could not be reached.'); }
    setBusy(false);
  };
  const locate = () => navigator.geolocation?.getCurrentPosition(
    ({ coords }) => { setHere([coords.longitude, coords.latitude]); map.current?.flyTo({ center: [coords.longitude, coords.latitude], zoom: 15 }); },
    () => setError('Location is off or was not allowed.'));
  const nearby = here && data ? data.terminals.map((t) => ({ ...t, km: distanceKm(here, t.at) })).sort((a, b) => a.km - b.km).slice(0, 3) : [];

  return (
    <>
    <PageHeader title="Map" intro="Route lines come from OpenStreetMap volunteers. They are unverified and may not match the colors in the route list." />
    <div className="wrap py-6">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={load} disabled={busy}>{busy ? 'Loading routes…' : data ? 'Refresh routes' : 'Load jeepney routes'}</button>
        <button className="btn-ghost" aria-pressed={tilted} onClick={() => setTilted(!tilted)}>{tilted ? '2D view' : '3D view'}</button>
        <button className="btn-ghost" onClick={locate}>Terminals near me</button>
        {data && <label className="flex items-center gap-2 text-sm">Show<select className="field !w-auto max-w-[70vw]" value={selected ?? ''} onChange={(e) => setSelected(e.target.value ? Number(e.target.value) : null)}>
          <option value="">All {data.routes.length} routes</option>{data.routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
      </div>
      <p className="mt-2 text-xs text-muted">Your location is used only on this device, to sort terminals. It is not sent to Routiva.{data && ` Route data saved ${date(data.fetchedAt)}.`}</p>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
      {nearby.length > 0 && <ul className="mt-2 text-sm">{nearby.map((t) => <li key={t.id}>{t.name}: about {t.km.toFixed(1)} km in a straight line</li>)}</ul>}
      <div ref={box} className="mt-4 h-[65vh] min-h-[360px] overflow-hidden rounded-2xl border border-line" />
    </div>
    </>
  );
}
