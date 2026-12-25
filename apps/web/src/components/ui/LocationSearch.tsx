import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { api } from '../../lib/api';

export function LocationSearch({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState('');
  useEffect(() => { const t = setTimeout(() => setQuery(value.trim()), 200); return () => clearTimeout(t); }, [value]);
  const { data = [], isFetching, isError } = useQuery({ queryKey: ['locations', query], queryFn: () => api.locations(query), enabled: open && query.length >= 2 });
  // A fully typed place name needs no list, which would otherwise cover the button below.
  const exact = data.length === 1 && data[0].name.toLowerCase() === value.trim().toLowerCase();
  const show = open && value.trim().length >= 2 && !exact;
  const pick = (name: string) => { onChange(name); setOpen(false); setActive(-1); };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} className="field" role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined} autoComplete="off" maxLength={80}
        placeholder={placeholder} value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (!show || !data.length) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % data.length); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? data.length - 1 : a - 1)); }
          if (e.key === 'Enter' && data[active]) { e.preventDefault(); pick(data[active].name); }
        }} />
      {show && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <ul id={`${id}-list`} role="listbox" aria-label={`${label} suggestions`}>
            {data.map((p, i) => (
              <li key={p.id} id={`${id}-${i}`} role="option" aria-selected={i === active}
                onMouseDown={(e) => { e.preventDefault(); pick(p.name); }} onMouseEnter={() => setActive(i)}
                className={`flex min-h-[44px] cursor-pointer items-center gap-2 px-4 py-2 text-sm ${i === active ? 'bg-primary/10' : ''}`}>
                <MapPin size={16} className="text-primary" aria-hidden />
                <span>{p.name}<span className="block text-xs text-muted">{p.area}{p.isSample && ' · sample'}</span></span>
              </li>
            ))}
          </ul>
          {!data.length && <p className="px-4 py-3 text-sm text-muted" role="status">
            {isError ? 'Search is unavailable right now.' : isFetching || query !== value.trim() ? 'Searching…' : 'No matching place in Routiva yet.'}
          </p>}
        </div>
      )}
    </div>
  );
}
