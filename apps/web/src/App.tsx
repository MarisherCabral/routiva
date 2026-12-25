import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppHeader } from './components/layout/AppHeader';
import { Footer } from './components/layout/Footer';
import { PreviewNotice } from './components/home/Sections';
import { RouteLoader } from './components/brand/RouteLoader';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const Plan = lazy(() => import('./pages/Plan'));
const Explore = lazy(() => import('./pages/Explore'));

const PENDING: [string, string, string][] = [
  ['/assistant', 'Routiva AI', 'The assistant arrives in Phase 4, after the route database it depends on.'],
  ['/community', 'Community', 'Report submission and verification arrive in Phase 3.'],
  ['/about', 'About Routiva', 'Routiva is a community-powered mobility platform for commuters in the Philippines, now in development.'],
  ['/help', 'Help center', 'Help articles have not been written yet.'],
  ['/guidelines', 'Community guidelines', 'Guidelines will be published before reporting opens.'],
  ['/privacy', 'Privacy policy', 'Not yet written. It needs review under the Data Privacy Act of 2012 before launch.'],
  ['/terms', 'Terms of service', 'Not yet written. It needs legal review before launch.'],
  ['/contact', 'Contact', 'Contact details have not been set up yet.'],
];

export function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50"
        onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <PreviewNotice />
      <AppHeader />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div className="py-24"><RouteLoader size={56} /></div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/plan" element={<Plan />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/signin" element={<AuthPage key="signin" mode="signin" />} />
            <Route path="/register" element={<AuthPage key="register" mode="register" />} />
            {PENDING.map(([path, title, note]) => <Route key={path} path={path} element={<Placeholder title={title} note={note} />} />)}
            <Route path="*" element={<Placeholder title="Page not found" note="That address does not match any Routiva page." />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
