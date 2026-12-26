import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { TransitRoute } from '../../lib/transit';
import { peso } from '../../lib/format';
import { VerificationBadge } from './Badges';
import { RouteLine } from './RouteLine';

export const Swatch = ({ hex }: { hex: string }) => <span aria-hidden className="inline-block h-4 w-4 shrink-0 rounded-full border border-gray-400" style={{ background: hex }} />;

export function RouteCard({ route, fareCentavos }: { route: TransitRoute; fareCentavos: number | null }) {
  const [all, setAll] = useState(false);
  const p = route.places;
  const shown = all || p.length <= 4 ? p : [p[0], p[1], p[p.length - 1]];
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <span aria-hidden className="h-2.5 border-b border-gray-400/40" style={{ background: route.hex }} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{route.color} jeepney</h3>
          <VerificationBadge status={route.status} />
        </div>
        <p className="mb-4 text-sm text-muted">{route.name}</p>
        <RouteLine stops={shown} hex={route.hex} {...(shown.length < p.length ? { gapAfter: 1, hidden: p.length - shown.length } : {})} />
        {p.length > 4 && <button type="button" aria-expanded={all} className="mt-2 min-h-[44px] self-start text-sm font-semibold text-primary underline" onClick={() => setAll(!all)}>{all ? 'Show fewer stops' : `Show all ${p.length} stops`}</button>}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
          <span>From <span className="font-num text-base font-bold">{peso(fareCentavos)}</span></span>
          <Link className="flex min-h-[44px] items-center font-semibold text-primary" to={`/plan?${new URLSearchParams({ from: p[0], to: p[p.length - 1] })}`}>Plan this ride</Link>
        </div>
      </div>
    </li>
  );
}
