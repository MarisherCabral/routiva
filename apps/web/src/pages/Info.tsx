import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { Hotlines } from '../components/ui/Hotlines';
import { PageHeader } from '../components/ui/PageHeader';
import { VerificationBadge } from '../components/ui/Badges';
import { Logo } from '../components/brand/Logo';

const Page = ({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) => (
  <><PageHeader title={title} intro={intro} /><div className="wrap max-w-3xl space-y-8 py-10">{children}</div></>
);
const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="prose-block"><h2 className="text-xl font-bold">{title}</h2>{children}</section>
);

export function About() {
  const { data } = useQuery({ queryKey: ['transit'], queryFn: api.transit });
  return (
    <Page title="About Routiva" intro="A commute guide for Angeles City, built around the way people here actually ride.">
      <Block title="Why Routiva exists">
        <p>Getting around Angeles City means knowing things that are rarely written down in one place: which jeepney color passes where you are going, where to change, what the fare should be and whether the road is flooded today. Locals learn it over years. Students, new employees and visitors have to ask around.</p>
        <p>Routiva puts that knowledge in one place, and says plainly how well each piece has been checked.</p>
      </Block>
      {data && <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line text-center">
        {[[data.routes.length, 'jeepney routes listed'], [data.zones.length, 'tricycle zones'], [new Set(data.routes.flatMap((r) => r.places)).size, 'places you can search']].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse bg-surface p-4"><dt className="text-sm text-muted">{label}</dt><dd className="font-num text-3xl font-bold text-primary">{n}</dd></div>
        ))}
      </dl>}
      <Block title="What you can do">
        <ul className="list-disc space-y-1 pl-5">
          <li><Link className="font-semibold text-primary underline" to="/plan">Plan a trip</Link> and see which color to ride, with up to one transfer.</li>
          <li><Link className="font-semibold text-primary underline" to="/explore">Explore</Link> jeepney routes, tricycle zones and the posted tricycle fare matrix.</li>
          <li><Link className="font-semibold text-primary underline" to="/map">Open the map</Link> to see route lines and terminals.</li>
          <li><Link className="font-semibold text-primary underline" to="/community">Report and confirm</Link> flooding, closures, traffic and terminal changes.</li>
          <li><Link className="font-semibold text-primary underline" to="/assistant">Ask Routiva AI</Link> in English, Filipino or Taglish.</li>
          <li>Save trips and open them without a connection.</li>
        </ul>
      </Block>
      <Block title="How we check information">
        <p>Every route and report carries a label, so you know how much to trust it.</p>
        <dl className="divide-y divide-line">
          <div className="grid gap-2 py-3 sm:grid-cols-[13rem_1fr] sm:items-center"><dt><VerificationBadge status="UNVERIFIED" /></dt><dd>Collected from public sources. Nobody has checked it on the road yet.</dd></div>
          <div className="grid gap-2 py-3 sm:grid-cols-[13rem_1fr] sm:items-center"><dt><VerificationBadge status="COMMUNITY_CONFIRMED" /></dt><dd>Riders say it matches what they see.</dd></div>
          <div className="grid gap-2 py-3 sm:grid-cols-[13rem_1fr] sm:items-center"><dt><VerificationBadge status="OFFICIALLY_VERIFIED" /></dt><dd>Checked against an official source by a Routiva moderator or data manager.</dd></div>
        </dl>
      </Block>
      <Block title="Where the information comes from">
        <p>Jeepney routes come from a community blog about the city's color system. Tricycle fares come from the posted matrix under Ordinance No. 723, S-2024. Jeepney fare rates come from news reports of the September 2026 fare increase. Tricycle zones come from a copy of the 2017 traffic code. Map lines come from OpenStreetMap volunteers.</p>
      </Block>
      <Block title="What Routiva does not do">
        <p>It does not track vehicles, predict arrival times or book rides. It does not know every route, and a missing connection does not mean there is none. Always confirm with the driver and the posted fare matrix.</p>
      </Block>
      <Block title="The mark">
        <div className="flex flex-wrap items-center gap-6"><Logo iconOnly className="h-24" /><p className="max-w-md flex-1">The Routemark is an R drawn like a route: it leaves the stop, loops through the city and arrives at a golden destination.</p></div>
      </Block>
      <Block title="Help improve it">
        <p>If you ride these routes, you know things Routiva does not. Sign in and send a report when a route or fare is wrong.</p>
        <Link to="/community" className="btn-primary">Send a correction</Link>
      </Block>
    </Page>
  );
}

