import type { ReactNode } from 'react';
import type { BookingStatus, PaymentStatus, TourCategory } from '../../lib/types';
import { cn } from '../../lib/format';

const bookingStyles: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  CONFIRMED: 'bg-brand-50 text-brand-700 ring-brand-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200',
  COMPLETED: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const paymentStyles: Record<PaymentStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  PAID: 'bg-brand-50 text-brand-700 ring-brand-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
  EXPIRED: 'bg-slate-100 text-slate-600 ring-slate-200',
  REFUNDED: 'bg-ocean-50 text-ocean-700 ring-ocean-200',
};

const categoryLabels: Record<TourCategory, string> = {
  BEACH: 'Beach',
  CULTURE: 'Culture',
  WILDLIFE: 'Wildlife',
  ADVENTURE: 'Adventure',
  HILL_COUNTRY: 'Hill country',
  MIXED: 'Grand tour',
};

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', className)}>
      {children}
    </span>
  );
}

export function BookingBadge({ status }: { status: BookingStatus }) {
  return <Badge className={bookingStyles[status]}>{status}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <Badge className={paymentStyles[status]}>{status}</Badge>;
}

export function CategoryBadge({ category }: { category: TourCategory }) {
  return (
    <Badge className="bg-white/90 text-brand-800 ring-white/60 backdrop-blur">
      {categoryLabels[category]}
    </Badge>
  );
}

export function categoryLabel(category: TourCategory): string {
  return categoryLabels[category];
}
