import { BOWL, LEG, STEM, WORDMARK } from './paths';

const Mark = () => (
  <>
    <g fill="none" className="stroke-emerald-700 dark:stroke-mint" strokeWidth="135" strokeLinecap="round">
      <path d={STEM} /><path d={BOWL} /><path d={LEG} />
    </g>
    <circle cx="1207.5" cy="1285" r="106.5" fill="#FBBF24" />
  </>
);

export function Logo({ iconOnly = false, className = 'h-8' }: { iconOnly?: boolean; className?: string }) {
  return (
    <svg role="img" aria-label="Routiva" className={`${className} w-auto`} viewBox={iconOnly ? '618 541 696 851' : '200 760 1590 410'}>
      {iconOnly ? <Mark /> : (
        <>
          <g transform="translate(209 767) scale(.455) translate(-618 -541)"><Mark /></g>
          <g transform="translate(590 890) scale(.5)"><path className="fill-emerald-900 dark:fill-white" fillRule="evenodd" d={WORDMARK} /></g>
        </>
      )}
    </svg>
  );
}
