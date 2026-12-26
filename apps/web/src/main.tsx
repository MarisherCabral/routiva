import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/manrope/latin-700.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { App } from './App';
import { PREVIEW } from './lib/api';
import { dismissSplash } from './lib/splash';

const client = new QueryClient({ defaultOptions: { queries: { networkMode: 'always', retry: 1, staleTime: 30_000, refetchOnWindowFocus: false }, mutations: { networkMode: 'always' } } });
const Router = PREVIEW ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <Router><App /></Router>
      </MotionConfig>
    </QueryClientProvider>
  </StrictMode>,
);
void dismissSplash();
// The service worker makes the app open without a connection. Not used by the single-file preview.
if (import.meta.env.PROD && !PREVIEW && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js');
