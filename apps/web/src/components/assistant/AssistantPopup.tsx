import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X } from 'lucide-react';
import { Chat } from './Chat';
import { Logo } from '../brand/Logo';

export function AssistantPopup() {
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  // The greeting pops up once per visit, after the page has settled.
  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem('routiva-teaser'); } catch { /* storage unavailable */ }
    if (seen || window.matchMedia?.('(max-width: 639px)').matches) return;
    const show = setTimeout(() => {
      setTeaser(true);
      try { sessionStorage.setItem('routiva-teaser', '1'); } catch { /* storage unavailable */ }
    }, 3000);
    const hide = setTimeout(() => setTeaser(false), 11000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, []);
  const close = () => { setOpen(false); opener.current?.focus(); };
  if (pathname === '/assistant') return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <AnimatePresence>
        {open && (
          <motion.section key="panel" aria-label="Routiva AI" initial={{ opacity: 0, scale: 0.8, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }} style={{ transformOrigin: 'bottom right' }}
            className="flex h-[min(32rem,calc(100dvh-7rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl">
            <header className="flex items-center gap-3 bg-emerald-800 px-4 py-3 text-white">
              <span className="dark rounded-full bg-emerald-900 p-2"><Logo iconOnly className="h-6" /></span>
              <h2 className="mr-auto font-bold">Routiva AI</h2>
              <button type="button" className="grid h-11 w-11 place-content-center rounded-full hover:bg-white/10" aria-label="Close chat" onClick={close}><X size={20} /></button>
            </header>
            <div className="min-h-0 flex-1 p-3"><Chat compact /></div>
          </motion.section>
        )}
        {!open && teaser && (
          <motion.button key="teaser" type="button" initial={{ opacity: 0, scale: 0.6, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }} style={{ transformOrigin: 'bottom right' }}
            onClick={() => { setOpen(true); setTeaser(false); }} className="rounded-2xl rounded-br-sm border border-line bg-surface px-4 py-3 text-sm font-semibold shadow-lg">
            Saan ka pupunta? Ask me!
          </motion.button>
        )}
      </AnimatePresence>
      <motion.button ref={opener} type="button" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 1 }}
        whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} onClick={() => { setOpen(!open); setTeaser(false); }} aria-expanded={open}
        aria-label={open ? 'Hide Routiva AI' : 'Ask Routiva AI'} className="relative grid h-14 w-14 place-content-center sm:h-16 sm:w-16 rounded-full bg-emerald-700 text-white shadow-xl">
        {!open && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-gold/50 [animation-iteration-count:4] motion-reduce:hidden" />}
        {open ? <X size={26} aria-hidden /> : <MessageCircle size={28} aria-hidden />}
        {!open && <span aria-hidden className="absolute right-0 top-0 h-4 w-4 rounded-full border-2 border-emerald-700 bg-gold" />}
      </motion.button>
    </div>
  );
}
