import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/format';

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center justify-center">
      <Loader2 className={cn('h-5 w-5 animate-spin text-brand-600', className)} aria-hidden />
    </span>
  );
}

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-8 w-8" label={label} />
        <p className="text-sm text-slate-500">{label}…</p>
      </div>
    </div>
  );
}
