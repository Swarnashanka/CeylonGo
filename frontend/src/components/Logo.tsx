import { Link } from 'react-router-dom';
import { cn } from '../lib/format';

/**
 * Kandy Lanka brand mark: the client's supplied emblem (elephant, temple and
 * stupa inside a swept circle, trailed by an aeroplane) beside the wordmark.
 * The artwork is the real logo with its white background knocked out, so it
 * sits on any surface without a white box around it.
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
      <img
        src="/images/kandy-lanka-emblem.png"
        alt=""
        aria-hidden
        width={859}
        height={537}
        className="h-8 w-auto shrink-0"
      />
      {!compact && (
        <span className="flex flex-col gap-0.5 leading-none">
          <span
            className={cn(
              'font-display text-lg font-extrabold tracking-tight',
              light ? 'text-white' : 'text-slate-900',
            )}
          >
            Kandy <span className={light ? 'text-brand-200' : 'text-brand-600'}>Lanka</span>
          </span>
          <span
            className={cn(
              'text-[9px] font-bold uppercase tracking-[0.16em]',
              light ? 'text-white/70' : 'text-slate-500',
            )}
          >
            Journey Through Heritage
          </span>
        </span>
      )}
    </span>
  );
}

export function LogoLink({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Kandy Lanka home"
      className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <Logo light={light} />
    </Link>
  );
}
