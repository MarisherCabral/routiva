/** Stops drawn as a transit line in the jeepney's own color. The grey edge keeps white and silver visible. */
/** `gapAfter` marks the stop after which others are hidden, so the line never implies two stops are next to each other. */
export function RouteLine({ stops, hex, gapAfter, hidden = 0 }: { stops: string[]; hex: string; gapAfter?: number; hidden?: number }) {
  return (
    <ol className="text-sm">
      {stops.map((stop, i) => {
        const end = i === 0 || i === stops.length - 1;
        return (
          <li key={stop} className="relative flex gap-3 pb-3 last:pb-0">
            {i < stops.length - 1 && <span aria-hidden className={`absolute -bottom-1 left-[5px] top-3 w-1.5 ${i === gapAfter ? 'opacity-30' : 'ring-1 ring-gray-400/60'}`} style={{ background: hex }} />}
            <span aria-hidden className={`relative mt-1 h-4 w-4 shrink-0 rounded-full border-4 bg-surface ring-1 ring-gray-400/60 ${end ? '' : 'scale-75'}`} style={{ borderColor: hex }} />
            <span className={end ? 'font-semibold' : ''}>{stop}{i === gapAfter && <span className="block text-xs font-normal text-muted">{hidden} more {hidden === 1 ? 'stop' : 'stops'}</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}
