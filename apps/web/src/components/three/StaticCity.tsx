/** Fallback for devices without usable WebGL: the same three places as a flat drawing. */
import { COLOURS } from './places';

const STOPS = [
  { x: 390, y: 70, label: 'Dau Terminal' },
  { x: 390, y: 360, label: 'Holy Angel University' },
  { x: 160, y: 240, label: 'Pampang Market' },
];

export function StaticCity() {
  return (
    <svg viewBox="0 0 600 420" className="h-full w-full" role="img" aria-label="Drawing of Dau Terminal, Pampang Market and Holy Angel University with jeepney color lines">
      {[['M390 70V210', COLOURS.silver], ['M390 210V360', COLOURS.purple], ['M20 240H160', COLOURS.red]].map(([d, c]) => (
        <g key={d} fill="none" strokeLinecap="round"><path d={d} stroke="#1F2937" strokeWidth="16" /><path d={d} stroke={c} strokeWidth="10" /></g>
      ))}
      <circle cx="390" cy="210" r="13" fill="#FBBF24" />
      <text x="412" y="215" className="fill-ink" fontSize="16">Transfer: McArthur Highway</text>
      {STOPS.map((s) => (
        <g key={s.label}>
          <circle cx={s.x} cy={s.y} r="14" className="fill-surface stroke-primary" strokeWidth="6" />
          <text x={s.x} y={s.y - 26} textAnchor="middle" className="fill-ink" fontSize="20" fontWeight="700">{s.label}</text>
        </g>
      ))}
    </svg>
  );
}
