import { Link } from 'react-router-dom';
import { Clock, MapPin, Users } from 'lucide-react';
import type { TourSummary } from '../lib/types';
import { formatDuration } from '../lib/format';
import { useCurrency } from '../context/CurrencyContext';
import { CategoryBadge } from './ui/Badge';
import { Rating } from './Rating';
import { TourImage } from './TourImage';

export function TourCard({ tour }: { tour: TourSummary }) {
  const { format } = useCurrency();
  const discounted = tour.discountPercent > 0 && tour.discountedPriceLkr < tour.priceLkr;

  return (
    <article className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-soft">
      <Link to={`/tours/${tour.slug}`} className="relative block">
        <TourImage
          src={tour.imageUrl}
          alt={tour.title}
          category={tour.category}
          className="h-52 w-full transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <CategoryBadge category={tour.category} />
          {discounted && (
            <span className="badge bg-rose-600 text-white ring-0">
              −{Math.round(tour.discountPercent)}%
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2 py-1 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
          <Clock className="mr-1 inline h-3.5 w-3.5 text-brand-600" aria-hidden />
          {formatDuration(tour.durationDays)}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden />
          {tour.destination}
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900">
          <Link to={`/tours/${tour.slug}`} className="hover:text-brand-700">
            {tour.title}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{tour.summary}</p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <Rating value={tour.rating} count={tour.reviewCount} />
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5" aria-hidden />
            up to {tour.maxGuests}
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs text-slate-400">From</p>
            <p className="text-lg font-extrabold text-brand-700">
              {format(tour.discountedPriceLkr)}
            </p>
            {discounted && (
              <p className="text-xs text-slate-400 line-through">{format(tour.priceLkr)}</p>
            )}
          </div>
          <Link
            to={`/tours/${tour.slug}`}
            className="btn-secondary !px-3 !py-2 text-xs"
            aria-label={`View ${tour.title}`}
          >
            View tour
          </Link>
        </div>
      </div>
    </article>
  );
}
