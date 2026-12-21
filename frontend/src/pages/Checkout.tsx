import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import api, { errorMessage, getAccessToken } from '../lib/api';
import type { Payment, PaymentStatusResponse, SiteConfig } from '../lib/types';
import { formatDateTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { whatsappLink } from '../lib/whatsapp';
import { Button } from '../components/ui/Button';
import { PaymentBadge } from '../components/ui/Badge';
import { Logo } from '../components/Logo';
import { Spinner } from '../components/Spinner';

type Phase = 'loading' | 'denied' | 'ready';

/**
 * Secure checkout page.
 *
 * The browser never decides that a payment succeeded: it polls
 * GET /api/payments/{ref}/status, which only reflects server-verified
 * gateway notifications. In simulated mode the page can ask the API to emit
 * a properly signed notification through the same pipeline.
 */
export function Checkout() {
  const { reference } = useParams<{ reference: string }>();
  const { user, status: authStatus } = useAuth();
  const { format } = useCurrency();
  const { push } = useToast();

  const [phase, setPhase] = useState<Phase>('loading');
  const [deniedReason, setDeniedReason] = useState('');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [simulating, setSimulating] = useState<'SUCCESS' | 'FAILURE' | null>(null);
  const [error, setError] = useState('');

  const timerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    if (!reference) return;
    try {
      const [detail, statusResult] = await Promise.all([
        api.get<Payment>(`/payments/${reference}`),
        api.get<PaymentStatusResponse>(`/payments/${reference}/status`),
      ]);
      setPayment(detail.data);
      setPaymentStatus(statusResult.data);
      setPhase('ready');
      setError('');
    } catch (err) {
      const code = (err as { response?: { status?: number } })?.response?.status;
      if (code === 401) {
        setDeniedReason('sign-in');
      } else if (code === 403) {
        setDeniedReason('forbidden');
      } else if (code === 404) {
        setDeniedReason('missing');
      } else {
        setError(errorMessage(err));
      }
      setPhase('denied');
    }
  }, [reference]);

  // Initial load once the session has been restored.
  useEffect(() => {
    if (authStatus === 'loading') return;
    if (!user) {
      setDeniedReason('sign-in');
      setPhase('denied');
      return;
    }
    void load();
  }, [authStatus, user, load]);

  useEffect(() => {
    api
      .get<SiteConfig>('/site/config')
      .then(({ data }) => setConfig(data))
      .catch(() => undefined);
  }, []);

  // Poll the authoritative status while the payment is still pending.
  const isPending = paymentStatus?.paymentStatus === 'PENDING';
  useEffect(() => {
    if (!isPending || phase !== 'ready') return;
    timerRef.current = window.setInterval(() => {
      void load();
    }, 4000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPending, phase, load]);

  // QR code (requires the Authorization header, so fetch as a blob).
  useEffect(() => {
    let objectUrl: string | null = null;
    let active = true;
    if (phase !== 'ready' || paymentStatus?.paymentStatus !== 'PENDING') {
      setQrSrc(null);
      return;
    }
    api
      .get(`/payments/${reference}/qr`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      })
      .then(({ data }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(data as Blob);
        setQrSrc(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [phase, reference, paymentStatus?.paymentStatus]);

  /** Asks the simulated gateway for a signed notification (dev mode only). */
  async function simulate(outcome: 'SUCCESS' | 'FAILURE') {
    setSimulating(outcome);
    try {
      await api.post('/payments/simulate', { paymentReference: reference, outcome });
      await load();
    } catch (err) {
      push('error', errorMessage(err));
    } finally {
      setSimulating(null);
    }
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(payment?.reference ?? '');
      push('success', 'Payment reference copied.');
    } catch {
      push('error', 'Could not copy.');
    }
  }

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8" label="Loading checkout" />
          <p className="text-sm text-slate-500">Loading secure checkout…</p>
        </div>
      </div>
    );
  }

  if (phase === 'denied') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <Logo />
          <span className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-extrabold">
            {deniedReason === 'sign-in'
              ? 'Sign in to complete payment'
              : deniedReason === 'forbidden'
                ? 'This payment belongs to another account'
                : 'Payment not found'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {deniedReason === 'sign-in'
              ? 'Payment links are tied to the booking owner. Sign in with the account that created the booking to continue.'
              : deniedReason === 'forbidden'
                ? 'For your security, only the account that created this booking can view and pay it.'
                : 'This payment reference does not exist or has been removed.'}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {deniedReason === 'sign-in' ? (
              <Link to="/login" className="btn-primary">
                Sign in
              </Link>
            ) : (
              <Link to="/tours" className="btn-primary">
                Browse tours
              </Link>
            )}
            <Link to="/" className="btn-secondary">
              Go home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const st = paymentStatus?.paymentStatus ?? 'PENDING';
  const paid = st === 'PAID';
  const failed = st === 'FAILED';
  const expired = st === 'EXPIRED';
  const refundable = st === 'REFUNDED';
  const simulated = config?.payhereMode === 'SIMULATED';
  const expiry = payment?.expiresAt ? new Date(payment.expiresAt) : null;
  const expiredByTime = expiry !== null && expiry.getTime() < Date.now();

  return (
    <div className="min-h-screen bg-sand-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Logo />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden />
            Secured checkout
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link
          to="/account/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to my bookings
        </Link>

        {/* ------------------------------------------------------ outcome */}
        {paid && (
          <div className="card mt-5 border-brand-200 bg-brand-50/60 p-8 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <BadgeCheck className="h-9 w-9" aria-hidden />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-brand-900">Payment confirmed</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-brand-800">
              We received your payment of <strong>{format(payment?.amount)}</strong> and your
              booking <strong>{paymentStatus?.bookingReference}</strong> is now{' '}
              <strong>CONFIRMED</strong>. A confirmation is on its way to your account.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link to="/account/bookings" className="btn-primary">
                View my booking
              </Link>
              <Link to="/tours" className="btn-secondary">
                Book another tour
              </Link>
            </div>
          </div>
        )}

        {(failed || expired) && (
          <div className="card mt-5 border-rose-200 bg-rose-50/60 p-8 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <AlertTriangle className="h-9 w-9" aria-hidden />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-rose-900">
              {expired ? 'Payment link expired' : 'Payment not completed'}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-rose-800">
              {expired
                ? 'This payment session has expired for security. Head back to your bookings and create a fresh payment link.'
                : 'No money was taken. You can try again with the same booking — nothing was charged.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link to="/account/bookings" className="btn-primary">
                Back to my bookings
              </Link>
              <button type="button" onClick={() => void load()} className="btn-secondary">
                <RefreshCw className="h-4 w-4" aria-hidden />
                Check again
              </button>
            </div>
          </div>
        )}

        {/* -------------------------------------------------- pending form */}
        {(isPending || refundable) && (
          <div className="mt-5 grid gap-5 md:grid-cols-[1.3fr_1fr]">
            <section className="card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Paying for
                  </p>
                  <h1 className="mt-1 text-xl font-extrabold text-slate-900">
                    {payment?.tourTitle ?? 'Tour booking'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Booking {paymentStatus?.bookingReference} · {payment?.type} payment
                  </p>
                </div>
                <PaymentBadge status={st} />
              </div>

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Amount due</dt>
                  <dd className="text-xl font-extrabold text-slate-900">
                    {format(payment?.amount)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Currency charged</dt>
                  <dd className="font-semibold text-slate-700">
                    {payment?.currency ?? 'LKR'} (all card payments settle in LKR)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Reference</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => void copyReference()}
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-700 hover:text-brand-700"
                      title="Copy reference"
                    >
                      {payment?.reference}
                      <Copy className="h-3 w-3" aria-hidden />
                    </button>
                  </dd>
                </div>
                {payment?.expiresAt && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Link expires</dt>
                    <dd className="font-semibold text-slate-700">
                      {formatDateTime(payment.expiresAt)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-semibold text-slate-700">
                    {paymentStatus?.message ?? 'Waiting for payment confirmation'}
                  </dd>
                </div>
              </dl>

              {error && (
                <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              {/* ------------------------------------- simulated gateway */}
              {simulated && isPending && !expiredByTime && (
                <div className="mt-5 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-800">
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                    Simulated payment mode
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-brand-700">
                    PayHere is not live yet. These buttons request a properly signed
                    notification from the API — exactly what the provider would send — and it
                    travels through the same server-side verification pipeline.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      loading={simulating === 'SUCCESS'}
                      disabled={simulating !== null}
                      onClick={() => void simulate('SUCCESS')}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                      Simulate successful payment
                    </Button>
                    <Button
                      variant="secondary"
                      loading={simulating === 'FAILURE'}
                      disabled={simulating !== null}
                      onClick={() => void simulate('FAILURE')}
                    >
                      Simulate cancelled payment
                    </Button>
                  </div>
                </div>
              )}

              {/* -------------------------------------- real hosted gateway */}
              {!simulated && isPending && payment?.paymentLink && (
                <div className="mt-5">
                  <a
                    href={payment.paymentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary w-full"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    Continue to secure payment
                  </a>
                  <p className="mt-2 text-center text-xs text-slate-400">
                    You will be redirected to PayHere's PCI-compliant checkout.
                  </p>
                </div>
              )}

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Card details are entered on PayHere's page and never reach Kandy Lanka servers.
              </div>
            </section>

            {/* --------------------------------------------------- QR side */}
            <aside className="card h-fit p-6 text-center">
              <h2 className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-800">
                <QrCode className="h-4 w-4 text-brand-600" aria-hidden />
                Pay from another device
              </h2>
              <p className="mt-1.5 text-xs text-slate-500">
                Scan to open this payment on your phone, or share the link with the person
                settling the bill.
              </p>

              <div className="mt-4 flex min-h-44 items-center justify-center">
                {qrSrc ? (
                  <img
                    src={qrSrc}
                    alt={`QR code for payment ${payment?.reference}`}
                    className="w-44 rounded-xl border border-slate-200 bg-white p-2"
                  />
                ) : (
                  <Spinner label="Generating QR code" />
                )}
              </div>

              <p className="mt-3 flex items-center justify-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                Auto-refreshing status…
              </p>

              {config && (
                <a
                  href={whatsappLink(
                    config.whatsappNumber,
                    `Hi! I'm paying for booking ${paymentStatus?.bookingReference} (${payment?.reference}) and need help.`,
                  ) ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost mt-3 w-full text-[#128C7E]"
                >
                  Need help? Message your guide
                </a>
              )}
            </aside>
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-3xl px-4 pb-10 text-center text-xs text-slate-400">
        Kandy Lanka · Payments processed by PayHere · This page reflects server-verified
        payment status only.
      </footer>
    </div>
  );
}
