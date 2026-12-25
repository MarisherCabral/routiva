import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { fareFor, findTrips, matchPlace, type Transit } from '../lib/transit';
import { peso } from '../lib/format';
import { VerificationBadge } from '../components/ui/Badges';
import { Swatch } from '../components/ui/RouteCard';
import { Sources } from '../components/ui/Sources';
import { RouteLoader } from '../components/brand/RouteLoader';

function Trips({ data, from, to }: { data: Transit; from: string; to: string }) {
  const start = matchPlace(data.routes, from), end = matchPlace(data.routes, to);
  if (!start || !end) return <p className="card">Routiva has no listed place called “{(!start ? from : to).slice(0, 80)}”. Choose one from the lists.</p>;
  if (start === end) return <p className="card">Your start and destination are the same place.</p>;
  const trips = findTrips(data.routes, start, end);
  if (!trips.length) return <p className="card">No jeepney connection with up to one transfer is listed. A route may exist that Routiva does not know yet, or try a tricycle.</p>;
  const min = data.tariffs.find((t) => t.id === 'jeepney')?.baseCentavos ?? 0;
  return (
    <ul className="space-y-4">
      {trips.map((legs) => (
        <li key={legs.map((l) => l.route.id).join('-')} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{legs.length === 1 ? 'Direct ride' : 'One transfer'}</h3>
            <VerificationBadge status="UNVERIFIED" />
          </div>
          <p className="mt-1 text-sm">From <span className="font-num font-bold">{peso(min * legs.length)}</span> on traditional jeepneys. Longer rides cost more.</p>
          <ol className="mt-3 space-y-3">
            {legs.map((l) => (
              <li key={l.route.id} className="flex gap-3 text-sm">
                <span className="mt-0.5"><Swatch hex={l.route.hex} /></span>
                <span>Take the <strong>{l.route.color}</strong> jeepney ({l.route.name}) at <strong>{l.board}</strong> and get off at <strong>{l.alight}</strong>.</span>
              </li>
            ))}
          </ol>
        </li>
      ))}
      <li className="text-sm text-muted">Travel time, walking distance and direction of travel are not on record. Confirm with the driver that the jeepney is heading your way.</li>
    </ul>
  );
}

function FareCalculator({ data }: { data: Transit }) {
  const [id, setId] = useState('jeepney');
  const [km, setKm] = useState('4');
  const [discounted, setDiscounted] = useState(false);
  const tariff = data.tariffs.find((t) => t.id === id) ?? data.tariffs[0];
  if (!tariff) return null;
  const fare = fareFor(tariff, Number(km), discounted);
  return (
    <section className="card space-y-4" aria-labelledby="fare-title">
      <h2 id="fare-title" className="text-xl font-bold">Fare calculator</h2>
      <div><label htmlFor="vehicle" className="mb-1 block text-sm font-medium">Vehicle</label>
        <select id="vehicle" className="field" value={id} onChange={(e) => setId(e.target.value)}>{data.tariffs.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
      <div><label htmlFor="km" className="mb-1 block text-sm font-medium">Distance in kilometres</label>
        <input id="km" className="field" type="number" inputMode="decimal" min="0.1" max="100" step="0.1" value={km} onChange={(e) => setKm(e.target.value)} /></div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={discounted} onChange={(e) => setDiscounted(e.target.checked)} />
        Discounted (student, senior or PWD, with ID)</label>
      <p aria-live="polite" className="font-num text-3xl font-bold text-primary">{fare === null ? 'Enter a distance' : peso(fare)}</p>
      <p className="text-xs text-muted">Estimate. Rate effective {tariff.effectiveFrom}.{tariff.maxPassengers > 1 && ` Covers up to ${tariff.maxPassengers} passengers.`} The posted fare matrix in the vehicle is what applies.</p>
    </section>
  );
}

export default function Plan() {
  const [params, setParams] = useSearchParams();
  const from = params.get('from') ?? '', to = params.get('to') ?? '';
  const { data, isError, refetch } = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  if (isError) return <div className="wrap py-16" role="alert">Routes could not be loaded. <button className="btn-ghost" onClick={() => refetch()}>Try again</button></div>;
  if (!data) return <div className="py-24"><RouteLoader label="Loading routes" size={56} /></div>;
  const places = [...new Set(data.routes.flatMap((r) => r.places))].sort();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setParams({ from: String(form.get('from')), to: String(form.get('to')) });
  };
  const select = (name: string, label: string, value: string) => (
    <div><label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <select key={value} id={name} name={name} className="field" defaultValue={matchPlace(data.routes, value) ?? ''} required>
        <option value="" disabled>Choose a place</option>{places.map((p) => <option key={p}>{p}</option>)}
      </select></div>
  );
  return (
    <div className="wrap py-10">
      <h1 className="text-3xl font-extrabold">Plan a trip in Angeles City</h1>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            {select('from', 'From', from)}{select('to', 'To', to)}
            <button className="btn-primary">Find rides</button>
          </form>
          {from && to && <Trips data={data} from={from} to={to} />}
        </div>
        <FareCalculator data={data} />
      </div>
      <Sources data={data} />
    </div>
  );
}
