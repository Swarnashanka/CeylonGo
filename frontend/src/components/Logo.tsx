import { Link } from 'react-router-dom';
import { cn } from '../lib/format';

/**
 * TouristPay brand mark: a location pin with a wave, symbolising travel
 * across the island.
 */
export function Logo({
  className,
  compact = false,
  light = false,
}: {
  className?: string;
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 shadow-soft">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" aria-hidden fill="none">
          <path
            d="M12 21.5s-6.8-5.9-6.8-10.7a6.8 6.8 0 1 1 13.6 0c0 4.8-6.8 10.7-6.8 10.7Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M7.6 11.6c1.1 0 1.4.9 2.4.9s1.3-.9 2.4-.9 1.3.9 2.4.9 1.3-.9 1.6-.9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="12" cy="9.4" r="1.5" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            'font-display text-lg font-extrabold tracking-tight',
            light ? 'text-white' : 'text-slate-900',
          )}
        >
          Tourist<span className={light ? 'text-brand-300' : 'text-brand-600'}>Pay</span>
        </span>
      )}
    </span>
  );
}

export function LogoLink({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" aria-label="TouristPay home" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
      <Logo light={light} />
    </Link>
  );
}
