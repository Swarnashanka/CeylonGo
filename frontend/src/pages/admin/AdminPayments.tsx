import { useCallback, useEffect, useState } from 'react';
import { Copy, CreditCard, RotateCcw } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import type { PageResponse, Payment, PaymentStatus } from '../../lib/types';
import { formatDateTime } from '../../lib/format';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { PaymentBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageLoader } from '../../components/Spinner';
import { Pagination } from '../../components/Pagination';
import { Modal } from '../../components/Modal';
import { Field, Textarea } from '../../components/ui/Input';

const statuses: Array<PaymentStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'PAID',
  'FAILED',
  'EXPIRED',
  'REFUNDED',
];

export function AdminPayments() {
  const { format } = useCurrency();
  const { push } = useToast();

  const [status, setStatus] = useState<PaymentStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Payment> | null>(null);
  const [loading, setLoading] = useState(true);

  const [target, setTarget] = useState<Payment | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page, size: 20 };
    if (status !== 'ALL') params.status = status;
    api
      .get<PageResponse<Payment>>('/admin/payments', { params })
      .then(({ data }) => setData(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, status, push]);

  useEffect(() => {
    load();
  }, [load]);

  async function refund() {
    if (!target) return;
    setSaving(true);
    try {
      await api.post(`/admin/payments/${target.id}/refund`, {
        reason: reason.trim() || undefined,
      });
      push('success', `${target.reference} marked as refunded.`);
      setTarget(null);
      setReason('');
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function copyReference(payment: Payment) {
    try {
      await navigator.clipboard.writeText(payment.reference);
      push('success', 'Reference copied.');
    } catch {
      push('error', 'Could not copy.');
    }
  }

  if (loading && !data) return <PageLoader label="Loading payments" />;

  const rows = data?.content ?? [];
  const paidTotal = rows
    .filter((payment) => payment.status === 'PAID')
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${data.totalElements} transactions · ${format(paidTotal)} PAID on this page` : ''}
          </p>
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
          title="No payments found"
          description="Transactions matching this filter will appear here."
          icon={<CreditCard className="h-6 w-6" />}
        />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3.5 font-semibold">Reference</th>
                  <th className="px-5 py-3.5 font-semibold">Booking</th>
                  <th className="px-5 py-3.5 font-semibold">Tour</th>
                  <th className="px-5 py-3.5 font-semibold">Type</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((payment) => (
                  <tr key={payment.reference} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void copyReference(payment)}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-700 hover:text-brand-700"
                        title="Copy reference"
                      >
                        {payment.reference}
                        <Copy className="h-3 w-3" aria-hidden />
                      </button>
                      {payment.failureReason && (
                        <p className="mt-0.5 max-w-40 truncate text-[11px] text-rose-500">
                          {payment.failureReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                      {payment.bookingReference ?? '—'}
                    </td>
                    <td className="max-w-40 truncate px-5 py-3.5 text-slate-600">
                      {payment.tourTitle ?? '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{payment.type}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                      {format(payment.amount)}
                      <span className="ml-1 text-[11px] font-normal text-slate-400">
                        {payment.currency}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <PaymentBadge status={payment.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                      {formatDateTime(payment.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {payment.status === 'PAID' ? (
                        <Button
                          variant="secondary"
                          className="!px-2.5 !py-1.5 text-xs"
                          onClick={() => {
                            setTarget(payment);
                            setReason('');
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                          Refund
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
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
        title={`Refund ${target?.reference ?? ''}`}
      >
        <div className="rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Amount</span>
            <strong className="text-slate-900">{target ? format(target.amount) : ''}</strong>
          </div>
          <div className="mt-1.5 flex justify-between text-slate-600">
            <span>Booking</span>
            <strong className="text-slate-900">{target?.bookingReference ?? '—'}</strong>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          This marks the payment as <strong>REFUNDED</strong> and writes a REFUND transaction
          to the ledger. In SIMULATED mode no money moves — the record is for bookkeeping only.
        </p>

        <div className="mt-4">
          <Field label="Refund reason">
            <Textarea
              rows={3}
              maxLength={400}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Trip cancelled by guide, duplicate charge…"
            />
          </Field>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => setTarget(null)}>
            Keep payment
          </Button>
          <Button variant="danger" type="button" loading={saving} onClick={() => void refund()}>
            Mark as refunded
          </Button>
        </div>
      </Modal>
    </div>
  );
}
