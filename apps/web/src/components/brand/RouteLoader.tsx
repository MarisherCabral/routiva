import { motion, useReducedMotion } from 'framer-motion';
import { BOWL, LEG, STEM } from './paths';

/** Inline loading indicator: the Routemark drawing itself, then arriving at the gold dot. */
export function RouteLoader({ label = 'Loading', size = 40 }: { label?: string; size?: number }) {
  const still = useReducedMotion();
  const loop = { duration: 1.8, repeat: Infinity, times: [0, 0.5, 0.85, 1] };
  return (
    <div role="status" className="flex flex-col items-center gap-2 py-4 text-sm text-muted">
      <svg width={size} viewBox="618 541 696 851" aria-hidden="true" className="overflow-visible stroke-primary">
        {[STEM, BOWL, LEG].map((d, i) => (
          <motion.path key={d} d={d} fill="none" strokeWidth="135" strokeLinecap="round"
            initial={still ? false : { pathLength: 0, opacity: 0 }}
            animate={still ? undefined : { pathLength: [0, 1, 1, 1], opacity: [0, 1, 1, 0] }}
            transition={{ ...loop, delay: i * 0.12 }} />
        ))}
        <motion.circle cx="1207.5" cy="1285" r="106.5" fill="#FBBF24" stroke="none"
          animate={still ? undefined : { scale: [0, 0, 1.2, 1], opacity: [0, 0, 1, 0] }} transition={loop} />
      </svg>
      <span>{label}…</span>
    </div>
  );
}
