import { Link } from 'react-router-dom';
import { Building2, Mail, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <img
            src="/images/kandy-lanka-logo.png"
            alt="Kandy Lanka — Journey Through Heritage"
            width={859}
            height={880}
            className="w-32"
          />
          <p className="max-w-xs text-sm text-slate-500">
            Authentic Sri Lankan journeys led by a licensed local guide, with secure
            deposits, payment links and instant confirmation.
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Secured by PayHere
          </span>
        </div>

        <nav aria-label="Explore">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-slate-600 hover:text-brand-700" to="/tours">All tours</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/tours?category=BEACH">Beach escapes</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/tours?category=CULTURE">Cultural triangle</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/tours?category=WILDLIFE">Wildlife safaris</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/tours?category=HILL_COUNTRY">Hill country</Link></li>
          </ul>
        </nav>

        <nav aria-label="For tourists">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Travellers</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-slate-600 hover:text-brand-700" to="/register">Create an account</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/login">Sign in</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/account/bookings">My bookings</Link></li>
            <li><Link className="text-slate-600 hover:text-brand-700" to="/account/payments">Payment history</Link></li>
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Contact</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
              <span>
                64/6 Polgahawela, Kurunegala
                <br />
                Sri Lanka
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
              <span>
                Kandy Lanka Journeys (Pvt) Ltd
                <br />
                Reg No: 03-3177
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
              <a className="break-all hover:text-brand-700" href="mailto:kandylankalkinfo@gmail.com">
                kandylankalkinfo@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" aria-hidden />
              <a
                className="hover:text-brand-700"
                href="https://wa.me/94778441956"
                target="_blank"
                rel="noopener noreferrer"
              >
                24/7 Support: +94 77 844 1956
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Kandy Lanka Journeys (Pvt) Ltd · Reg No: 03-3177 ·
            All rights reserved.
          </p>
          <p>
            Payments processed by PayHere · Card details are never stored on our servers
          </p>
        </div>
      </div>
    </footer>
  );
}
