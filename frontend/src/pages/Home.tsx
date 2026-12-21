import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  Globe2,
  Headphones,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import api from '../lib/api';
import type { SiteConfig, TourSummary } from '../lib/types';
import { useCurrency } from '../context/CurrencyContext';
import { TourCard } from '../components/TourCard';
import { PageLoader } from '../components/Spinner';
import { Rating } from '../components/Rating';

const steps = [
  {
    icon: CalendarCheck,
    title: 'Pick your journey',
    text: 'Browse hand-picked Sri Lankan tours and choose your dates and group size.',
  },
  {
    icon: Wallet,
    title: 'Reserve with a deposit',
    text: 'Secure your seat by paying just the deposit — or settle the full amount upfront.',
  },
  {
    icon: CreditCard,
    title: 'Pay your way',
    text: 'Pay by card, bank transfer or QR through PayHere. We never see your card details.',
  },
  {
    icon: BadgeCheck,
    title: 'Instant confirmation',
    text: 'Your booking flips to CONFIRMED the moment the payment is verified server-side.',
  },
];

const promises = [
  {
    icon: ShieldCheck,
    title: 'Verified payments only',
    text: 'Every payment is confirmed by a signed server-to-server notification — never by the browser.',
  },
  {
    icon: QrCode,
    title: 'Shareable payment links',
    text: 'Send a secure link or QR code to your travel companion and split the bill offline.',
  },
  {
    icon: Globe2,
    title: 'Prices in your currency',
    text: 'See indicative prices in 10 currencies while all charges happen safely in LKR.',
  },
  {
    icon: Headphones,
    title: 'Real human support',
    text: 'Message your guide directly on WhatsApp before, during and after the trip.',
  },
];

const testimonials = [
  {
    name: 'Emma R.',
    country: 'United Kingdom',
    quote:
      'Paying the deposit took two minutes and my booking was confirmed instantly. The Sigiriya day trip was the highlight of our honeymoon.',
    tour: 'Sigiriya & Dambulla Day Trip',
  },
  {
    name: 'Jonas K.',
    country: 'Germany',
    quote:
      'I loved being able to switch to EUR to see the price, then pay in LKR. The QR code made it easy for my wife to pay from her phone.',
    tour: 'Yala Safari & Beach Escape',
  },
  {
    name: 'Aiko T.',
    country: 'Japan',
    quote:
      'Clear itinerary, honest pricing and a guide who actually answered on WhatsApp within minutes. Highly recommended.',
    tour: 'Hill Country Tea Trails',
  },
];

