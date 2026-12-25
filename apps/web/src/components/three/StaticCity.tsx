/** Fallback for devices without usable WebGL: the same district as a flat isometric drawing. */
const iso = (x: number, z: number, y = 0): [number, number] => [300 + (x - z) * 24, 205 + (x + z) * 12 - y * 24];
const pts = (p: [number, number][]) => p.map((q) => q.join(',')).join(' ');

function Box({ x, z, h }: { x: number; z: number; h: number }) {
  const a = 0.6;
  return (
    <g>
      <polygon className="fill-emerald-600" points={pts([iso(x - a, z + a), iso(x + a, z + a), iso(x + a, z + a, h), iso(x - a, z + a, h)])} />
      <polygon className="fill-emerald-800" points={pts([iso(x + a, z + a), iso(x + a, z - a), iso(x + a, z - a, h), iso(x + a, z + a, h)])} />
      <polygon className="fill-mint" points={pts([iso(x - a, z - a, h), iso(x + a, z - a, h), iso(x + a, z + a, h), iso(x - a, z + a, h)])} />
    </g>
  );
}

export function StaticCity() {
  const route = [iso(-6, 2), iso(-2, 2), iso(-2, -2), iso(4, -2)];
  return (
    <svg viewBox="0 0 600 420" className="h-full w-full" role="img" aria-label="Illustration of a small city with a highlighted route from a terminal to a university">
      <polygon className="fill-surface stroke-line" points={pts([iso(-7, -7), iso(7, -7), iso(7, 7), iso(-7, 7)])} />
      {[[-4, -4, 2], [0, -4, 3], [4, -5, 1], [-5, -1, 1], [0, 0, 2], [3, 1, 3], [-4, 4, 1], [1, 4, 2], [5, 4, 1]].map(([x, z, h]) => <Box key={`${x}${z}`} x={x} z={z} h={h} />)}
      <polyline points={pts(route)} fill="none" className="dash stroke-primary" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={route[0][0]} cy={route[0][1]} r="8" className="fill-surface stroke-primary" strokeWidth="4" />
      <circle cx={route[3][0]} cy={route[3][1]} r="10" fill="#FBBF24" />
    </svg>
  );
}
