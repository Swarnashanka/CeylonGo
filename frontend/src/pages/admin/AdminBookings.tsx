import { useCallback, useEffect, useState } from 'react';
import { Search, Ticket } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import type { Booking, BookingStatus, PageResponse } from '../../lib/types';
import { formatDate, formatDateTime } from '../../lib/format';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { BookingBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageLoader } from '../../components/Spinner';
import { Pagination } from '../../components/Pagination';
import { Modal } from '../../components/Modal';
import { Field, Select, Textarea } from '../../components/ui/Input';

const statuses: Array<BookingStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
];

const nextStatuses: BookingStatus[] = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'];

export function AdminBookings() {
  const { format } = useCurrency();
  const { push } = useToast();

  const [status, setStatus] = useState<BookingStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Booking> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [target, setTarget] = useState<Booking | null>(null);
  const [nextStatus, setNextStatus] = useState<BookingStatus>('CONFIRMED');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page, size: 20 };
    if (status !== 'ALL') params.status = status;
    api
      .get<PageResponse<Booking>>('/admin/bookings', { params })
      .then(({ data }) => setData(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, status, push]);

  useEffect(() => {
    load();
  }, [load]);

  function openStatusEditor(booking: Booking) {
    setTarget(booking);
    setNextStatus(booking.status);
    setReason('');
  }

  async function saveStatus() {
    if (!target) return;
    setSaving(true);
    try {
      await api.patch(`/admin/bookings/${target.id}/status`, {
        status: nextStatus,
        reason: reason.trim() || undefined,
      });
      push('success', `${target.reference} moved to ${nextStatus}.`);
      setTarget(null);
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  // Client-side reference/tourist filter on the current page.
  const rows = (data?.content ?? []).filter((booking) => {
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return (
      booking.reference.toLowerCase().includes(needle) ||
      (booking.tourTitle ?? '').toLowerCase().includes(needle) ||
      (booking.destination ?? '').toLowerCase().includes(needle)
    );
  });

  if (loading && !data) return <PageLoader label="Loading bookings" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Bookings</h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${data.totalElements} reservations` : ''}
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter this page…"
            className="input !pl-9 sm:w-56"
            aria-label="Filter bookings on this page"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {statuses.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setStatus(value);
              setPage(0);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              status === value
                ? 'bg-brand-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {value === 'ALL' ? 'All' : value}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Reservations matching this filter will appear here."
          icon={<Ticket className="h-6 w-6" />}
        />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3.5 font-semibold">Reference</th>
                  <th className="px-5 py-3.5 font-semibold">Tourist</th>
                  <th className="px-5 py-3.5 font-semibold">Tour</th>
                  <th className="px-5 py-3.5 font-semibold">Dates</th>
                  <th className="px-5 py-3.5 font-semibold">Guests</th>
                  <th className="px-5 py-3.5 font-semibold">Paid / Total</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((booking) => (
                  <tr key={booking.reference} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-slate-700">
                        {booking.reference}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateTime(booking.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-700">
                        {booking.contactPhone ?? '—'}
                      </p>
                      <p className="text-[11px] text-slate-400">{booking.currency}</p>
                    </td>
                    <td className="max-w-44 truncate px-5 py-3.5 text-slate-600">
                      {booking.tourTitle}
                      <span className="block text-[11px] text-slate-400">
                        {booking.destination}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                      {formatDate(booking.startDate)}
                      <span className="block text-[11px] text-slate-400">
                        → {formatDate(booking.endDate)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{booking.guests}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="font-semibold text-brand-700">
                        {format(booking.amountPaid)}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        of {format(booking.totalAmount)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingBadge status={booking.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="secondary"
                        className="!px-2.5 !py-1.5 text-xs"
                        onClick={() => openStatusEditor(booking)}
                      >
                        Change status
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
        </>
      )}

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={`Update ${target?.reference ?? ''}`}
      >
        <p className="text-sm text-slate-600">
          {target?.tourTitle} · currently <strong>{target?.status}</strong>
        </p>

        <div className="mt-4 space-y-4">
          <Field label="New status" required>
            <Select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as BookingStatus)}>
              {nextStatuses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Reason / note" hint="Stored with the booking and shown to the tourist">
            <Textarea
              rows={3}
              maxLength={400}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Weather warning, guide unavailable, guest request…"
            />
          </Field>

          {nextStatus === 'CANCELLED' && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Cancelling does not refund money automatically — settle refunds from the
              payments screen so the ledger stays accurate.
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => setTarget(null)}>
            Cancel
          </Button>
          <Button type="button" loading={saving} onClick={() => void saveStatus()}>
            Apply change
          </Button>
        </div>
      </Modal>
    </div>
  );
}
