import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  Coins,
  CreditCard,
  LayoutDashboard,
  Map,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn, initials } from '../../lib/format';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/tours', label: 'Tours', icon: Map, end: false },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket, end: false },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, end: false },
  { to: '/admin/currencies', label: 'Currencies', icon: Coins, end: false },
];

/** Shell for the secure administrator area: sidebar + content outlet. */
export function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="container-page py-8">
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden />
                Administrator
              </p>
              <p className="mt-1 truncate text-sm font-bold text-slate-800">
                {user?.fullName}
              </p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>

            <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                      isActive
                        ? 'bg-brand-600 text-white shadow-soft'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <item.icon className="h-4 w-4" aria-hidden />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-slate-100 p-2">
              <Link
                to="/"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to website
              </Link>
            </div>
          </div>

          <div className="mt-4 hidden rounded-2xl bg-brand-900 p-4 text-white lg:block">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
              {initials(user?.fullName)}
            </span>
            <p className="mt-2.5 text-sm font-bold">Signed in as admin</p>
            <p className="mt-1 text-xs leading-relaxed text-brand-200">
              All actions here are written to the audit trail and require the ADMIN role.
            </p>
          </div>
        </aside>

        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
