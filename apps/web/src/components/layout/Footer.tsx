import { Link } from 'react-router-dom';
import { Logo } from '../brand/Logo';

const LINKS = [['/about', 'About Routiva'], ['/help', 'Help center'], ['/guidelines', 'Community guidelines'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms of service'], ['/contact', 'Contact']] as const;

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface pb-28 pt-12">
      <div className="wrap grid gap-8 md:grid-cols-2">
        <div><Logo className="h-9" /><p className="mt-3 text-sm text-muted">Every route, within reach.</p></div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 text-sm">
          {LINKS.map(([to, label]) => <Link key={to} to={to} className="py-2 text-muted hover:text-primary">{label}</Link>)}
        </nav>
        <p className="text-xs text-muted">Social links will appear here once Routiva has official accounts.</p>
      </div>
    </footer>
  );
}
