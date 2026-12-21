import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, QrCode, Wallet } from 'lucide-react';
import api, { API_BASE_URL, errorMessage, getAccessToken } from '../lib/api';
import type { PageResponse, Payment } from '../lib/types';
import { formatDateTime } from '../lib/format';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { PaymentBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { Pagination } from '../components/Pagination';
import { Modal } from '../components/Modal';

export function MyPayments() {
  const { format, selected } = useCurrency();
  const { push } = useToast();

  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Payment> | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrFor, setQrFor] = useState<Payment | null>(null);
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<PageResponse<Payment>>('/payments', { params: { page, size: 20 } })
      .then(({ data }) => setData(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, push]);

  useEffect(() => {
    load();
  }, [load]);

  /**
   * The QR endpoint requires the Authorization header, which an <img> tag
   * cannot carry — fetch it as a blob and build an object URL instead.
   */
  useEffect(() => {
    let objectUrl: string | null = null;
    let active = true;
    if (!qrFor) {
      setQrSrc(null);
      return;
    }
    setQrLoading(true);
    api
      .get(`/payments/${qrFor.reference}/qr`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      })
      .then(({ data }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(data as Blob);
        setQrSrc(objectUrl);
      })
      .catch(() => active && push('error', 'Could not generate the QR code.'))
      .finally(() => active && setQrLoading(false));

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [qrFor, push]);

  async function copyLink(payment: Payment) {
    try {
      await navigator.clipboard.writeText(payment.paymentLink ?? '');
      push('success', 'Secure payment link copied.');
    } catch {
      push('error', 'Could not copy the link.');
    }
  }

  function downloadQr(payment: Payment) {
    if (!qrSrc) return;
    const anchor = document.createElement('a');
    anchor.href = qrSrc;
    anchor.download = `touristpay-${payment.reference}.png`;
    anchor.click();
  }

  if (loading && !data) return <PageLoader label="Loading your payments" />;

  const payments = data?.content ?? [];
  const rateNote = selected && selected.code !== 'LKR'
    ? `Converted at 1 ${selected.code} = ${selected.rate} LKR — you are charged in LKR.`
    : 'All payments are charged in LKR.';

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Payment history</h1>
          <p className="mt-1.5 text-slate-500">{rateNote}</p>
        </div>
        <Link to="/account/bookings" className="btn-secondary">
          My bookings
        </Link>
      </div>

      {payments.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No payments yet"
            description="Payments appear here the moment you start checkout for a booking."
            icon={<Wallet className="h-6 w-6" />}
            action={
              <Link to="/tours" className="btn-primary">
                Browse tours
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="card mt-8 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3.5 font-semibold">Reference</th>
                  <th className="px-5 py-3.5 font-semibold">Tour</th>
                  <th className="px-5 py-3.5 font-semibold">Type</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <tr key={payment.reference} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-700">
                      {payment.reference}
                    </td>
                    <td className="max-w-52 truncate px-5 py-4 text-slate-700">
                      {payment.tourTitle ?? payment.bookingReference ?? '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-500">{payment.type}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                      {format(payment.amount)}
                      <span className="ml-1 text-xs font-normal text-slate-400">
                        {payment.currency}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <PaymentBadge status={payment.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {formatDateTime(payment.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        {payment.status === 'PENDING' && payment.paymentLink && (
                          <>
                            <a
                              href={payment.paymentLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-primary !px-2.5 !py-1.5 text-xs"
                              title="Open secure checkout"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                              Pay
                            </a>
                            <button
                              type="button"
                              onClick={() => void copyLink(payment)}
                              className="btn-secondary !px-2.5 !py-1.5 text-xs"
                              title="Copy payment link"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setQrFor(payment)}
                          className="btn-secondary !px-2.5 !py-1.5 text-xs"
                          title="Show QR code"
                        >
                          <QrCode className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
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
        open={qrFor !== null}
        onClose={() => setQrFor(null)}
        title={`Scan to pay ${qrFor?.reference ?? ''}`}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          {qrLoading ? (
            <p className="py-10 text-sm text-slate-500">Generating QR code…</p>
          ) : qrSrc ? (
            <>
              <img
                src={qrSrc}
                alt={`QR code for payment ${qrFor?.reference}`}
                className="w-64 rounded-xl border border-slate-200 p-2"
              />
              <p className="text-sm text-slate-600">
                Scan with any camera app to open the secure payment page. Amount:{' '}
                <strong>{qrFor ? format(qrFor.amount) : ''}</strong>
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => downloadQr(qrFor!)}>
                  Download PNG
                </Button>
                {qrFor?.paymentLink && (
                  <a
                    href={qrFor.paymentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    Open checkout
                  </a>
                )}
              </div>
            </>
          ) : (
            <p className="py-6 text-sm text-rose-600">QR code unavailable.</p>
          )}
          <p className="text-xs text-slate-400">
            Payment page hosted by PayHere · {API_BASE_URL.replace('https://', '')}
          </p>
        </div>
      </Modal>
    </div>
  );
}
