import type { ReactNode } from 'react';

/** The same opening on every page: deep emerald with one route line that ends at the gold destination dot. */
export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-emerald-900 text-white">
      <svg aria-hidden viewBox="0 0 420 200" preserveAspectRatio="xMaxYMid meet" className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 md:block">
        <path d="M0 176H130a28 28 0 0 0 28-28V92a28 28 0 0 1 28-28h96a28 28 0 0 1 28 28v8a28 28 0 0 0 28 28h38" fill="none" stroke="#047857" strokeWidth="14" strokeLinecap="round" />
        <circle cx="376" cy="128" r="15" fill="#FBBF24" />
      </svg>
      <div className="wrap relative py-10 md:py-14">
        <h1 className="max-w-2xl text-3xl font-extrabold md:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-xl text-mint">{intro}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </header>
  );
}
