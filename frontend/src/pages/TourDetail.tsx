import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../lib/api';
import type { SiteConfig, TourDetail as TourDetailType } from '../lib/types';
import { formatDuration } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { tourEnquiryLink } from '../lib/whatsapp';
import { Button } from '../components/ui/Button';
import { Field, Input, Textarea } from '../components/ui/Input';
import { Badge, categoryLabel } from '../components/ui/Badge';
import { PageLoader } from '../components/Spinner';
import { Rating } from '../components/Rating';
import { TourImage } from '../components/TourImage';
import { EmptyState } from '../components/EmptyState';

interface BookingDraft {
  startDate: string;
  guests: number;
  contactPhone: string;
  specialRequests: string;
  paymentPlan: 'DEPOSIT' | 'FULL';
}

const today = () => new Date().toISOString().slice(0, 10);

export function TourDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { format } = useCurrency();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [tour, setTour] = useState<TourDetailType | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState<BookingDraft>({
    startDate: '',
    guests: 2,
    contactPhone: '',
    specialRequests: '',
    paymentPlan: 'DEPOSIT',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    Promise.all([
      api.get<TourDetailType>(`/tours/${slug}`),
      api.get<SiteConfig>('/site/config').catch(() => null),
    ])
      .then(([detail, site]) => {
        if (!active) return;
        setTour(detail.data);
        setConfig(site?.data ?? null);
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug, user]);

  function set<K extends keyof BookingDraft>(key: K, value: BookingDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function submitBooking() {
    if (!tour) return;
    if (!user) {
      // Send them to sign in first, then come straight back to this tour.
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const { data } = await api.post<{ reference: string }>('/bookings', {
        tourId: tour.id,
        startDate: draft.startDate,
        guests: draft.guests,
        contactPhone: draft.contactPhone.trim() || undefined,
        specialRequests: draft.specialRequests.trim() || undefined,
        paymentPlan: draft.paymentPlan,
      });
      push('success', `Booking ${data.reference} created — completing your payment…`);
      navigate('/account/bookings');
    } catch (error) {
      setErrors(fieldErrors(error));
      push('error', errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader label="Loading tour" />;

  if (notFound || !tour) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Tour not found"
          description="This tour may have been removed or the link is incorrect."
          action={
            <Link to="/tours" className="btn-primary">
              Browse all tours
            </Link>
          }
        />
      </div>
    );
  }

  const discounted = tour.discountPercent > 0 && tour.discountedPriceLkr < tour.priceLkr;
  const perPerson = tour.discountedPriceLkr;
  const estimatedTotal = perPerson * draft.guests;
  const depositDue =
    draft.paymentPlan === 'FULL'
      ? estimatedTotal
      : Math.ceil((estimatedTotal * tour.depositPercent) / 100);
  const whatsapp = tourEnquiryLink(config?.whatsappNumber, tour.title, tour.slug);
  const minDate = today();

  return (
    <div className="container-page py-8">
      <Link
        to="/tours"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All tours
      </Link>

      {/* -------------------------------------------------------- header */}
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl">
          <TourImage
            src={tour.imageUrl}
            alt={tour.title}
            category={tour.category}
            className="h-72 w-full sm:h-96"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/85 to-transparent p-6">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-white/95 text-brand-800 ring-white/70">
                {categoryLabel(tour.category)}
              </Badge>
              {discounted && (
                <Badge className="bg-rose-600 text-white ring-0">
                  −{Math.round(tour.discountPercent)}%
                </Badge>
              )}
              {!tour.active && <Badge className="bg-slate-800 text-white ring-0">Unavailable</Badge>}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">{tour.title}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-200">
              <MapPin className="h-4 w-4" aria-hidden />
              {tour.destination}
            </p>
          </div>
        </div>

        <div className="card flex flex-col p-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">From</p>
              <p className="text-3xl font-extrabold text-brand-700">
                {format(perPerson)}
              </p>
              {discounted && (
                <p className="text-sm text-slate-400 line-through">{format(tour.priceLkr)}</p>
              )}
            </div>
            <Rating value={tour.rating} count={tour.reviewCount} />
          </div>

          <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-sm text-slate-600">
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-brand-600" aria-hidden />
              {formatDuration(tour.durationDays)}
            </li>
            <li className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-brand-600" aria-hidden />
              Up to {tour.maxGuests} guests per booking
            </li>
            <li className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 text-brand-600" aria-hidden />
              Flexible start dates, subject to availability
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden />
              Pay {tour.depositPercent}% now, balance later — or pay in full
            </li>
          </ul>

          <div className="mt-5 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
            <p className="font-bold">Deposit today: {format(Math.ceil((perPerson * tour.depositPercent) / 100))}</p>
            <p className="mt-1 text-xs text-brand-700">
              Remaining {100 - tour.depositPercent}% is payable before the tour starts.
            </p>
          </div>

          <div className="mt-5 grid gap-2">
            <a href="#book" className="btn-primary w-full">
              Reserve your spot
            </a>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">
                <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden />
                Ask on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------- body */}
      <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-extrabold">About this journey</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">
              {tour.description}
            </p>
          </section>

          {tour.highlights?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold">Highlights</h2>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {tour.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 rounded-xl bg-sand-50 p-3 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tour.itinerary?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold">Day-by-day itinerary</h2>
              <ol className="mt-4 space-y-4 border-l-2 border-brand-100 pl-5">
                {tour.itinerary.map((day, index) => (
                  <li key={day} className="relative">
                    <span className="absolute -left-[1.72rem] top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                      {index + 1}
                    </span>
                    <p className="text-sm font-semibold text-slate-800">
                      {index === 0 ? 'Arrival' : `Day ${index + 1}`}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{day}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            {tour.includes?.length > 0 && (
              <section className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
                <h3 className="text-base font-bold text-brand-900">What's included</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {tour.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tour.excludes?.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-base font-bold text-slate-800">Not included</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {tour.excludes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {/* ------------------------------------------------ booking widget */}
        <section id="book" className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <h2 className="text-lg font-extrabold">Reserve this tour</h2>
            <p className="mt-1 text-sm text-slate-500">
              No card details are collected here — you will receive a secure payment link.
            </p>

            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submitBooking();
              }}
            >
              <Field label="Start date" required error={errors.startDate}>
                <Input
                  type="date"
                  min={minDate}
                  value={draft.startDate}
                  onChange={(event) => set('startDate', event.target.value)}
                  invalid={Boolean(errors.startDate)}
                  required
                />
              </Field>

              <Field label="Guests" required error={errors.guests} hint={`Maximum ${tour.maxGuests} per booking`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => set('guests', Math.max(1, draft.guests - 1))}
                    className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                    aria-label="Remove one guest"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={tour.maxGuests}
                    value={draft.guests}
                    onChange={(event) =>
                      set('guests', Math.max(1, Math.min(tour.maxGuests, Number(event.target.value) || 1)))
                    }
                    className="input text-center"
                    aria-label="Number of guests"
                  />
                  <button
                    type="button"
                    onClick={() => set('guests', Math.min(tour.maxGuests, draft.guests + 1))}
                    className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                    aria-label="Add one guest"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </Field>

              <Field label="Contact phone" error={errors.contactPhone} hint="For pickup coordination">
                <Input
                  type="tel"
                  placeholder="+44 7700 900123"
                  value={draft.contactPhone}
                  onChange={(event) => set('contactPhone', event.target.value)}
                  invalid={Boolean(errors.contactPhone)}
                />
              </Field>

              <Field label="Payment option" required>
                <div className="grid grid-cols-2 gap-2">
                  {(['DEPOSIT', 'FULL'] as const).map((plan) => (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => set('paymentPlan', plan)}
                      className={`rounded-xl border p-3 text-left transition ${
                        draft.paymentPlan === plan
                          ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="block text-sm font-bold text-slate-800">
                        {plan === 'DEPOSIT' ? 'Pay deposit' : 'Pay in full'}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {plan === 'DEPOSIT'
                          ? `${tour.depositPercent}% today`
                          : '100% today'}
                      </span>
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Special requests" error={errors.specialRequests}>
                <Textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Dietary needs, pickup hotel, celebrating something…"
                  value={draft.specialRequests}
                  onChange={(event) => set('specialRequests', event.target.value)}
                  invalid={Boolean(errors.specialRequests)}
                />
              </Field>

              {!user && (
                <div className="rounded-xl bg-amber-50 p-3.5 text-sm text-amber-800">
                  <Info className="mr-1.5 inline h-4 w-4" aria-hidden />
                  You will be asked to sign in (or create a free account) to continue.
                </div>
              )}

              <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {format(perPerson)} × {draft.guests} guest{draft.guests > 1 ? 's' : ''}
                  </span>
                  <span className="font-semibold text-slate-800">{format(estimatedTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                  <span>Due today</span>
                  <span className="text-brand-700">{format(depositDue)}</span>
                </div>
                {draft.paymentPlan === 'DEPOSIT' && (
                  <p className="text-xs text-slate-500">
                    Balance of {format(estimatedTotal - depositDue)} before the tour starts.
                  </p>
                )}
              </div>

              <Button type="submit" loading={submitting} block>
                {user ? 'Create booking' : 'Sign in to book'}
              </Button>

              <p className="flex items-start gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                Booking is free to create. You only pay when you choose to, through a
                verified PayHere transaction.
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
