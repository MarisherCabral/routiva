// Keeps the splash long enough for the mark to finish drawing once, never longer than needed.
export async function dismissSplash(minimumMs = 1800) {
  const el = document.getElementById('splash');
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = reduced ? 0 : Math.max(0, minimumMs - performance.now());
  await new Promise((r) => setTimeout(r, wait));
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1000))]);
  el.classList.add('done');
  setTimeout(() => el.remove(), 400);
}
