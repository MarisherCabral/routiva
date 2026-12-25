import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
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
  const [info, setInfo] = useState('Select a pin to learn about that stop.');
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
      <div ref={box} className="h-[320px] overflow-hidden rounded-3xl border border-line bg-primary/5 md:h-[520px]">
        {capable ? (
          <Fallback>
            <Suspense fallback={<div className="grid h-full place-content-center"><RouteLoader label="Building the city" size={56} /></div>}>
              <Scene dark={dark} compact={compact} still={still} running={running} onSelect={setInfo} onLost={() => setCapable(false)} />
            </Suspense>
          </Fallback>
        ) : <StaticCity />}
      </div>
      <figcaption className="mt-2 text-sm text-muted" aria-live="polite">
        {capable && !compact ? `${info} Drag to rotate, right-drag to pan.` : info.startsWith('Select') && !capable ? 'A simplified city view is shown on this device.' : info} Illustrative city, not a real map.
      </figcaption>
    </figure>
  );
}
