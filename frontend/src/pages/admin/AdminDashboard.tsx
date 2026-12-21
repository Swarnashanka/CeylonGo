import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  CalendarCheck,
  CreditCard,
  Map,
  Ticket,
  Users,
} from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import type { AdminStats, BookingStatus } from '../../lib/types';
import { formatDate, formatDateTime } from '../../lib/format';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { BookingBadge } from '../../components/ui/Badge';
import { PageLoader } from '../../components/Spinner';
import { StatCard } from '../../components/StatCard';
import { EmptyState } from '../../components/EmptyState';

export function AdminDashboard() {
  const { format } = useCurrency();
  const { push } = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<AdminStats>('/admin/stats')
      .then(({ data }) => setStats(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [push]);

  if (loading) return <PageLoader label="Loading dashboard" />;

  if (!stats) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        description="The statistics could not be loaded. Check that the API is running."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Live figures from the Kandy Lanka booking platform.
          </p>
        </div>
        <Link to="/admin/tours" className="btn-primary">
          <Map className="h-4 w-4" aria-hidden />
          Manage tours
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total revenue"
          value={format(stats.totalRevenueLkr)}
          hint={`${format(stats.pendingRevenueLkr)} still pending`}
          icon={<Banknote className="h-5 w-5" aria-hidden />}
          tone="brand"
        />
        <StatCard
          label="Bookings"
          value={stats.totalBookings}
          hint={`${stats.pendingBookings} pending · ${stats.confirmedBookings} confirmed`}
          icon={<Ticket className="h-5 w-5" aria-hidden />}
          tone="ocean"
        />
        <StatCard
          label="Successful payments"
          value={stats.successfulPayments}
          hint={`${stats.pendingPayments} awaiting confirmation`}
          icon={<CreditCard className="h-5 w-5" aria-hidden />}
          tone="amber"
        />
        <StatCard
          label="Active tours"
          value={`${stats.activeTours} / ${stats.totalTours}`}
          hint="Published vs. total packages"
          icon={<Map className="h-5 w-5" aria-hidden />}
          tone="slate"
        />
        <StatCard
          label="Registered tourists"
          value={stats.totalTourists}
          hint="Accounts created on the platform"
          icon={<Users className="h-5 w-5" aria-hidden />}
          tone="brand"
        />
        <StatCard
          label="Confirmed rate"
          value={
            stats.totalBookings === 0
              ? '—'
              : `${Math.round((stats.confirmedBookings / stats.totalBookings) * 100)}%`
          }
          hint="Confirmed bookings of all bookings"
          icon={<CalendarCheck className="h-5 w-5" aria-hidden />}
          tone="ocean"
        />
      </div>

      <div className="card overflow-x-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent bookings</h2>
          <Link to="/admin/bookings" className="text-sm font-semibold text-brand-700 hover:underline">
            View all →
          </Link>
        </div>

        {stats.recentBookings.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No bookings yet — they will appear here as tourists reserve tours.
          </p>
        ) : (
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3 font-semibold">Reference</th>
                <th className="px-5 py-3 font-semibold">Tourist</th>
                <th className="px-5 py-3 font-semibold">Tour</th>
                <th className="px-5 py-3 font-semibold">Start</th>
                <th className="px-5 py-3 font-semibold">Guests</th>
                <th className="px-5 py-3 font-semibold">Amount</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentBookings.map((booking) => (
                <tr key={booking.reference} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                    {booking.reference}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{booking.touristName}</td>
                  <td className="max-w-48 truncate px-5 py-3.5 text-slate-600">
                    {booking.tourTitle}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(booking.startDate)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{booking.guests}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {format(booking.totalAmount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <BookingBadge status={booking.status as BookingStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-slate-400">
        Revenue figures are stored in LKR and converted for display only. Last refreshed{' '}
        {formatDateTime(new Date().toISOString())}.
      </p>
    </div>
  );
}
