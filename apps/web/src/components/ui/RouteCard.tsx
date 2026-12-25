import type { TransitRoute } from '../../lib/transit';
import { peso } from '../../lib/format';
import { VerificationBadge } from './Badges';

export const Swatch = ({ hex }: { hex: string }) => <span aria-hidden className="inline-block h-4 w-4 shrink-0 rounded-full border border-gray-400" style={{ background: hex }} />;

export function RouteCard({ route, fareCentavos }: { route: TransitRoute; fareCentavos: number | null }) {
  return (
    <li className="card">
      <VerificationBadge status={route.status} />
      <h3 className="mt-3 flex items-center gap-2 text-lg font-bold"><Swatch hex={route.hex} />{route.color} jeepney</h3>
      <p className="text-sm text-muted">{route.name}</p>
      <p className="mt-3 text-sm">Passes: {route.places.join(', ')}</p>
      <p className="mt-3 text-sm">Minimum fare <span className="font-num font-bold">{peso(fareCentavos)}</span></p>
    </li>
  );
}
