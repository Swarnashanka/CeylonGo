import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { errorMessage, fieldErrors } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';
import { Logo } from '../components/Logo';

export function Login() {
  const { login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      push('success', `Welcome back, ${user.fullName.split(' ')[0]}!`);
      navigate(user.role === 'ADMIN' && from === '/' ? '/admin' : from, { replace: true });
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
            <h1 className="mt-4 text-2xl font-extrabold">Welcome back</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in to manage your bookings and payments.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Email address" required error={errors.email}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  type="email"
                  autoComplete="email"
                  className="!pl-9"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  invalid={Boolean(errors.email)}
                  required
                />
              </div>
            </Field>

            <Field label="Password" required error={errors.password}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  type="password"
                  autoComplete="current-password"
                  className="!pl-9"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  invalid={Boolean(errors.password)}
                  required
                />
              </div>
            </Field>

            <Button type="submit" loading={submitting} block>
              Sign in
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            New to Kandy Lanka?{' '}
            <Link to="/register" className="font-semibold text-brand-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Passwords are bcrypt-hashed; sessions use short-lived JWT access tokens.
        </p>
      </div>
    </div>
  );
}