const FAQ: [string, string][] = [
  ['How do I find a ride?', 'Open Plan a trip, choose where you are and where you are going, then press Find rides. Routiva shows direct rides, or rides with one transfer.'],
  ['Why is no connection shown?', 'Routiva only lists what it knows, with up to one transfer. A route may exist that is not listed. Try a nearby landmark or a tricycle.'],
  ['How are fares worked out?', 'Enter the distance in the fare calculator. Jeepney results are estimates. The matrix posted in the vehicle is what applies.'],
  ['Does it work offline?', 'After one visit with a connection, the app opens offline with your saved trips and the last routes and fares, labelled with their date.'],
  ['Do I need an account?', 'Only to send or confirm reports, and for AI answers. Trips, fares and the map work without one.'],
  ['Something is wrong. What do I do?', 'Sign in and send a report under Community, choosing Incorrect route information or Fare discrepancy.'],
];
export const Help = () => (
  <Page title="Help center" intro="Short answers to common questions.">
    <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {FAQ.map(([q, a]) => <details key={q} className="group px-5"><summary className="flex min-h-[56px] cursor-pointer items-center font-semibold">{q}</summary><p className="pb-5 leading-7 text-muted">{a}</p></details>)}
    </div>
  </Page>
);
export const Guidelines = () => (
  <Page title="Community guidelines" intro="Reports are only useful if people can trust them.">
    <Block title="Do">
      <ul className="list-disc space-y-2 pl-5"><li>Report what you have seen yourself, and say where.</li><li>Confirm a report only if you know it is still true. Dispute it if it is not.</li></ul>
    </Block>
    <Block title="Do not">
      <ul className="list-disc space-y-2 pl-5"><li>Post names, phone numbers, home addresses or descriptions that single out a private person.</li><li>Post insults, advertising, spam or political campaigning.</li></ul>
    </Block>
    <p className="rounded-2xl bg-amber-100 p-4 font-medium text-amber-900">In an emergency, call the authorities first. Routiva is not an emergency service.</p>
    <p>Moderators can remove reports that break these rules.</p>
  </Page>
);
export const Terms = () => (
  <Page title="Terms of service" intro="Draft. Not yet reviewed by a lawyer.">
    <Block title="Information, not a guarantee"><p>Routiva gives information to help you plan. Routes, fares and reports may be incomplete or wrong. Confirm with drivers and posted fare matrices before you ride.</p></Block>
    <Block title="What you post"><p>You are responsible for what you post, and you agree to follow the community guidelines.</p></Block>
  </Page>
);
export const Contact = () => (
  <Page title="Contact" intro="Routiva does not have a public contact address yet.">
    <div className="card"><Hotlines /></div>
  </Page>
);

function DeleteAccount() {
  const client = useQueryClient();
  const [password, setPassword] = useState('');
  const remove = useMutation({ mutationFn: api.deleteAccount, onSuccess: () => client.setQueryData(['me'], null) });
  return (
    <form className="card space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); remove.mutate(password); }}>
      <h2 className="text-lg font-bold">Delete my account</h2>
      <p className="text-sm text-muted">This cannot be undone. Your reports stay, without your name.</p>
      <label className="block text-sm font-medium">Password<input type="password" autoComplete="current-password" className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {remove.error && <p role="alert" className="text-sm font-medium">{remove.error.message}</p>}
      <button className="btn-ghost !text-red-700 dark:!text-red-300" disabled={remove.isPending}>Delete account</button>
    </form>
  );
}
export function Privacy() {
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  return (
    <Page title="Privacy policy" intro="Draft. It needs review under the Data Privacy Act of 2012 before launch.">
      <Block title="What is kept on the server"><p>Your email, display name, a one-way hash of your password, your sign-in sessions, one-way hashes of reset and confirmation links, and the reports and votes you send.</p></Block>
      <Block title="What stays on your device"><p>Saved trips, a copy of routes and fares, unsent reports and your theme choice.</p></Block>
      <Block title="Location"><p>The map asks first, uses your position only on your device, and does not send it to Routiva.</p></Block>
      <Block title="Other services"><p>The map loads tiles from OpenFreeMap and route lines from OpenStreetMap services, which see your IP address. Questions to Routiva AI, when AI is on, are sent to Anthropic to be answered. Password reset and confirmation emails, when email is on, are sent through Resend, which receives your address.</p></Block>
      {user && <DeleteAccount />}
    </Page>
  );
}
