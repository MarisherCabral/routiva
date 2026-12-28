import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import maplibregl, { type Map as MapInstance, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { groupLines, lineFeatures } from '../lib/mapRoutes';
import { distanceKm, fetchMapData, type MapData } from '../lib/osm';
import { read, write } from '../lib/store';
import { api, PREVIEW } from '../lib/api';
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

type Expr = maplibregl.ExpressionSpecification;
const width = (base: number): Expr => ['interpolate', ['linear'], ['zoom'], 11, ['case', ['get', 'active'], base + 1, base * 0.6], 16, ['case', ['get', 'active'], base + 5, base + 2]];
const offset: Expr = ['interpolate', ['linear'], ['zoom'], 11, ['*', ['get', 'offset'], 0.4], 16, ['*', ['get', 'offset'], 1.4]];
const shade = (full: number): Expr => ['case', ['get', 'dim'], 0.12, full];

function addLines(m: MapInstance, data: ReturnType<typeof lineFeatures>) {
  m.addSource('jeepneys', { type: 'geojson', data, attribution: 'Routes © OpenStreetMap contributors' });
  const layout = { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['case', ['get', 'active'], 1, 0] as Expr } as const;
  m.addLayer({ id: 'glow', type: 'line', source: 'jeepneys', filter: ['get', 'active'], layout,
    paint: { 'line-color': ['get', 'colour'], 'line-width': 22, 'line-blur': 10, 'line-opacity': 0.55 } });
  m.addLayer({ id: 'casing', type: 'line', source: 'jeepneys', layout, paint: { 'line-color': ['get', 'edge'], 'line-width': width(8), 'line-offset': offset, 'line-opacity': shade(0.9) } });
  m.addLayer({ id: 'route', type: 'line', source: 'jeepneys', filter: ['get', 'matched'], layout,
    paint: { 'line-color': ['get', 'colour'], 'line-width': width(5), 'line-offset': offset, 'line-opacity': shade(1) } });
  m.addLayer({ id: 'unmatched', type: 'line', source: 'jeepneys', filter: ['!', ['get', 'matched']], layout: { 'line-join': 'round' },
    paint: { 'line-color': ['get', 'colour'], 'line-width': width(5), 'line-offset': offset, 'line-opacity': shade(1), 'line-dasharray': [2, 1] } });
}

function terminalDot() {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'h-5 w-5 rounded-full border-4 border-white bg-emerald-800 shadow-md';
  return el;
}

export default function MapPage() {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const dark = useTheme((s) => s.theme === 'dark');
  const stored = useQuery({ queryKey: ['map-data'], queryFn: storedMapData });
  const [fetched, setFetched] = useState<MapData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [tilted, setTilted] = useState(false);
  const [ready, setReady] = useState(0); // bumps each time a style finishes loading
  const [here, setHere] = useState<number[] | null>(null);
  const data = fetched ?? stored.data ?? null;
  const transit = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  const groups = useMemo(() => (data ? groupLines(data, transit.data?.routes ?? []) : []), [data, transit.data]);
  const asked = useRef(false);

  useEffect(() => {
    if (!box.current) return;
    let m: MapInstance;
    try { m = new maplibregl.Map({ container: box.current, style: STYLE[dark ? 'dark' : 'light'], center: CENTER, zoom: 13 }); }
    catch { setError('This device cannot show the map. The route list in Explore has the same routes.'); return; }
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
    m.addControl(new maplibregl.FullscreenControl());
    m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
    m.on('click', 'casing', (e) => { const key = e.features?.[0]?.properties.key as string | undefined; if (key) setSelected(key); });
    m.on('mouseenter', 'casing', () => { m.getCanvas().style.cursor = 'pointer'; });
    m.on('mouseleave', 'casing', () => { m.getCanvas().style.cursor = ''; });
    m.on('style.load', () => setReady((n) => n + 1));
    m.on('error', (e) => { if (!m.isStyleLoaded() && 'status' in e.error) setError('The background map could not load. Check your connection.'); });
    map.current = m;
    return () => { map.current = null; setReady(0); m.remove(); };
  }, [dark]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !groups.length) return;
    const features = lineFeatures(groups, selected);
    const source = m.getSource<GeoJSONSource>('jeepneys');
    if (source) source.setData(features);
    else addLines(m, features);
  }, [ready, groups, selected]);

  // Frame the chosen color, or the city's colored routes (out-of-town lines would shrink everything).
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !groups.length) return;
    const bounds = new maplibregl.LngLatBounds();
    const colored = groups.some((g) => g.matched);
    groups.filter((g) => (selected === null ? g.matched || !colored : g.key === selected)).forEach((g) => g.lines.flat().forEach(([x, y]) => bounds.extend([x, y])));
    if (!bounds.isEmpty()) m.fitBounds(bounds, { padding: 48, maxZoom: 16, pitch: m.getPitch() });
  }, [ready, groups, selected]);

  useEffect(() => {
    const m = map.current;
    if (!m || !data) return;
    const markers = data.terminals.map((t) => new maplibregl.Marker({ element: terminalDot() }).setLngLat([t.at[0], t.at[1]])
      .setPopup(new maplibregl.Popup({ offset: 14 }).setText(t.name)).addTo(m));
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
  // First visit on this device: fetch the lines without waiting to be asked.
  useEffect(() => {
    if (stored.isSuccess && !stored.data && !asked.current) { asked.current = true; void load(); }
  }, [stored.isSuccess, stored.data]);
  const locate = () => navigator.geolocation?.getCurrentPosition(
    ({ coords }) => { setHere([coords.longitude, coords.latitude]); map.current?.flyTo({ center: [coords.longitude, coords.latitude], zoom: 15 }); },
    () => setError('Location is off or was not allowed.'));
  const nearby = here && data ? data.terminals.map((t) => ({ ...t, km: distanceKm(here, t.at) })).sort((a, b) => a.km - b.km).slice(0, 3) : [];

  return (
    <>
    <PageHeader title="Map" intro="Each line is drawn in its jeepney color. Lines come from OpenStreetMap volunteers, colors are matched by route name, and both are unverified." />
    <div className="wrap py-6">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={load} disabled={busy}>{busy ? 'Loading routes…' : data ? 'Refresh routes' : 'Load jeepney routes'}</button>
        <button className="btn-ghost" aria-pressed={tilted} onClick={() => setTilted(!tilted)}>{tilted ? '2D view' : '3D view'}</button>
        <button className="btn-ghost" onClick={locate}>Terminals near me</button>
      </div>
      <p className="mt-2 text-xs text-muted">Your location is used only on this device, to sort terminals. It is not sent to Routiva.{data && ` Route data saved ${date(data.fetchedAt)}.`}</p>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
      {nearby.length > 0 && <ul className="mt-2 text-sm">{nearby.map((t) => <li key={t.id}>{t.name}: about {t.km.toFixed(1)} km in a straight line</li>)}</ul>}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_18rem]">
        <div ref={box} className="h-[62vh] min-h-[360px] overflow-hidden rounded-2xl border border-line lg:h-[72vh]" />
        <section aria-labelledby="legend-title" className="rounded-2xl border border-line bg-surface p-3 lg:max-h-[72vh] lg:overflow-y-auto">
          <h2 id="legend-title" className="px-2 pt-1 text-lg font-bold">Jeepney colors</h2>
          {!groups.length ? <p className="p-2 text-sm text-muted">{busy ? 'Loading routes…' : 'No route lines yet. Press Load jeepney routes.'}</p> : <>
            <p className="px-2 pb-2 text-xs text-muted">Choose a color to highlight it. {groups.some((g) => !g.matched) && 'Dashed gray lines could not be matched to a color.'}</p>
            <button type="button" aria-pressed={selected === null} onClick={() => setSelected(null)}
              className={`min-h-[44px] w-full rounded-xl px-3 text-left text-sm font-semibold ${selected === null ? 'bg-primary/10' : 'hover:bg-primary/5'}`}>Show all {groups.length}</button>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {groups.map((g) => <li key={g.key}><button type="button" aria-pressed={selected === g.key} onClick={() => setSelected(selected === g.key ? null : g.key)}
                className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 px-3 py-1 text-left ${selected === g.key ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-primary/5'}`}>
                <span aria-hidden className="h-3 w-8 shrink-0 rounded-full border border-gray-400" style={{ background: g.hex }} />
                <span><span className="block text-sm font-semibold">{g.label}</span><span className="block text-xs text-muted">{g.detail}</span></span>
              </button></li>)}
            </ul>
          </>}
        </section>
      </div>
    </div>
    </>
  );
}
