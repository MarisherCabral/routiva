import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { queuedReports, write } from '../../lib/store';

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    addEventListener('online', update);
    addEventListener('offline', update);
    return () => { removeEventListener('online', update); removeEventListener('offline', update); };
  }, []);
  return online;
}

/** Shows the offline notice and sends reports that were written while offline. */
export function OfflineIndicator() {
  const online = useOnline();
  const client = useQueryClient();
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!online || !user) return;
    void (async () => {
      const queue = await queuedReports();
      const mine = queue.filter((r) => r.owner === user.email);
      if (!mine.length) return;
      await write('report-queue', queue.filter((r) => r.owner !== user.email)); // removed first so it is never sent twice
      let sent = 0;
      for (const { owner, ...report } of mine) {
        try { await api.report(report); sent++; } catch { /* duplicate or rejected: reported below */ }
      }
      setNote(`${sent} of ${mine.length} saved reports sent.${sent < mine.length ? ' The rest were rejected, for example as duplicates.' : ''}`);
      void client.invalidateQueries({ queryKey: ['community'] });
    })();
  }, [online, user, client]);
  if (online && !note) return null;
  return (
    <p role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      {online ? note : 'You are offline. Saved routes and fares still work; community updates and the assistant do not.'}
    </p>
  );
}
