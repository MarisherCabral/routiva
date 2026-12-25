import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { RouteCard, Swatch } from '../components/ui/RouteCard';
import { RouteLoader } from '../components/brand/RouteLoader';
import { Sources } from '../components/ui/Sources';

export default function Explore() {
  const [text, setText] = useState('');
  const { data, isError, refetch } = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  if (isError) return <div className="wrap py-16" role="alert">Routes could not be loaded. <button className="btn-ghost" onClick={() => refetch()}>Try again</button></div>;
  if (!data) return <div className="py-24"><RouteLoader label="Loading routes" size={56} /></div>;
  const q = text.trim().toLowerCase();
  const routes = data.routes.filter((r) => [r.color, r.name, ...r.places].join(' ').toLowerCase().includes(q));
  const zones = data.zones.filter((z) => [z.color, ...z.barangays].join(' ').toLowerCase().includes(q));
  const min = data.tariffs.find((t) => t.id === 'jeepney')?.baseCentavos ?? null;
  return (
    <div className="wrap py-10">
      <h1 className="text-3xl font-extrabold">Explore Angeles City</h1>
      <label htmlFor="filter" className="mb-1 mt-6 block text-sm font-medium">Filter by color, landmark or barangay</label>
      <input id="filter" className="field max-w-md" value={text} onChange={(e) => setText(e.target.value)} placeholder="Try Friendship or Cutcut" />
      <h2 className="mb-4 mt-10 text-2xl font-bold">Jeepney routes</h2>
      {routes.length ? <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{routes.map((r) => <RouteCard key={r.id} route={r} fareCentavos={min} />)}</ul> : <p className="text-muted">No listed route matches.</p>}
      <h2 className="mt-10 text-2xl font-bold">Tricycle zones</h2>
      <p className="mb-4 mt-1 text-sm text-muted">Unverified. Taken from a copy of the 2017 traffic code, which may have been replaced.</p>
      {zones.length ? (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {zones.map((z) => <li key={z.code} className="card"><h3 className="flex items-center gap-2 font-bold"><Swatch hex={z.hex} />{z.color}, zone {z.code}</h3><p className="mt-2 text-sm">{z.barangays.join(', ')}</p></li>)}
        </ul>
      ) : <p className="text-muted">No listed zone matches.</p>}
      <Sources data={data} />
    </div>
  );
}
