import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { PLACES, type PlaceId } from './places';
import { StaticCity } from './StaticCity';
import { RouteLoader } from '../brand/RouteLoader';
import { useTheme } from '../../lib/theme';

const Scene = lazy(() => import('./CityScene3D'));

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StaticCity /> : this.props.children; }
}

export function canRender3D() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function CityHero() {
  const box = useRef<HTMLDivElement>(null);
  const [capable, setCapable] = useState(canRender3D);
  const [running, setRunning] = useState(true);
  const [selected, setSelected] = useState<PlaceId | null>(null);
  const { data } = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  const place = PLACES.find((p) => p.id === selected);
  const colours = place ? (data?.routes ?? []).filter((r) => r.places.includes(place.listed)).map((r) => r.color) : [];
  const still = useReducedMotion() ?? false;
  const dark = useTheme((s) => s.theme === 'dark');
  const [compact] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting));
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="m-0">
      <div ref={box} className="h-[360px] overflow-hidden rounded-3xl border border-line bg-primary/5 md:h-[540px]">
        {capable ? (
          <Fallback>
            <Suspense fallback={<div className="grid h-full place-content-center"><RouteLoader label="Building the city" size={56} /></div>}>
              <Scene dark={dark} compact={compact} still={still} running={running} selected={selected} onSelect={setSelected} onLost={() => setCapable(false)} />
            </Suspense>
          </Fallback>
        ) : <StaticCity />}
      </div>
      <figcaption className="mt-3 text-sm">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Places in the model">
          {PLACES.map((p) => <button key={p.id} type="button" aria-pressed={selected === p.id} onClick={() => setSelected(p.id)}
            className={`min-h-[44px] rounded-full border px-4 font-semibold ${selected === p.id ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface hover:border-primary'}`}>{p.label}</button>)}
        </div>
        <p aria-live="polite" className="mt-2">
          {place ? <>{place.label}, {place.note}. {colours.length ? `Listed jeepney colors: ${colours.join(', ')} (unverified).` : 'No jeepney color is listed here yet.'}{' '}
            <Link className="font-semibold text-primary underline" to={`/plan?${new URLSearchParams({ from: place.listed })}`}>Plan a ride from here</Link></>
            : <span className="text-muted">Choose a place to see which jeepney colors serve it.</span>}
        </p>
        <p className="mt-1 text-muted">Stylized model, not to scale.{capable && !compact && ' Drag to rotate, right-drag to pan.'}</p>
      </figcaption>
    </figure>
  );
}
