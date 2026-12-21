import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  Ticket,
  XCircle,
} from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import type { Booking, PageResponse, SiteConfig } from '../lib/types';
import { formatDate } from '../lib/format';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { bookingEnquiryLink } from '../lib/whatsapp';
import { Button } from '../components/ui/Button';
import { BookingBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { Pagination } from '../components/Pagination';
import { TourImage } from '../components/TourImage';
import { Modal } from '../components/Modal';
import { Field, Textarea } from '../components/ui/Input';

export function MyBookings() {
  const { format } = useCurrency();
  const { push } = useToast();
  const navigate = useNavigate();

  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Booking> | null>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<PageResponse<Booking>>('/bookings', { params: { page, size: 10 } })
      .then(({ data }) => setData(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, push]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api
      .get<SiteConfig>('/site/config')
      .then(({ data }) => setConfig(data))
      .catch(() => undefined);
  }, []);

  /** Starts (or reuses) the payment for a booking and opens the checkout. */
  async function payFor(booking: Booking, type: 'DEPOSIT' | 'BALANCE' | 'FULL') {
    setBusyRef(booking.reference);
    try {
      const { data } = await api.post<{ paymentReference: string }>('/payments/intent', {
        bookingReference: booking.reference,
        type,
      });
      navigate(`/pay/${data.paymentReference}`);
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setBusyRef(null);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusyRef(cancelTarget.reference);
    try {
      await api.post(`/bookings/${cancelTarget.reference}/cancel`, {
        reason: cancelReason.trim() || undefined,
      });
      push('info', `Booking ${cancelTarget.reference} cancelled.`);
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setBusyRef(null);
    }
  }

  async function copyLink(booking: Booking) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/tours/${booking.tourSlug}`);
      push('success', 'Tour link copied to clipboard.');
    } catch {
      push('error', 'Could not copy the link.');
    }
  }

  if (loading && !data) return <PageLoader label="Loading your bookings" />;

  const bookings = data?.content ?? [];

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">My bookings</h1>
          <p className="mt-1.5 text-slate-500">
            {data
              ? `${data.totalElements} reservation${data.totalElements === 1 ? '' : 's'}`
              : 'Your Sri Lankan adventures'}
          </p>
        </div>
        <Link to="/tours" className="btn-secondary">
          Book another tour
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No bookings yet"
            description="When you reserve a tour it will show up here with its payment status."
            icon={<Ticket className="h-6 w-6" />}
            action={
              <Link to="/tours" className="btn-primary">
                Explore tours
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-5">
            {bookings.map((booking) => {
              const due = booking.balanceDue ?? 0;
              const needsPayment = booking.status === 'PENDING' || (booking.status === 'CONFIRMED' && due > 0);
              const whatsapp = bookingEnquiryLink(config?.whatsappNumber, booking.reference);

              return (
                <li key={booking.reference} className="card overflow-hidden">
                  <div className="grid gap-5 p-5 md:grid-cols-[11rem_1fr_auto]">
                    <TourImage
                      src={booking.tourImageUrl}
                      alt={booking.tourTitle ?? 'Tour'}
                      category="MIXED"
                      className="h-28 w-full rounded-xl md:h-24"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <BookingBadge status={booking.status} />
                        <span className="badge bg-slate-100 text-slate-600 ring-slate-200">
                          {booking.paymentPlan === 'DEPOSIT' ? 'Deposit plan' : 'Paid in full plan'}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyLink(booking)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-brand-700"
                          title="Copy tour link"
                        >
                          <Copy className="h-3 w-3" aria-hidden />
                          {booking.reference}
                        </button>
                      </div>

                      <h2 className="mt-1.5 truncate text-lg font-bold text-slate-900">
                        <Link to={`/tours/${booking.tourSlug}`} className="hover:text-brand-700">
                          {booking.tourTitle}
                        </Link>
                      </h2>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-brand-600" aria-hidden />
                          {formatDate(booking.startDate)} → {formatDate(booking.endDate)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden />
                          {booking.destination}
                        </span>
                        <span>
                          {booking.guests} guest{booking.guests > 1 ? 's' : ''}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                        <span className="text-slate-500">
                          Total <strong className="text-slate-800">{format(booking.totalAmount)}</strong>
                        </span>
                        <span className="text-slate-500">
                          Paid <strong className="text-brand-700">{format(booking.amountPaid)}</strong>
                        </span>
                        {due > 0 && (
                          <span className="text-slate-500">
                            Balance due{' '}
                            <strong className="text-amber-600">{format(due)}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col justify-center gap-2 md:min-w-44">
                      {needsPayment && (
                        <Button
                          loading={busyRef === booking.reference}
                          onClick={() =>
                            void payFor(
                              booking,
                              booking.status === 'PENDING'
                                ? booking.paymentPlan === 'FULL'
                                  ? 'FULL'
                                  : 'DEPOSIT'
                                : 'BALANCE',
                            )
                          }
                        >
                          <CreditCard className="h-4 w-4" aria-hidden />
                          {booking.status === 'PENDING'
                            ? booking.paymentPlan === 'FULL'
                              ? 'Pay in full'
                              : `Pay deposit ${format(booking.depositAmount)}`
                            : `Pay balance ${format(due)}`}
                        </Button>
                      )}

                      {booking.status === 'CONFIRMED' && booking.payments.length > 0 && (
                        <Link to="/account/payments" className="btn-secondary">
                          Payment history
                        </Link>
                      )}

                      {whatsapp && (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost !text-[#128C7E]"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden />
                          Message guide
                        </a>
                      )}

                      {(booking.status === 'PENDING' || booking.status === 'CONFIRMED') && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          className="btn-ghost !text-rose-600"
                        >
                          <XCircle className="h-4 w-4" aria-hidden />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {booking.payments?.length > 0 && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Payments
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {booking.payments.map((payment) => (
                          <li
                            key={payment.reference}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"
                          >
                            <span className="font-mono">{payment.reference}</span>
                            <span>{payment.type}</span>
                            <span className="font-semibold">{format(payment.amount)}</span>
                            <span
                              className={
                                payment.status === 'PAID'
                                  ? 'font-semibold text-brand-700'
                                  : payment.status === 'FAILED'
                                    ? 'font-semibold text-rose-600'
                                    : 'font-semibold text-amber-600'
                              }
                            >
                              {payment.status}
                            </span>
                            {payment.status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => void payFor(booking, payment.type)}
                                className="font-semibold text-brand-700 underline hover:no-underline"
                              >
                                Complete payment
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
        </>
      )}

      {/* -------------------------------------------------- cancel dialog */}
      <Modal
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title={`Cancel booking ${cancelTarget?.reference ?? ''}`}
      >
        <p className="text-sm text-slate-600">
          Cancelling <strong>{cancelTarget?.tourTitle}</strong> on{' '}
          {formatDate(cancelTarget?.startDate)} will release your reservation. Any deposit
          already paid is subject to the cancellation policy — contact your guide on WhatsApp
          for refunds.
        </p>

        <div className="mt-4">
          <Field label="Reason (optional)">
            <Textarea
              rows={3}
              maxLength={400}
              placeholder="Plans changed, flight moved…"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
            />
          </Field>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setCancelTarget(null)} className="btn-secondary">
            Keep booking
          </button>
          <Button
            variant="danger"
            loading={busyRef === cancelTarget?.reference}
            onClick={() => void confirmCancel()}
          >
            Cancel booking
          </Button>
        </div>
      </Modal>
    </div>
  );
}
