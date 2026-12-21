import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { cn, initials } from '../lib/format';
import { LogoLink } from './Logo';

interface NavItem {
  to: string;
  label: string;
  admin?: boolean;
}

const items: NavItem[] = [
  { to: '/tours', label: 'Tours' },
  { to: '/account/bookings', label: 'My bookings' },
  { to: '/account/payments', label: 'Payments' },
  { to: '/admin', label: 'Dashboard', admin: true },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { currencies, selectedCode, select } = useCurrency();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const visible = items.filter((item) => {
    if (item.admin) return user?.role === 'ADMIN';
    if (item.to.startsWith('/account')) return Boolean(user);
    return true;
  });

  async function handleLogout() {
    await logout();
    push('info', 'You have been signed out.');
    navigate('/');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'rounded-lg px-3 py-2 text-sm font-semibold transition',
      isActive ? 'text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <LogoLink />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {visible.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} end={item.to === '/admin'}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {currencies.length > 0 && (
            <label className="relative hidden items-center sm:flex">
              <Globe className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-400" aria-hidden />
              <span className="sr-only">Display currency</span>
              <select
                value={selectedCode}
                onChange={(event) => select(event.target.value)}
                className="appearance-none rounded-lg border-transparent bg-slate-100 py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 hover:bg-slate-200 focus:border-slate-300 focus:ring-slate-300"
              >
                {currencies.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400"
                aria-hidden
              />
            </label>
          )}

          {user ? (
            <div className="relative hidden sm:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 hover:bg-slate-100"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {initials(user.fullName)}
                </span>
                <span className="max-w-[9rem] truncate text-sm font-semibold text-slate-700">
                  {user.fullName.split(' ')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-soft"
                >
                  <div className="border-b border-slate-100 px-4 pb-2.5 pt-1.5">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <MenuLink to="/account/bookings" icon={<Ticket className="h-4 w-4" />}>
                    My bookings
                  </MenuLink>
                  <MenuLink to="/account/payments" icon={<Wallet className="h-4 w-4" />}>
                    Payment history
                  </MenuLink>
                  {user.role === 'ADMIN' && (
                    <MenuLink to="/admin" icon={<LayoutDashboard className="h-4 w-4" />}>
                      Admin dashboard
                    </MenuLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost !py-2">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary !py-2">
                Create account
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-3" aria-label="Mobile">
            {visible.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={linkClass}
                end={item.to === '/admin'}
              >
                {item.label}
              </NavLink>
            ))}

            {currencies.length > 0 && (
              <label className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-3">
                <Globe className="h-4 w-4 text-slate-400" aria-hidden />
                <span className="text-sm font-medium text-slate-600">Currency</span>
                <select
                  value={selectedCode}
                  onChange={(event) => select(event.target.value)}
                  className="ml-auto rounded-lg border-slate-200 py-1.5 text-sm font-semibold"
                >
                  {currencies.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {currency.code} · {currency.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Sign out
              </button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Link to="/login" className="btn-secondary">
                  <User className="h-4 w-4" aria-hidden />
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Create account
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({
  to,
  icon,
  children,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
    >
      <span className="text-slate-400" aria-hidden>
        {icon}
      </span>
      {children}
    </Link>
  );
}
