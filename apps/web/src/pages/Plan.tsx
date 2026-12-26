import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { RouteLine } from '../components/ui/RouteLine';
import { api } from '../lib/api';
import { fareFor, findTrips, matchPlace, type Transit } from '../lib/transit';
import { savedTrips, toggleTrip } from '../lib/store';
import { dateTime, peso } from '../lib/format';
import { VerificationBadge } from '../components/ui/Badges';
import { Swatch } from '../components/ui/RouteCard';
import { Sources } from '../components/ui/Sources';
import { RouteLoader } from '../components/brand/RouteLoader';

const WEAKEST = ['UNVERIFIED', 'COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED'];

function Trips({ data, from, to }: { data: Transit; from: string; to: string }) {
  const [sort, setSort] = useState('transfers');
  const [preferred, setPreferred] = useState('');
  const start = matchPlace(data.routes, from), end = matchPlace(data.routes, to);
  if (!start || !end) return <p className="card">Routiva has no listed place called “{(!start ? from : to).slice(0, 80)}”. Choose one from the lists.</p>;
  if (start === end) return <p className="card">Your start and destination are the same place.</p>;
  const found = findTrips(data.routes, start, end);
  if (!found.length) return <p className="card">No jeepney connection with up to one transfer is listed. A route may exist that Routiva does not know yet, or try a tricycle.</p>;
  const min = data.tariffs.find((t) => t.id === 'jeepney')?.baseCentavos ?? 0;
  const colors = [...new Set(found.flat().map((l) => l.route.color))];
  const trips = [...found].sort((a, b) =>
    sort === 'preferred' ? Number(b.some((l) => l.route.color === preferred)) - Number(a.some((l) => l.route.color === preferred)) : a.length - b.length);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">Sort by
          <select className="field !w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="transfers">Fewest transfers</option><option value="preferred">Preferred jeepney</option>
          </select></label>
        {sort === 'preferred' && <label className="flex items-center gap-2">Color
          <select className="field !w-auto" value={preferred} onChange={(e) => setPreferred(e.target.value)}><option value="">Any</option>{colors.map((c) => <option key={c}>{c}</option>)}</select></label>}
      </div>
      <ul className="space-y-4">
        {trips.map((legs) => (
          <li key={legs.map((l) => l.route.id).join('-')} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold">{legs.length === 1 ? 'Direct ride' : 'One transfer'}</h3>
              <VerificationBadge status={WEAKEST[Math.min(...legs.map((l) => Math.max(0, WEAKEST.indexOf(l.route.status))))]} />
            </div>
            <p className="mt-1 text-sm">From <span className="font-num font-bold">{peso(min * legs.length)}</span> on traditional jeepneys. Longer rides cost more.</p>
            <ol className="mt-4 space-y-4">
              {legs.map((l) => (
                <li key={l.route.id} className="rounded-xl bg-primary/5 p-4">
                  <p className="mb-3 text-sm">Take the <strong>{l.route.color}</strong> jeepney ({l.route.name})</p>
                  <RouteLine stops={[`Get on at ${l.board}`, `Get off at ${l.alight}`]} hex={l.route.hex} />
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Travel time, walking distance and direction of travel are not on record, so trips cannot be ranked by them. Confirm with the driver that the jeepney is heading your way.</p>
    </div>
  );
}

function Saved({ from, to }: { from: string; to: string }) {
  const client = useQueryClient();
  const { data: trips = [] } = useQuery({ queryKey: ['trips'], queryFn: savedTrips });
  const { data: reports = [] } = useQuery({ queryKey: ['reports'], queryFn: api.reports });
  const toggle = useMutation({ mutationFn: (t: { from: string; to: string }) => toggleTrip(t.from, t.to), onSuccess: () => client.invalidateQueries({ queryKey: ['trips'] }) });
  const isSaved = trips.some((t) => t.from === from && t.to === to);
  const places = trips.flatMap((t) => [t.from.toLowerCase(), t.to.toLowerCase()]);
  const alerts = reports.filter((r) => places.includes(r.placeLabel.toLowerCase()));
  return (
    <section className="card space-y-3" aria-labelledby="saved-title">
      <h2 id="saved-title" className="text-xl font-bold">Saved trips</h2>
      {from && to && from !== to && <button className="btn-ghost w-full" onClick={() => toggle.mutate({ from, to })}>
        {isSaved ? <><BookmarkCheck size={18} aria-hidden />Remove this trip</> : <><Bookmark size={18} aria-hidden />Save this trip</>}</button>}
      {toggle.error && <p role="alert" className="text-sm">{toggle.error.message}</p>}
      {alerts.map((r) => <p key={r.id} className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Report at {r.placeLabel}: {r.description}</p>)}
      {trips.length ? <ul className="space-y-1">{trips.map((t) => (
        <li key={t.from + t.to}><Link className="block rounded-lg py-2 text-sm font-medium text-primary underline" to={`/plan?${new URLSearchParams({ from: t.from, to: t.to })}`}>{t.from} to {t.to}</Link></li>
      ))}</ul> : <p className="text-sm text-muted">Trips you save stay on this device and open offline.</p>}
    </section>
  );
}

function FareCalculator({ data }: { data: Transit }) {
  const [id, setId] = useState('jeepney');
  const [km, setKm] = useState('4');
  const [discounted, setDiscounted] = useState(false);
  const tariff = data.tariffs.find((t) => t.id === id) ?? data.tariffs[0];
  if (!tariff) return null;
  const fare = fareFor(tariff, Number(km), discounted);
  const posted = tariff.posted?.find((r) => r[0] === Number(km));
  const official = data.sources.find((s) => s.id === tariff.sourceId)?.official;
  const byRate = fareFor({ ...tariff, posted: null }, Number(km), discounted);
  return (
    <section id="fare" className="card scroll-mt-20 space-y-4" aria-labelledby="fare-title">
      <h2 id="fare-title" className="text-xl font-bold">Fare calculator</h2>
      <div><label htmlFor="vehicle" className="mb-1 block text-sm font-medium">Vehicle</label>
        <select id="vehicle" className="field" value={id} onChange={(e) => setId(e.target.value)}>{data.tariffs.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
      <div><label htmlFor="km" className="mb-1 block text-sm font-medium">Distance in kilometers</label>
        <input id="km" className="field" type="number" inputMode="decimal" min="0.1" max="100" step="0.1" value={km} onChange={(e) => setKm(e.target.value)} /></div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={discounted} onChange={(e) => setDiscounted(e.target.checked)} />
        {tariff.id === 'tricycle' ? 'Discounted (student, senior, PWD or solo parent, with ID)' : 'Discounted (student, senior or PWD, with ID)'}</label>
      <p aria-live="polite" className="font-num text-3xl font-bold text-primary">{fare === null ? 'Enter a distance' : peso(fare)}</p>
      {posted && fare !== byRate && <p className="text-sm">The posted matrix lists {peso(fare)} for this distance, but its stated rate works out to {peso(byRate)}. You can ask the PTRO which applies.</p>}
      <p className="text-xs text-muted">{posted && official ? 'From the official posted matrix.' : official ? 'Calculated from the official posted rate.' : 'Estimate.'} Rate effective {tariff.effectiveFrom}.{tariff.maxPassengers > 1 && ` Covers up to ${tariff.maxPassengers} passengers.`} The matrix posted in the vehicle is what applies.</p>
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
    <>
      <PageHeader title="Plan a trip in Angeles City" intro="Choose two places to see which color to ride and where to transfer." />
      <div className="wrap py-8">
      {data.savedAt && <p role="status" className="mb-4 rounded-xl bg-amber-100 p-3 text-sm font-medium text-amber-900">Showing the copy saved on this device on {dateTime(data.savedAt)}. It may be outdated.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            {select('from', 'From', from)}{select('to', 'To', to)}
            <button className="btn-primary">Find rides</button>
          </form>
          {from && to ? <Trips data={data} from={from} to={to} /> : (
            <section aria-labelledby="try-title" className="pt-2">
              <h2 id="try-title" className="text-lg font-bold">Or start with one of these</h2>
              <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
                {data.routes.slice(0, 5).map((r) => {
                  const a = r.places[0], b = r.places[r.places.length - 1];
                  return <li key={r.id}><Link to={`/plan?${new URLSearchParams({ from: a, to: b })}`} className="flex min-h-[56px] items-center gap-3 px-4 py-2 hover:bg-primary/5">
                    <Swatch hex={r.hex} /><span><span className="block text-sm font-semibold">{a} to {b}</span><span className="text-xs text-muted">{r.color} jeepney</span></span></Link></li>;
                })}
              </ul>
            </section>
          )}
        </div>
        <div className="space-y-6"><FareCalculator data={data} /><Saved from={matchPlace(data.routes, from) ?? ''} to={matchPlace(data.routes, to) ?? ''} /></div>
      </div>
      <Sources data={data} />
      </div>
    </>
  );
}
