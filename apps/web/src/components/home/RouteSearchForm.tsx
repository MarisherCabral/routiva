import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, Search } from 'lucide-react';
import { LocationSearch } from '../ui/LocationSearch';

export function RouteSearchForm() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return setError('Enter both a starting point and a destination.');
    navigate(`/plan?${new URLSearchParams({ from: from.trim(), to: to.trim() })}`);
  };
  return (
    <form onSubmit={submit} className="card space-y-3 !p-4" aria-label="Find a route" noValidate>
      <LocationSearch label="From" value={from} onChange={setFrom} placeholder="Where are you starting?" />
      <LocationSearch label="To" value={to} onChange={setTo} placeholder="Where are you going?" />
      {error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-ghost !px-3" aria-label="Swap starting point and destination" onClick={() => { setFrom(to); setTo(from); }}><ArrowUpDown size={18} /></button>
        <button className="btn-primary flex-1"><Search size={18} aria-hidden />Find my route</button>
      </div>
    </form>
  );
}
