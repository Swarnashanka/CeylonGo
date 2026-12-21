import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        {icon ?? <SearchX className="h-6 w-6" aria-hidden />}
      </span>
      <div>
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
        {description && (
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
