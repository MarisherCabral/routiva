import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Bot, Calculator, CloudOff, Keyboard, MapPinned, Route, WifiOff } from 'lucide-react';
import { api, PREVIEW } from '../../lib/api';
import { dateTime } from '../../lib/format';
import { RouteCard } from '../ui/RouteCard';
import { VerificationBadge } from '../ui/Badges';
import { RouteLoader } from '../brand/RouteLoader';

export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <motion.section className="wrap py-12 md:py-16" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}>
      <h2 className="text-2xl font-bold md:text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}

const QUICK = [
  ['/plan', Route, 'Find a route', 'Compare ways to get there.'],
  ['/plan', Calculator, 'Calculate fare', 'See the cost of each ride.'],
  ['/explore', MapPinned, 'Nearby terminals', 'Find where to board.'],
  ['/assistant', Bot, 'Ask Routiva AI', 'Ask in English, Filipino or Taglish.'],
] as const;

export const QuickAccess = () => (
  <Section title="Quick access">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {QUICK.map(([to, Icon, title, text]) => (
        <Link key={title} to={to} className="card group transition-colors hover:border-primary">
          <span className="grid h-12 w-12 place-content-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden /></span>
          <h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p>
        </Link>
      ))}
    </div>
  </Section>
);

const STEPS = [['Search your destination', 'Type a place, landmark, stop or terminal.'], ['Compare your commute options', 'Weigh time, fare, transfers and walking.'], ['Follow your journey', 'Know where to board and where to get off.']];

export const HowItWorks = () => (
  <Section title="How Routiva works">
    <ol className="relative grid gap-8 md:grid-cols-3">
      <svg aria-hidden className="absolute left-6 top-5 hidden h-3 w-2/3 md:block" preserveAspectRatio="none" viewBox="0 0 100 10">
        <path d="M0 5H100" className="dash stroke-primary" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      {STEPS.map(([title, text], i) => (
        <li key={title} className="relative">
          <span className={`grid h-12 w-12 place-content-center rounded-full font-num text-lg font-bold ${i === 2 ? 'bg-gold text-emerald-900' : 'bg-primary text-on-primary'}`}>{i + 1}</span>
          <h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p>
        </li>
      ))}
    </ol>
  </Section>
);

function Feed<T>({ q, empty, children }: { q: { data?: T[]; isPending: boolean; isError: boolean; refetch: () => unknown }; empty: string; children: (items: T[]) => ReactNode }) {
  if (q.isPending) return <div className="card"><RouteLoader /></div>;
  if (q.isError) return <div className="card" role="alert"><p>This information could not be loaded.</p><button className="btn-ghost mt-3" onClick={() => q.refetch()}>Try again</button></div>;
  if (!q.data?.length) return <div className="card text-muted">{empty}</div>;
  return <>{children(q.data)}</>;
}

export function PopularRoutes() {
  const q = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  const data = q.data;
  const fare = data?.tariffs.find((t) => t.id === 'jeepney');
  return (
    <Section title="Angeles City jeepney routes" intro="Community-sourced and not yet verified. Check the signboard before you ride.">
      <Feed q={{ ...q, data: data?.routes.slice(0, 6) }} empty="No routes have been published yet.">{(items) => (
        <>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((r) => <RouteCard key={r.id} route={r} fareCentavos={fare?.baseCentavos ?? null} />)}
          </ul>
          <Link to="/explore" className="btn-ghost mt-6">See all {data?.routes.length} routes</Link>
        </>
      )}</Feed>
    </Section>
  );
}

export const AiIntro = () => (
  <Section title="Meet Routiva AI" intro="A commuter assistant that will answer only from Routiva's route database. It is still being built.">
    <div className="card mx-auto max-w-2xl space-y-3" aria-label="Example conversation">
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm text-on-primary">Paano pumunta sa university? Cheapest sana.</p>
      <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-primary/10 px-4 py-3 text-sm">Titingnan ko ang mga route sa database at ikukumpara ang pamasahe. Kung walang verified data, sasabihin ko agad.</p>
      <p className="text-xs text-muted">Example only. This is not a live answer.</p>
      <Link to="/plan" className="btn-primary">Start planning</Link>
    </div>
  </Section>
);

const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ');

export function CommunityUpdates() {
  const q = useQuery({ queryKey: ['reports'], queryFn: api.reports });
  return (
    <Section title="Community updates" intro="Flooding, road closures, heavy traffic, rerouting and terminal changes. Community confirmation is not official verification.">
      <Feed q={q} empty="No confirmed reports right now. This does not mean roads are clear.">{(items) => (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-start justify-between gap-3 !p-4">
              <div>
                <h3 className="font-bold">{label(r.category)} at {r.placeLabel}</h3>
                <p className="text-sm text-muted">{r.description}</p>
                <time className="text-xs text-muted" dateTime={r.createdAt}>{dateTime(r.createdAt)}</time>
              </div>
              <div className="flex gap-2">{r.isSample && <VerificationBadge status="SAMPLE" />}<VerificationBadge status={r.status} /></div>
            </li>
          ))}
        </ul>
      )}</Feed>
    </Section>
  );
}

const OFFLINE = [
  [CloudOff, 'Saved routes, offline', 'Planned: keep key routes and their instructions on your phone, with the last sync time shown.'],
  [WifiOff, 'Never presented as live', 'Cached fares and notes will carry their date, so old information looks old.'],
  [Keyboard, 'Built for everyone', 'Keyboard friendly, screen reader labels, reduced motion support and light or dark mode.'],
] as const;

export const OfflineAccess = () => (
  <Section title="Offline and accessibility">
    <div className="grid gap-4 md:grid-cols-3">
      {OFFLINE.map(([Icon, title, text]) => <div key={title} className="card"><Icon className="text-primary" aria-hidden /><h3 className="mt-3 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></div>)}
    </div>
  </Section>
);

export const FinalCta = () => (
  <Section title="">
    <div className="rounded-3xl bg-emerald-900 px-6 py-12 text-center text-white">
      <h2 className="text-3xl font-extrabold md:text-4xl">Make every commute count.</h2>
      <p className="mx-auto mt-3 max-w-md text-mint">Create an account, or look around first.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/register" className="btn bg-gold text-emerald-900 hover:bg-amber-500">Create account</Link>
        <Link to="/explore" className="btn border border-mint text-white hover:bg-white/10">Explore Routiva</Link>
      </div>
    </div>
  </Section>
);

export const PreviewNotice = () => PREVIEW ? (
  <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">Preview build: route data is community-sourced and unverified. Accounts need the server.</p>
) : null;
