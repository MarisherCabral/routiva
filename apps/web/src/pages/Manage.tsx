import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { dateTime } from '../lib/format';
import type { TransitRoute } from '../lib/transit';
import { PageHeader } from '../components/ui/PageHeader';
import { RouteLoader } from '../components/brand/RouteLoader';

function Editor({ route, onSaved }: { route: TransitRoute | null; onSaved: () => void }) {
  const [places, setPlaces] = useState(route?.places.join('\n') ?? '');
  const save = useMutation({ onSuccess: onSaved, mutationFn: (form: HTMLFormElement) => {
    const f = new FormData(form);
    return api.saveRoute(route?.id ?? null, { color: String(f.get('color')), hex: String(f.get('hex')), name: String(f.get('name')), status: String(f.get('status')),
      places: places.split('\n').map((p) => p.trim()).filter(Boolean) });
  } });
  return (
    <form className="card space-y-3" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="text-sm font-medium">Color name<input name="color" className="field mt-1" defaultValue={route?.color} required /></label>
        <label className="text-sm font-medium">Swatch<input name="hex" type="color" className="field mt-1 !w-20 !p-1" defaultValue={route?.hex ?? '#047857'} /></label>
      </div>
      <label className="block text-sm font-medium">Route name<input name="name" className="field mt-1" defaultValue={route?.name} required /></label>
      <label className="block text-sm font-medium">Status<select name="status" className="field mt-1" defaultValue={route?.status ?? 'UNVERIFIED'}>
        <option value="UNVERIFIED">Unverified</option><option value="COMMUNITY_CONFIRMED">Community confirmed</option><option value="OFFICIALLY_VERIFIED">Officially verified</option></select></label>
      <label className="block text-sm font-medium">Landmarks in riding order, one per line<textarea className="field mt-1 py-3" rows={12} value={places} onChange={(e) => setPlaces(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => setPlaces(places.split('\n').reverse().join('\n'))}>Reverse order</button>
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save route'}</button>
      </div>
      <p className="text-xs text-muted">If the return trip differs, add it as a second route, for example “Holy – Checkpoint (return)”.</p>
      {save.error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{save.error.message}</p>}
      {save.isSuccess && <p role="status" className="text-sm font-medium">Saved.</p>}
    </form>
  );
}

export default function Manage() {
  const client = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });
  const [id, setId] = useState('');
  const canEdit = me.data?.roles.some((r) => r === 'DATA_MANAGER' || r === 'ADMIN');
  const transit = useQuery({ queryKey: ['transit'], queryFn: api.transit, enabled: canEdit });
  const log = useQuery({ queryKey: ['audit'], queryFn: api.auditLog, enabled: me.data?.roles.includes('ADMIN') });
  if (me.isPending) return <RouteLoader />;
  if (!canEdit) return <div className="wrap py-16"><h1 className="text-2xl font-bold">Manage routes</h1><p className="mt-2 text-muted">This page is for data managers and administrators.</p></div>;
  const route = transit.data?.routes.find((r) => r.id === id) ?? null;
  return (
    <>
    <PageHeader title="Manage routes" intro="Fix stops, order and verification. Every save is recorded." />
    <div className="wrap max-w-2xl py-8">
      <label htmlFor="route" className="mb-1 block text-sm font-medium">Route</label>
      <select id="route" className="field mb-4" value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">New route</option>{transit.data?.routes.map((r) => <option key={r.id} value={r.id}>{r.color}: {r.name}</option>)}</select>
      {transit.data && <Editor key={id} route={route} onSaved={() => { void client.invalidateQueries({ queryKey: ['transit'] }); void client.invalidateQueries({ queryKey: ['audit'] }); }} />}
      {log.data && <><h2 className="mt-10 text-xl font-bold">Audit log</h2>
        <ul className="mt-2 space-y-1 text-sm text-muted">{log.data.map((l) => <li key={l.id}>{dateTime(l.createdAt)} · {l.action}</li>)}</ul></>}
    </div>
    </>
  );
}