export function Home() {
  const { format } = useCurrency();
  const [tours, setTours] = useState<TourSummary[]>([]);
  const [featured, setFeatured] = useState<TourSummary[]>([]);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ content: TourSummary[] }>('/tours', { params: { size: 6, sort: 'rating,desc' } }),
      api.get<TourSummary[]>('/tours/featured'),
      api.get<SiteConfig>('/site/config').catch(() => null),
    ])
      .then(([list, feat, site]) => {
        if (!active) return;
        setTours(list.data.content ?? []);
        setFeatured(feat.data ?? []);
        setConfig(site?.data ?? null);
      })
      .catch(() => {
        /* handled by the empty state below */
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const heroTours = featured.length > 0 ? featured.slice(0, 3) : tours.slice(0, 3);

  return (
    <div>
      {/* ------------------------------------------------------------ hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-ocean-900 text-white">
        <div className="surface-grid absolute inset-0 opacity-30" aria-hidden />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-400/20 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-ocean-400/15 blur-3xl" aria-hidden />

        <div className="container-page relative grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold ring-1 ring-inset ring-white/20">
              <Sparkles className="h-3.5 w-3.5 text-sand-300" aria-hidden />
              Licensed local guide · Colombo, Sri Lanka
            </span>

            <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
              Sri Lanka, booked in minutes —{' '}
              <span className="text-sand-300">paid securely.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100 sm:text-lg">
              Reserve authentic island experiences with a deposit or full payment through
              PayHere. Payment links, QR codes and instant confirmation — no card details
              ever touch our servers.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/tours" className="btn bg-sand-400 px-6 py-3 text-base font-bold text-brand-950 hover:bg-sand-300">
                Explore tours
              </Link>
              <Link
                to="/register"
                className="btn border border-white/25 bg-white/5 px-6 py-3 text-base font-semibold text-white hover:bg-white/10"
              >
                Create free account
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-200">Tours</dt>
                <dd className="text-2xl font-extrabold">{tours.length || '8'}+</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-200">Guests hosted</dt>
                <dd className="text-2xl font-extrabold">1,200+</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-200">Rating</dt>
                <dd className="text-2xl font-extrabold">4.9★</dd>
              </div>
            </dl>
          </div>

          <div className="relative hidden lg:block">
            <div className="grid grid-cols-2 gap-4">
              {heroTours.slice(0, 2).map((tour, index) => (
                <Link
                  key={tour.id}
                  to={`/tours/${tour.slug}`}
                  className={`card overflow-hidden text-slate-800 transition hover:-translate-y-1 hover:shadow-soft ${
                    index === 1 ? 'mt-10' : ''
                  }`}
                >
                  <div
                    className="h-40 w-full bg-gradient-to-br from-brand-400 to-ocean-600"
                    style={
                      tour.imageUrl
                        ? { backgroundImage: `url(${tour.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                        : undefined
                    }
                    aria-hidden
                  />
                  <div className="p-4">
                    <p className="truncate text-sm font-bold">{tour.title}</p>
                    <p className="mt-1 text-lg font-extrabold text-brand-700">
                      {format(tour.discountedPriceLkr)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="card absolute -bottom-6 left-1/2 flex w-64 -translate-x-1/2 items-center gap-3 p-4 text-slate-800">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <ShieldCheck className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-500">Payment status</p>
                <p className="text-sm font-bold text-brand-700">Verified server-side ✓</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- how it works */}
      <section className="container-page py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl">How booking works</h2>
          <p className="mt-3 text-slate-500">
            Four steps from daydream to confirmed reservation — designed for travellers on the move.
          </p>
        </div>

        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="card relative p-6">
              <span className="absolute right-4 top-4 text-4xl font-extrabold text-slate-100">
                {index + 1}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <step.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* --------------------------------------------------------- featured */}
      <section className="bg-white py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold sm:text-4xl">Featured journeys</h2>
              <p className="mt-2 text-slate-500">The trips travellers love most this season.</p>
            </div>
            <Link to="/tours" className="btn-secondary">
              View all tours →
            </Link>
          </div>

          {loading ? (
            <PageLoader label="Loading tours" />
          ) : heroTours.length === 0 ? (
            <p className="mt-10 text-slate-500">Tours will appear here once the API is running.</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {heroTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------- promises */}
      <section className="container-page py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Book with confidence</h2>
          <p className="mt-3 text-slate-500">
            Security is not a feature here — it is the architecture.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map((promise) => (
            <div key={promise.title} className="rounded-2xl border border-slate-200/70 bg-sand-50 p-6">
              <promise.icon className="h-6 w-6 text-brand-600" aria-hidden />
              <h3 className="mt-4 text-base font-bold">{promise.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{promise.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------- testimonials */}
      <section className="bg-brand-900 py-16 text-white">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Loved by travellers</h2>
            <p className="mt-3 text-brand-200">Real words from guests who booked through TouristPay.</p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((item) => (
              <figure key={item.name} className="rounded-2xl bg-white/5 p-6 ring-1 ring-inset ring-white/10">
                <div className="flex items-center gap-1 text-sand-300" aria-hidden>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed text-brand-100">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-4 border-t border-white/10 pt-4">
                  <p className="text-sm font-bold">{item.name}</p>
                  <p className="text-xs text-brand-300">
                    {item.country} · {item.tour}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ CTA */}
      <section className="container-page py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 to-ocean-800 px-6 py-12 text-center text-white sm:px-12">
          <div className="surface-grid absolute inset-0 opacity-25" aria-hidden />
          <div className="relative">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Ready when you are</h2>
            <p className="mx-auto mt-3 max-w-xl text-brand-100">
              {config
                ? `Reserve today with a small deposit — or message us on WhatsApp at ${config.whatsappNumber}.`
                : 'Reserve today with a small deposit and get instant confirmation.'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/tours" className="btn bg-white px-6 py-3 text-base font-bold text-brand-800 hover:bg-brand-50">
                Browse all tours
              </Link>
              <Link to="/register" className="btn border border-white/30 px-6 py-3 text-base font-semibold hover:bg-white/10">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- trust strip */}
      <section className="border-t border-slate-200 bg-white py-8">
        <div className="container-page flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm font-semibold text-slate-400">
          <span className="inline-flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-600" aria-hidden /> PayHere secured checkout
          </span>
          <span className="inline-flex items-center gap-2">
            <QrCode className="h-4 w-4 text-brand-600" aria-hidden /> QR & payment links
          </span>
          <span className="inline-flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-brand-600" aria-hidden /> 10 display currencies
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden /> No card data stored
          </span>
          <span className="inline-flex items-center gap-2">
            <Rating value={4.9} /> guest favourite
          </span>
        </div>
      </section>
    </div>
  );
}
