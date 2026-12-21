import { Star } from 'lucide-react';

export function Rating({ value, count }: { value: number; count?: number }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="flex items-center gap-0.5 text-amber-500" aria-hidden>
        {[1, 2, 3, 4, 5].map((step) => (
          <Star
            key={step}
            className={
              step <= rounded ? 'h-3.5 w-3.5 fill-current' : 'h-3.5 w-3.5 text-slate-300'
            }
          />
        ))}
      </span>
      <span className="font-semibold text-slate-700">{value.toFixed(1)}</span>
      {typeof count === 'number' && (
        <span className="text-slate-400">({count})</span>
      )}
      <span className="sr-only">
        {value.toFixed(1)} out of 5{count !== undefined ? ` from ${count} reviews` : ''}
      </span>
    </span>
  );
}
