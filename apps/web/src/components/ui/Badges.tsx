import { BadgeCheck, FlaskConical, HelpCircle, Users } from 'lucide-react';

const STATUS = {
  SAMPLE: ['Sample data', FlaskConical, 'bg-amber-100 text-amber-900'],
  UNVERIFIED: ['Unverified', HelpCircle, 'bg-line text-ink'],
  COMMUNITY_CONFIRMED: ['Community confirmed', Users, 'bg-mint text-emerald-900'],
  OFFICIALLY_VERIFIED: ['Officially verified', BadgeCheck, 'bg-emerald-800 text-white'],
} as const;

export function VerificationBadge({ status }: { status: string }) {
  const [label, Icon, tone] = STATUS[status as keyof typeof STATUS] ?? STATUS.UNVERIFIED;
  return <span className={`chip ${tone}`}><Icon size={14} aria-hidden />{label}</span>;
}
