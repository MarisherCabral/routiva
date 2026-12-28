import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AssistantPopup } from './components/assistant/AssistantPopup';
import { AppHeader } from './components/layout/AppHeader';
import { Footer } from './components/layout/Footer';
import { OfflineIndicator } from './components/layout/OfflineIndicator';
import { PreviewNotice } from './components/home/Sections';
import { ConfirmEmail } from './components/layout/ConfirmEmail';
import { Forgot, Reset, Verify } from './pages/EmailPages';
import { RouteLoader } from './components/brand/RouteLoader';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';
import { About, Contact, Guidelines, Help, Privacy, Terms } from './pages/Info';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const Plan = lazy(() => import('./pages/Plan'));
const Explore = lazy(() => import('./pages/Explore'));
const Community = lazy(() => import('./pages/Community'));
const Manage = lazy(() => import('./pages/Manage'));
const Assistant = lazy(() => import('./pages/Assistant'));
const MapPage = lazy(() => import('./pages/MapPage'));

const PAGES = { '/': Home, '/plan': Plan, '/explore': Explore, '/map': MapPage, '/community': Community, '/assistant': Assistant, '/manage': Manage,
  '/about': About, '/help': Help, '/guidelines': Guidelines, '/privacy': Privacy, '/terms': Terms, '/contact': Contact };

export function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 400);
    return () => clearTimeout(t);
  }, [pathname, hash]);
  return (
    <>
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50"
        onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <PreviewNotice />
      <OfflineIndicator />
      <AppHeader />
      <ConfirmEmail />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div className="py-24"><RouteLoader size={56} /></div>}>
          <Routes>
            {Object.entries(PAGES).map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
            <Route path="/signin" element={<AuthPage key="signin" mode="signin" />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/register" element={<AuthPage key="register" mode="register" />} />
            <Route path="*" element={<Placeholder title="Page not found" note="That address does not match any Routiva page." />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <AssistantPopup />
    </>
  );
}
