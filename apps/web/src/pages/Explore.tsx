import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { peso } from '../lib/format';
import { api } from '../lib/api';
import { RouteCard } from '../components/ui/RouteCard';
import { RouteLoader } from '../components/brand/RouteLoader';
import { Sources } from '../components/ui/Sources';
import { Hotlines } from '../components/ui/Hotlines';

export default function Explore() {
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [tab, setTab] = useState(0);
  const { data, isError, refetch } = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  if (isError) return <div className="wrap py-16" role="alert">Routes could not be loaded. <button className="btn-ghost" onClick={() => refetch()}>Try again</button></div>;
  if (!data) return <div className="py-24"><RouteLoader label="Loading routes" size={56} /></div>;
  const q = text.trim().toLowerCase();
  const routes = data.routes.filter((r) => [r.color, r.name, ...r.places].join(' ').toLowerCase().includes(q));
  const zones = data.zones.filter((z) => [z.color, ...z.barangays].join(' ').toLowerCase().includes(q));
  const min = data.tariffs.find((t) => t.id === 'jeepney')?.baseCentavos ?? null;
  const trike = data.tariffs.find((t) => t.id === 'tricycle');
  const tabs = [`Jeepneys (${routes.length})`, `Zones (${zones.length})`, 'Trike fares'];
  return (
    <>
      <PageHeader title="Explore Angeles City" intro="Every jeepney color, tricycle zone and posted fare in one place.">
        <div className="flex max-w-xl flex-col gap-3 sm:flex-row">
          <input className="field" aria-label="Filter by color, landmark or barangay" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search a color, landmark or barangay" />
          <Link to="/map" className="btn-gold shrink-0">Open the map</Link>
        </div>
      </PageHeader>
      <div className="wrap py-8">
        <div role="tablist" aria-label="What to explore" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map((label, i) => <button key={i} role="tab" type="button" aria-selected={tab === i} onClick={() => setTab(i)}
            className={`min-h-[48px] shrink-0 border-b-4 px-4 text-sm font-semibold ${tab === i ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>)}
        </div>
        {tab === 0 && (routes.length ? <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">{routes.map((r) => <RouteCard key={r.id} route={r} fareCentavos={min} />)}</ul>
          : <p className="card text-muted">No listed route matches “{text}”. Try a shorter word.</p>)}
        {tab === 1 && <>
          <p className="mb-4 text-sm text-muted">Unverified. Taken from a copy of the 2017 traffic code, which may have been replaced.</p>
          {zones.length ? <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {zones.map((z) => <li key={z.code} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <span aria-hidden className="block h-2.5 border-b border-gray-400/40" style={{ background: z.hex }} />
              <div className="p-5"><h3 className="font-bold">{z.color}, zone {z.code}</h3>
                <ul className="mt-3 flex flex-wrap gap-1.5">{z.barangays.map((b) => <li key={b} className="chip bg-primary/10 text-ink">{b}</li>)}</ul></div>
            </li>)}
          </ul> : <p className="card text-muted">No listed zone matches “{text}”.</p>}
        </>}
        {tab === 2 && trike?.posted && <div className="grid items-start gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">Posted tricycle fare matrix</h2>
            <p className="mb-4 mt-1 text-sm text-muted">Ordinance No. 723, S-2024. For one or two passengers, from the terminal.</p>
            <div className="card overflow-x-auto !p-0">
              <table className="w-full text-sm">
                <thead><tr className="bg-emerald-800 text-left text-white"><th className="p-3">Distance</th><th className="p-3">Fare</th><th className="p-3">Discounted</th></tr></thead>
                <tbody className="font-num">{trike.posted.map(([km, fare, less]) => <tr key={km} className="border-b border-line last:border-0 even:bg-primary/5"><td className="p-3">{km} km</td><td className="p-3 font-bold">{peso(fare)}</td><td className="p-3">{peso(less)}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
          <Hotlines />
        </div>}
        <Sources data={data} />
      </div>
    </>
  );
}
