import { useState } from 'react';
import {
  Compass,
  Landmark,
  Leaf,
  Mountain,
  PawPrint,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { TourCategory } from '../lib/types';
import { cn } from '../lib/format';

const backgrounds: Record<TourCategory, string> = {
  BEACH: 'from-ocean-300 via-ocean-500 to-ocean-800',
  CULTURE: 'from-sand-200 via-sand-500 to-sand-800',
  WILDLIFE: 'from-brand-300 via-brand-600 to-brand-900',
  ADVENTURE: 'from-slate-300 via-slate-500 to-slate-800',
  HILL_COUNTRY: 'from-emerald-300 via-emerald-500 to-emerald-800',
  MIXED: 'from-sand-300 via-brand-400 to-brand-600',
};

const icons: Record<TourCategory, LucideIcon> = {
  BEACH: Waves,
  CULTURE: Landmark,
  WILDLIFE: PawPrint,
  ADVENTURE: Mountain,
  HILL_COUNTRY: Leaf,
  MIXED: Compass,
};

interface TourImageProps {
  src?: string | null;
  alt: string;
  category: TourCategory;
  className?: string;
}

/**
 * Tour artwork. Falls back to a branded gradient when the image is missing
 * or fails to load, so a broken file never leaves an empty box.
 */
export function TourImage({ src, alt, category, className }: TourImageProps) {
  const [failed, setFailed] = useState(false);
  const Icon = icons[category] ?? Compass;

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-gradient-to-br',
          backgrounds[category] ?? backgrounds.MIXED,
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/20" />
        <div className="absolute -bottom-12 -left-6 h-36 w-36 rounded-full bg-white/10" />
        <Icon className="relative h-12 w-12 text-white/85" strokeWidth={1.5} aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
