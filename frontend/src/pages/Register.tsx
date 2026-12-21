import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Phone, ShieldCheck, User, Globe2 } from 'lucide-react';
import { errorMessage, fieldErrors } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';
import { Logo } from '../components/Logo';

export function Register() {
  const { register } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    country: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const user = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        country: form.country.trim() || undefined,
      });
      push('success', `Welcome to Kandy Lanka, ${user.fullName.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      push('error', errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-page flex min-h-[75vh] items-center justify-center py-10">
      <div className="w-full max-w-md">
        <div className="card p-7 sm:p-8">
          <div className="mb-6 text-center">
            <span className="inline-flex justify-center">
              <Logo />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold">Create your account</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Free forever — you only pay when you book a tour.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Full name" required error={errors.fullName}>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  autoComplete="name"
                  className="!pl-9"
                  placeholder="Ada Traveller"
                  value={form.fullName}
                  onChange={(event) => update('fullName', event.target.value)}
                  invalid={Boolean(errors.fullName)}
                  required
                />
              </div>
            </Field>

            <Field label="Email address" required error={errors.email}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  type="email"
                  autoComplete="email"
                  className="!pl-9"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(event) => update('email', event.target.value)}
                  invalid={Boolean(errors.email)}
                  required
                />
              </div>
            </Field>

            <Field
              label="Password"
              required
              error={errors.password}
              hint="At least 8 characters with a number and mixed case."
            >
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  type="password"
                  autoComplete="new-password"
                  className="!pl-9"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  invalid={Boolean(errors.password)}
                  required
                />
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" error={errors.phone}>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <Input
                    type="tel"
                    autoComplete="tel"
                    className="!pl-9"
                    placeholder="+44 7700 900123"
                    value={form.phone}
                    onChange={(event) => update('phone', event.target.value)}
                    invalid={Boolean(errors.phone)}
                  />
                </div>
              </Field>

              <Field label="Country" error={errors.country}>
                <div className="relative">
                  <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <Input
                    autoComplete="country-name"
                    className="!pl-9"
                    placeholder="United Kingdom"
                    value={form.country}
                    onChange={(event) => update('country', event.target.value)}
                    invalid={Boolean(errors.country)}
                  />
                </div>
              </Field>
            </div>

            <Button type="submit" loading={submitting} block>
              Create account
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          We never store card details — payments happen on PayHere's secure page.
        </p>
      </div>
    </div>
  );
}
