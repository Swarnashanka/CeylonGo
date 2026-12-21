import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFound({ standalone = false }: { standalone?: boolean }) {
  const content = (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
        This route doesn't exist
      </h1>
      <p className="mt-3 text-slate-500">
        The page you were looking for has moved, been removed, or the link is mistyped.
        Let's get you back to exploring the island.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link to="/" className="btn-primary">
          Back to home
        </Link>
        <Link to="/tours" className="btn-secondary">
          Browse tours
        </Link>
      </div>
    </div>
  );

  if (standalone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-sand-50">
        {content}
      </div>
    );
  }

  return content;
}
