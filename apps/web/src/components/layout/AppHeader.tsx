import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { useTheme } from '../../lib/theme';
import { api } from '../../lib/api';

const NAV = [['/', 'Home'], ['/explore', 'Explore'], ['/plan', 'Plan a trip'], ['/community', 'Community'], ['/about', 'About']] as const;

export function AppHeader() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const client = useQueryClient();
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, []);
  const signOut = async () => { await api.logout(); client.setQueryData(['me'], null); };

  const links = NAV.map(([to, label]) => (
    <NavLink key={to} to={to} end className={({ isActive }) => `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium ${isActive ? 'text-primary' : 'text-muted hover:text-ink'}`}>{label}</NavLink>
  ));
  const account = user ? (
    <><span className="self-center text-sm font-medium">Hi, {user.displayName}</span><button className="btn-ghost" onClick={signOut}>Sign out</button></>
  ) : (
    <><Link className="btn-ghost" to="/signin">Sign in</Link><Link className="btn-primary" to="/register">Get started</Link></>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="wrap flex h-16 items-center gap-4">
        <Link to="/" aria-label="Routiva home" className="mr-auto lg:mr-4"><Logo className="h-9" /></Link>
        <nav aria-label="Main" className="mr-auto hidden lg:flex">{links}</nav>
        <button onClick={toggle} className="btn-ghost !px-3" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="hidden gap-2 lg:flex">{account}</div>
        <button className="btn-ghost !px-3 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="wrap flex flex-col border-t border-line bg-bg pb-4 pt-2 lg:hidden">
          {links}<div className="mt-2 flex flex-wrap gap-2">{account}</div>
        </nav>
      )}
    </header>
  );
}
