import type { Transit } from '../../lib/transit';

export const Sources = ({ data }: { data: Transit }) => (
  <aside className="mt-10 text-sm text-muted">
    <h2 className="font-bold text-ink">Sources</h2>
    <ul className="mt-2 space-y-1">
      {data.sources.map((s) => <li key={s.id}>{s.url?.startsWith('https://') ? <a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</li>)}
    </ul>
  </aside>
);
