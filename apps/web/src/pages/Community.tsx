import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MessageSquareWarning } from 'lucide-react';
import { api, PREVIEW } from '../lib/api';
import { queueReport } from '../lib/store';
import { dateTime } from '../lib/format';
import { VerificationBadge } from '../components/ui/Badges';
import { PageHeader } from '../components/ui/PageHeader';
import { RouteLoader } from '../components/brand/RouteLoader';

const CATEGORIES = { FLOODING: 'Flooding', ROAD_CLOSURE: 'Road closure', HEAVY_TRAFFIC: 'Heavy traffic', DIVERSION: 'Route diversion', TERMINAL_CHANGE: 'Terminal change',
  AVAILABILITY: 'Transport availability', WRONG_ROUTE_INFO: 'Incorrect route information', FARE_DISCREPANCY: 'Fare discrepancy' } as Record<string, string>;
const STATE: Record<string, string> = { PENDING: 'Pending, not confirmed', UNDER_REVIEW: 'Under review', DISPUTED: 'Disputed', RESOLVED: 'Resolved' };

export default function Community() {
  const client = useQueryClient();
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  const reports = useQuery({ queryKey: ['community'], queryFn: api.community });
  const mine = useQuery({ queryKey: ['contribution', user?.email], queryFn: api.contribution, enabled: !!user });
  const [notice, setNotice] = useState('');
  const refresh = () => Promise.all(['community', 'reports', 'contribution'].map((k) => client.invalidateQueries({ queryKey: [k] })));
  const vote = useMutation({ mutationFn: (v: { id: string; confirms: boolean }) => api.vote(v.id, v.confirms), onSuccess: refresh });
  const moderate = useMutation({ mutationFn: (v: { id: string; status: string }) => api.moderate(v.id, v.status), onSuccess: refresh });
  const submit = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const f = new FormData(form);
      const report = { category: String(f.get('category')), placeLabel: String(f.get('placeLabel')).trim(), description: String(f.get('description')).trim() };
      if (report.placeLabel.length < 3 || report.description.length < 10) throw new Error('Add a place (3 characters or more) and a description (10 or more).');
      if (!navigator.onLine) { await queueReport({ ...report, owner: user!.email }); return 'Saved on this device. It will be sent when you are back online.'; }
      await api.report(report);
      return 'Report sent. It stays pending until others confirm it.';
    },
    onSuccess: (message, form) => { setNotice(message); form.reset(); void refresh(); },
    onMutate: () => setNotice(''),
  });
  const canModerate = user?.roles.some((r) => r === 'MODERATOR' || r === 'ADMIN');
  const error = submit.error ?? vote.error ?? moderate.error;

  return (
    <>
    <PageHeader title="Community reports" intro="Three confirmations from other riders mark a report community confirmed. That is not official verification." />
    <div className="wrap py-8">
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-300">{error.message}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          {reports.isPending && <RouteLoader label="Loading reports" />}
          {reports.isError && <p className="card" role="alert">Reports need a connection to the Routiva server.</p>}
          {reports.data?.length === 0 && <div className="card py-12 text-center"><MessageSquareWarning className="mx-auto text-primary" size={36} aria-hidden /><p className="mt-3 font-head font-bold">{PREVIEW ? 'This preview has no server, so there are no reports.' : 'No active reports. This does not mean roads are clear.'}</p><p className="mt-1 text-sm text-muted">Seen flooding, a closure or a changed terminal? Send the first report.</p></div>}
          <ul className="space-y-3">
            {reports.data?.map((r) => (
              <li key={r.id} className="card !p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">{CATEGORIES[r.category]} at {r.placeLabel}</h2>
                  {r.status in STATE ? <span className="chip bg-line text-ink">{STATE[r.status]}</span> : <VerificationBadge status={r.status} />}
                </div>
                <p className="mt-1 break-words text-sm">{r.description}</p>
                <p className="mt-1 text-xs text-muted">{r.isSample && 'Sample data. '}{dateTime(r.createdAt)} · {r.confirms} confirm, {r.disputes} dispute</p>
                {user && !r.mine && <div className="mt-3 flex gap-2">
                  <button className={r.myVote === true ? 'btn-primary' : 'btn-ghost'} aria-pressed={r.myVote === true} disabled={vote.isPending} onClick={() => vote.mutate({ id: r.id, confirms: true })}>Confirm</button>
                  <button className={r.myVote === false ? 'btn-primary' : 'btn-ghost'} aria-pressed={r.myVote === false} disabled={vote.isPending} onClick={() => vote.mutate({ id: r.id, confirms: false })}>Dispute</button>
                </div>}
                {canModerate && <label className="mt-3 flex items-center gap-2 text-sm">Moderate
                  <select className="field !w-auto" value="" onChange={(e) => moderate.mutate({ id: r.id, status: e.target.value })}>
                    <option value="" disabled>Choose a status</option><option value="UNDER_REVIEW">Under review</option><option value="OFFICIALLY_VERIFIED">Officially verified</option>
                    <option value="DISPUTED">Disputed</option><option value="RESOLVED">Resolved</option><option value="EXPIRED">Remove as expired</option>
                  </select></label>}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          {user ? (
            <form className="card space-y-3" noValidate onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); submit.mutate(e.currentTarget); }}>
              <h2 className="text-xl font-bold">Report something</h2>
              <label className="block text-sm font-medium">What is it?<select name="category" className="field mt-1">{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="block text-sm font-medium">Where?<input name="placeLabel" className="field mt-1" maxLength={80} /></label>
              <label className="block text-sm font-medium">What is happening?<textarea name="description" className="field mt-1 py-3" rows={4} maxLength={500} /></label>
              <p className="text-xs text-muted">Reports are public. Do not include names, plate owners or your home address.</p>
              <button className="btn-primary w-full" disabled={submit.isPending}>Send report</button>
              {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
            </form>
          ) : <div className="card"><p>Sign in to report or confirm.</p><Link to="/signin" className="btn-primary mt-3">Sign in</Link></div>}
          {mine.data && <section className="card"><h2 className="text-xl font-bold">Your contributions</h2>
            <p className="mt-2 text-sm"><span className="font-num text-2xl font-bold">{mine.data.points}</span> points from {mine.data.accepted} accepted of {mine.data.submitted} reports.</p>
            <ul className="mt-2 flex flex-wrap gap-2">{mine.data.badges.map((b) => <li key={b} className="chip bg-gold text-emerald-900">{b}</li>)}</ul></section>}
        </div>
      </div>
    </div>
    </>
  );
}
